import { COMPONENT_CATALOG } from '../data/components';
import type {
  ArchEdge,
  ArchNode,
  ComponentType,
  ConsequenceFinding,
  CounterfactualAction,
  CounterfactualSuggestion,
  DataLossRisk,
  ScenarioId,
  SimulationResult,
  TrafficProfile,
} from '../types/system';
import { SCENARIOS } from './scenarios';

type CoreResult = Omit<SimulationResult, 'consequences' | 'counterfactuals'>;
type SimulateFn = (
  nodes: ArchNode[],
  edges: ArchEdge[],
  profile: TrafficProfile,
  scenarioId: ScenarioId
) => CoreResult;

interface CandidateIssue {
  finding: ConsequenceFinding;
  suggestionTemplate?: Omit<CounterfactualSuggestion, 'impactDelta'>;
}

const DATA_LOSS_RANK: Record<DataLossRisk, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

function describeDataLossChange(before: DataLossRisk, after: DataLossRisk): string {
  if (before === after) return `Unchanged (${after})`;
  if (DATA_LOSS_RANK[after] < DATA_LOSS_RANK[before]) {
    return `Improved: ${before} -> ${after}`;
  }
  return `Changed: ${before} -> ${after}`;
}

function applyMutation(
  nodes: ArchNode[],
  edges: ArchEdge[],
  action: CounterfactualAction
): { nodes: ArchNode[]; edges: ArchEdge[] } {
  const nextNodes = nodes.map((n) => ({
    ...n,
    data: {
      ...n.data,
      config: { ...n.data.config },
    },
  }));
  const nextEdges = edges.map((e) => ({ ...e }));

  if (action.type === 'update-config' && action.targetNodeId && action.configPatch) {
    for (const n of nextNodes) {
      if (n.id === action.targetNodeId) {
        n.data.config = { ...n.data.config, ...action.configPatch };
      }
    }
  } else if (action.type === 'remove-node' && action.targetNodeId) {
    return {
      nodes: nextNodes.filter((n) => n.id !== action.targetNodeId),
      edges: nextEdges.filter(
        (e) => e.source !== action.targetNodeId && e.target !== action.targetNodeId
      ),
    };
  } else if (action.type === 'add-node' && action.componentType) {
    const def = COMPONENT_CATALOG[action.componentType];
    const newId = `cf-${action.componentType}`;
    const newNode: ArchNode = {
      id: newId,
      type: 'archNode',
      position: { x: 0, y: 0 },
      data: {
        componentType: action.componentType,
        label: def.shortName,
        config: { ...def.defaultConfig, ...(action.configPatch ?? {}) },
      },
    };
    nextNodes.push(newNode);

    if (action.connectFromNodeId) {
      nextEdges.push({
        id: `cf-edge-from-${newId}`,
        source: action.connectFromNodeId,
        target: newId,
        data: { protocol: 'http' },
      });
    }
    if (action.connectToNodeId) {
      nextEdges.push({
        id: `cf-edge-to-${newId}`,
        source: newId,
        target: action.connectToNodeId,
        data: { protocol: 'http' },
      });
    }
  }

  return { nodes: nextNodes, edges: nextEdges };
}

export function analyzeConsequencesAndCounterfactuals(
  nodes: ArchNode[],
  edges: ArchEdge[],
  profile: TrafficProfile,
  scenarioId: ScenarioId,
  coreResult: CoreResult,
  simulateFn: SimulateFn
): {
  consequences: ConsequenceFinding[];
  counterfactuals: CounterfactualSuggestion[];
} {
  const scenario = SCENARIOS[scenarioId];
  const byType = (t: ComponentType): ArchNode[] =>
    nodes.filter((n) => n.data.componentType === t);

  const clients = byType('client');
  const appServers = byType('app-server');
  const wsGateways = byType('ws-gateway');
  const microservices = byType('microservice');
  const cdns = byType('cdn');
  const rateLimiters = byType('rate-limiter');
  const apiGateways = byType('api-gateway');
  const circuitBreakers = byType('circuit-breaker');
  const redisNodes = byType('redis-cache');
  const sqlNodes = byType('sql-db');
  const replicaNodes = byType('read-replica');
  const shardedNodes = byType('sharded-db');
  const nosqlNodes = byType('nosql-db');
  const queueNodes = [...byType('message-queue'), ...byType('event-stream')];
  const workerNodes = byType('worker-pool');
  const multiRegions = byType('multi-region');
  const observabilityNodes = byType('observability');
  const loadBalancers = byType('load-balancer');

  const firstClient = clients[0];
  const firstCompute = appServers[0] ?? wsGateways[0] ?? microservices[0];
  const firstSql = sqlNodes[0];

  const candidates: CandidateIssue[] = [];

  // 1. Primary SQL DB Single Point of Failure (no Read Replica / Multi-Region)
  if (sqlNodes.length > 0 && replicaNodes.length === 0 && multiRegions.length === 0) {
    const sql = firstSql;
    candidates.push({
      finding: {
        id: 'spof-sql-no-replica',
        severity: scenario.killPrimaryDb ? 'critical' : 'warning',
        category: 'reliability',
        title: 'Your main SQL database has no backup copy (Single Point of Failure)',
        whatYouChose:
          'You kept a single SQL database without a Read Replica or Multi-Region backup. You gained lower cost ($160+/mo saved) and simpler setup, but sacrificed database redundancy.',
        consequenceNow: scenario.killPrimaryDb
          ? 'Because there was no backup copy to take over when the primary database crashed, 100% of reads and writes failed.'
          : 'If this single database server crashes or needs maintenance, your entire app goes completely offline.',
        futureCarryForwardRisk:
          'As more users browse your app, all read queries will also pile onto this single database and slow it down.',
        affectedNodeIds: sqlNodes.map((n) => n.id),
      },
      suggestionTemplate: firstCompute
        ? {
            id: 'cf-add-read-replica',
            title: 'Add a Database Read Replica',
            yourChoice: 'One SQL database with no backup copy',
            betterChoice: 'SQL database + a Read Replica',
            rationale:
              'A Read Replica handles ~85% of read queries and gives you a live backup copy so reads stay online if the primary database crashes.',
            tradeoff:
              'You gain high availability and much faster read capacity; you sacrifice $160/mo and +4 complexity (plus brief lag if using async mode).',
            migrationCost: 'low',
            suggestedAction: {
              type: 'add-node',
              componentType: 'read-replica',
              connectFromNodeId: firstCompute.id,
              connectToNodeId: sql.id,
            },
          }
        : undefined,
    });
  }

  // 2. Cache without Stampede Protection
  const unprotectedRedis = redisNodes.find((r) => !r.data.config.stampedeProtection);
  if (unprotectedRedis) {
    candidates.push({
      finding: {
        id: 'cache-no-stampede-protection',
        severity: scenario.cacheInvalidationBurst ? 'critical' : 'warning',
        category: 'performance',
        title: 'Redis cache has no protection against stampedes when popular items expire',
        whatYouChose:
          'You left Stampede Protection turned off on Redis. You gained slightly simpler cache lookups with zero locking, but sacrificed protection against simultaneous cache misses.',
        consequenceNow: scenario.cacheInvalidationBurst
          ? 'When popular cached keys expired all at once, thousands of requests missed the cache together and slammed the database — dropping cache hit rate to 15%.'
          : 'Whenever a popular cached item expires, every user asking for it at that moment will bypass the cache and hit your database at once.',
        futureCarryForwardRisk:
          'During a viral traffic spike, a single popular item expiring can overwhelm and crash your primary database.',
        affectedNodeIds: [unprotectedRedis.id],
      },
      suggestionTemplate: {
        id: 'cf-enable-stampede-protection',
        title: 'Turn On Stampede Protection',
        yourChoice: 'Stampede Protection turned off',
        betterChoice: 'Stampede Protection turned on (single-flight locking)',
        rationale:
          'When a hot item expires, only 1 request fetches the fresh value from the database while the others wait briefly and share that result.',
        tradeoff:
          'You gain database protection against thundering herds for $0 extra cost; you sacrifice a tiny lock wait on the first miss.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: unprotectedRedis.id,
          configPatch: { stampedeProtection: true },
        },
      },
    });
  }

  // 3. Write-back cache data loss risk
  const writeBackRedis = redisNodes.find(
    (r) => r.data.config.cacheStrategy === 'write-back'
  );
  if (writeBackRedis) {
    candidates.push({
      finding: {
        id: 'cache-write-back-risk',
        severity: scenario.killCacheNode ? 'critical' : 'warning',
        category: 'consistency',
        title: 'Write-Back caching risks losing saved user data if Redis crashes',
        whatYouChose:
          'You set Redis to Write-Back mode. You gained ultra-fast write responses by saving to RAM first, but sacrificed durability until data is copied to disk later.',
        consequenceNow: scenario.killCacheNode
          ? 'Because Redis held new writes in memory before flushing them to the database, crashing the cache node permanently erased those writes.'
          : 'Your app tells users their data is saved before it has actually reached your durable database.',
        futureCarryForwardRisk:
          'Any crash or restart can silently lose orders, payments, or profile updates.',
        affectedNodeIds: [writeBackRedis.id],
      },
      suggestionTemplate: {
        id: 'cf-switch-cache-aside',
        title: 'Switch Redis to Cache-Aside Strategy',
        yourChoice: 'Write-Back (saves to cache memory first)',
        betterChoice: 'Cache-Aside (saves to durable database first)',
        rationale:
          'Writing straight to your database first ensures every confirmed save is safely stored on disk even if Redis crashes.',
        tradeoff:
          'You gain zero cache-crash data loss; you sacrifice a few milliseconds of write speed compared to Write-Back.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: writeBackRedis.id,
          configPatch: { cacheStrategy: 'cache-aside' },
        },
      },
    });
  }

  // 4. Single-node Redis SPOF
  const singleRedis = redisNodes.find((r) => (r.data.config.instances ?? 1) <= 1);
  if (singleRedis) {
    candidates.push({
      finding: {
        id: 'redis-single-instance-spof',
        severity: scenario.killCacheNode ? 'critical' : 'warning',
        category: 'reliability',
        title: 'Redis runs on only 1 machine (no backup node)',
        whatYouChose:
          'You configured Redis with 1 instance. You gained $130/mo in savings, but sacrificed cache high availability.',
        consequenceNow: scenario.killCacheNode
          ? 'When that single Redis machine crashed, your cache hit rate dropped to 0% and every read slammed your database at once.'
          : 'If this single Redis node restarts or runs out of memory, 100% of your cached data vanishes.',
        futureCarryForwardRisk:
          'Refilling an empty cache under heavy traffic can cause a cascading database overload.',
        affectedNodeIds: [singleRedis.id],
      },
      suggestionTemplate: {
        id: 'cf-scale-redis-ha',
        title: 'Scale Redis to 2+ High-Availability Nodes',
        yourChoice: '1 Redis node (no backup)',
        betterChoice: '2 Redis nodes (primary + replica)',
        rationale:
          'A second Redis node keeps a live copy of your cached data and takes over automatically if the first node crashes.',
        tradeoff:
          'You gain uninterrupted cache warmth during node crashes; you sacrifice an extra $130/mo.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: singleRedis.id,
          configPatch: { instances: 2 },
        },
      },
    });
  }

  // 5. Hot Shard Key (range or timestamp)
  const skewedShardDb = shardedNodes.find(
    (s) =>
      s.data.config.shardKey === 'range' ||
      s.data.config.shardKey === 'timestamp'
  );
  if (skewedShardDb) {
    candidates.push({
      finding: {
        id: 'hot-shard-skew-key',
        severity: scenario.hotKeySkew > 0.4 ? 'critical' : 'warning',
        category: 'scalability',
        title: `Shard key '${skewedShardDb.data.config.shardKey}' funnels too much traffic onto one shard`,
        whatYouChose: `You picked '${skewedShardDb.data.config.shardKey}' as your shard key. You gained easier range/time-ordered queries, but sacrificed even load distribution across shards.`,
        consequenceNow:
          scenario.hotKeySkew > 0.4
            ? 'Because traffic clustered on one range or the newest timestamp, 85% of requests hit a single overloaded shard while your other shards sat mostly idle.'
            : 'Grouping rows by range or timestamp sends all brand-new writes to the same single shard.',
        futureCarryForwardRisk:
          'Even if you pay for 16 or 32 shards later, one hot shard will still bottleneck your whole database.',
        affectedNodeIds: [skewedShardDb.id],
      },
      suggestionTemplate: {
        id: 'cf-consistent-hash-shard',
        title: 'Switch Shard Key to Consistent Hash',
        yourChoice: `Shard key: ${skewedShardDb.data.config.shardKey}`,
        betterChoice: 'Shard key: consistent-hash',
        rationale:
          'Consistent hashing scrambles keys evenly so every shard gets a fair share of reads and writes, and makes adding shards later painless.',
        tradeoff:
          'You gain balanced throughput across all shards; you sacrifice fast single-shard range scans (range queries must check multiple shards).',
        migrationCost: 'high',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: skewedShardDb.id,
          configPatch: { shardKey: 'consistent-hash' },
        },
      },
    });
  }

  // 6. Missing CDN on static-heavy workload
  if (cdns.length === 0 && profile.staticRatio >= 0.2 && firstClient && firstCompute) {
    candidates.push({
      finding: {
        id: 'missing-cdn-static',
        severity: profile.staticRatio >= 0.35 ? 'warning' : 'info',
        category: 'performance',
        title: 'No CDN to offload images, videos, and static files',
        whatYouChose: `You are serving ${Math.round(profile.staticRatio * 100)}% static files straight from your main servers. You gained $90/mo in savings and simpler deployments, but sacrificed edge speed and server headroom.`,
        consequenceNow:
          'Your App Servers and Load Balancers are burning CPU and bandwidth sending cacheable images, CSS, and JS files.',
        futureCarryForwardRisk:
          'A sudden traffic spike could max out your App Servers just serving static files instead of real app logic.',
        affectedNodeIds: [firstCompute.id],
      },
      suggestionTemplate: {
        id: 'cf-add-cdn',
        title: 'Add a CDN in Front of Your Origin',
        yourChoice: 'No CDN (main servers serve all files)',
        betterChoice: 'Edge CDN (caches files for 3600s)',
        rationale:
          'A CDN serves ~92% of static files from servers close to your users, freeing your App Servers for dynamic work.',
        tradeoff:
          'You gain faster page loads and massive origin relief; you sacrifice $90/mo and +3 complexity (need cache-busting on deploys).',
        migrationCost: 'low',
        suggestedAction: {
          type: 'add-node',
          componentType: 'cdn',
          connectFromNodeId: firstClient.id,
          connectToNodeId: (loadBalancers[0] ?? firstCompute).id,
        },
      },
    });
  }

  // 7. Missing Rate Limiter under Bot DDoS or public traffic
  if (rateLimiters.length === 0 && apiGateways.length === 0 && firstClient && firstCompute) {
    candidates.push({
      finding: {
        id: 'missing-rate-limiter',
        severity: scenario.botTrafficRatio > 0 ? 'critical' : 'warning',
        category: 'reliability',
        title: 'No Rate Limiter or API Gateway protecting your front door',
        whatYouChose:
          'Traffic goes straight from users to your servers with no request cap. You gained $55/mo and 3ms lower latency, but sacrificed protection against abuse.',
        consequenceNow:
          scenario.botTrafficRatio > 0
            ? 'Because nothing blocked the botnet flood at the edge, malicious traffic overwhelmed your App Servers and database.'
            : 'Anyone can spam your public endpoints with bots or scrapers without being slowed down.',
        futureCarryForwardRisk:
          'A single buggy mobile client or small bot attack can take down your entire site.',
        affectedNodeIds: [firstClient.id],
      },
      suggestionTemplate: {
        id: 'cf-add-rate-limiter',
        title: 'Add a Token-Bucket Rate Limiter',
        yourChoice: 'No front-door rate limiting',
        betterChoice: 'Rate Limiter (token-bucket)',
        rationale:
          'Turns away abusive bot floods at the edge before they can waste your App Server or database capacity.',
        tradeoff:
          'You gain DDoS and scraper protection; you sacrifice $55/mo and +3ms per request.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'add-node',
          componentType: 'rate-limiter',
          connectFromNodeId: firstClient.id,
          connectToNodeId: (loadBalancers[0] ?? firstCompute).id,
        },
      },
    });
  }

  // 8. Missing Circuit Breaker with Microservices / Downstream Hang
  if (
    circuitBreakers.length === 0 &&
    (microservices.length > 0 || scenario.downstreamHangMs > 0) &&
    firstCompute
  ) {
    candidates.push({
      finding: {
        id: 'missing-circuit-breaker',
        severity: scenario.downstreamHangMs > 0 ? 'critical' : 'warning',
        category: 'reliability',
        title: 'No Circuit Breaker protecting against slow or hanging services',
        whatYouChose:
          'Your App Servers wait indefinitely on downstream services with no Circuit Breaker. You gained simpler wiring and $20/mo saved, but sacrificed fault isolation.',
        consequenceNow:
          scenario.downstreamHangMs > 0
            ? `A ${scenario.downstreamHangMs}ms hang in a downstream service tied up your App Server worker threads until the whole app stalled.`
            : 'If a downstream service slows down, your App Servers can get stuck waiting and run out of threads.',
        futureCarryForwardRisk:
          'As you add more microservices, one slow service can trigger a domino-effect outage across your whole platform.',
        affectedNodeIds: microservices.map((m) => m.id),
      },
      suggestionTemplate: {
        id: 'cf-add-circuit-breaker',
        title: 'Insert a Circuit Breaker with Cached Fallback',
        yourChoice: 'Direct unprotected calls to downstream services',
        betterChoice: 'Circuit Breaker (cached-fallback)',
        rationale:
          'Detects when a downstream service is hanging, stops waiting on it, and returns a safe cached answer immediately.',
        tradeoff:
          'You gain protection against cascading outages; you sacrifice $20/mo, +3 complexity, and temporarily stale fallback data during trips.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'add-node',
          componentType: 'circuit-breaker',
          connectFromNodeId: firstCompute.id,
          connectToNodeId: (microservices[0] ?? firstCompute).id,
        },
      },
    });
  }

  // 9. Async Replication Data Loss Risk on SQL / Read Replica
  const asyncSql = sqlNodes.find((s) => s.data.config.replicationMode === 'async');
  const asyncReplica = replicaNodes.find(
    (r) => r.data.config.replicationMode === 'async'
  );
  if ((asyncSql || asyncReplica) && profile.strictAcidRequired) {
    const target = asyncSql ?? asyncReplica!;
    candidates.push({
      finding: {
        id: 'async-replication-acid-risk',
        severity: scenario.killPrimaryDb ? 'critical' : 'warning',
        category: 'consistency',
        title: 'Asynchronous replication risks losing recent writes when strict accuracy is required',
        whatYouChose:
          'You set database replication to Asynchronous while strict ACID accuracy is required. You gained faster write responses, but sacrificed zero-data-loss guarantees.',
        consequenceNow: scenario.killPrimaryDb
          ? 'Because changes were copied to the backup slightly after the write finished, recent committed transactions were lost when the primary database crashed.'
          : 'Backup replicas lag slightly behind the primary, meaning a sudden crash can lose the last few seconds of confirmed writes.',
        futureCarryForwardRisk:
          'Financial balances or order records can become inconsistent after a failover.',
        affectedNodeIds: [target.id],
      },
      suggestionTemplate: {
        id: 'cf-sync-replication',
        title: 'Enable Synchronous Replication',
        yourChoice: 'Asynchronous replication (fast, small data-loss window)',
        betterChoice: 'Synchronous replication (zero data loss)',
        rationale:
          'Waits for the backup copy to confirm every write before telling the user it succeeded, guaranteeing zero lost data (RPO = 0).',
        tradeoff:
          'You gain strict durability on primary crashes; you sacrifice a few extra milliseconds on every write.',
        migrationCost: 'medium',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: target.id,
          configPatch: { replicationMode: 'sync' },
        },
      },
    });
  }

  // 10. Single-instance Compute SPOF
  const singleCompute = [...appServers, ...wsGateways].find(
    (c) => (c.data.config.instances ?? 1) <= 1 && !c.data.config.autoScale
  );
  if (singleCompute) {
    candidates.push({
      finding: {
        id: 'single-compute-instance',
        severity: 'warning',
        category: 'reliability',
        title: `${singleCompute.data.label} runs on just 1 server with Auto-Scaling off`,
        whatYouChose: `You set ${singleCompute.data.label} to 1 instance and disabled Auto-Scaling. You gained minimum monthly cost, but sacrificed both redundancy and surge capacity.`,
        consequenceNow:
          'If this single server restarts during a deployment or crashes, users immediately see errors.',
        futureCarryForwardRisk:
          'Even a modest traffic bump will max out this single server and drop user requests.',
        affectedNodeIds: [singleCompute.id],
      },
      suggestionTemplate: {
        id: 'cf-scale-compute',
        title: 'Scale Compute to 2+ Instances with Auto-Scale',
        yourChoice: '1 server, Auto-Scaling off',
        betterChoice: '2 servers + Auto-Scaling on',
        rationale:
          'Running 2+ servers eliminates single-server downtime and lets your system automatically grow during traffic spikes.',
        tradeoff:
          'You gain zero-downtime resilience and 2.4x surge headroom; you sacrifice higher monthly compute spend.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: singleCompute.id,
          configPatch: { instances: 2, autoScale: true },
        },
      },
    });
  }

  // 11. NoSQL Eventual Consistency with Strict ACID Required
  const eventualNosql = nosqlNodes.find(
    (n) => n.data.config.nosqlConsistency === 'eventual'
  );
  if (
    profile.strictAcidRequired &&
    nosqlNodes.length > 0 &&
    sqlNodes.length === 0 &&
    shardedNodes.length === 0
  ) {
    candidates.push({
      finding: {
        id: 'nosql-violates-strict-acid',
        severity: 'critical',
        category: 'consistency',
        title: 'NoSQL database used for data that requires strict banking-style ACID accuracy',
        whatYouChose:
          'You used a NoSQL store as your main database while strict ACID transactions are required. You gained high write speed and schema flexibility, but sacrificed strict multi-row transaction safety.',
        consequenceNow:
          'Multi-item updates and strict immediate consistency are not guaranteed, so concurrent writes can conflict.',
        futureCarryForwardRisk:
          'Under heavy traffic, race conditions like double-spending or overselling inventory can occur.',
        affectedNodeIds: nosqlNodes.map((n) => n.id),
      },
      suggestionTemplate: eventualNosql
        ? {
            id: 'cf-nosql-strong',
            title: 'Switch NoSQL Consistency to Strong',
            yourChoice: 'Eventual consistency (fastest, stale reads possible)',
            betterChoice: 'Strong consistency (always reads latest write)',
            rationale:
              'Forces reads and writes on a single item to always return the most up-to-date value.',
            tradeoff:
              'You gain up-to-date single-item reads; you sacrifice higher latency and lower availability if nodes lose network connection.',
            migrationCost: 'medium',
            suggestedAction: {
              type: 'update-config',
              targetNodeId: eventualNosql.id,
              configPatch: { nosqlConsistency: 'strong' },
            },
          }
        : undefined,
    });
  }

  // 12. Missing Multi-Region under Global Users or Region Outage
  if (multiRegions.length === 0 && (profile.globalUsers || scenario.regionOutage)) {
    candidates.push({
      finding: {
        id: 'missing-multi-region',
        severity: scenario.regionOutage ? 'critical' : 'warning',
        category: 'reliability',
        title: 'Single-region setup goes down if an entire cloud region fails',
        whatYouChose:
          'You deployed everything in one cloud region. You gained lower cost ($450+/mo saved) and much simpler data sync, but sacrificed regional disaster survival.',
        consequenceNow: scenario.regionOutage
          ? 'Because all your servers lived in one region, a regional outage knocked out your entire application.'
          : 'Users far away from your single region experience noticeably slower round-trip load times.',
        futureCarryForwardRisk:
          'You cannot hit 99.99% uptime targets if a single cloud provider region outage takes you completely offline.',
        affectedNodeIds: firstClient ? [firstClient.id] : [],
      },
      suggestionTemplate: firstClient
        ? {
            id: 'cf-add-multi-region',
            title: 'Add Multi-Region Active-Active Topology',
            yourChoice: 'Single cloud region',
            betterChoice: 'Multi-Region (Active-Active)',
            rationale:
              'Runs your app in multiple geographic regions at once so users stay online even if an entire cloud region goes dark.',
            tradeoff:
              'You gain regional outage survival and lower global latency; you sacrifice high cost (+$630/mo) and +10 operational complexity.',
            migrationCost: 'high',
            suggestedAction: {
              type: 'add-node',
              componentType: 'multi-region',
              connectFromNodeId: firstClient.id,
              connectToNodeId: firstCompute?.id,
            },
          }
        : undefined,
    });
  }

  // 13. Message Queue without DLQ or Worker Pool
  const noDlqQueue = queueNodes.find((q) => q.data.config.dlqEnabled === false);
  if (noDlqQueue) {
    candidates.push({
      finding: {
        id: 'queue-missing-dlq',
        severity: 'warning',
        category: 'reliability',
        title: 'Message Queue has no Dead-Letter Queue (DLQ) for failed jobs',
        whatYouChose:
          'You turned off the Dead-Letter Queue on your async queue/stream. You gained simpler queue setup, but sacrificed a safety net for failing jobs.',
        consequenceNow:
          'When a background job fails repeatedly (a "poison message"), it gets thrown away silently after retries run out.',
        futureCarryForwardRisk:
          'Important billing, email, or order jobs can disappear without anyone noticing.',
        affectedNodeIds: [noDlqQueue.id],
      },
      suggestionTemplate: {
        id: 'cf-enable-dlq',
        title: 'Enable Dead-Letter Queue (DLQ)',
        yourChoice: 'Dead-Letter Queue disabled',
        betterChoice: 'Dead-Letter Queue enabled',
        rationale:
          'Moves repeatedly failing messages into a separate holding queue so engineers can inspect and replay them safely.',
        tradeoff:
          'You gain zero silent job loss; you sacrifice a small amount of extra monitoring on the DLQ.',
        migrationCost: 'low',
        suggestedAction: {
          type: 'update-config',
          targetNodeId: noDlqQueue.id,
          configPatch: { dlqEnabled: true },
        },
      },
    });
  }

  if (queueNodes.length > 0 && workerNodes.length === 0) {
    candidates.push({
      finding: {
        id: 'queue-without-workers',
        severity: 'warning',
        category: 'scalability',
        title: 'Message Queue has no Background Worker Pool to process jobs',
        whatYouChose:
          'You added a Queue or Event Stream without a Background Worker Pool. You gained $100/mo in savings, but sacrificed any dedicated consumers to drain the queue.',
        consequenceNow:
          'Jobs pile up in the queue with no workers pulling them out and running them.',
        futureCarryForwardRisk:
          'The backlog will grow endlessly until old messages expire and are lost.',
        affectedNodeIds: queueNodes.map((q) => q.id),
      },
    });
  }

  // 14. Budget Overrun
  if (coreResult.monthlyCost > profile.budgetMonthly) {
    candidates.push({
      finding: {
        id: 'budget-overrun',
        severity: 'warning',
        category: 'cost',
        title: 'Monthly infrastructure cost is over budget',
        whatYouChose: `Your current design costs $${coreResult.monthlyCost}/mo against a $${profile.budgetMonthly}/mo budget. You gained extra capacity or resilience, but sacrificed cost efficiency.`,
        consequenceNow: `You are $${(
          coreResult.monthlyCost - profile.budgetMonthly
        ).toFixed(2)}/mo over your target budget.`,
        futureCarryForwardRisk:
          'As traffic grows in future stages, this overspend will multiply unless you right-size or use cheaper caching/edge layers.',
        affectedNodeIds: [],
      },
    });
  }

  // 15. Unreachable / Disconnected Nodes
  const bypassedNodes = nodes.filter(
    (n) =>
      coreResult.nodeMetrics[n.id]?.status === 'bypassed' &&
      n.data.componentType !== 'observability'
  );
  if (bypassedNodes.length > 0) {
    candidates.push({
      finding: {
        id: 'disconnected-nodes',
        severity: 'info',
        category: 'complexity',
        title: `${bypassedNodes.length} disconnected component(s) are not receiving any traffic`,
        whatYouChose: `You placed (${bypassedNodes
          .map((n) => n.data.label)
          .join(', ')}) on the canvas without wiring a path from Client.`,
        consequenceNow:
          'Because no edges connect traffic to these components, you are paying monthly cloud bills for idle machines doing zero work.',
        futureCarryForwardRisk:
          'A backup or cache you forgot to wire in gives you a false sense of safety.',
        affectedNodeIds: bypassedNodes.map((n) => n.id),
      },
    });
  }

  // 16. Missing Observability in multi-tier architectures
  if (nodes.length >= 4 && observabilityNodes.length === 0) {
    candidates.push({
      finding: {
        id: 'missing-observability',
        severity: 'info',
        category: 'complexity',
        title: 'No Observability Stack (metrics, tracing, or alerts)',
        whatYouChose:
          'You built a multi-component system without Observability. You gained $110/mo in savings, but sacrificed visibility into how your system behaves.',
        consequenceNow:
          'When slowdowns (high p99 latency) or hot-shard issues happen, you cannot easily see which component is to blame.',
        futureCarryForwardRisk:
          'Outages will take much longer to diagnose and fix (higher Mean Time To Recovery).',
        affectedNodeIds: [],
      },
    });
  }

  // 17. Over-engineering for small traffic
  if (profile.baseRps < 200 && coreResult.complexityScore > 32) {
    candidates.push({
      finding: {
        id: 'over-engineered-early-stage',
        severity: 'info',
        category: 'complexity',
        title: 'Too much operational complexity for your current traffic level',
        whatYouChose: `You built an architecture with complexity score ${coreResult.complexityScore} for only ${profile.baseRps} base RPS. You gained future-proofed scale patterns early, but sacrificed speed of development and simplicity.`,
        consequenceNow:
          'Managing many distributed components slows down feature shipping and inflates your monthly cloud bill.',
        futureCarryForwardRisk:
          'A small team can burn out maintaining complex infrastructure that current traffic doesn’t need yet.',
        affectedNodeIds: [],
      },
    });
  }

  // 17.5 Topological Placement Checks ("Put it in front of what it protects")
  const outEdgesBySource = new Map<string, string[]>();
  for (const e of edges) {
    const arr = outEdgesBySource.get(e.source) ?? [];
    arr.push(e.target);
    outEdgesBySource.set(e.source, arr);
  }
  const canReach = (startId: string, targetIds: Set<string>): boolean => {
    const visited = new Set<string>();
    const queue = [startId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const next of outEdgesBySource.get(curr) ?? []) {
        if (targetIds.has(next)) return true;
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return false;
  };

  const appServerIdSet = new Set(appServers.map((n) => n.id));
  const dbIdSet = new Set([...sqlNodes, ...nosqlNodes, ...shardedNodes].map((n) => n.id));

  // A: Rate Limiter placed behind App Server instead of in front
  const rateLimitersBehindApp = rateLimiters.filter((rl) =>
    appServers.some((app) => canReach(app.id, new Set([rl.id])))
  );
  if (rateLimitersBehindApp.length > 0) {
    candidates.push({
      finding: {
        id: 'misplaced-rate-limiter-behind-app',
        severity: 'warning',
        category: 'reliability',
        title: 'Rate Limiter is placed behind your App Server',
        whatYouChose:
          'Your Rate Limiter sits after the App Server instead of in front of it. You still checked requests eventually, but sacrificed your App Server CPU first.',
        consequenceNow:
          'Spam bots and flood traffic hit and waste your App Server before the Rate Limiter ever sees them.',
        futureCarryForwardRisk:
          'Under a real bot flood, your App Servers will saturate and crash even though you paid for a Rate Limiter. Place Rate Limiters in front of App Servers (near Users).',
        affectedNodeIds: rateLimitersBehindApp.map((r) => r.id),
      },
    });
  }

  // B: CDN placed behind App Server instead of in front
  const cdnsBehindApp = cdns.filter((cdn) =>
    appServers.some((app) => canReach(app.id, new Set([cdn.id])))
  );
  if (cdnsBehindApp.length > 0) {
    candidates.push({
      finding: {
        id: 'misplaced-cdn-behind-app',
        severity: 'warning',
        category: 'performance',
        title: 'CDN is placed behind your App Server',
        whatYouChose:
          'Your CDN sits downstream of your App Server instead of at the front edge.',
        consequenceNow:
          'Image and static requests still travel all the way to your App Server first instead of being served from local edge cities.',
        futureCarryForwardRisk:
          'During traffic surges, static files will still overwhelm your App Servers. Place the CDN in front of your Load Balancer / App Servers.',
        affectedNodeIds: cdnsBehindApp.map((c) => c.id),
      },
    });
  }

  // C: Load Balancer with nothing wired behind it
  const deadEndLbs = loadBalancers.filter((lb) => (outEdgesBySource.get(lb.id)?.length ?? 0) === 0);
  if (deadEndLbs.length > 0) {
    candidates.push({
      finding: {
        id: 'misplaced-lb-dead-end',
        severity: 'critical',
        category: 'reliability',
        title: 'Load Balancer has no servers connected behind it',
        whatYouChose:
          'You placed a Load Balancer on the canvas without wiring it to any App Servers, Microservices, or Read Replicas.',
        consequenceNow:
          'Traffic reaches the Load Balancer and stops because it has nowhere to forward requests.',
        futureCarryForwardRisk:
          'Remember the rule: a Load Balancer always sits IN FRONT OF a group of servers (App Servers, Microservices, or Read Replicas).',
        affectedNodeIds: deadEndLbs.map((l) => l.id),
      },
    });
  }

  // D: Redis Cache placed in front of App Server instead of behind App Server
  const redisBeforeApp = redisNodes.filter((r) => canReach(r.id, appServerIdSet));
  if (redisBeforeApp.length > 0) {
    candidates.push({
      finding: {
        id: 'misplaced-cache-before-app',
        severity: 'warning',
        category: 'performance',
        title: 'Redis Cache is wired in front of your App Server',
        whatYouChose:
          'You wired Users/Load Balancer directly into Redis Cache before reaching your App Server.',
        consequenceNow:
          'Redis is a data store for your backend code—it cannot run login checks or business logic on its own.',
        futureCarryForwardRisk:
          'Place Redis Cache behind your App Server (between App Server and Database) so your code checks Redis first and falls back to the DB on a miss.',
        affectedNodeIds: redisBeforeApp.map((r) => r.id),
      },
    });
  }

  // E: Client wired directly to a Database without an App Server
  const clientsDirectToDb = clients.filter((c) =>
    (outEdgesBySource.get(c.id) ?? []).some((targetId) => dbIdSet.has(targetId))
  );
  if (clientsDirectToDb.length > 0) {
    candidates.push({
      finding: {
        id: 'misplaced-client-direct-to-db',
        severity: 'critical',
        category: 'reliability',
        title: 'Users are connected directly to your Database',
        whatYouChose:
          'You wired Client / Users straight into a Database without an App Server in between.',
        consequenceNow:
          'Exposing a Database directly to user phones means anyone could read or wipe every table, with no code enforcing passwords or permissions.',
        futureCarryForwardRisk:
          'Always put an App Server in front of your Database so backend code validates every request.',
        affectedNodeIds: clientsDirectToDb.map((c) => c.id),
      },
    });
  }

  // 18. Positive Strength Findings
  if (redisNodes.some((r) => r.data.config.stampedeProtection)) {
    candidates.push({
      finding: {
        id: 'strength-stampede-protected',
        severity: 'strength',
        category: 'performance',
        title: 'Stampede Protection is active on Redis',
        whatYouChose:
          'You enabled single-flight Stampede Protection on Redis. You gained database safety during hot-key expirations at almost zero cost.',
        consequenceNow:
          'When popular cached keys expire, only one request refreshes the database instead of a thundering herd crashing it.',
        futureCarryForwardRisk:
          'Your read layer is well prepared to scale smoothly through future traffic spikes.',
        affectedNodeIds: redisNodes.map((r) => r.id),
      },
    });
  }

  if (circuitBreakers.length > 0) {
    candidates.push({
      finding: {
        id: 'strength-circuit-breaker',
        severity: 'strength',
        category: 'reliability',
        title: 'Circuit Breaker isolates downstream failures',
        whatYouChose:
          'You placed a Circuit Breaker with a fallback mode in front of downstream calls. You gained strong protection against cascading hangs.',
        consequenceNow:
          'If a downstream service stalls, the breaker trips open quickly so your main App Servers stay responsive.',
        futureCarryForwardRisk:
          'Keeps the blast radius contained even as you add more microservices later.',
        affectedNodeIds: circuitBreakers.map((c) => c.id),
      },
    });
  }

  const consequences = candidates.map((c) => c.finding);

  // Build up to 5 counterfactuals from top critical/warning issues that have a suggestionTemplate
  const actionable = candidates
    .filter(
      (c) =>
        c.suggestionTemplate &&
        (c.finding.severity === 'critical' || c.finding.severity === 'warning')
    )
    .sort((a, b) => {
      const rank = { critical: 0, warning: 1, info: 2, strength: 3 };
      return rank[a.finding.severity] - rank[b.finding.severity];
    })
    .slice(0, 5);

  const counterfactuals: CounterfactualSuggestion[] = actionable.map((item) => {
    const tpl = item.suggestionTemplate!;
    const { nodes: mutNodes, edges: mutEdges } = applyMutation(
      nodes,
      edges,
      tpl.suggestedAction
    );
    const mutResult = simulateFn(mutNodes, mutEdges, profile, scenarioId);

    return {
      ...tpl,
      impactDelta: {
        p99DeltaMs: Math.round((mutResult.p99Ms - coreResult.p99Ms) * 100) / 100,
        availabilityDelta:
          Math.round((mutResult.availability - coreResult.availability) * 10000) /
          10000,
        costDeltaMonthly:
          Math.round((mutResult.monthlyCost - coreResult.monthlyCost) * 100) /
          100,
        dataLossImprovement: describeDataLossChange(
          coreResult.dataLossRisk,
          mutResult.dataLossRisk
        ),
      },
    };
  });

  return { consequences, counterfactuals };
}
