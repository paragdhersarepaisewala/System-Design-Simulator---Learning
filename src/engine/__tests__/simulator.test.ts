import { describe, expect, it } from 'vitest';
import {
  CATEGORY_META,
  COMPONENT_CATALOG,
  COMPONENT_LIST,
  getComponentDef,
} from '../../data/components';
import type {
  ArchEdge,
  ArchNode,
  ComponentType,
  NodeConfig,
  TrafficProfile,
} from '../../types/system';
import { SCENARIO_LIST, SCENARIOS } from '../scenarios';
import { runSimulation } from '../simulator';

function makeNode(
  id: string,
  componentType: ComponentType,
  config: NodeConfig = {}
): ArchNode {
  const def = getComponentDef(componentType);
  return {
    id,
    type: 'archNode',
    position: { x: 0, y: 0 },
    data: {
      componentType,
      label: def.shortName,
      config: { ...def.defaultConfig, ...config },
    },
  };
}

function makeEdge(source: string, target: string): ArchEdge {
  return {
    id: `e-${source}-${target}`,
    source,
    target,
    data: { protocol: 'http' },
  };
}

const baseProfile: TrafficProfile = {
  baseRps: 1000,
  readRatio: 0.8,
  staticRatio: 0.3,
  avgPayloadKb: 16,
  strictAcidRequired: true,
  realTimeRequired: false,
  globalUsers: false,
  budgetMonthly: 2000,
  targetP99Ms: 250,
  targetAvailability: 0.99,
  targetErrorRate: 0.01,
};

describe('Catalog & Scenarios completeness', () => {
  it('defines all 24 ComponentType entries and 6 categories', () => {
    expect(Object.keys(CATEGORY_META)).toHaveLength(6);
    expect(COMPONENT_LIST).toHaveLength(24);
    expect(Object.keys(COMPONENT_CATALOG)).toHaveLength(24);
    expect(getComponentDef('redis-cache').category).toBe('cache');
  });

  it('defines all 10 ScenarioId entries', () => {
    expect(SCENARIO_LIST).toHaveLength(10);
    expect(Object.keys(SCENARIOS)).toHaveLength(10);
  });
});

describe('Simulator edge cases', () => {
  it('handles missing client node gracefully with grade F', () => {
    const nodes = [makeNode('app', 'app-server'), makeNode('db', 'sql-db')];
    const edges = [makeEdge('app', 'db')];
    const res = runSimulation(nodes, edges, baseProfile, 'normal');

    expect(res.grade).toBe('F');
    expect(res.availability).toBe(0);
    expect(res.slaPassed).toBe(false);
    expect(res.timeline.some((t) => t.level === 'error')).toBe(true);
  });

  it('marks unreachable nodes as bypassed', () => {
    const nodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server'),
      makeNode('db', 'sql-db'),
      makeNode('orphan', 'redis-cache'),
    ];
    const edges = [makeEdge('client', 'app'), makeEdge('app', 'db')];
    const res = runSimulation(nodes, edges, baseProfile, 'normal');

    expect(res.nodeMetrics.orphan.status).toBe('bypassed');
    expect(res.nodeMetrics.orphan.incomingRps).toBe(0);
    expect(
      res.consequences.some((c) => c.id === 'disconnected-nodes')
    ).toBe(true);
  });
});

describe('Core simulation & scenario mechanics', () => {
  it('passes baseline normal traffic on a well-sized stack', () => {
    const nodes = [
      makeNode('client', 'client'),
      makeNode('cdn', 'cdn'),
      makeNode('lb', 'load-balancer'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('redis', 'redis-cache', { instances: 2, stampedeProtection: true }),
      makeNode('db', 'sql-db', { tier: 'medium', replicationMode: 'sync' }),
      makeNode('rep', 'read-replica', { instances: 1, replicationMode: 'sync' }),
    ];
    const edges = [
      makeEdge('client', 'cdn'),
      makeEdge('cdn', 'lb'),
      makeEdge('lb', 'app'),
      makeEdge('app', 'redis'),
      makeEdge('redis', 'db'),
      makeEdge('redis', 'rep'),
    ];
    const res = runSimulation(nodes, edges, baseProfile, 'normal');

    expect(res.slaPassed).toBe(true);
    expect(res.availability).toBeGreaterThanOrEqual(0.99);
    expect(['S', 'A']).toContain(res.grade);
  });

  it('offloads static traffic when CDN is present', () => {
    const baseNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('db', 'sql-db'),
    ];
    const baseEdges = [makeEdge('client', 'app'), makeEdge('app', 'db')];
    const withoutCdn = runSimulation(baseNodes, baseEdges, baseProfile, 'normal');

    const cdnNodes = [
      makeNode('client', 'client'),
      makeNode('cdn', 'cdn', { cdnTtlSec: 3600 }),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('db', 'sql-db'),
    ];
    const cdnEdges = [
      makeEdge('client', 'cdn'),
      makeEdge('cdn', 'app'),
      makeEdge('app', 'db'),
    ];
    const withCdn = runSimulation(cdnNodes, cdnEdges, baseProfile, 'normal');

    expect(withCdn.nodeMetrics.app.incomingRps).toBeLessThan(
      withoutCdn.nodeMetrics.app.incomingRps
    );
  });

  it('protects DB during cache-stampede only when stampedeProtection is true', () => {
    const buildStack = (stampedeProtection: boolean) => {
      const nodes = [
        makeNode('client', 'client'),
        makeNode('app', 'app-server', { instances: 4, autoScale: true }),
        makeNode('redis', 'redis-cache', { instances: 2, stampedeProtection }),
        makeNode('db', 'sql-db', { tier: 'small' }),
      ];
      const edges = [
        makeEdge('client', 'app'),
        makeEdge('app', 'redis'),
        makeEdge('redis', 'db'),
      ];
      return runSimulation(nodes, edges, { ...baseProfile, baseRps: 1500 }, 'cache-stampede');
    };

    const unprotected = buildStack(false);
    const protectedRes = buildStack(true);

    expect(unprotected.nodeMetrics.db.incomingRps).toBeGreaterThan(
      protectedRes.nodeMetrics.db.incomingRps
    );
    expect(protectedRes.availability).toBeGreaterThan(unprotected.availability);
    expect(
      unprotected.consequences.some(
        (c) => c.id === 'cache-no-stampede-protection'
      )
    ).toBe(true);
  });

  it('causes data loss on cache-node-crash when single-node Redis uses write-back', () => {
    const nodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('redis', 'redis-cache', {
        instances: 1,
        cacheStrategy: 'write-back',
      }),
      makeNode('db', 'sql-db'),
    ];
    const edges = [
      makeEdge('client', 'app'),
      makeEdge('app', 'redis'),
      makeEdge('redis', 'db'),
    ];
    const res = runSimulation(nodes, edges, baseProfile, 'cache-node-crash');

    expect(res.nodeMetrics.redis.status).toBe('chaos-hit');
    expect(res.dataLossRisk).toBe('high');
  });

  it('mitigates bot-ddos when rate-limiter is present', () => {
    const profile: TrafficProfile = { ...baseProfile, baseRps: 1200 };
    const noRlNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2, autoScale: false }),
      makeNode('db', 'sql-db'),
    ];
    const noRlEdges = [makeEdge('client', 'app'), makeEdge('app', 'db')];
    const noRl = runSimulation(noRlNodes, noRlEdges, profile, 'bot-ddos');

    const rlNodes = [
      makeNode('client', 'client'),
      makeNode('rl', 'rate-limiter', {
        rateLimitAlgo: 'token-bucket',
        rateLimitRps: 5000,
      }),
      makeNode('app', 'app-server', { instances: 2, autoScale: false }),
      makeNode('db', 'sql-db'),
    ];
    const rlEdges = [
      makeEdge('client', 'rl'),
      makeEdge('rl', 'app'),
      makeEdge('app', 'db'),
    ];
    const withRl = runSimulation(rlNodes, rlEdges, profile, 'bot-ddos');

    expect(withRl.availability).toBeGreaterThan(noRl.availability);
    expect(withRl.nodeMetrics.rl.droppedRps).toBeGreaterThan(0);
  });

  it('survives db-primary-crash reads with read-replica vs total outage without', () => {
    const noRepNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('db', 'sql-db'),
    ];
    const noRep = runSimulation(
      noRepNodes,
      [makeEdge('client', 'app'), makeEdge('app', 'db')],
      baseProfile,
      'db-primary-crash'
    );

    const withRepNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('db', 'sql-db'),
      makeNode('rep', 'read-replica', { instances: 2 }),
    ];
    const withRep = runSimulation(
      withRepNodes,
      [
        makeEdge('client', 'app'),
        makeEdge('app', 'db'),
        makeEdge('app', 'rep'),
      ],
      baseProfile,
      'db-primary-crash'
    );

    expect(noRep.nodeMetrics.db.status).toBe('failed');
    expect(withRep.availability).toBeGreaterThan(noRep.availability);
  });

  it('exhibits hot-shard saturation with timestamp shardKey vs consistent-hash', () => {
    const buildShard = (shardKey: 'timestamp' | 'consistent-hash') => {
      const nodes = [
        makeNode('client', 'client'),
        makeNode('app', 'app-server', { instances: 4 }),
        makeNode('shard', 'sharded-db', { shardCount: 4, shardKey }),
      ];
      const edges = [makeEdge('client', 'app'), makeEdge('app', 'shard')];
      return runSimulation(
        nodes,
        edges,
        { ...baseProfile, baseRps: 3000 },
        'hot-shard'
      );
    };

    const hot = buildShard('timestamp');
    const balanced = buildShard('consistent-hash');

    expect(hot.nodeMetrics.shard.status).toBe('saturated');
    expect(balanced.p99Ms).toBeLessThan(hot.p99Ms);
    expect(balanced.availability).toBeGreaterThan(hot.availability);
  });

  it('isolates downstream-hang with circuit-breaker', () => {
    const noCbNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('ms', 'microservice', { instances: 2 }),
      makeNode('db', 'sql-db'),
    ];
    const noCb = runSimulation(
      noCbNodes,
      [
        makeEdge('client', 'app'),
        makeEdge('app', 'ms'),
        makeEdge('ms', 'db'),
      ],
      baseProfile,
      'downstream-hang'
    );

    const cbNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 2 }),
      makeNode('cb', 'circuit-breaker', { fallbackMode: 'cached-fallback' }),
      makeNode('ms', 'microservice', { instances: 2 }),
      makeNode('db', 'sql-db'),
    ];
    const withCb = runSimulation(
      cbNodes,
      [
        makeEdge('client', 'app'),
        makeEdge('app', 'cb'),
        makeEdge('cb', 'ms'),
        makeEdge('ms', 'db'),
      ],
      baseProfile,
      'downstream-hang'
    );

    expect(withCb.p99Ms).toBeLessThan(noCb.p99Ms);
    expect(withCb.availability).toBeGreaterThan(noCb.availability);
  });

  it('survives region-outage when multi-region active-active is present', () => {
    const singleRegion = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('app', 'app-server', { instances: 2 }),
        makeNode('db', 'sql-db'),
      ],
      [makeEdge('client', 'app'), makeEdge('app', 'db')],
      baseProfile,
      'region-outage'
    );

    const multiRegion = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('mr', 'multi-region', { multiRegionMode: 'active-active' }),
        makeNode('app', 'app-server', { instances: 2 }),
        makeNode('db', 'sql-db'),
      ],
      [
        makeEdge('client', 'mr'),
        makeEdge('mr', 'app'),
        makeEdge('app', 'db'),
      ],
      baseProfile,
      'region-outage'
    );

    expect(multiRegion.availability).toBeGreaterThan(0.95);
    expect(singleRegion.availability).toBeLessThan(0.3);
  });

  it('smooths write bursts during viral-spike with message-queue + worker-pool', () => {
    const writeHeavy: TrafficProfile = { ...baseProfile, readRatio: 0.2, baseRps: 500 };
    const syncNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 6, autoScale: true }),
      makeNode('db', 'sql-db', { tier: 'small' }),
    ];
    const syncRes = runSimulation(
      syncNodes,
      [makeEdge('client', 'app'), makeEdge('app', 'db')],
      writeHeavy,
      'viral-spike'
    );

    const asyncNodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 6, autoScale: true }),
      makeNode('mq', 'message-queue'),
      makeNode('wp', 'worker-pool', { instances: 2 }),
      makeNode('db', 'sql-db', { tier: 'small' }),
    ];
    const asyncRes = runSimulation(
      asyncNodes,
      [
        makeEdge('client', 'app'),
        makeEdge('app', 'mq'),
        makeEdge('mq', 'wp'),
        makeEdge('wp', 'db'),
      ],
      writeHeavy,
      'viral-spike'
    );

    expect(asyncRes.nodeMetrics.db.incomingRps).toBeLessThan(
      syncRes.nodeMetrics.db.incomingRps
    );
  });

  it('models CAP tradeoff under network-partition', () => {
    const cpRes = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('app', 'app-server'),
        makeNode('db', 'sql-db', { replicationMode: 'sync' }),
      ],
      [makeEdge('client', 'app'), makeEdge('app', 'db')],
      baseProfile,
      'network-partition'
    );

    const apRes = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('app', 'app-server'),
        makeNode('nosql', 'nosql-db', { nosqlConsistency: 'eventual' }),
      ],
      [makeEdge('client', 'app'), makeEdge('app', 'nosql')],
      { ...baseProfile, strictAcidRequired: false },
      'network-partition'
    );

    expect(cpRes.consistencyLevel).toBe('strong');
    expect(apRes.consistencyLevel).toBe('eventual');
    expect(apRes.availability).toBeGreaterThan(cpRes.availability);
  });
});

describe('Consequences & Counterfactuals engine', () => {
  it('generates actionable counterfactuals with computed impactDelta', () => {
    const nodes = [
      makeNode('client', 'client'),
      makeNode('app', 'app-server', { instances: 1, autoScale: false }),
      makeNode('redis', 'redis-cache', {
        instances: 1,
        stampedeProtection: false,
      }),
      makeNode('db', 'sql-db', { replicationMode: 'async' }),
    ];
    const edges = [
      makeEdge('client', 'app'),
      makeEdge('app', 'redis'),
      makeEdge('redis', 'db'),
    ];

    const res = runSimulation(nodes, edges, baseProfile, 'cache-stampede');

    expect(res.consequences.length).toBeGreaterThanOrEqual(4);
    expect(res.counterfactuals.length).toBeGreaterThanOrEqual(1);
    expect(res.counterfactuals.length).toBeLessThanOrEqual(5);

    const stampedeCf = res.counterfactuals.find(
      (cf) => cf.id === 'cf-enable-stampede-protection'
    );
    expect(stampedeCf).toBeDefined();
    expect(stampedeCf!.suggestedAction.type).toBe('update-config');
    expect(stampedeCf!.impactDelta.availabilityDelta).toBeGreaterThanOrEqual(0);
    expect(stampedeCf!.impactDelta.p99DeltaMs).toBeLessThanOrEqual(0);
  });

  it('detects misplaced components and clears warnings when placed properly', () => {
    const miswiredRes = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('app', 'app-server'),
        makeNode('rl', 'rate-limiter'),
        makeNode('lb', 'load-balancer'),
        makeNode('db', 'sql-db'),
      ],
      [
        makeEdge('client', 'app'),
        makeEdge('app', 'rl'),
        makeEdge('rl', 'db'),
        makeEdge('client', 'db'),
        makeEdge('client', 'lb'),
      ],
      baseProfile,
      'normal'
    );

    const ids = miswiredRes.consequences.map((c) => c.id);
    expect(ids).toContain('misplaced-rate-limiter-behind-app');
    expect(ids).toContain('misplaced-client-direct-to-db');
    expect(ids).toContain('misplaced-lb-dead-end');

    const cleanRes = runSimulation(
      [
        makeNode('client', 'client'),
        makeNode('rl', 'rate-limiter'),
        makeNode('lb', 'load-balancer'),
        makeNode('app', 'app-server'),
        makeNode('db', 'sql-db'),
      ],
      [
        makeEdge('client', 'rl'),
        makeEdge('rl', 'lb'),
        makeEdge('lb', 'app'),
        makeEdge('app', 'db'),
      ],
      baseProfile,
      'normal'
    );
    const cleanIds = cleanRes.consequences.map((c) => c.id);
    expect(cleanIds).not.toContain('misplaced-rate-limiter-behind-app');
    expect(cleanIds).not.toContain('misplaced-client-direct-to-db');
    expect(cleanIds).not.toContain('misplaced-lb-dead-end');
  });

  it('distributes traffic across separate App Server nodes by Load Balancer algorithm and populates visuals', () => {
    const nodes = [
      makeNode('client', 'client'),
      makeNode('lb', 'load-balancer', { lbAlgorithm: 'round-robin' }),
      makeNode('app1', 'app-server', { instances: 1, tier: 'small' }),
      makeNode('app2', 'app-server', { instances: 1, tier: 'large' }),
      makeNode('db', 'sql-db', { tier: 'large' }),
    ];
    const edges = [
      makeEdge('client', 'lb'),
      makeEdge('lb', 'app1'),
      makeEdge('lb', 'app2'),
      makeEdge('app1', 'db'),
      makeEdge('app2', 'db'),
    ];

    const rrRes = runSimulation(nodes, edges, { ...baseProfile, baseRps: 1000 }, 'normal');
    // Round-robin splits 50/50 regardless of server size
    expect(rrRes.nodeMetrics.app1.incomingRps).toBeCloseTo(rrRes.nodeMetrics.app2.incomingRps, 0);
    expect(rrRes.nodeMetrics.app1.utilization).toBeGreaterThan(rrRes.nodeMetrics.app2.utilization);
    expect(rrRes.nodeMetrics.lb.actionBadge).toContain('RR');

    const lcNodes = nodes.map((n) =>
      n.id === 'lb' ? { ...n, data: { ...n.data, config: { lbAlgorithm: 'least-conn' as const } } } : n
    );
    const lcRes = runSimulation(lcNodes, edges, { ...baseProfile, baseRps: 1000 }, 'normal');
    // Least-conn balances utilization by sending more to the larger server
    expect(lcRes.nodeMetrics.app2.incomingRps).toBeGreaterThan(lcRes.nodeMetrics.app1.incomingRps);
    expect(Math.abs(lcRes.nodeMetrics.app1.utilization - lcRes.nodeMetrics.app2.utilization)).toBeLessThan(0.05);

    const ipNodes = nodes.map((n) =>
      n.id === 'lb' ? { ...n, data: { ...n.data, config: { lbAlgorithm: 'ip-hash' as const } } } : n
    );
    const ipRes = runSimulation(ipNodes, edges, { ...baseProfile, baseRps: 1000 }, 'normal');
    // IP-hash concentrates ~58% on the first node
    expect(ipRes.nodeMetrics.app1.incomingRps).toBeGreaterThan(ipRes.nodeMetrics.app2.incomingRps);
  });
});
