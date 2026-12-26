import type { ScenarioId, ScenarioSpec } from '../types/system';

export const SCENARIOS: Record<ScenarioId, ScenarioSpec> = {
  normal: {
    id: 'normal',
    name: 'Steady-State Normal Load',
    shortName: 'Normal',
    severity: 'baseline',
    description:
      'Baseline organic user traffic following your configured read/write and static asset ratios with no infrastructure faults.',
    realWorldExample: 'Typical Tuesday afternoon traffic on a healthy production SaaS.',
    rpsMultiplier: 1,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Verify baseline latency, cost, and consistency before stress-testing failure modes.',
  },

  'viral-spike': {
    id: 'viral-spike',
    name: '8x Viral Traffic Spike',
    shortName: 'Viral Spike',
    severity: 'surge',
    description:
      'A sudden 8x surge in legitimate user requests triggered by a viral post, product launch, or flash sale.',
    realWorldExample: 'Taylor Swift ticket drop or a front-page Hacker News / Product Hunt launch.',
    rpsMultiplier: 8,
    botTrafficRatio: 0,
    hotKeySkew: 0.15,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Auto-scaling compute, CDN static offload, caching, and async queues prevent origin collapse during sudden surges.',
  },

  'cache-stampede': {
    id: 'cache-stampede',
    name: 'Cache Stampede (Thundering Herd)',
    shortName: 'Stampede',
    severity: 'surge',
    description:
      'A hot cache key expires under 2.5x traffic, causing thousands of concurrent cache misses to slam the database simultaneously.',
    realWorldExample: 'Homepage promo TTL expires at noon and 50k users query the SQL primary at once.',
    rpsMultiplier: 2.5,
    botTrafficRatio: 0,
    hotKeySkew: 0.35,
    cacheInvalidationBurst: true,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Enable single-flight stampede protection (request coalescing) or probabilistic early expiration on your cache.',
  },

  'db-primary-crash': {
    id: 'db-primary-crash',
    name: 'Primary Database Crash',
    shortName: 'DB Crash',
    severity: 'chaos',
    description:
      'The primary relational database node suffers a sudden hardware or disk failure and goes offline.',
    realWorldExample: 'Primary PostgreSQL instance kernel-panics during peak business hours.',
    rpsMultiplier: 1,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: true,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Read replicas keep reads alive and enable failover; synchronous replication prevents committed write loss.',
  },

  'hot-shard': {
    id: 'hot-shard',
    name: 'Hot Shard / Celebrity Key Skew',
    shortName: 'Hot Shard',
    severity: 'surge',
    description:
      '85% of all database traffic targets a single key range or timestamp partition, overloading one shard while others sit idle.',
    realWorldExample: 'Justin Bieber tweets or all new writes land on today’s timestamp partition.',
    rpsMultiplier: 2,
    botTrafficRatio: 0,
    hotKeySkew: 0.85,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Use consistent-hash shard keys (not range or timestamp) and add caching in front of celebrity keys.',
  },

  'bot-ddos': {
    id: 'bot-ddos',
    name: 'Automated Bot / DDoS Flood',
    shortName: 'Bot DDoS',
    severity: 'surge',
    description:
      'A 6x traffic flood where 78% of requests are malicious automated scrapers and credential-stuffing bots.',
    realWorldExample: 'Distributed botnet hammering /login and /search endpoints.',
    rpsMultiplier: 6,
    botTrafficRatio: 0.78,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Edge Rate Limiters and API Gateways shed bot traffic before it consumes expensive compute and DB connections.',
  },

  'downstream-hang': {
    id: 'downstream-hang',
    name: 'Downstream Microservice Hang',
    shortName: 'Service Hang',
    severity: 'chaos',
    description:
      'A downstream microservice or third-party payment/auth API hangs for 4,500ms per call without closing TCP connections.',
    realWorldExample: 'External payment provider degrades and holds every checkout worker thread hostage.',
    rpsMultiplier: 1.2,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 4500,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Circuit breakers with cached or degraded fallbacks stop slow dependencies from exhausting upstream thread pools.',
  },

  'cache-node-crash': {
    id: 'cache-node-crash',
    name: 'Cache Node Crash',
    shortName: 'Cache Crash',
    severity: 'chaos',
    description:
      'A Redis cache node crashes, wiping its in-memory keys and forcing cold misses onto the database.',
    realWorldExample: 'Single-node Redis OOM-kills, sending 100% of read traffic to PostgreSQL.',
    rpsMultiplier: 1.5,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: true,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: false,
    learningTakeaway:
      'Run multi-node Redis clusters (instances >= 2) and avoid write-back caching if durability matters.',
  },

  'region-outage': {
    id: 'region-outage',
    name: 'Full Cloud Region Outage',
    shortName: 'Region Outage',
    severity: 'chaos',
    description:
      'An entire cloud availability region (e.g. us-east-1) becomes unreachable due to power or control-plane failure.',
    realWorldExample: 'AWS us-east-1 S3/DynamoDB regional outage taking down single-region apps.',
    rpsMultiplier: 1.3,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: true,
    networkPartition: false,
    learningTakeaway:
      'Multi-region active-active or DNS failover topologies survive full regional blackouts.',
  },

  'network-partition': {
    id: 'network-partition',
    name: 'Cross-AZ Network Partition',
    shortName: 'Net Partition',
    severity: 'chaos',
    description:
      'Packet loss and split-brain network partition isolates storage replicas from each other (CAP theorem test).',
    realWorldExample: 'Top-of-rack switch fiber cut splits primary and replica nodes across zones.',
    rpsMultiplier: 1.1,
    botTrafficRatio: 0,
    hotKeySkew: 0,
    cacheInvalidationBurst: false,
    killPrimaryDb: false,
    killCacheNode: false,
    downstreamHangMs: 0,
    regionOutage: false,
    networkPartition: true,
    learningTakeaway:
      'Under a partition (P), systems must choose Consistency (CP: stall/reject writes) or Availability (AP: risk stale reads).',
  },
};

export const SCENARIO_LIST: ScenarioSpec[] = Object.values(SCENARIOS);
