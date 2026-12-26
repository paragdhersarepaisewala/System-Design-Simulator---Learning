import { COMPONENT_CATALOG } from '../data/components';
import type {
  ArchEdge,
  ArchNode,
  ArchitectureGrade,
  ComponentType,
  ConsistencyLevel,
  DataLossRisk,
  EdgeMetric,
  NodeMetric,
  ScenarioId,
  SimulationResult,
  SimulationTimelineEvent,
  SlaCheck,
  TrafficProfile,
} from '../types/system';
import { analyzeConsequencesAndCounterfactuals } from './consequences';
import { SCENARIOS } from './scenarios';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function computeNodeMonthlyCost(node: ArchNode): number {
  const def = COMPONENT_CATALOG[node.data.componentType];
  if (!def) return 0;

  const cfg = node.data.config ?? {};
  const instances = Math.max(1, cfg.instances ?? 1);
  const tierMult =
    cfg.tier === 'large' ? 2.2 : cfg.tier === 'small' ? 0.65 : 1.0;

  let cost = def.baseMonthlyCost * tierMult;

  if (
    node.data.componentType === 'app-server' ||
    node.data.componentType === 'ws-gateway' ||
    node.data.componentType === 'worker-pool' ||
    node.data.componentType === 'microservice' ||
    node.data.componentType === 'redis-cache' ||
    node.data.componentType === 'read-replica' ||
    node.data.componentType === 'nosql-db' ||
    node.data.componentType === 'search-index'
  ) {
    cost *= instances;
  }

  if (node.data.componentType === 'sharded-db') {
    const shards = Math.max(2, cfg.shardCount ?? 4);
    cost *= shards / 4;
  }

  if (
    node.data.componentType === 'multi-region' &&
    cfg.multiRegionMode === 'active-active'
  ) {
    cost *= 1.4;
  }

  return round2(cost);
}

function computeNodeBaseCapacity(
  node: ArchNode,
  rpsMultiplier: number
): { capacity: number; autoScaleColdStartMs: number } {
  const def = COMPONENT_CATALOG[node.data.componentType];
  if (!def) return { capacity: 1000, autoScaleColdStartMs: 0 };

  const cfg = node.data.config ?? {};
  const instances = Math.max(1, cfg.instances ?? 1);
  const tierMult =
    cfg.tier === 'large' ? 2.0 : cfg.tier === 'small' ? 0.7 : 1.0;

  let capacity = def.baseCapacityRps * tierMult;
  let autoScaleColdStartMs = 0;

  if (
    node.data.componentType === 'app-server' ||
    node.data.componentType === 'ws-gateway' ||
    node.data.componentType === 'worker-pool' ||
    node.data.componentType === 'microservice' ||
    node.data.componentType === 'redis-cache' ||
    node.data.componentType === 'read-replica' ||
    node.data.componentType === 'nosql-db' ||
    node.data.componentType === 'search-index'
  ) {
    capacity *= instances;
  }

  if (node.data.componentType === 'sharded-db') {
    const shards = Math.max(2, cfg.shardCount ?? 4);
    capacity *= shards;
  }

  if (node.data.componentType === 'event-stream') {
    const partitions = Math.max(1, cfg.partitions ?? 8);
    capacity = def.baseCapacityRps * (partitions / 8);
  }

  if (cfg.autoScale && rpsMultiplier > 1.5) {
    capacity *= 2.4;
    autoScaleColdStartMs = 12;
  }

  return { capacity: Math.max(1, Math.round(capacity)), autoScaleColdStartMs };
}

function mm1LatencyMs(baseMs: number, utilization: number): number {
  if (utilization <= 0.01) return round2(baseMs);
  if (utilization < 0.92) {
    return round2(baseMs * (1 / (1 - utilization)));
  }
  const overload = utilization - 0.92;
  return round2(baseMs * (12.5 + overload * 45));
}

function hasPathToTargetType(
  startIds: string[],
  adj: Map<string, string[]>,
  nodesById: Map<string, ArchNode>,
  targetTypes: Set<ComponentType>
): boolean {
  const visited = new Set<string>();
  const queue = [...startIds];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const node = nodesById.get(curr);
    if (node && targetTypes.has(node.data.componentType)) {
      return true;
    }
    for (const next of adj.get(curr) ?? []) {
      if (!visited.has(next)) queue.push(next);
    }
  }
  return false;
}

export function simulateCore(
  nodes: ArchNode[],
  edges: ArchEdge[],
  profile: TrafficProfile,
  scenarioId: ScenarioId
): Omit<SimulationResult, 'consequences' | 'counterfactuals'> {
  const scenario = SCENARIOS[scenarioId];
  const timeline: SimulationTimelineEvent[] = [];
  const nodeMetrics: Record<string, NodeMetric> = {};
  const edgeMetrics: Record<string, EdgeMetric> = {};

  const nodesById = new Map<string, ArchNode>();
  for (const n of nodes) {
    nodesById.set(n.id, n);
  }

  const adj = new Map<string, string[]>();
  const edgeByPair = new Map<string, ArchEdge[]>();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push(e.target);
    const key = `${e.source}->${e.target}`;
    if (!edgeByPair.has(key)) edgeByPair.set(key, []);
    edgeByPair.get(key)!.push(e);
  }

  const totalIncomingRps = Math.max(
    1,
    Math.round(profile.baseRps * scenario.rpsMultiplier)
  );

  let totalCost = 0;
  let totalComplexity = 0;
  for (const n of nodes) {
    const def = COMPONENT_CATALOG[n.data.componentType];
    totalCost += computeNodeMonthlyCost(n);
    totalComplexity += def ? def.complexityScore : 0;
  }
  totalCost = round2(totalCost);

  // Initialize bypassed defaults for all nodes & edges
  for (const n of nodes) {
    const { capacity } = computeNodeBaseCapacity(n, scenario.rpsMultiplier);
    nodeMetrics[n.id] = {
      nodeId: n.id,
      incomingRps: 0,
      handledRps: 0,
      droppedRps: 0,
      effectiveCapacityRps: capacity,
      utilization: 0,
      latencyMs: COMPONENT_CATALOG[n.data.componentType]?.baseLatencyMs ?? 0,
      errorRate: 0,
      status: 'bypassed',
      monthlyCost: computeNodeMonthlyCost(n),
      notes: [],
    };
  }
  for (const e of edges) {
    edgeMetrics[e.id] = {
      edgeId: e.id,
      rps: 0,
      status: e.data?.protocol === 'async' ? 'async' : 'healthy',
    };
  }

  const clientNodes = nodes.filter((n) => n.data.componentType === 'client');
  if (clientNodes.length === 0) {
    timeline.push({
      tMs: 0,
      level: 'error',
      message: 'No Client entry node found. Add a Client node to originate traffic.',
    });
    return buildFailedResult(
      scenarioId,
      totalIncomingRps,
      totalCost,
      totalComplexity,
      profile,
      nodeMetrics,
      edgeMetrics,
      timeline,
      'No Client entry point in topology'
    );
  }

  // BFS from client nodes to find reachable nodes
  const reachableIds = new Set<string>();
  const bfsQueue: string[] = clientNodes.map((n) => n.id);
  while (bfsQueue.length > 0) {
    const id = bfsQueue.shift()!;
    if (reachableIds.has(id)) continue;
    reachableIds.add(id);
    for (const next of adj.get(id) ?? []) {
      if (!reachableIds.has(next)) bfsQueue.push(next);
    }
  }

  for (const n of nodes) {
    if (!reachableIds.has(n.id)) {
      nodeMetrics[n.id].notes.push('Unreachable from Client traffic');
    }
  }

  const reachableNodes = nodes.filter((n) => reachableIds.has(n.id));
  const byType = (t: ComponentType): ArchNode[] =>
    reachableNodes.filter((n) => n.data.componentType === t);

  const computeNodes = [
    ...byType('app-server'),
    ...byType('ws-gateway'),
    ...byType('microservice'),
  ];
  const storageNodes = [
    ...byType('sql-db'),
    ...byType('read-replica'),
    ...byType('sharded-db'),
    ...byType('nosql-db'),
    ...byType('object-storage'),
    ...byType('search-index'),
  ];

  if (computeNodes.length === 0 && storageNodes.length === 0) {
    timeline.push({
      tMs: 10,
      level: 'error',
      message:
        'Client traffic cannot reach any Compute or Storage layer. Connect your nodes.',
    });
    return buildFailedResult(
      scenarioId,
      totalIncomingRps,
      totalCost,
      totalComplexity,
      profile,
      nodeMetrics,
      edgeMetrics,
      timeline,
      'No connected compute or storage layer'
    );
  }

  timeline.push({
    tMs: 0,
    level: 'info',
    message: `Simulation started: ${scenario.name} (${totalIncomingRps.toLocaleString()} RPS incoming)`,
  });

  // 1. Traffic breakdown
  const botRps = totalIncomingRps * scenario.botTrafficRatio;
  const legitRps = totalIncomingRps - botRps;
  const staticRps = legitRps * profile.staticRatio;
  const dynamicRps = legitRps - staticRps;
  const readRps = dynamicRps * profile.readRatio;
  const writeRps = dynamicRps * (1 - profile.readRatio);

  // Mark client metrics
  const rpsPerClient = totalIncomingRps / clientNodes.length;
  for (const c of clientNodes) {
    nodeMetrics[c.id].incomingRps = round2(rpsPerClient);
    nodeMetrics[c.id].handledRps = round2(rpsPerClient);
    nodeMetrics[c.id].status = 'healthy';
  }

  let extraLatencyMs = 0;
  let penaltyErrorRate = 0;
  let dataLossRisk: DataLossRisk = 'none';
  let consistencyLevel: ConsistencyLevel = profile.strictAcidRequired
    ? 'strong'
    : 'read-your-writes';

  // 2. DNS & Multi-Region / Region Outage check
  const dnsNodes = byType('dns');
  const multiRegionNodes = byType('multi-region');
  const hasMultiRegion = multiRegionNodes.length > 0;

  for (const d of dnsNodes) {
    const m = nodeMetrics[d.id];
    m.incomingRps = round2(totalIncomingRps / dnsNodes.length);
    m.handledRps = m.incomingRps;
    m.utilization = round4(m.incomingRps / m.effectiveCapacityRps);
    m.latencyMs = mm1LatencyMs(
      COMPONENT_CATALOG.dns.baseLatencyMs,
      m.utilization
    );
    m.status = 'healthy';
    extraLatencyMs += m.latencyMs;
  }

  if (hasMultiRegion) {
    for (const mr of multiRegionNodes) {
      const m = nodeMetrics[mr.id];
      m.incomingRps = round2(legitRps / multiRegionNodes.length);
      m.handledRps = m.incomingRps;
      m.utilization = round4(m.incomingRps / m.effectiveCapacityRps);
      m.latencyMs =
        mr.data.config.multiRegionMode === 'active-active' ? 12 : 20;
      m.status = 'healthy';
    }
  }

  if (scenario.regionOutage) {
    if (hasMultiRegion) {
      const isAA = multiRegionNodes.some(
        (m) => m.data.config.multiRegionMode === 'active-active'
      );
      if (isAA) {
        extraLatencyMs += 15;
        penaltyErrorRate += 0.004;
        timeline.push({
          tMs: 40,
          level: 'success',
          message:
            'Region outage detected: Multi-Region Active-Active seamlessly absorbed traffic.',
        });
      } else {
        extraLatencyMs += 45;
        penaltyErrorRate += 0.025;
        timeline.push({
          tMs: 40,
          level: 'warn',
          message:
            'Region outage detected: Active-Passive failover completed with brief blip.',
        });
      }
    } else {
      penaltyErrorRate += 0.85;
      extraLatencyMs += 250;
      timeline.push({
        tMs: 40,
        level: 'error',
        message:
          'CRITICAL: Single-region outage! No Multi-Region topology to fail over.',
      });
      for (const n of reachableNodes) {
        if (n.data.componentType !== 'client') {
          nodeMetrics[n.id].status = 'chaos-hit';
          nodeMetrics[n.id].notes.push('Region offline');
        }
      }
    }
  }

  // 3. Rate Limiting & Bot DDoS Mitigation
  const rateLimiters = byType('rate-limiter');
  const apiGateways = byType('api-gateway');
  let remainingBotRps = botRps;
  let throttledLegitRps = 0;

  for (const rl of rateLimiters) {
    const m = nodeMetrics[rl.id];
    const incoming = (legitRps + remainingBotRps) / rateLimiters.length;
    const capLimit = rl.data.config.rateLimitRps ?? 10000;
    const blockEff = rl.data.config.rateLimitAlgo === 'fixed-window' ? 0.82 : 0.92;
    const botsBlocked = (remainingBotRps / rateLimiters.length) * blockEff;
    remainingBotRps = Math.max(0, remainingBotRps - botsBlocked * rateLimiters.length);

    const legitShare = legitRps / rateLimiters.length;
    const legitDropped = Math.max(0, legitShare - capLimit);
    throttledLegitRps += legitDropped;

    m.incomingRps = round2(incoming);
    m.handledRps = round2(Math.max(0, legitShare - legitDropped));
    m.droppedRps = round2(botsBlocked + legitDropped);
    m.utilization = round4(incoming / m.effectiveCapacityRps);
    m.latencyMs = mm1LatencyMs(
      COMPONENT_CATALOG['rate-limiter'].baseLatencyMs,
      m.utilization
    );
    m.errorRate = legitShare > 0 ? round4(legitDropped / legitShare) : 0;
    m.status = legitDropped > 0 ? 'saturated' : 'healthy';
    m.visuals = { blockedRps: round2(botsBlocked) };
    if (botsBlocked > 0) {
      m.notes.push(`Blocked ${Math.round(botsBlocked)} bot RPS`);
      m.actionBadge = `Blocked ${Math.round(botsBlocked).toLocaleString()}/s`;
      m.actionTone = legitDropped > 0 ? 'amber' : 'emerald';
    } else if (legitDropped > 0) {
      m.actionBadge = `Throttled ${Math.round(legitDropped).toLocaleString()}/s`;
      m.actionTone = 'crimson';
    } else {
      m.actionBadge = 'All legit traffic passed';
      m.actionTone = 'emerald';
    }
    if (legitDropped > 0) {
      m.notes.push(`Throttled ${Math.round(legitDropped)} legit RPS (rateLimitRps=${capLimit})`);
    }
    extraLatencyMs += m.latencyMs;
  }

  for (const gw of apiGateways) {
    const m = nodeMetrics[gw.id];
    const incoming = (legitRps + remainingBotRps) / apiGateways.length;
    const gwLimit = gw.data.config.rateLimitRps ?? 15000;
    const botsBlocked = (remainingBotRps / apiGateways.length) * 0.72;
    remainingBotRps = Math.max(0, remainingBotRps - botsBlocked * apiGateways.length);

    const legitShare = (legitRps - throttledLegitRps) / apiGateways.length;
    const legitDropped = Math.max(0, legitShare - gwLimit);
    throttledLegitRps += legitDropped;

    m.incomingRps = round2(incoming);
    m.handledRps = round2(Math.max(0, legitShare - legitDropped));
    m.droppedRps = round2(botsBlocked + legitDropped);
    m.utilization = round4(incoming / m.effectiveCapacityRps);
    m.latencyMs = mm1LatencyMs(
      COMPONENT_CATALOG['api-gateway'].baseLatencyMs,
      m.utilization
    );
    m.errorRate = legitShare > 0 ? round4(legitDropped / legitShare) : 0;
    m.status = m.utilization > 0.95 || legitDropped > 0 ? 'saturated' : 'healthy';
    extraLatencyMs += m.latencyMs;
  }

  if (botRps > 0) {
    if (rateLimiters.length > 0 || apiGateways.length > 0) {
      timeline.push({
        tMs: 25,
        level: remainingBotRps < botRps * 0.2 ? 'success' : 'warn',
        message: `Bot DDoS mitigation: blocked ${Math.round(
          botRps - remainingBotRps
        ).toLocaleString()} / ${Math.round(botRps).toLocaleString()} malicious RPS.`,
      });
    } else {
      timeline.push({
        tMs: 25,
        level: 'error',
        message: `Unmitigated Bot DDoS! ${Math.round(
          botRps
        ).toLocaleString()} bot RPS flooding origin compute & DB.`,
      });
    }
  }

  // 4. CDN Static Offload
  const cdnNodes = byType('cdn');
  let staticMissRps = staticRps;
  if (cdnNodes.length > 0 && staticRps > 0) {
    const cdn = cdnNodes[0];
    const ttl = cdn.data.config.cdnTtlSec ?? 3600;
    const offloadRatio = ttl >= 300 ? 0.92 : ttl >= 60 ? 0.82 : 0.65;
    const offloaded = staticRps * offloadRatio;
    staticMissRps = staticRps - offloaded;

    for (const c of cdnNodes) {
      const m = nodeMetrics[c.id];
      const share = staticRps / cdnNodes.length;
      m.incomingRps = round2(share);
      m.handledRps = round2(share);
      m.utilization = round4(share / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(COMPONENT_CATALOG.cdn.baseLatencyMs, m.utilization);
      m.status = 'healthy';
      m.notes.push(`Offloaded ${Math.round(offloadRatio * 100)}% of static traffic`);
      m.visuals = { hitRatePct: Math.round(offloadRatio * 100) };
      m.actionBadge = `${Math.round(offloadRatio * 100)}% Edge Hit`;
      m.actionTone = 'emerald';
    }
    timeline.push({
      tMs: 30,
      level: 'info',
      message: `CDN offloaded ${Math.round(offloaded).toLocaleString()} static RPS (${Math.round(
        offloadRatio * 100
      )}% hit rate).`,
    });
  }

  // 5. Load Balancer
  const lbNodes = byType('load-balancer');
  const originIncomingRps =
    Math.max(0, dynamicRps - throttledLegitRps) + staticMissRps + remainingBotRps;

  const primaryLbAlgo = lbNodes[0]?.data.config.lbAlgorithm ?? 'round-robin';
  let lbSkewPenalty = 1.0;

  // 6. Compute Tier (App Server, WS Gateway, Microservice + Circuit Breaker)
  const primaryCompute = [
    ...byType('app-server'),
    ...byType('ws-gateway'),
  ];
  const microservices = byType('microservice');
  const circuitBreakers = byType('circuit-breaker');
  const hasCircuitBreaker = circuitBreakers.length > 0;

  let computeCapacityTotal = 0;
  let computeLatencySum = 0;
  let computeColdStart = 0;

  const activeCompute =
    primaryCompute.length > 0 ? primaryCompute : microservices;

  for (const lb of lbNodes) {
    const m = nodeMetrics[lb.id];
    const share = originIncomingRps / lbNodes.length;
    m.incomingRps = round2(share);
    m.utilization = round4(share / m.effectiveCapacityRps);
    const baseLbMs = lb.data.config.lbLayer === 'l4' ? 2 : 4;
    m.latencyMs = mm1LatencyMs(baseLbMs, m.utilization);
    const dropped = Math.max(0, share - m.effectiveCapacityRps);
    m.droppedRps = round2(dropped);
    m.handledRps = round2(share - dropped);
    m.errorRate = share > 0 ? round4(dropped / share) : 0;
    m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
    extraLatencyMs += m.latencyMs;
    const algo = lb.data.config.lbAlgorithm ?? 'round-robin';
    const algoLabel =
      algo === 'least-conn' ? 'LC' : algo === 'ip-hash' ? 'IP-Hash' : 'RR';
    m.visuals = {
      lbAlgorithm: algo,
      lbTargetCount: activeCompute.length,
    };
    m.actionBadge =
      activeCompute.length > 1
        ? `${algoLabel} → ${activeCompute.length} servers`
        : `${algoLabel} → 1 server`;
    m.actionTone = algo === 'ip-hash' && scenario.hotKeySkew > 0.2 ? 'amber' : 'cyan';

    if (algo === 'ip-hash' && scenario.hotKeySkew > 0.2) {
      lbSkewPenalty = 0.75;
      m.notes.push('IP-hash causing uneven backend distribution');
    }
  }

  for (const comp of activeCompute) {
    const { capacity, autoScaleColdStartMs } = computeNodeBaseCapacity(
      comp,
      scenario.rpsMultiplier
    );
    const effectiveCap = Math.max(1, Math.round(capacity * lbSkewPenalty));
    nodeMetrics[comp.id].effectiveCapacityRps = effectiveCap;
    computeCapacityTotal += effectiveCap;
    computeColdStart = Math.max(computeColdStart, autoScaleColdStartMs);
  }

  // Compute per-node share according to Load Balancer algorithm across separate compute nodes
  const computeShares: number[] = activeCompute.map((comp, idx) => {
    if (activeCompute.length <= 1) return 1;
    if (lbNodes.length > 0 && primaryLbAlgo === 'round-robin') {
      return 1 / activeCompute.length;
    }
    if (lbNodes.length > 0 && primaryLbAlgo === 'ip-hash') {
      // Sticky IP-hash concentrates ~58% on node #0 when >=2 servers exist
      if (idx === 0) return 0.58;
      return 0.42 / (activeCompute.length - 1);
    }
    // least-conn (or proportional fallback) distributes by capacity
    return nodeMetrics[comp.id].effectiveCapacityRps / Math.max(1, computeCapacityTotal);
  });

  let computeDropped = 0;
  for (let i = 0; i < activeCompute.length; i++) {
    const comp = activeCompute[i];
    const m = nodeMetrics[comp.id];
    const shareRatio = computeShares[i] ?? 1 / Math.max(1, activeCompute.length);
    const inc = originIncomingRps * shareRatio;
    m.incomingRps = round2(inc);
    m.utilization = round4(inc / m.effectiveCapacityRps);
    const baseMs = COMPONENT_CATALOG[comp.data.componentType].baseLatencyMs;
    m.latencyMs = round2(mm1LatencyMs(baseMs, m.utilization) + computeColdStart);
    const dropped = Math.max(0, inc - m.effectiveCapacityRps);
    m.droppedRps = round2(dropped);
    m.handledRps = round2(inc - dropped);
    m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
    if (m.status !== 'chaos-hit') {
      m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
    }
    const instCount = Math.min(6, Math.max(1, comp.data.config.instances ?? 1));
    const podLoads = Array.from({ length: instCount }, (_, pIdx) => {
      const jitter = instCount > 1 && primaryLbAlgo === 'ip-hash' && pIdx === 0 ? 1.25 : 1;
      return round4(clamp(m.utilization * jitter, 0, 1.5));
    });
    m.visuals = { ...(m.visuals ?? {}), podLoads };
    if (dropped > 0) {
      m.actionBadge = `OVERLOADED · -${Math.round(dropped).toLocaleString()}/s`;
      m.actionTone = 'crimson';
    } else if (m.utilization > 0.8) {
      m.actionBadge = `Busy (${Math.round(m.utilization * 100)}%)`;
      m.actionTone = 'amber';
    } else {
      m.actionBadge = `${Math.round(shareRatio * 100)}% share · ${Math.round(m.latencyMs)}ms`;
      m.actionTone = 'emerald';
    }
    computeDropped += dropped;
    computeLatencySum += m.latencyMs * shareRatio;
  }

  // Downstream microservice & hang simulation
  if (microservices.length > 0 && primaryCompute.length > 0) {
    const msIncoming = Math.max(0, originIncomingRps - computeDropped) * 0.6;
    for (const ms of microservices) {
      const m = nodeMetrics[ms.id];
      const inc = msIncoming / microservices.length;
      m.incomingRps = round2(inc);
      m.utilization = round4(inc / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG.microservice.baseLatencyMs,
        m.utilization
      );
      const dropped = Math.max(0, inc - m.effectiveCapacityRps);
      m.droppedRps = round2(dropped);
      m.handledRps = round2(inc - dropped);
      m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
      if (m.status !== 'chaos-hit') {
        m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
      }
    }
  }

  if (scenario.downstreamHangMs > 0) {
    if (hasCircuitBreaker) {
      const cb = circuitBreakers[0];
      const fallback = cb.data.config.fallbackMode ?? 'cached-fallback';
      const cbMetric = nodeMetrics[cb.id];
      cbMetric.incomingRps = round2(originIncomingRps * 0.5);
      cbMetric.handledRps = cbMetric.incomingRps;
      cbMetric.status = 'healthy';
      cbMetric.notes.push(`Circuit OPEN: ${fallback} active`);
      cbMetric.visuals = { breakerTripped: true };
      cbMetric.actionBadge = `TRIPPED · ${fallback}`;
      cbMetric.actionTone = 'amber';

      if (fallback === 'fail-fast') {
        extraLatencyMs += 4;
        penaltyErrorRate += 0.14;
      } else {
        extraLatencyMs += 10;
        penaltyErrorRate += 0.02;
      }
      for (const ms of microservices) {
        nodeMetrics[ms.id].status = 'chaos-hit';
        nodeMetrics[ms.id].notes.push('Isolated by Circuit Breaker');
      }
      timeline.push({
        tMs: 80,
        level: 'success',
        nodeId: cb.id,
        message: `Downstream hang (${scenario.downstreamHangMs}ms) tripped Circuit Breaker; serving ${fallback}.`,
      });
    } else {
      // Cascading thread exhaustion!
      const cascadePenaltyMs = Math.min(2500, scenario.downstreamHangMs * 0.45);
      extraLatencyMs += cascadePenaltyMs;
      penaltyErrorRate += 0.55;
      for (const comp of computeNodes) {
        nodeMetrics[comp.id].status = 'chaos-hit';
        nodeMetrics[comp.id].latencyMs = round2(
          nodeMetrics[comp.id].latencyMs + cascadePenaltyMs
        );
        nodeMetrics[comp.id].notes.push('Thread pool exhausted by downstream hang');
      }
      timeline.push({
        tMs: 80,
        level: 'error',
        message: `CASCADING FAILURE: Downstream hang (${scenario.downstreamHangMs}ms) exhausted compute threads (no Circuit Breaker).`,
      });
    }
  }

  // 7. Cache Layer (Redis & Local Cache)
  const redisNodes = byType('redis-cache');
  const localCacheNodes = byType('local-cache');
  const totalReadRps =
    readRps + remainingBotRps * profile.readRatio;

  let redisHitRate = 0;
  let localHitRate = 0;

  if (redisNodes.length > 0) {
    const redis = redisNodes[0];
    const cfg = redis.data.config;
    const instances = Math.max(1, cfg.instances ?? 1);
    const baseHit = cfg.evictionPolicy === 'lfu' ? 0.88 : 0.85;

    if (scenario.killCacheNode) {
      if (instances <= 1) {
        redisHitRate = 0;
        nodeMetrics[redis.id].status = 'chaos-hit';
        nodeMetrics[redis.id].effectiveCapacityRps = 0;
        nodeMetrics[redis.id].notes.push('Single Redis node crashed (100% miss)');
        timeline.push({
          tMs: 60,
          level: 'error',
          nodeId: redis.id,
          message: 'Single-node Redis crashed! All reads falling through to database.',
        });
      } else {
        redisHitRate = baseHit * 0.82;
        const survivingRatio = (instances - 1) / instances;
        nodeMetrics[redis.id].effectiveCapacityRps = Math.round(
          nodeMetrics[redis.id].effectiveCapacityRps * survivingRatio
        );
        nodeMetrics[redis.id].status = 'saturated';
        nodeMetrics[redis.id].notes.push(
          `1 of ${instances} Redis nodes lost; cluster degraded`
        );
        timeline.push({
          tMs: 60,
          level: 'warn',
          nodeId: redis.id,
          message: `Redis node crash: ${instances - 1}/${instances} nodes surviving.`,
        });
      }
      if (cfg.cacheStrategy === 'write-back') {
        dataLossRisk = 'high';
        timeline.push({
          tMs: 65,
          level: 'error',
          nodeId: redis.id,
          message: 'DATA LOSS: Unflushed write-back cache entries lost on crash!',
        });
      }
    } else if (scenario.cacheInvalidationBurst) {
      if (cfg.stampedeProtection) {
        redisHitRate = 0.78;
        nodeMetrics[redis.id].notes.push('Stampede protection coalesced misses');
        timeline.push({
          tMs: 55,
          level: 'success',
          nodeId: redis.id,
          message: 'Cache stampede mitigated by single-flight stampede protection.',
        });
      } else {
        redisHitRate = 0.15;
        nodeMetrics[redis.id].status = 'saturated';
        nodeMetrics[redis.id].notes.push('Cache stampede! Hit rate collapsed to 15%');
        timeline.push({
          tMs: 55,
          level: 'error',
          nodeId: redis.id,
          message:
            'CACHE STAMPEDE: Missing stampede protection caused 85% of reads to slam DB!',
        });
      }
    } else {
      redisHitRate = baseHit;
    }

    if (cfg.cacheStrategy === 'write-back' && dataLossRisk === 'none') {
      dataLossRisk = instances <= 1 ? 'medium' : 'low';
    }
    if (cfg.cacheStrategy === 'write-through') {
      extraLatencyMs += 2;
    }

    for (const r of redisNodes) {
      const m = nodeMetrics[r.id];
      const share = totalReadRps / redisNodes.length;
      m.incomingRps = round2(share);
      m.utilization = round4(share / Math.max(1, m.effectiveCapacityRps));
      m.latencyMs =
        m.effectiveCapacityRps === 0
          ? 0
          : mm1LatencyMs(COMPONENT_CATALOG['redis-cache'].baseLatencyMs, m.utilization);
      m.handledRps = round2(share * redisHitRate);
      if (m.status === 'bypassed') {
        m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
      }
      const hitPct = Math.round(redisHitRate * 100);
      m.visuals = { hitRatePct: hitPct };
      if (m.status === 'chaos-hit') {
        m.actionBadge =
          cfg.cacheStrategy === 'write-back'
            ? 'CRASHED · DATA LOST!'
            : 'CRASHED · 100% MISS';
        m.actionTone = 'crimson';
      } else if (scenario.cacheInvalidationBurst && !cfg.stampedeProtection) {
        m.actionBadge = `STAMPEDE · ${hitPct}% Hit`;
        m.actionTone = 'crimson';
      } else {
        m.actionBadge = `${hitPct}% Cache Hit`;
        m.actionTone = 'emerald';
      }
    }
  }

  if (localCacheNodes.length > 0) {
    localHitRate = scenario.cacheInvalidationBurst ? 0.25 : 0.68;
    for (const lc of localCacheNodes) {
      const m = nodeMetrics[lc.id];
      const share = totalReadRps / localCacheNodes.length;
      m.incomingRps = round2(share);
      m.handledRps = round2(share * localHitRate);
      m.utilization = round4(share / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG['local-cache'].baseLatencyMs,
        m.utilization
      );
      m.status = 'healthy';
    }
  }

  const combinedHitRate = Math.min(
    0.94,
    1 - (1 - redisHitRate) * (1 - localHitRate)
  );
  const dbReadRps = totalReadRps * (1 - combinedHitRate);

  // 8. Async Buffering (Message Queue / Event Stream + Worker Pool)
  const queueNodes = [...byType('message-queue'), ...byType('event-stream')];
  const workerNodes = byType('worker-pool');
  const rawWriteRps = writeRps + remainingBotRps * (1 - profile.readRatio);
  let dbWriteRps = rawWriteRps;

  if (queueNodes.length > 0) {
    const smoothFactor = scenario.rpsMultiplier > 1.5 ? 0.35 : 0.75;
    const workerCap = workerNodes.reduce(
      (sum, w) => sum + nodeMetrics[w.id].effectiveCapacityRps,
      0
    );

    for (const q of queueNodes) {
      const m = nodeMetrics[q.id];
      const share = rawWriteRps / queueNodes.length;
      m.incomingRps = round2(share);
      m.utilization = round4(share / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG[q.data.componentType].baseLatencyMs,
        m.utilization
      );
      m.handledRps = round2(Math.min(share, m.effectiveCapacityRps));
      m.status = workerNodes.length === 0 ? 'saturated' : 'healthy';
      const fillPct = Math.min(100, Math.round(m.utilization * 100));
      m.visuals = { queueFillPct: fillPct };
      m.actionBadge =
        workerNodes.length === 0
          ? 'No Workers Draining!'
          : `Buffered (${fillPct}% full)`;
      m.actionTone = workerNodes.length === 0 ? 'crimson' : 'violet';
      if (workerNodes.length === 0) {
        m.notes.push('No Worker Pool connected to drain queue');
      }
      if (q.data.config.dlqEnabled === false && dataLossRisk === 'none') {
        dataLossRisk = 'low';
      }
    }

    for (const w of workerNodes) {
      const m = nodeMetrics[w.id];
      const share = (rawWriteRps * smoothFactor) / workerNodes.length;
      m.incomingRps = round2(share);
      m.utilization = round4(share / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG['worker-pool'].baseLatencyMs,
        m.utilization
      );
      m.handledRps = round2(Math.min(share, m.effectiveCapacityRps));
      m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
    }

    if (workerCap > 0) {
      dbWriteRps = Math.min(rawWriteRps * smoothFactor, workerCap);
      if (scenario.rpsMultiplier > 1.5) {
        timeline.push({
          tMs: 70,
          level: 'info',
          message: `Async queue smoothed write burst from ${Math.round(
            rawWriteRps
          ).toLocaleString()} to ${Math.round(dbWriteRps).toLocaleString()} DB write RPS.`,
        });
      }
    }
    if (!profile.strictAcidRequired && consistencyLevel === 'strong') {
      consistencyLevel = 'eventual';
    }
  }

  // 9. Storage Tier
  const sqlNodes = byType('sql-db');
  const replicaNodes = byType('read-replica');
  const shardedNodes = byType('sharded-db');
  const nosqlNodes = byType('nosql-db');
  const objectNodes = byType('object-storage');
  const searchNodes = byType('search-index');

  let storageDroppedRps = 0;
  let storageLatencyWeighted = 0;
  let storageTotalLoad = 0;

  // Object storage handles static misses if present
  if (objectNodes.length > 0 && staticMissRps > 0) {
    for (const obj of objectNodes) {
      const m = nodeMetrics[obj.id];
      m.incomingRps = round2(staticMissRps / objectNodes.length);
      m.handledRps = m.incomingRps;
      m.utilization = round4(m.incomingRps / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG['object-storage'].baseLatencyMs,
        m.utilization
      );
      m.status = 'healthy';
    }
  }

  // Search index handles a fraction of read queries if present
  let remainingDbReadRps = dbReadRps;
  if (searchNodes.length > 0) {
    const searchShare = dbReadRps * 0.25;
    remainingDbReadRps -= searchShare;
    for (const s of searchNodes) {
      const m = nodeMetrics[s.id];
      const inc = searchShare / searchNodes.length;
      m.incomingRps = round2(inc);
      m.utilization = round4(inc / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG['search-index'].baseLatencyMs,
        m.utilization
      );
      const dropped = Math.max(0, inc - m.effectiveCapacityRps);
      m.droppedRps = round2(dropped);
      m.handledRps = round2(inc - dropped);
      m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
      storageDroppedRps += dropped;
    }
  }

  const primaryDbStores = [...sqlNodes, ...shardedNodes, ...nosqlNodes];
  const hasReplicas = replicaNodes.length > 0;

  // Distribute reads to replicas if present
  let primaryReadRps = remainingDbReadRps;
  if (hasReplicas && sqlNodes.length > 0) {
    const replicaReadShare = remainingDbReadRps * 0.85;
    primaryReadRps = remainingDbReadRps - replicaReadShare;
    const totalReplicaCap = replicaNodes.reduce(
      (s, r) => s + nodeMetrics[r.id].effectiveCapacityRps,
      0
    );
    for (const rep of replicaNodes) {
      const m = nodeMetrics[rep.id];
      const inc =
        replicaReadShare * (m.effectiveCapacityRps / Math.max(1, totalReplicaCap));
      m.incomingRps = round2(inc);
      m.utilization = round4(inc / m.effectiveCapacityRps);
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG['read-replica'].baseLatencyMs,
        m.utilization
      );
      const dropped = Math.max(0, inc - m.effectiveCapacityRps);
      m.droppedRps = round2(dropped);
      m.handledRps = round2(inc - dropped);
      m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
      m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
      storageDroppedRps += dropped;
      storageLatencyWeighted += m.latencyMs * inc;
      storageTotalLoad += inc;

      if (rep.data.config.replicationMode === 'async' && consistencyLevel === 'strong') {
        consistencyLevel = 'eventual';
      }
    }
  }

  if (primaryDbStores.length === 0) {
    // Fallback if only object-storage or search-index
    if (storageNodes.length === 0) {
      penaltyErrorRate += 0.5;
    }
  } else {
    const totalStoreCap = primaryDbStores.reduce(
      (s, n) => s + nodeMetrics[n.id].effectiveCapacityRps,
      0
    );

    for (const store of primaryDbStores) {
      const m = nodeMetrics[store.id];
      const share = m.effectiveCapacityRps / Math.max(1, totalStoreCap);
      let inc = (primaryReadRps + dbWriteRps) * share;

      // Primary DB crash handling
      if (scenario.killPrimaryDb && store.data.componentType === 'sql-db') {
        m.status = 'chaos-hit';
        if (hasReplicas || hasMultiRegion) {
          // Reads survive on replica; writes suffer brief failover hit unless active-active
          const writeDropRatio = hasMultiRegion ? 0.05 : 0.35;
          const dropped = dbWriteRps * share * writeDropRatio;
          m.incomingRps = round2(inc);
          m.droppedRps = round2(dropped);
          m.handledRps = round2(Math.max(0, inc - dropped));
          m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
          m.latencyMs = 45;
          storageDroppedRps += dropped;
          storageLatencyWeighted += m.latencyMs * inc;
          storageTotalLoad += inc;

          const asyncRep =
            store.data.config.replicationMode === 'async' ||
            replicaNodes.some((r) => r.data.config.replicationMode === 'async');
          if (asyncRep) {
            dataLossRisk = 'high';
          }
          m.notes.push('Primary crashed; Read Replica kept reads online');
          timeline.push({
            tMs: 90,
            level: 'warn',
            nodeId: store.id,
            message:
              'Primary SQL DB crashed! Read Replica preserved reads; write failover in progress.',
          });
        } else {
          // Total DB outage!
          m.effectiveCapacityRps = 0;
          m.incomingRps = round2(inc);
          m.droppedRps = round2(inc);
          m.handledRps = 0;
          m.errorRate = 1;
          m.latencyMs = 500;
          m.status = 'failed';
          storageDroppedRps += inc;
          storageLatencyWeighted += 500 * inc;
          storageTotalLoad += inc;
          dataLossRisk =
            store.data.config.replicationMode === 'none' ? 'high' : 'medium';
          m.notes.push('SPOF: Primary SQL DB crashed with no replica');
          timeline.push({
            tMs: 90,
            level: 'error',
            nodeId: store.id,
            message:
              'TOTAL OUTAGE: Primary SQL DB crashed with no Read Replica or Multi-Region!',
          });
        }
        continue;
      }

      // Hot shard skew on sharded-db
      if (store.data.componentType === 'sharded-db' && scenario.hotKeySkew > 0.4) {
        const shardKey = store.data.config.shardKey ?? 'consistent-hash';
        const shards = Math.max(2, store.data.config.shardCount ?? 4);
        if (shardKey === 'range' || shardKey === 'timestamp') {
          const singleShardCap = m.effectiveCapacityRps / shards;
          const hotShardLoad = inc * scenario.hotKeySkew;
          const effectiveBottleneckCap = Math.round(
            singleShardCap / scenario.hotKeySkew
          );
          m.effectiveCapacityRps = effectiveBottleneckCap;
          const hotUtil = hotShardLoad / Math.max(1, singleShardCap);
          m.incomingRps = round2(inc);
          m.utilization = round4(hotUtil);
          m.latencyMs = mm1LatencyMs(
            COMPONENT_CATALOG['sharded-db'].baseLatencyMs,
            hotUtil
          );
          const dropped = Math.max(0, hotShardLoad - singleShardCap);
          m.droppedRps = round2(dropped);
          m.handledRps = round2(Math.max(0, inc - dropped));
          m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
          m.status = 'saturated';
          m.notes.push(
            `Hot shard! ${Math.round(scenario.hotKeySkew * 100)}% traffic hit 1 shard (${shardKey})`
          );
          storageDroppedRps += dropped;
          storageLatencyWeighted += m.latencyMs * inc;
          storageTotalLoad += inc;
          timeline.push({
            tMs: 95,
            level: 'error',
            nodeId: store.id,
            message: `HOT SHARD: '${shardKey}' shard key routed ${Math.round(
              scenario.hotKeySkew * 100
            )}% of traffic to a single shard!`,
          });
          continue;
        } else {
          m.notes.push(`Evenly balanced across ${shards} shards (${shardKey})`);
        }
      }

      // Network partition (CAP theorem)
      if (scenario.networkPartition) {
        const isCP =
          (store.data.componentType === 'sql-db' &&
            store.data.config.replicationMode === 'sync') ||
          (store.data.componentType === 'nosql-db' &&
            store.data.config.nosqlConsistency === 'strong');
        if (isCP) {
          const rejected = inc * 0.28;
          m.incomingRps = round2(inc);
          m.droppedRps = round2(rejected);
          m.handledRps = round2(inc - rejected);
          m.errorRate = 0.28;
          m.latencyMs = 140;
          m.status = 'chaos-hit';
          m.notes.push('CP mode: rejected writes to preserve strong consistency');
          storageDroppedRps += rejected;
          storageLatencyWeighted += m.latencyMs * inc;
          storageTotalLoad += inc;
          timeline.push({
            tMs: 100,
            level: 'warn',
            nodeId: store.id,
            message:
              'Network partition (CP): Strong consistency preserved by rejecting minority-side writes.',
          });
          continue;
        } else {
          consistencyLevel = 'eventual';
          if (dataLossRisk === 'none') dataLossRisk = 'low';
          m.notes.push('AP mode: stayed available with eventual consistency');
        }
      }

      // Check NoSQL strict ACID mismatch
      if (
        store.data.componentType === 'nosql-db' &&
        store.data.config.nosqlConsistency === 'eventual'
      ) {
        consistencyLevel = 'eventual';
      }

      // Standard storage utilization
      m.incomingRps = round2(inc);
      m.utilization = round4(inc / Math.max(1, m.effectiveCapacityRps));
      m.latencyMs = mm1LatencyMs(
        COMPONENT_CATALOG[store.data.componentType].baseLatencyMs,
        m.utilization
      );
      const dropped = Math.max(0, inc - m.effectiveCapacityRps);
      m.droppedRps = round2(dropped);
      m.handledRps = round2(Math.max(0, inc - dropped));
      m.errorRate = inc > 0 ? round4(dropped / inc) : 0;
      m.status = m.utilization > 0.95 ? 'saturated' : 'healthy';
      storageDroppedRps += dropped;
      storageLatencyWeighted += m.latencyMs * inc;
      storageTotalLoad += inc;
    }
  }

  // Update edge metrics for reachable edges (with packet kind, phase stagger & flow notes)
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const lbOutCounts = new Map<string, number>();
  const lbOutSeen = new Map<string, number>();
  for (const e of edges) {
    if (!reachableIds.has(e.source) || !reachableIds.has(e.target)) continue;
    const srcNode = nodeMap.get(e.source);
    if (srcNode?.data.componentType === 'load-balancer') {
      lbOutCounts.set(e.source, (lbOutCounts.get(e.source) ?? 0) + 1);
    }
  }

  for (const e of edges) {
    if (!reachableIds.has(e.source) || !reachableIds.has(e.target)) continue;
    const srcNode = nodeMap.get(e.source);
    const tgtNode = nodeMap.get(e.target);
    const srcMetric = nodeMetrics[e.source];
    const tgtMetric = nodeMetrics[e.target];
    const flowRps = Math.min(srcMetric.handledRps, tgtMetric.incomingRps || srcMetric.handledRps);
    let edgeStatus: EdgeMetric['status'] =
      e.data?.protocol === 'async' ? 'async' : 'healthy';
    if (tgtMetric.status === 'failed' || tgtMetric.status === 'chaos-hit') {
      edgeStatus = 'failed';
    } else if (tgtMetric.status === 'saturated') {
      edgeStatus = 'saturated';
    }

    let packetKind: EdgeMetric['packetKind'] =
      e.data?.protocol === 'async' ? 'async' : 'read';
    if (edgeStatus === 'failed') {
      packetKind = 'error';
    } else if (tgtNode?.data.componentType === 'redis-cache' || tgtNode?.data.componentType === 'cdn') {
      packetKind = 'cache-hit';
    } else if (tgtNode?.data.componentType === 'message-queue' || tgtNode?.data.componentType === 'event-stream') {
      packetKind = 'async';
    }

    let phaseIndex: number | undefined;
    let siblingCount: number | undefined;
    let flowNote: string | undefined;

    if (srcNode?.data.componentType === 'load-balancer') {
      const totalSiblings = lbOutCounts.get(e.source) ?? 1;
      const idx = lbOutSeen.get(e.source) ?? 0;
      lbOutSeen.set(e.source, idx + 1);
      phaseIndex = idx;
      siblingCount = totalSiblings;
      if (totalSiblings > 1 && srcMetric.handledRps > 0) {
        const pct = Math.round((flowRps / Math.max(1, srcMetric.handledRps)) * 100);
        const algoTag =
          primaryLbAlgo === 'least-conn'
            ? 'LC'
            : primaryLbAlgo === 'ip-hash'
            ? 'IP'
            : 'RR';
        flowNote = `${pct}% ${algoTag}`;
      }
    } else if (edgeStatus === 'failed') {
      flowNote = 'Failed';
    } else if (tgtMetric.droppedRps > 0) {
      const dropStr =
        tgtMetric.droppedRps >= 1000
          ? `${(tgtMetric.droppedRps / 1000).toFixed(1)}k`
          : `${Math.round(tgtMetric.droppedRps)}`;
      flowNote = `-${dropStr} drop`;
    }

    edgeMetrics[e.id] = {
      edgeId: e.id,
      rps: round2(flowRps),
      status: edgeStatus,
      droppedRps: tgtMetric.droppedRps > 0 ? round2(tgtMetric.droppedRps) : 0,
      packetKind,
      phaseIndex,
      siblingCount,
      flowNote,
    };
  }

  // Aggregate final metrics
  const totalLegitTarget = Math.max(1, legitRps);
  const totalDropped = Math.min(
    totalIncomingRps,
    throttledLegitRps + computeDropped + storageDroppedRps
  );
  const rawErrorRate = clamp(
    totalDropped / totalLegitTarget + penaltyErrorRate,
    0,
    1
  );
  const errorRate = round4(rawErrorRate);
  const availability = round4(clamp(1 - errorRate, 0, 1));
  const handledRps = round2(Math.max(0, totalIncomingRps * availability));
  const droppedRps = round2(Math.max(0, totalIncomingRps - handledRps));

  const avgComputeMs =
    activeCompute.length > 0
      ? computeLatencySum
      : 0;
  const avgStorageMs =
    storageTotalLoad > 0 ? storageLatencyWeighted / storageTotalLoad : 0;

  const p50Ms = round2(
    Math.max(
      1,
      extraLatencyMs * 0.4 + avgComputeMs + avgStorageMs * (1 - combinedHitRate * 0.7)
    )
  );
  const p95Ms = round2(p50Ms * 1.65 + extraLatencyMs * 0.4);
  const p99Ms = round2(p50Ms * 2.35 + extraLatencyMs * 0.65);

  // Strict ACID check
  const hasSqlOrShard = sqlNodes.length > 0 || shardedNodes.length > 0;
  if (profile.strictAcidRequired && !hasSqlOrShard && nosqlNodes.length > 0) {
    consistencyLevel = 'broken';
  }

  const slaChecks: SlaCheck[] = [
    {
      id: 'sla-p99',
      label: 'P99 Latency',
      target: `<= ${profile.targetP99Ms} ms`,
      actual: `${p99Ms} ms`,
      passed: p99Ms <= profile.targetP99Ms,
    },
    {
      id: 'sla-avail',
      label: 'Availability',
      target: `>= ${((profile.targetAvailability > 1 ? profile.targetAvailability / 100 : profile.targetAvailability) * 100).toFixed(2)}%`,
      actual: `${(availability * 100).toFixed(2)}%`,
      passed:
        availability >=
        (profile.targetAvailability > 1
          ? profile.targetAvailability / 100
          : profile.targetAvailability),
    },
    {
      id: 'sla-err',
      label: 'Error Rate',
      target: `<= ${(profile.targetErrorRate * 100).toFixed(2)}%`,
      actual: `${(errorRate * 100).toFixed(2)}%`,
      passed: errorRate <= profile.targetErrorRate,
    },
    {
      id: 'sla-budget',
      label: 'Monthly Budget',
      target: `<= $${profile.budgetMonthly}/mo`,
      actual: `$${totalCost}/mo`,
      passed: totalCost <= profile.budgetMonthly,
    },
  ];

  if (profile.strictAcidRequired) {
    slaChecks.push({
      id: 'sla-acid',
      label: 'ACID Consistency',
      target: 'Strong / Read-Your-Writes',
      actual: consistencyLevel,
      passed:
        consistencyLevel === 'strong' ||
        consistencyLevel === 'read-your-writes',
    });
  }

  const slaPassed = slaChecks.every((c) => c.passed);
  const grade = computeGrade(slaChecks, availability, dataLossRisk, totalCost, profile.budgetMonthly);

  // Keep lint happy on helper usage
  void hasPathToTargetType;

  return {
    scenarioId,
    totalIncomingRps,
    handledRps,
    droppedRps,
    p50Ms,
    p95Ms,
    p99Ms,
    errorRate,
    availability,
    dataLossRisk,
    consistencyLevel,
    monthlyCost: totalCost,
    complexityScore: totalComplexity,
    grade,
    slaPassed,
    slaChecks,
    nodeMetrics,
    edgeMetrics,
    timeline,
  };
}

function computeGrade(
  slaChecks: SlaCheck[],
  availability: number,
  dataLossRisk: DataLossRisk,
  monthlyCost: number,
  budgetMonthly: number
): ArchitectureGrade {
  const passedCount = slaChecks.filter((c) => c.passed).length;
  const allPassed = passedCount === slaChecks.length;

  if (availability < 0.7 || dataLossRisk === 'high' && !allPassed) return 'F';
  if (allPassed && dataLossRisk === 'none' && monthlyCost <= budgetMonthly * 0.85) {
    return 'S';
  }
  if (allPassed && dataLossRisk !== 'high') return 'A';
  if (passedCount >= slaChecks.length - 1 && availability >= 0.95) return 'B';
  if (passedCount >= Math.ceil(slaChecks.length / 2) && availability >= 0.85) return 'C';
  if (availability >= 0.7) return 'D';
  return 'F';
}

function buildFailedResult(
  scenarioId: ScenarioId,
  totalIncomingRps: number,
  monthlyCost: number,
  complexityScore: number,
  profile: TrafficProfile,
  nodeMetrics: Record<string, NodeMetric>,
  edgeMetrics: Record<string, EdgeMetric>,
  timeline: SimulationTimelineEvent[],
  reason: string
): Omit<SimulationResult, 'consequences' | 'counterfactuals'> {
  return {
    scenarioId,
    totalIncomingRps,
    handledRps: 0,
    droppedRps: totalIncomingRps,
    p50Ms: 0,
    p95Ms: 0,
    p99Ms: 0,
    errorRate: 1,
    availability: 0,
    dataLossRisk: 'none',
    consistencyLevel: 'broken',
    monthlyCost,
    complexityScore,
    grade: 'F',
    slaPassed: false,
    slaChecks: [
      {
        id: 'sla-topology',
        label: 'Valid Topology',
        target: 'Connected Client -> Compute/Storage',
        actual: reason,
        passed: false,
      },
      {
        id: 'sla-budget',
        label: 'Monthly Budget',
        target: `<= $${profile.budgetMonthly}/mo`,
        actual: `$${monthlyCost}/mo`,
        passed: monthlyCost <= profile.budgetMonthly,
      },
    ],
    nodeMetrics,
    edgeMetrics,
    timeline,
  };
}

export function runSimulation(
  nodes: ArchNode[],
  edges: ArchEdge[],
  profile: TrafficProfile,
  scenarioId: ScenarioId
): SimulationResult {
  const core = simulateCore(nodes, edges, profile, scenarioId);
  const { consequences, counterfactuals } = analyzeConsequencesAndCounterfactuals(
    nodes,
    edges,
    profile,
    scenarioId,
    core,
    simulateCore
  );
  return {
    ...core,
    consequences,
    counterfactuals,
  };
}
