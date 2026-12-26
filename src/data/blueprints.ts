import type {
  ArchEdge,
  ArchEdgeData,
  ArchNode,
  BlueprintTemplate,
  ComponentType,
  NodeConfig,
} from '../types/system';

function node(
  id: string,
  componentType: ComponentType,
  label: string,
  x: number,
  y: number,
  config: NodeConfig = {}
): ArchNode {
  return {
    id,
    type: 'archNode',
    position: { x, y },
    data: {
      componentType,
      label,
      config,
    },
  };
}

function edge(
  id: string,
  source: string,
  target: string,
  protocol: ArchEdgeData['protocol'] = 'http',
  label?: string
): ArchEdge {
  return {
    id,
    source,
    target,
    data: {
      protocol,
      ...(label ? { label } : {}),
    },
  };
}

export const BLUEPRINTS: BlueprintTemplate[] = [
  // 1. URL SHORTENER
  {
    id: 'url-shortener',
    name: 'URL Shortener (TinyURL / Bitly)',
    category: 'Read-Heavy Web',
    scaleSummary: '100:1 Read/Write · 10K RPS · <40ms P99',
    description:
      'Ultra-fast Base62 short-code redirection with multi-tier caching, rate-limited link creation, and async click-analytics ingestion.',
    keyDecisions: [
      'Pre-generated Base62 keys or Snowflake/KGS ranges avoid DB uniqueness contention at high write rates.',
      'L1 Local Cache + L2 Redis (`lfu`, `stampedeProtection: true`) serve 99% of redirects in <5ms without touching storage.',
      'Click analytics are pushed to Kafka asynchronously so redirects never wait on analytics DB writes.',
    ],
    tradeoffs: [
      'Eventual click counts (1–5s lag) in exchange for sub-40ms redirect P99.',
      'L1 local cache can serve a deleted link for up to 30s until TTL expires.',
    ],
    profile: {
      baseRps: 5000,
      readRatio: 0.98,
      staticRatio: 0.1,
      avgPayloadKb: 2,
      strictAcidRequired: false,
      realTimeRequired: false,
      globalUsers: true,
      budgetMonthly: 4500,
      targetP99Ms: 50,
      targetAvailability: 99.99,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('url-client', 'client', 'Global Users', 80, 240),
      node('url-dns', 'dns', 'Latency DNS', 340, 240, { dnsRouting: 'latency' }),
      node('url-lb', 'load-balancer', 'L7 Load Balancer', 600, 240, { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
      node('url-rl', 'rate-limiter', 'Link Creation Limiter', 600, 80, { rateLimitAlgo: 'token-bucket', rateLimitRps: 8000 }),
      node('url-app', 'app-server', 'Redirect & KGS API', 860, 240, { instances: 5, tier: 'medium', autoScale: true }),
      node('url-l1', 'local-cache', 'In-Memory L1 Cache', 860, 80, { evictionPolicy: 'lfu', cacheTtlSec: 30 }),
      node('url-redis', 'redis-cache', 'Redis Cluster (L2)', 1120, 120, { cacheStrategy: 'cache-aside', evictionPolicy: 'lfu', stampedeProtection: true, cacheTtlSec: 3600 }),
      node('url-db', 'nosql-db', 'Key-Value URL Store', 1120, 280, { nosqlConsistency: 'quorum', replicationMode: 'sync' }),
      node('url-stream', 'event-stream', 'Click Analytics Stream', 1120, 440, { partitions: 8 }),
    ],
    edges: [
      edge('url-e1', 'url-client', 'url-dns', 'http'),
      edge('url-e2', 'url-dns', 'url-lb', 'http'),
      edge('url-e3', 'url-lb', 'url-rl', 'http'),
      edge('url-e4', 'url-lb', 'url-app', 'http'),
      edge('url-e5', 'url-app', 'url-l1', 'tcp'),
      edge('url-e6', 'url-app', 'url-redis', 'tcp'),
      edge('url-e7', 'url-app', 'url-db', 'tcp'),
      edge('url-e8', 'url-app', 'url-stream', 'async'),
    ],
  },

  // 2. SOCIAL NEWS FEED
  {
    id: 'social-news-feed',
    name: 'Social News Feed (X / Instagram)',
    category: 'Social & Fan-Out',
    scaleSummary: '92% Reads · Hybrid Fan-Out · 12K RPS',
    description:
      'Hybrid Fan-Out architecture: Fan-Out on Write pushes normal posts to followers’ Redis timelines; Fan-Out on Read merges celebrity posts at query time.',
    keyDecisions: [
      'CDN + Object Storage offload 100% of images/videos away from feed compute.',
      'Kafka + Worker Pool fan out posts asynchronously so `POST /tweet` returns in <40ms.',
      'Sharded DB (`consistent-hash`) stores posts & follow graphs without single-node bottlenecks.',
    ],
    tradeoffs: [
      'Celebrities (>10K followers) are merged on read, adding ~10ms read compute to avoid 10M-write storms.',
      'Timeline updates are eventually consistent (1–2s propagation).',
    ],
    profile: {
      baseRps: 10000,
      readRatio: 0.92,
      staticRatio: 0.45,
      avgPayloadKb: 36,
      strictAcidRequired: false,
      realTimeRequired: true,
      globalUsers: true,
      budgetMonthly: 14000,
      targetP99Ms: 90,
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('snf-client', 'client', 'Mobile & Web', 80, 240),
      node('snf-dns', 'dns', 'Latency DNS', 340, 240, { dnsRouting: 'latency' }),
      node('snf-cdn', 'cdn', 'Media CDN', 340, 80, { cdnTtlSec: 86400 }),
      node('snf-s3', 'object-storage', 'Media Object Store', 600, 80),
      node('snf-gw', 'api-gateway', 'API Gateway', 600, 240, { rateLimitAlgo: 'sliding-window', rateLimitRps: 15000 }),
      node('snf-app', 'app-server', 'Feed & Post Service', 860, 240, { instances: 8, tier: 'medium', autoScale: true }),
      node('snf-redis', 'redis-cache', 'Timeline Redis Cache', 1120, 120, { cacheStrategy: 'write-through', evictionPolicy: 'lru', stampedeProtection: true, cacheTtlSec: 600 }),
      node('snf-shard', 'sharded-db', 'Sharded Posts DB', 1120, 280, { shardCount: 6, shardKey: 'consistent-hash', replicationMode: 'async' }),
      node('snf-stream', 'event-stream', 'Fan-Out Kafka', 860, 420, { partitions: 12 }),
      node('snf-worker', 'worker-pool', 'Fan-Out Workers', 1120, 420, { instances: 6, autoScale: true }),
    ],
    edges: [
      edge('snf-e1', 'snf-client', 'snf-dns', 'http'),
      edge('snf-e2', 'snf-dns', 'snf-cdn', 'http'),
      edge('snf-e3', 'snf-cdn', 'snf-s3', 'http'),
      edge('snf-e4', 'snf-dns', 'snf-gw', 'http'),
      edge('snf-e5', 'snf-gw', 'snf-app', 'http'),
      edge('snf-e6', 'snf-app', 'snf-redis', 'tcp'),
      edge('snf-e7', 'snf-app', 'snf-shard', 'tcp'),
      edge('snf-e8', 'snf-app', 'snf-stream', 'async'),
      edge('snf-e9', 'snf-stream', 'snf-worker', 'async'),
      edge('snf-e10', 'snf-worker', 'snf-redis', 'tcp'),
    ],
  },

  // 3. REAL-TIME CHAT
  {
    id: 'real-time-chat',
    name: 'Real-Time Chat & Presence (WhatsApp / Slack)',
    category: 'Real-Time Messaging',
    scaleSummary: 'Persistent WebSockets · Ordered Per-Channel · 8K RPS',
    description:
      'Stateful WebSocket gateways paired with Redis session mapping, Kafka per-channel ordering, and LSM-Tree NoSQL message history.',
    keyDecisions: [
      'WebSocket Gateways hold millions of persistent connections; Least Connections LB balances socket count.',
      'Redis tracks `user_id -> gateway_node_id` and online presence heartbeats with short TTLs.',
      'NoSQL wide-column store (Cassandra/DynamoDB) handles high-velocity append-only chat history.',
    ],
    tradeoffs: [
      'Stateful WebSocket servers require graceful connection draining during deploys.',
      'Group chats >1,000 members switch from push fan-out to pull-on-open to avoid presence storms.',
    ],
    profile: {
      baseRps: 7500,
      readRatio: 0.5,
      staticRatio: 0.1,
      avgPayloadKb: 4,
      strictAcidRequired: false,
      realTimeRequired: true,
      globalUsers: true,
      budgetMonthly: 9000,
      targetP99Ms: 65,
      targetAvailability: 99.99,
      targetErrorRate: 0.002,
    },
    nodes: [
      node('rtc-client', 'client', 'Chat Clients', 80, 240),
      node('rtc-lb', 'load-balancer', 'L4/L7 Socket LB', 340, 240, { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
      node('rtc-ws', 'ws-gateway', 'WebSocket Gateways', 600, 240, { instances: 8, tier: 'medium', autoScale: true }),
      node('rtc-redis', 'redis-cache', 'Presence & Session Map', 860, 100, { cacheStrategy: 'write-through', evictionPolicy: 'ttl', cacheTtlSec: 60 }),
      node('rtc-stream', 'event-stream', 'Chat Message Bus', 860, 240, { partitions: 16 }),
      node('rtc-worker', 'worker-pool', 'Delivery & Push Workers', 1120, 240, { instances: 6, autoScale: true }),
      node('rtc-nosql', 'nosql-db', 'Message History Store', 1120, 400, { nosqlConsistency: 'quorum', replicationMode: 'sync' }),
    ],
    edges: [
      edge('rtc-e1', 'rtc-client', 'rtc-lb', 'tcp'),
      edge('rtc-e2', 'rtc-lb', 'rtc-ws', 'tcp'),
      edge('rtc-e3', 'rtc-ws', 'rtc-redis', 'tcp'),
      edge('rtc-e4', 'rtc-ws', 'rtc-stream', 'async'),
      edge('rtc-e5', 'rtc-stream', 'rtc-worker', 'async'),
      edge('rtc-e6', 'rtc-worker', 'rtc-nosql', 'tcp'),
      edge('rtc-e7', 'rtc-worker', 'rtc-ws', 'grpc'),
    ],
  },

  // 4. VIDEO STREAMING
  {
    id: 'video-streaming',
    name: 'Video Streaming & Transcoding (YouTube / Netflix)',
    category: 'Media & Edge',
    scaleSummary: '85% Static Video Bytes · Async DAG Transcoding · Global CDN',
    description:
      'Separates the heavy video data plane (S3 + Multi-CDN adaptive HLS/DASH) from the lightweight metadata control plane and async transcoding pipeline.',
    keyDecisions: [
      'Clients upload directly to Object Storage via pre-signed URLs—never proxy gigabytes through API servers.',
      'Message Queue + GPU Worker Pool split videos into 2-second HLS chunks across 360p/720p/1080p/4K.',
      'Global CDN absorbs 95%+ of video segment reads at the edge.',
    ],
    tradeoffs: [
      'Uploaded videos take 30s–5min to appear in 4K while async transcoding completes.',
      'Multi-CDN egress is the #1 cost driver, requiring aggressive edge caching.',
    ],
    profile: {
      baseRps: 6000,
      readRatio: 0.95,
      staticRatio: 0.8,
      avgPayloadKb: 120,
      strictAcidRequired: false,
      realTimeRequired: false,
      globalUsers: true,
      budgetMonthly: 12000,
      targetP99Ms: 95,
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('vid-client', 'client', 'Viewers & Creators', 80, 240),
      node('vid-dns', 'dns', 'Latency DNS', 340, 240, { dnsRouting: 'latency' }),
      node('vid-cdn', 'cdn', 'Global Video CDN', 600, 80, { cdnTtlSec: 604800 }),
      node('vid-s3', 'object-storage', 'Raw & HLS Video S3', 860, 80),
      node('vid-gw', 'api-gateway', 'Metadata Gateway', 600, 260, { rateLimitAlgo: 'token-bucket', rateLimitRps: 8000 }),
      node('vid-app', 'app-server', 'Catalog & Watch API', 860, 260, { instances: 4, tier: 'medium', autoScale: true }),
      node('vid-redis', 'redis-cache', 'Hot Video Cache', 1120, 200, { cacheStrategy: 'cache-aside', evictionPolicy: 'lfu', stampedeProtection: true, cacheTtlSec: 600 }),
      node('vid-db', 'sql-db', 'Video Metadata SQL', 1120, 340, { tier: 'medium', replicationMode: 'async' }),
      node('vid-mq', 'message-queue', 'Transcode Job Queue', 860, 420, { dlqEnabled: true, idempotent: true }),
      node('vid-worker', 'worker-pool', 'Transcode Workers', 1120, 460, { instances: 6, autoScale: true }),
    ],
    edges: [
      edge('vid-e1', 'vid-client', 'vid-dns', 'http'),
      edge('vid-e2', 'vid-dns', 'vid-cdn', 'http'),
      edge('vid-e3', 'vid-cdn', 'vid-s3', 'http'),
      edge('vid-e4', 'vid-dns', 'vid-gw', 'http'),
      edge('vid-e5', 'vid-gw', 'vid-app', 'http'),
      edge('vid-e6', 'vid-app', 'vid-redis', 'tcp'),
      edge('vid-e7', 'vid-app', 'vid-db', 'tcp'),
      edge('vid-e8', 'vid-app', 'vid-mq', 'async'),
      edge('vid-e9', 'vid-mq', 'vid-worker', 'async'),
      edge('vid-e10', 'vid-worker', 'vid-s3', 'http'),
    ],
  },

  // 5. RIDE-SHARING
  {
    id: 'ride-sharing',
    name: 'Ride-Sharing & Geo-Dispatch (Uber / Lyft)',
    category: 'Geo-Spatial Real-Time',
    scaleSummary: 'Write-Heavy GPS Telemetry · WebSocket Match · Sharded Trips',
    description:
      'High-frequency driver location ingestion via WebSockets + Redis Geo, Kafka telemetry streaming for surge pricing, and ACID trip state machines.',
    keyDecisions: [
      'Ephemeral 4-second GPS pings live in Redis Geo/memory—never hammer primary SQL with raw location pings.',
      'Kafka streams location & demand events to Surge Pricing and ETA workers.',
      'Circuit Breaker isolates flaky third-party Maps/SMS providers so dispatch never hangs.',
    ],
    tradeoffs: [
      'If Redis Geo loses a node, driver positions self-heal within 4 seconds on the next GPS ping.',
      'Strict ACID trip state transitions are sharded by `trip_id` (`consistent-hash`).',
    ],
    profile: {
      baseRps: 8000,
      readRatio: 0.55,
      staticRatio: 0.05,
      avgPayloadKb: 6,
      strictAcidRequired: true,
      realTimeRequired: true,
      globalUsers: true,
      budgetMonthly: 13500,
      targetP99Ms: 80,
      targetAvailability: 99.99,
      targetErrorRate: 0.002,
    },
    nodes: [
      node('rs-client', 'client', 'Riders & Drivers', 80, 240),
      node('rs-dns', 'dns', 'Latency DNS', 340, 240, { dnsRouting: 'latency' }),
      node('rs-ws', 'ws-gateway', 'Location WS Gateway', 600, 120, { instances: 8, autoScale: true }),
      node('rs-gw', 'api-gateway', 'Trip API Gateway', 600, 300, { rateLimitAlgo: 'token-bucket', rateLimitRps: 10000 }),
      node('rs-redis', 'redis-cache', 'Redis Geo Index', 860, 120, { cacheStrategy: 'write-through', evictionPolicy: 'ttl', cacheTtlSec: 30 }),
      node('rs-cb', 'circuit-breaker', 'Maps/ETA Breaker', 860, 240, { circuitBreakerThreshold: 30, fallbackMode: 'cached-fallback' }),
      node('rs-app', 'microservice', 'Dispatch & Trip Svc', 860, 380, { instances: 6, tier: 'medium', autoScale: true }),
      node('rs-shard', 'sharded-db', 'Sharded Trips DB', 1120, 380, { shardCount: 6, shardKey: 'consistent-hash', replicationMode: 'sync' }),
      node('rs-stream', 'event-stream', 'Telemetry & Surge', 1120, 160, { partitions: 12 }),
    ],
    edges: [
      edge('rs-e1', 'rs-client', 'rs-dns', 'http'),
      edge('rs-e2', 'rs-dns', 'rs-ws', 'tcp'),
      edge('rs-e3', 'rs-dns', 'rs-gw', 'http'),
      edge('rs-e4', 'rs-ws', 'rs-redis', 'tcp'),
      edge('rs-e5', 'rs-ws', 'rs-stream', 'async'),
      edge('rs-e6', 'rs-gw', 'rs-cb', 'http'),
      edge('rs-e7', 'rs-cb', 'rs-app', 'grpc'),
      edge('rs-e8', 'rs-app', 'rs-redis', 'tcp'),
      edge('rs-e9', 'rs-app', 'rs-shard', 'tcp'),
    ],
  },

  // 6. PAYMENT LEDGER
  {
    id: 'payment-ledger',
    name: 'Payment Ledger & Transfers (Stripe)',
    category: 'FinTech & Strict ACID',
    scaleSummary: 'Zero Data Loss · Idempotent Retries · Transactional Outbox',
    description:
      'Double-entry financial ledger engineered for RPO = 0, idempotent API retries, synchronous replication, and guaranteed webhook delivery via CDC Outbox.',
    keyDecisions: [
      'Synchronous SQL replication (`replicationMode: "sync"`) guarantees zero lost transactions on primary crash.',
      'Transactional Outbox + CDC (`cdc-outbox`) eliminates dual-write drift between Postgres and Kafka/Queues.',
      'Idempotent Message Queue + DLQ ensures merchant webhooks and receipts never double-fire or silently drop.',
    ],
    tradeoffs: [
      'Synchronous replication adds ~3–8ms to write latency in exchange for RPO = 0 durability.',
      'Cannot use Write-Back caching for balances—only read-through/cache-aside for static merchant configs.',
    ],
    profile: {
      baseRps: 3000,
      readRatio: 0.6,
      staticRatio: 0.05,
      avgPayloadKb: 10,
      strictAcidRequired: true,
      realTimeRequired: false,
      globalUsers: false,
      budgetMonthly: 6500,
      targetP99Ms: 110,
      targetAvailability: 99.99,
      targetErrorRate: 0.001,
    },
    nodes: [
      node('pay-client', 'client', 'Merchants & Checkout', 80, 240),
      node('pay-gw', 'api-gateway', 'Idempotent Gateway', 340, 240, { rateLimitAlgo: 'token-bucket', rateLimitRps: 5000 }),
      node('pay-cb', 'circuit-breaker', 'Card Network Breaker', 600, 120, { circuitBreakerThreshold: 25, fallbackMode: 'fail-fast' }),
      node('pay-app', 'app-server', 'Ledger API', 600, 280, { instances: 5, tier: 'medium', autoScale: true }),
      node('pay-db', 'sql-db', 'Primary Ledger SQL', 860, 280, { tier: 'large', replicationMode: 'sync' }),
      node('pay-rep', 'read-replica', 'Audit Read Replica', 860, 120, { replicationMode: 'sync' }),
      node('pay-cdc', 'cdc-outbox', 'Debezium CDC Outbox', 1120, 280),
      node('pay-mq', 'message-queue', 'Webhook Queue (DLQ)', 1120, 420, { dlqEnabled: true, idempotent: true }),
      node('pay-worker', 'worker-pool', 'Webhook Workers', 1380, 420, { instances: 4, autoScale: true }),
      node('pay-obs', 'observability', 'Audit & Tracing', 860, 440),
    ],
    edges: [
      edge('pay-e1', 'pay-client', 'pay-gw', 'http'),
      edge('pay-e2', 'pay-gw', 'pay-cb', 'http'),
      edge('pay-e3', 'pay-gw', 'pay-app', 'http'),
      edge('pay-e4', 'pay-app', 'pay-db', 'tcp'),
      edge('pay-e5', 'pay-db', 'pay-rep', 'replication'),
      edge('pay-e6', 'pay-db', 'pay-cdc', 'replication'),
      edge('pay-e7', 'pay-cdc', 'pay-mq', 'async'),
      edge('pay-e8', 'pay-mq', 'pay-worker', 'async'),
      edge('pay-e9', 'pay-app', 'pay-obs', 'async'),
    ],
  },

  // 7. E-COMMERCE FLASH SALE
  {
    id: 'flash-sale-ecommerce',
    name: 'E-Commerce Flash Sale (Prime Day)',
    category: 'High-Concurrency Commerce',
    scaleSummary: '10x Burst Absorption · Bot Shield · Atomic Inventory',
    description:
      'Survives 100K-user flash drops by shedding bots at the edge, caching hot SKUs in L1+L2, and queuing checkout fulfillment asynchronously.',
    keyDecisions: [
      'CDN + Rate Limiter (`sliding-window`) block scalper bots before they touch inventory.',
      'Redis Cache (`stampedeProtection: true`) handles atomic inventory decrements and hot product pages.',
      'Message Queue + Worker Pool level checkout spikes so SQL never hits connection exhaustion.',
    ],
    tradeoffs: [
      'Order confirmation is asynchronous ("Order Received -> Confirmed in 2s") to protect DB throughput.',
    ],
    profile: {
      baseRps: 6500,
      readRatio: 0.85,
      staticRatio: 0.4,
      avgPayloadKb: 24,
      strictAcidRequired: true,
      realTimeRequired: false,
      globalUsers: true,
      budgetMonthly: 9500,
      targetP99Ms: 110,
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('fs-client', 'client', 'Shoppers & Bots', 80, 240),
      node('fs-cdn', 'cdn', 'Catalog Edge CDN', 340, 120, { cdnTtlSec: 3600 }),
      node('fs-rl', 'rate-limiter', 'Bot Shield Limiter', 340, 280, { rateLimitAlgo: 'sliding-window', rateLimitRps: 12000 }),
      node('fs-lb', 'load-balancer', 'L7 Load Balancer', 600, 240, { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
      node('fs-app', 'app-server', 'Storefront & Cart API', 860, 240, { instances: 6, tier: 'medium', autoScale: true }),
      node('fs-redis', 'redis-cache', 'SKU & Inventory Redis', 1120, 100, { cacheStrategy: 'write-through', evictionPolicy: 'lfu', stampedeProtection: true, cacheTtlSec: 300 }),
      node('fs-shard', 'sharded-db', 'Sharded Orders DB', 1120, 260, { shardCount: 4, shardKey: 'consistent-hash', replicationMode: 'sync' }),
      node('fs-mq', 'message-queue', 'Checkout Queue', 860, 420, { dlqEnabled: true, idempotent: true }),
      node('fs-worker', 'worker-pool', 'Fulfillment Workers', 1120, 420, { instances: 5, autoScale: true }),
    ],
    edges: [
      edge('fs-e1', 'fs-client', 'fs-cdn', 'http'),
      edge('fs-e2', 'fs-client', 'fs-rl', 'http'),
      edge('fs-e3', 'fs-rl', 'fs-lb', 'http'),
      edge('fs-e4', 'fs-lb', 'fs-app', 'http'),
      edge('fs-e5', 'fs-app', 'fs-redis', 'tcp'),
      edge('fs-e6', 'fs-app', 'fs-shard', 'tcp'),
      edge('fs-e7', 'fs-app', 'fs-mq', 'async'),
      edge('fs-e8', 'fs-mq', 'fs-worker', 'async'),
      edge('fs-e9', 'fs-worker', 'fs-shard', 'tcp'),
    ],
  },

  // 8. DISTRIBUTED SEARCH
  {
    id: 'distributed-search',
    name: 'Distributed Full-Text Search (Algolia / Elastic)',
    category: 'Search & Indexing',
    scaleSummary: 'Inverted Index · Autocomplete Cache · CDC Async Indexing',
    description:
      'Low-latency autocomplete and faceted search powered by an Inverted Search Index fed asynchronously via CDC Outbox and Kafka.',
    keyDecisions: [
      'Source-of-truth writes commit to SQL, then CDC Outbox streams changes to Kafka -> Indexer Workers -> Search Index.',
      'Redis caches top 1% head queries ("iphone", "shoes") so 40% of search traffic never hits the inverted index.',
      'Circuit Breaker degrades gracefully to popular cached results if the Search cluster is under heavy re-indexing.',
    ],
    tradeoffs: [
      'Search index lags primary SQL writes by 1–3 seconds (near-real-time consistency).',
    ],
    profile: {
      baseRps: 4500,
      readRatio: 0.94,
      staticRatio: 0.05,
      avgPayloadKb: 18,
      strictAcidRequired: false,
      realTimeRequired: false,
      globalUsers: false,
      budgetMonthly: 6000,
      targetP99Ms: 75,
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('ds-client', 'client', 'Search Users', 80, 240),
      node('ds-gw', 'api-gateway', 'Search Gateway', 340, 240, { rateLimitAlgo: 'sliding-window', rateLimitRps: 8000 }),
      node('ds-app', 'app-server', 'Query & Rank API', 600, 240, { instances: 5, tier: 'medium', autoScale: true }),
      node('ds-redis', 'redis-cache', 'Top-Query Cache', 860, 100, { cacheStrategy: 'cache-aside', evictionPolicy: 'lfu', stampedeProtection: true, cacheTtlSec: 300 }),
      node('ds-cb', 'circuit-breaker', 'Index Breaker', 860, 240, { circuitBreakerThreshold: 35, fallbackMode: 'cached-fallback' }),
      node('ds-search', 'search-index', 'Inverted Search Cluster', 1120, 240),
      node('ds-db', 'sql-db', 'Source of Truth SQL', 600, 420, { tier: 'medium', replicationMode: 'sync' }),
      node('ds-cdc', 'cdc-outbox', 'CDC Outbox', 860, 420),
      node('ds-worker', 'worker-pool', 'Index Sync Workers', 1120, 420, { instances: 4, autoScale: true }),
    ],
    edges: [
      edge('ds-e1', 'ds-client', 'ds-gw', 'http'),
      edge('ds-e2', 'ds-gw', 'ds-app', 'http'),
      edge('ds-e3', 'ds-app', 'ds-redis', 'tcp'),
      edge('ds-e4', 'ds-app', 'ds-cb', 'http'),
      edge('ds-e5', 'ds-cb', 'ds-search', 'http'),
      edge('ds-e6', 'ds-db', 'ds-cdc', 'replication'),
      edge('ds-e7', 'ds-cdc', 'ds-worker', 'async'),
      edge('ds-e8', 'ds-worker', 'ds-search', 'http'),
    ],
  },

  // 9. NOTIFICATION SYSTEM
  {
    id: 'notification-system',
    name: 'Multi-Channel Notification Platform',
    category: 'Async & Event-Driven',
    scaleSummary: 'Priority Queues · Rate-Limited Providers · Zero Spam',
    description:
      'Delivers millions of Push, SMS, and Email alerts reliably with user-preference caching, per-tenant rate limiting, and DLQ retry isolation.',
    keyDecisions: [
      'Separate queues/workers prevent slow Email SMTP servers from blocking urgent OTP SMS messages.',
      'Idempotency keys prevent duplicate "Your package shipped" notifications during worker retries.',
      'Circuit Breakers protect against third-party Twilio/FCM outages.',
    ],
    tradeoffs: [
      'Marketing blasts are intentionally throttled behind transactional OTP queues.',
    ],
    profile: {
      baseRps: 4000,
      readRatio: 0.3,
      staticRatio: 0.05,
      avgPayloadKb: 6,
      strictAcidRequired: false,
      realTimeRequired: false,
      globalUsers: true,
      budgetMonthly: 5500,
      targetP99Ms: 140,
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
    },
    nodes: [
      node('ns-client', 'client', 'Upstream Services', 80, 240),
      node('ns-gw', 'api-gateway', 'Notify API Gateway', 340, 240, { rateLimitAlgo: 'token-bucket', rateLimitRps: 8000 }),
      node('ns-app', 'app-server', 'Preference & Router', 600, 240, { instances: 4, tier: 'medium', autoScale: true }),
      node('ns-redis', 'redis-cache', 'User Opt-Out & Dedup', 860, 100, { cacheStrategy: 'cache-aside', evictionPolicy: 'lru', cacheTtlSec: 600 }),
      node('ns-mq', 'message-queue', 'Priority Queue + DLQ', 860, 260, { dlqEnabled: true, idempotent: true }),
      node('ns-worker', 'worker-pool', 'Channel Dispatchers', 1120, 260, { instances: 6, autoScale: true }),
      node('ns-cb', 'circuit-breaker', 'APNs/Twilio Breaker', 1380, 260, { circuitBreakerThreshold: 40, fallbackMode: 'degraded-response' }),
      node('ns-obs', 'observability', 'Delivery Telemetry', 1120, 420),
    ],
    edges: [
      edge('ns-e1', 'ns-client', 'ns-gw', 'http'),
      edge('ns-e2', 'ns-gw', 'ns-app', 'http'),
      edge('ns-e3', 'ns-app', 'ns-redis', 'tcp'),
      edge('ns-e4', 'ns-app', 'ns-mq', 'async'),
      edge('ns-e5', 'ns-mq', 'ns-worker', 'async'),
      edge('ns-e6', 'ns-worker', 'ns-cb', 'http'),
      edge('ns-e7', 'ns-worker', 'ns-obs', 'async'),
    ],
  },

  // 10. DISTRIBUTED RATE LIMITER
  {
    id: 'distributed-rate-limiter',
    name: 'Global Distributed Rate Limiter (Cloudflare / Envoy)',
    category: 'Edge & Traffic Control',
    scaleSummary: '<5ms Overhead · L1 Local + Redis Lua · Fail-Open Resilience',
    description:
      'High-throughput edge throttling using local in-memory token-bucket batching synced asynchronously with regional Redis clusters.',
    keyDecisions: [
      'L1 Local Cache batches 10–50 tokens per key in RAM to avoid a Redis round-trip on every single HTTP request.',
      'Redis atomic Lua scripts execute Sliding Window / Token Bucket checks without race conditions.',
      'Circuit Breaker fails-open (`degraded-response`) if Redis crashes, so a limiter outage never takes down the entire API.',
    ],
    tradeoffs: [
      'Local token batching trades ~2% strict global accuracy for a 10x reduction in Redis network calls.',
    ],
    profile: {
      baseRps: 15000,
      readRatio: 0.7,
      staticRatio: 0.1,
      avgPayloadKb: 4,
      strictAcidRequired: false,
      realTimeRequired: true,
      globalUsers: true,
      budgetMonthly: 11000,
      targetP99Ms: 45,
      targetAvailability: 99.99,
      targetErrorRate: 0.002,
    },
    nodes: [
      node('drl-client', 'client', 'Global API Traffic', 80, 240),
      node('drl-dns', 'dns', 'Anycast / Latency DNS', 340, 240, { dnsRouting: 'latency' }),
      node('drl-mr', 'multi-region', 'Regional Edge PoPs', 600, 100, { multiRegionMode: 'active-active' }),
      node('drl-rl', 'rate-limiter', 'Envoy Edge Limiter', 600, 260, { rateLimitAlgo: 'sliding-window', rateLimitRps: 25000 }),
      node('drl-l1', 'local-cache', 'Local Token Batch', 860, 120, { evictionPolicy: 'lru', cacheTtlSec: 15 }),
      node('drl-cb', 'circuit-breaker', 'Fail-Open Breaker', 860, 260, { circuitBreakerThreshold: 25, fallbackMode: 'degraded-response' }),
      node('drl-redis', 'redis-cache', 'Redis Counter Cluster', 1120, 260, { cacheStrategy: 'write-through', evictionPolicy: 'ttl', cacheTtlSec: 60 }),
      node('drl-app', 'app-server', 'Protected Backend API', 860, 420, { instances: 6, tier: 'medium', autoScale: true }),
      node('drl-obs', 'observability', '429 & Abuse Metrics', 1120, 420),
    ],
    edges: [
      edge('drl-e1', 'drl-client', 'drl-dns', 'http'),
      edge('drl-e2', 'drl-dns', 'drl-mr', 'http'),
      edge('drl-e3', 'drl-dns', 'drl-rl', 'http'),
      edge('drl-e4', 'drl-rl', 'drl-l1', 'tcp'),
      edge('drl-e5', 'drl-rl', 'drl-cb', 'tcp'),
      edge('drl-e6', 'drl-cb', 'drl-redis', 'tcp'),
      edge('drl-e7', 'drl-rl', 'drl-app', 'http'),
      edge('drl-e8', 'drl-rl', 'drl-obs', 'async'),
    ],
  },
];

// ============================================================================
// COMPENDIUM REFERENCE DATA
// ============================================================================
export const LATENCY_REFERENCE_NUMBERS: Array<{
  operation: string;
  latency: string;
  notes: string;
}> = [
  { operation: 'L1 CPU Cache Reference', latency: '~1 ns', notes: 'In-core register/cache speed; baseline unit.' },
  { operation: 'Main Memory (RAM) Reference', latency: '~100 ns', notes: '100x slower than L1; why in-process L1 caches are blazing fast.' },
  { operation: 'Compress 1 KB with LZ4 / Snappy', latency: '~3 µs', notes: 'Almost always cheaper than sending uncompressed bytes over a network.' },
  { operation: 'NVMe SSD Random Read (4 KB)', latency: '~25–100 µs', notes: 'Modern cloud NVMe is 100x faster than spinning HDDs (~10 ms).' },
  { operation: 'Same-AZ Network Round Trip', latency: '~0.3–0.5 ms', notes: 'Redis GET or microservice gRPC call inside one Availability Zone.' },
  { operation: 'Cross-AZ Network Round Trip', latency: '~1–2 ms', notes: 'Synchronous SQL replication across AZs adds ~1–2ms per commit.' },
  { operation: 'Indexed PostgreSQL Query (SSD)', latency: '~1–5 ms', notes: 'Assumes warm buffer pool / B-Tree index hit.' },
  { operation: 'Unindexed Full Table Scan (10M rows)', latency: '~200–2,000 ms', notes: 'Primary cause of DB connection pool exhaustion.' },
  { operation: 'Cross-Coast US Packet (NYC <-> SF)', latency: '~65–75 ms', notes: 'Bound by speed of light in fiber; why CDNs & Multi-Region matter.' },
  { operation: 'Trans-Atlantic Packet (US <-> EU)', latency: '~75–90 ms', notes: 'Cross-region synchronous consensus pays this on every write.' },
  { operation: 'Mobile 4G Cold TLS + TCP Handshake', latency: '~100–180 ms', notes: 'Use HTTP/2 or HTTP/3 Keep-Alive to pay this once, not per request.' },
];

export const STORAGE_COMPARISON_MATRIX: Array<{
  system: string;
  model: string;
  consistency: string;
  bestFor: string;
  avoidFor: string;
}> = [
  {
    system: 'PostgreSQL / MySQL',
    model: 'Relational (B-Tree + WAL)',
    consistency: 'Strong ACID (Single-Node / Sync Replica)',
    bestFor: 'Payments, orders, user auth, relational joins, strict invariants.',
    avoidFor: '100K+ writes/sec on a single node, raw media blobs, schemaless logs.',
  },
  {
    system: 'Redis',
    model: 'In-Memory Key-Value & Data Structures',
    consistency: 'Fast Primary-Replica (Async by default)',
    bestFor: 'Caching, rate-limiting counters, leaderboards, pub/sub, sessions.',
    avoidFor: 'Durable source-of-truth financial ledgers or multi-TB cold datasets.',
  },
  {
    system: 'DynamoDB',
    model: 'Managed Key-Value / Document',
    consistency: 'Tunable (Eventual default, Strong opt-in)',
    bestFor: 'Predictable single-digit ms latency at massive scale, serverless apps.',
    avoidFor: 'Ad-hoc multi-attribute analytics or complex cross-entity joins.',
  },
  {
    system: 'Apache Cassandra',
    model: 'Leaderless Wide-Column (LSM-Tree)',
    consistency: 'Tunable Quorum (AP / PA-EL default)',
    bestFor: 'Ultra-high write throughput (IoT, chat history, time-series), multi-region.',
    avoidFor: 'Strict ACID transactions, frequent updates/deletes (tombstones), joins.',
  },
  {
    system: 'MongoDB',
    model: 'Document Store (BSON)',
    consistency: 'Tunable (Strong on Primary)',
    bestFor: 'Rapidly evolving nested schemas, content catalogs, user profiles.',
    avoidFor: 'Heavy normalized multi-collection relational reporting.',
  },
  {
    system: 'Amazon S3 / Object Storage',
    model: 'Distributed Immutable Blob Store',
    consistency: 'Strong Read-After-Write',
    bestFor: 'Images, 4K videos, backups, static bundles, Parquet data lakes.',
    avoidFor: 'Sub-10ms row-level updates or transactional locks.',
  },
  {
    system: 'Elasticsearch / OpenSearch',
    model: 'Distributed Inverted Index',
    consistency: 'Near-Real-Time (1s refresh)',
    bestFor: 'Full-text search, fuzzy matching, autocomplete, faceted filters, log search.',
    avoidFor: 'Primary source-of-truth database (use CDC from SQL/NoSQL).',
  },
  {
    system: 'Apache Kafka',
    model: 'Partitioned Append-Only Log',
    consistency: 'Strict ordering per partition',
    bestFor: 'Event streaming, CDC pipelines, decoupling microservices, replayable logs.',
    avoidFor: 'Random-access point lookups by ID.',
  },
];

export const CAP_PACELC_CASES: Array<{
  system: string;
  cap: string;
  pacelc: string;
  explanation: string;
}> = [
  {
    system: 'PostgreSQL (with Sync Standby)',
    cap: 'CP',
    pacelc: 'PC/EC',
    explanation:
      'During a partition (P), refuses to acknowledge writes without sync quorum to preserve Consistency (C). Even without partitions (E), pays replication latency for Consistency (C).',
  },
  {
    system: 'Google Spanner',
    cap: 'CP',
    pacelc: 'PC/EC',
    explanation:
      'Uses Paxos + TrueTime atomic clocks to guarantee global external consistency; sacrifices write availability during a majority partition and pays commit-wait latency normally.',
  },
  {
    system: 'Apache Cassandra (Default)',
    cap: 'AP',
    pacelc: 'PA/EL',
    explanation:
      'Leaderless ring continues accepting writes on any reachable node during a partition (A), and defaults to low-latency eventual reads (L) when healthy.',
  },
  {
    system: 'Amazon DynamoDB (Default)',
    cap: 'AP',
    pacelc: 'PA/EL',
    explanation:
      'Prioritizes availability and single-digit ms read latency via eventual reads by default, though callers can opt into Strongly Consistent Reads per request.',
  },
  {
    system: 'ZooKeeper / etcd',
    cap: 'CP',
    pacelc: 'PC/EC',
    explanation:
      'Raft/Zab consensus requires a strict majority quorum. If partitioned from the majority, the minority side rejects writes and leader leases to prevent split-brain.',
  },
  {
    system: 'Redis Cluster (Default Async)',
    cap: 'AP (with caveats)',
    pacelc: 'PA/EL',
    explanation:
      'Prioritizes ultra-low latency (EL) by replicating asynchronously; during a partition, a promoted replica may lose un-replicated writes from the old primary.',
  },
];
