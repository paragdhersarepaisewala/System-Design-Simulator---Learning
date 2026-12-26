import type {
  ArchEdge,
  ArchEdgeData,
  ArchNode,
  ComponentType,
  CustomProjectSpec,
  EpochSpec,
  NodeConfig,
  ScenarioId,
  SelfProjectPreset,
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
      addedInEpoch: 1,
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

function buildStandardStarter(prefix: string, dbLabel: string): {
  nodes: ArchNode[];
  edges: ArchEdge[];
} {
  return {
    nodes: [
      node(`${prefix}-client`, 'client', 'Clients', 80, 200),
      node(`${prefix}-dns`, 'dns', 'DNS', 340, 200, { dnsRouting: 'simple' }),
      node(`${prefix}-app`, 'app-server', 'Core API', 600, 200, {
        instances: 1,
        tier: 'small',
        autoScale: false,
      }),
      node(`${prefix}-db`, 'sql-db', dbLabel, 860, 200, {
        tier: 'small',
        replicationMode: 'none',
      }),
    ],
    edges: [
      edge(`${prefix}-e1`, `${prefix}-client`, `${prefix}-dns`, 'http'),
      edge(`${prefix}-e2`, `${prefix}-dns`, `${prefix}-app`, 'http'),
      edge(`${prefix}-e3`, `${prefix}-app`, `${prefix}-db`, 'tcp'),
    ],
  };
}

const payflowStarter = buildStandardStarter('pf', 'Ledger SQL DB');
const pulsestreamStarter = buildStandardStarter('ps', 'Feed SQL DB');
const swiftrideStarter = buildStandardStarter('sr', 'Dispatch SQL DB');
const cartnovaStarter = buildStandardStarter('cn', 'Catalog & Orders DB');

export const SELF_PROJECT_PRESETS: SelfProjectPreset[] = [
  // ============================================================================
  // 1. PAYFLOW — FINTECH PAYMENT & LEDGER
  // ============================================================================
  {
    id: 'payflow',
    name: 'PayFlow',
    domain: 'FinTech Payments & Double-Entry Ledger',
    tagline: 'Zero-data-loss money movement from startup wallet to global card processor.',
    description:
      'Build a payment & digital wallet app where every single penny must be saved safely. You will start simple and step-by-step add backups, spam protection, background queues, and global regions as your users grow 100,000x.',
    accentColor: '#10b981',
    starterNodes: payflowStarter.nodes,
    starterEdges: payflowStarter.edges,
    epochs: [
      {
        epoch: 1,
        title: 'Epoch 1: Seed Launch & First Merchants',
        scaleLabel: 'Early Beta',
        dauLabel: '500 DAU',
        businessContext:
          'You just signed your first 15 small shops! Money is tight right now, and you need a strict, trustworthy SQL Database to track every dollar accurately without overspending.',
        carryForwardWatchouts: [
          'Keep money balances in a strict SQL Database—never use a loose NoSQL database for bank balances.',
          'Don’t buy expensive multi-region servers yet while you only have 500 daily users.',
        ],
        mentorBriefing:
          'Start simple and clean: keep your single-region SQL Database, set your App Server to 2 instances (or medium tier) so it stays reliable, and stay under the $450/mo budget.',
        profile: {
          baseRps: 45,
          readRatio: 0.6,
          staticRatio: 0.1,
          avgPayloadKb: 8,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 450,
          targetP99Ms: 200,
          targetAvailability: 99.5,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal'],
      },
      {
        epoch: 2,
        title: 'Epoch 2: Series A Growth & Zero-Data-Loss Mandate',
        scaleLabel: 'Product-Market Fit',
        dauLabel: '50K DAU',
        businessContext:
          'Businesses now process $4M every day on PayFlow! If your main Database crashes and loses even a split-second of payments, customers lose money. Plus, bots are probing your login page.',
        carryForwardWatchouts: [
          'Asynchronous copying leaves a tiny window where a crash could lose recent payments—turn on Synchronous copying!',
          'Unprotected login and transfer pages let spam bots flood your Database.',
        ],
        mentorBriefing:
          'Add a Load Balancer, turn on Synchronous replication (`replicationMode: "sync"`) on your SQL DB, add a Read Replica for dashboards, and put a Rate Limiter at the front door.',
        profile: {
          baseRps: 450,
          readRatio: 0.65,
          staticRatio: 0.1,
          avgPayloadKb: 10,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 1600,
          targetP99Ms: 140,
          targetAvailability: 99.95,
          targetErrorRate: 0.002,
        },
        requiredScenarios: ['normal', 'db-primary-crash', 'bot-ddos'],
      },
      {
        epoch: 3,
        title: 'Epoch 3: Payroll Fridays & Webhook Storms',
        scaleLabel: 'Scale-Up',
        dauLabel: '500K DAU',
        businessContext:
          'Every Friday morning, companies run payroll all at once, causing 10x traffic spikes. Meanwhile, slow fraud-check and receipt-email partner services are making checkout freeze.',
        carryForwardWatchouts: [
          'Making users wait for slow partner services freezes your App Servers during rushes.',
          'Retrying a failed payment job without an Idempotency check can double-charge a customer!',
        ],
        mentorBriefing:
          'Move slow receipts and notifications into a Message Queue (`idempotent: true`, `dlqEnabled: true`) + Worker Pool (+ CDC Outbox if needed), and add a Circuit Breaker so slow partners can’t freeze your app.',
        profile: {
          baseRps: 1800,
          readRatio: 0.6,
          staticRatio: 0.1,
          avgPayloadKb: 12,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 4200,
          targetP99Ms: 120,
          targetAvailability: 99.95,
          targetErrorRate: 0.002,
        },
        requiredScenarios: ['normal', 'viral-spike', 'downstream-hang'],
      },
      {
        epoch: 4,
        title: 'Epoch 4: Write-Sharded Ledger',
        scaleLabel: 'Hypergrowth',
        dauLabel: '5M DAU',
        businessContext:
          'One SQL Database can no longer keep up with all the incoming payments! Worse, one giant customer ("MegaCorp") creates 40% of all traffic on a single account.',
        carryForwardWatchouts: [
          'Splitting by date ("today’s payments") puts 100% of today’s traffic on one shard—use Consistent Hashing instead.',
          'If a popular merchant’s cached settings expire at once, a Cache Stampede can knock over your database.',
        ],
        mentorBriefing:
          'Upgrade to a Sharded DB (`consistent-hash`, 4–6 shards), add a Redis Cache with Stampede Protection (`stampedeProtection: true`), and add Observability to spot hot-spots early.',
        profile: {
          baseRps: 5500,
          readRatio: 0.58,
          staticRatio: 0.1,
          avgPayloadKb: 14,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 9000,
          targetP99Ms: 100,
          targetAvailability: 99.99,
          targetErrorRate: 0.001,
        },
        requiredScenarios: ['normal', 'hot-shard', 'cache-stampede'],
      },
      {
        epoch: 5,
        title: 'Epoch 5: Global Sovereign Multi-Region',
        scaleLabel: 'Global Scale',
        dauLabel: '50M DAU',
        businessContext:
          'PayFlow now serves North America, Europe, and Asia. Even if an entire cloud region goes dark, card payments must keep working smoothly.',
        carryForwardWatchouts: [
          'Simple DNS is too slow to switch regions during a blackout—use Latency or Failover DNS.',
          'Keep Circuit Breakers and Observability active across your global stack.',
        ],
        mentorBriefing:
          'Add Multi-Region (`active-active`), switch DNS to `latency`, add a CDN for static portals, and keep your Circuit Breaker + Observability ready to survive a Region Outage & Network Partition.',
        profile: {
          baseRps: 12000,
          readRatio: 0.6,
          staticRatio: 0.15,
          avgPayloadKb: 14,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: true,
          budgetMonthly: 18000,
          targetP99Ms: 95,
          targetAvailability: 99.99,
          targetErrorRate: 0.001,
        },
        requiredScenarios: ['normal', 'region-outage', 'network-partition', 'viral-spike'],
      },
    ],
  },

  // ============================================================================
  // 2. PULSESTREAM — REAL-TIME SOCIAL & LIVE FEED
  // ============================================================================
  {
    id: 'pulsestream',
    name: 'PulseStream',
    domain: 'Real-Time Social Feed & Creator Platform',
    tagline: 'Sub-100ms timelines, viral media delivery, and celebrity fan-out at scale.',
    description:
      'Design a lively social media app where 9 out of 10 actions are reading feeds, watching videos, and seeing live comments—and where a single celebrity post can trigger a huge viral rush.',
    accentColor: '#3b82f6',
    starterNodes: pulsestreamStarter.nodes,
    starterEdges: pulsestreamStarter.edges,
    epochs: [
      {
        epoch: 1,
        title: 'Epoch 1: Campus Beta',
        scaleLabel: 'Early Beta',
        dauLabel: '500 DAU',
        businessContext:
          'A few hundred college students are posting photos and scrolling their feed. Keep your setup simple and affordable while you test the idea.',
        carryForwardWatchouts: [
          'Saving big photos directly inside a SQL Database fills it up fast—plan to add Object Storage as you grow.',
        ],
        mentorBriefing:
          'Keep your DNS, App Server, and SQL Database healthy and stay under the $400/mo budget.',
        profile: {
          baseRps: 80,
          readRatio: 0.9,
          staticRatio: 0.35,
          avgPayloadKb: 40,
          strictAcidRequired: false,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 400,
          targetP99Ms: 200,
          targetAvailability: 99.5,
          targetErrorRate: 0.01,
        },
        requiredScenarios: ['normal'],
      },
      {
        epoch: 2,
        title: 'Epoch 2: Creator Media & Edge Offload',
        scaleLabel: 'Product-Market Fit',
        dauLabel: '50K DAU',
        businessContext:
          'Creators are uploading thousands of photos every day, and everyone reading the same popular feeds is slowing down your single SQL Database.',
        carryForwardWatchouts: [
          'Making your App Servers send big photos wastes money and slows down pages.',
          'Without Stampede Protection, an expiring popular feed key can slam your Database.',
        ],
        mentorBriefing:
          'Add a CDN + Object Storage for photos, a Redis Cache (`stampedeProtection: true`) for popular feeds, and a Read Replica (plus a Load Balancer if needed).',
        profile: {
          baseRps: 900,
          readRatio: 0.92,
          staticRatio: 0.45,
          avgPayloadKb: 48,
          strictAcidRequired: false,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 1800,
          targetP99Ms: 120,
          targetAvailability: 99.9,
          targetErrorRate: 0.01,
        },
        requiredScenarios: ['normal', 'viral-spike', 'cache-stampede'],
      },
      {
        epoch: 3,
        title: 'Epoch 3: Live Reactions & Bot Scrapers',
        scaleLabel: 'Scale-Up',
        dauLabel: '500K DAU',
        businessContext:
          'Users now expect live comments and likes to pop up instantly without refreshing, while automated scraper bots are hammering public profiles.',
        carryForwardWatchouts: [
          'If your single Redis Cache node crashes, 10x traffic hits your Database all at once.',
          'Without a Rate Limiter, scraper bots eat up your servers.',
        ],
        mentorBriefing:
          'Add a WebSocket Gateway for live updates, a Rate Limiter to block bots, a Local Cache (L1) alongside Redis (L2), and an Event Stream for background feed updates.',
        profile: {
          baseRps: 3200,
          readRatio: 0.92,
          staticRatio: 0.45,
          avgPayloadKb: 36,
          strictAcidRequired: false,
          realTimeRequired: true,
          globalUsers: false,
          budgetMonthly: 4500,
          targetP99Ms: 90,
          targetAvailability: 99.9,
          targetErrorRate: 0.01,
        },
        requiredScenarios: ['normal', 'bot-ddos', 'cache-node-crash'],
      },
      {
        epoch: 4,
        title: 'Epoch 4: Celebrity Fan-Out & Hot Shards',
        scaleLabel: 'Hypergrowth',
        dauLabel: '5M DAU',
        businessContext:
          'Pop stars with 15 million followers just joined! Every time they post, millions of fans load that exact same post, overheating one Database shard.',
        carryForwardWatchouts: [
          'Splitting data purely by author puts all of a celebrity’s fans onto one overloaded shard—pair Sharding with Caching!',
        ],
        mentorBriefing:
          'Upgrade to a Sharded DB (`consistent-hash`, 6+ shards) or NoSQL, backed by Local Cache + Redis Cache + Event Stream + Worker Pool.',
        profile: {
          baseRps: 8500,
          readRatio: 0.93,
          staticRatio: 0.45,
          avgPayloadKb: 32,
          strictAcidRequired: false,
          realTimeRequired: true,
          globalUsers: true,
          budgetMonthly: 10500,
          targetP99Ms: 80,
          targetAvailability: 99.95,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'hot-shard', 'viral-spike'],
      },
      {
        epoch: 5,
        title: 'Epoch 5: Global Cultural Moments',
        scaleLabel: 'Global Scale',
        dauLabel: '50M DAU',
        businessContext:
          'Global live events like the World Cup bring huge traffic from every continent at once. Even if an entire cloud region goes offline, users should still see their feed.',
        carryForwardWatchouts: [
          'Use Circuit Breakers with `cached-fallback` so users see cached posts instead of an error screen.',
        ],
        mentorBriefing:
          'Turn on Multi-Region (`active-active`), Latency DNS, CDN, Circuit Breakers, and Observability across your stack.',
        profile: {
          baseRps: 18000,
          readRatio: 0.93,
          staticRatio: 0.5,
          avgPayloadKb: 30,
          strictAcidRequired: false,
          realTimeRequired: true,
          globalUsers: true,
          budgetMonthly: 22000,
          targetP99Ms: 75,
          targetAvailability: 99.99,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'region-outage', 'viral-spike', 'network-partition'],
      },
    ],
  },

  // ============================================================================
  // 3. SWIFTRIDE — GEO-SPATIAL RIDE-HAILING & DISPATCH
  // ============================================================================
  {
    id: 'swiftride',
    name: 'SwiftRide',
    domain: 'Real-Time Geo-Spatial Ride Dispatch',
    tagline: 'Ingest millions of driver GPS pings/min and match riders in <100ms.',
    description:
      'Build a ride-hailing app where drivers send constant GPS location updates, riders watch cars move live on a map, and rush-hour surges test your speed.',
    accentColor: '#f59e0b',
    starterNodes: swiftrideStarter.nodes,
    starterEdges: swiftrideStarter.edges,
    epochs: [
      {
        epoch: 1,
        title: 'Epoch 1: Single-City Pilot',
        scaleLabel: 'Early Beta',
        dauLabel: '500 DAU',
        businessContext:
          'You launched in one city with 50 drivers and 500 riders. Drivers send their GPS location every 5 seconds.',
        carryForwardWatchouts: [
          'Saving every single 5-second GPS ping into a SQL Database will get too slow once thousands of drivers join.',
        ],
        mentorBriefing:
          'Keep your DNS, App Server, and SQL Database healthy and within the $450/mo budget.',
        profile: {
          baseRps: 90,
          readRatio: 0.5,
          staticRatio: 0.05,
          avgPayloadKb: 4,
          strictAcidRequired: true,
          realTimeRequired: true,
          globalUsers: false,
          budgetMonthly: 450,
          targetP99Ms: 180,
          targetAvailability: 99.5,
          targetErrorRate: 0.01,
        },
        requiredScenarios: ['normal'],
      },
      {
        epoch: 2,
        title: 'Epoch 2: Real-Time Driver Sockets & Geo Cache',
        scaleLabel: 'Product-Market Fit',
        dauLabel: '50K DAU',
        businessContext:
          'You expanded to 5 major cities! Riders want to see cars moving live on their screen and get matched with a driver right away.',
        carryForwardWatchouts: [
          'Writing every GPS ping straight to SQL will slow down ride bookings.',
        ],
        mentorBriefing:
          'Add a WebSocket Gateway for live driver/rider connections, a Redis Cache for fast temporary car locations, and a Load Balancer (`least-conn`).',
        profile: {
          baseRps: 1100,
          readRatio: 0.55,
          staticRatio: 0.05,
          avgPayloadKb: 4,
          strictAcidRequired: true,
          realTimeRequired: true,
          globalUsers: false,
          budgetMonthly: 2000,
          targetP99Ms: 100,
          targetAvailability: 99.9,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'viral-spike', 'cache-node-crash'],
      },
      {
        epoch: 3,
        title: 'Epoch 3: Friday Night Surge & Telemetry Stream',
        scaleLabel: 'Scale-Up',
        dauLabel: '500K DAU',
        businessContext:
          'When concerts let out on Friday night, ride requests jump 8x at once—and external Maps/ETA services occasionally freeze.',
        carryForwardWatchouts: [
          'If the external Maps/ETA service freezes, your whole dispatch system will freeze unless you protect it.',
        ],
        mentorBriefing:
          'Add an Event Stream + Worker Pool to process GPS updates in the background, plus a Circuit Breaker to handle external Maps/ETA hangs.',
        profile: {
          baseRps: 3800,
          readRatio: 0.55,
          staticRatio: 0.05,
          avgPayloadKb: 5,
          strictAcidRequired: true,
          realTimeRequired: true,
          globalUsers: false,
          budgetMonthly: 5000,
          targetP99Ms: 85,
          targetAvailability: 99.95,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'viral-spike', 'downstream-hang'],
      },
      {
        epoch: 4,
        title: 'Epoch 4: Mega-City Hotspots & Geo-Sharding',
        scaleLabel: 'Hypergrowth',
        dauLabel: '5M DAU',
        businessContext:
          'Busy downtowns like New York and London have 50x more rides than quiet suburbs, creating huge hot-spots on one Database shard.',
        carryForwardWatchouts: [
          'Splitting data purely by city name puts all of New York onto one overloaded shard—use Consistent Hashing!',
        ],
        mentorBriefing:
          'Use a Sharded DB (`consistent-hash`, 6+ shards) + Redis Cache for live locations, plus a Rate Limiter and Observability.',
        profile: {
          baseRps: 9000,
          readRatio: 0.55,
          staticRatio: 0.08,
          avgPayloadKb: 5,
          strictAcidRequired: true,
          realTimeRequired: true,
          globalUsers: true,
          budgetMonthly: 11000,
          targetP99Ms: 75,
          targetAvailability: 99.99,
          targetErrorRate: 0.002,
        },
        requiredScenarios: ['normal', 'hot-shard', 'viral-spike'],
      },
      {
        epoch: 5,
        title: 'Epoch 5: Global 24/7 Dispatch',
        scaleLabel: 'Global Scale',
        dauLabel: '50M DAU',
        businessContext:
          'SwiftRide now operates in 40 countries. Riders in Tokyo and London need fast local servers, and a regional blackout cannot strand people.',
        carryForwardWatchouts: [
          'Use Latency DNS + Active-Active Multi-Region so every city stays fast and resilient.',
        ],
        mentorBriefing:
          'Enable Multi-Region (`active-active`), Latency DNS, Circuit Breakers, and Observability to survive a Region Outage and Network Partition.',
        profile: {
          baseRps: 20000,
          readRatio: 0.55,
          staticRatio: 0.1,
          avgPayloadKb: 5,
          strictAcidRequired: true,
          realTimeRequired: true,
          globalUsers: true,
          budgetMonthly: 24000,
          targetP99Ms: 70,
          targetAvailability: 99.99,
          targetErrorRate: 0.002,
        },
        requiredScenarios: ['normal', 'region-outage', 'network-partition', 'viral-spike'],
      },
    ],
  },

  // ============================================================================
  // 4. CARTNOVA — HIGH-THROUGHPUT E-COMMERCE & FLASH SALES
  // ============================================================================
  {
    id: 'cartnova',
    name: 'CartNova',
    domain: 'E-Commerce Marketplace & Flash Sales',
    tagline: 'Serve millions of browsing shoppers while never overselling limited inventory.',
    description:
      'Design an online store that makes browsing product photos super fast while keeping strict count of limited items so you never accidentally sell the same sneaker twice.',
    accentColor: '#ec4899',
    starterNodes: cartnovaStarter.nodes,
    starterEdges: cartnovaStarter.edges,
    epochs: [
      {
        epoch: 1,
        title: 'Epoch 1: Boutique Storefront Launch',
        scaleLabel: 'Early Beta',
        dauLabel: '500 DAU',
        businessContext:
          'You are launching a small online shop with 500 products. Accurate stock counts are a must—never sell an item that is out of stock.',
        carryForwardWatchouts: [
          'Keep your product inventory and customer orders in a strict SQL Database from Day 1.',
        ],
        mentorBriefing:
          'Build a clean DNS -> App Server -> SQL DB setup within the $450/mo budget.',
        profile: {
          baseRps: 60,
          readRatio: 0.85,
          staticRatio: 0.35,
          avgPayloadKb: 24,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 450,
          targetP99Ms: 200,
          targetAvailability: 99.5,
          targetErrorRate: 0.01,
        },
        requiredScenarios: ['normal'],
      },
      {
        epoch: 2,
        title: 'Epoch 2: Catalog Search & Edge Caching',
        scaleLabel: 'Product-Market Fit',
        dauLabel: '50K DAU',
        businessContext:
          'Your store grew to 200,000 products! Searching inside SQL is getting slow, and big product photos are slowing down page loads.',
        carryForwardWatchouts: [
          'SQL Databases are slow at keyword search across hundreds of thousands of items.',
        ],
        mentorBriefing:
          'Add a CDN + Object Storage for product photos, a Search Index for fast keyword search, and a Redis Cache + Read Replica for popular product pages.',
        profile: {
          baseRps: 850,
          readRatio: 0.88,
          staticRatio: 0.4,
          avgPayloadKb: 28,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 2000,
          targetP99Ms: 130,
          targetAvailability: 99.9,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'cache-stampede', 'db-primary-crash'],
      },
      {
        epoch: 3,
        title: 'Epoch 3: Sneaker Drop & Scalper Bots',
        scaleLabel: 'Scale-Up',
        dauLabel: '500K DAU',
        businessContext:
          'Limited-edition sneaker drops attract thousands of scalper bots hammering your checkout button, while shipping/email partners occasionally freeze.',
        carryForwardWatchouts: [
          'Waiting for slow shipping/email APIs during checkout stalls every shopper.',
        ],
        mentorBriefing:
          'Add a Rate Limiter at the API Gateway to block bots, a Message Queue (`dlqEnabled: true`, `idempotent: true`) + Worker Pool (+ CDC Outbox) for background emails/shipping, and a Circuit Breaker.',
        profile: {
          baseRps: 3000,
          readRatio: 0.82,
          staticRatio: 0.4,
          avgPayloadKb: 24,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: false,
          budgetMonthly: 4800,
          targetP99Ms: 110,
          targetAvailability: 99.95,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'bot-ddos', 'downstream-hang'],
      },
      {
        epoch: 4,
        title: 'Epoch 4: Black Friday Flash Sale',
        scaleLabel: 'Hypergrowth',
        dauLabel: '5M DAU',
        businessContext:
          '100,000 shoppers click "Buy Now" on a single 50%-off TV at noon sharp, slamming one product record in your database.',
        carryForwardWatchouts: [
          'Use Consistent Hashing and Redis Caching with Stampede Protection so one hot product doesn’t melt your database.',
        ],
        mentorBriefing:
          'Upgrade to a Sharded DB (`consistent-hash`), Local Cache (L1) + Redis Cache (`stampedeProtection: true`), and Observability.',
        profile: {
          baseRps: 8000,
          readRatio: 0.84,
          staticRatio: 0.4,
          avgPayloadKb: 22,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: true,
          budgetMonthly: 10500,
          targetP99Ms: 95,
          targetAvailability: 99.95,
          targetErrorRate: 0.005,
        },
        requiredScenarios: ['normal', 'hot-shard', 'viral-spike'],
      },
      {
        epoch: 5,
        title: 'Epoch 5: Global Prime Day',
        scaleLabel: 'Global Scale',
        dauLabel: '50M DAU',
        businessContext:
          'Global shopping festival across the US, Europe, and Asia. Your store must stay online even if an entire cloud region goes dark.',
        carryForwardWatchouts: [
          'Use Latency DNS + Active-Active Multi-Region + Circuit Breakers to protect global checkout.',
        ],
        mentorBriefing:
          'Deploy Multi-Region (`active-active`), Latency DNS, CDN, and full resilience tools to pass Region Outage & Network Partition.',
        profile: {
          baseRps: 16000,
          readRatio: 0.85,
          staticRatio: 0.45,
          avgPayloadKb: 22,
          strictAcidRequired: true,
          realTimeRequired: false,
          globalUsers: true,
          budgetMonthly: 22000,
          targetP99Ms: 90,
          targetAvailability: 99.99,
          targetErrorRate: 0.002,
        },
        requiredScenarios: ['normal', 'region-outage', 'network-partition', 'viral-spike'],
      },
    ],
  },
];

// ============================================================================
// CUSTOM PROJECT BUILDER
// ============================================================================
export function buildCustomProjectPreset(spec: CustomProjectSpec): SelfProjectPreset {
  const prefix = spec.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6) || 'custom';
  const starter = buildStandardStarter(prefix, spec.strictAcidRequired ? 'Primary SQL DB' : 'Core Database');

  const staticRatio = spec.mediaHeavy ? 0.45 : 0.15;
  const payloadKb = spec.mediaHeavy ? 38 : 14;
  const p99Bonus = spec.realTimeRequired ? -25 : 0;

  const epochConfigs: Array<{
    epoch: number;
    title: string;
    scaleLabel: string;
    dauLabel: string;
    baseRps: number;
    budget: number;
    targetP99Ms: number;
    targetAvailability: number;
    targetErrorRate: number;
    scenarios: ScenarioId[];
  }> = [
    {
      epoch: 1,
      title: 'Epoch 1: MVP Launch',
      scaleLabel: 'Early Beta',
      dauLabel: '500 DAU',
      baseRps: 65,
      budget: 450,
      targetP99Ms: Math.max(120, 200 + p99Bonus),
      targetAvailability: 99.5,
      targetErrorRate: 0.01,
      scenarios: ['normal'],
    },
    {
      epoch: 2,
      title: 'Epoch 2: Product-Market Fit',
      scaleLabel: 'Growth',
      dauLabel: '50K DAU',
      baseRps: 750,
      budget: 1800,
      targetP99Ms: Math.max(80, 140 + p99Bonus),
      targetAvailability: 99.9,
      targetErrorRate: 0.005,
      scenarios: spec.strictAcidRequired
        ? ['normal', 'db-primary-crash', 'viral-spike']
        : ['normal', 'cache-stampede', 'viral-spike'],
    },
    {
      epoch: 3,
      title: 'Epoch 3: Viral Spikes & Abuse',
      scaleLabel: 'Scale-Up',
      dauLabel: '500K DAU',
      baseRps: 2800,
      budget: 4500,
      targetP99Ms: Math.max(70, 115 + p99Bonus),
      targetAvailability: 99.95,
      targetErrorRate: 0.005,
      scenarios: ['normal', 'bot-ddos', 'downstream-hang'],
    },
    {
      epoch: 4,
      title: 'Epoch 4: Partitioning & Hot Keys',
      scaleLabel: 'Hypergrowth',
      dauLabel: '5M DAU',
      baseRps: 7500,
      budget: 10000,
      targetP99Ms: Math.max(65, 95 + p99Bonus),
      targetAvailability: 99.95,
      targetErrorRate: 0.003,
      scenarios: ['normal', 'hot-shard', 'cache-node-crash'],
    },
    {
      epoch: 5,
      title: 'Epoch 5: Global Resilience',
      scaleLabel: 'Global Scale',
      dauLabel: '50M DAU',
      baseRps: 15000,
      budget: 21000,
      targetP99Ms: Math.max(60, 90 + p99Bonus),
      targetAvailability: 99.99,
      targetErrorRate: 0.002,
      scenarios: ['normal', 'region-outage', 'network-partition', 'viral-spike'],
    },
  ];

  const epochs: EpochSpec[] = epochConfigs.map((cfg) => {
    const watchouts: string[] = [];
    if (spec.strictAcidRequired) {
      watchouts.push('Strict accuracy is on—use Synchronous SQL backups and Idempotent queues so money or orders are never lost.');
    }
    if (spec.mediaHeavy) {
      watchouts.push('Lots of photos/videos—use a CDN and Object Storage early so your servers don’t get bogged down.');
    }
    if (spec.realTimeRequired) {
      watchouts.push('Live updates needed—use a WebSocket Gateway instead of making users refresh constantly.');
    }
    if (spec.globalUsers || cfg.epoch >= 4) {
      watchouts.push('Global users—Latency DNS and Active-Active Multi-Region keep everyone fast and online.');
    }

    const briefingParts = [
      `Grow ${spec.name} to ${cfg.dauLabel} (${cfg.baseRps.toLocaleString()} requests/sec).`,
      spec.readRatio >= 0.8
        ? 'Most visitors are reading: add a Redis Cache and Read Replicas to keep things speedy.'
        : 'Lots of data is being saved: prepare Message Queues/Event Streams and a Sharded Database as you grow.',
      cfg.epoch >= 3
        ? 'Add a Rate Limiter, Circuit Breaker, and background Queue so spikes and slow partners don’t crash your app.'
        : 'Keep things simple and within budget while meeting your speed and uptime goals.',
    ];

    return {
      epoch: cfg.epoch,
      title: cfg.title,
      scaleLabel: cfg.scaleLabel,
      dauLabel: cfg.dauLabel,
      businessContext: `${spec.name} (${spec.domain}) just reached ${cfg.dauLabel}! Your app now sees ${cfg.baseRps.toLocaleString()} requests per second, with a $${cfg.budget.toLocaleString()}/mo budget.`,
      carryForwardWatchouts: watchouts,
      mentorBriefing: briefingParts.join(' '),
      profile: {
        baseRps: cfg.baseRps,
        readRatio: spec.readRatio,
        staticRatio,
        avgPayloadKb: payloadKb,
        strictAcidRequired: spec.strictAcidRequired,
        realTimeRequired: spec.realTimeRequired,
        globalUsers: spec.globalUsers || cfg.epoch >= 4,
        budgetMonthly: cfg.budget,
        targetP99Ms: cfg.targetP99Ms,
        targetAvailability: cfg.targetAvailability,
        targetErrorRate: cfg.targetErrorRate,
      },
      requiredScenarios: cfg.scenarios,
    };
  });

  return {
    id: spec.id,
    name: spec.name,
    domain: spec.domain,
    tagline: `Custom ${spec.domain} architecture from 500 to 50M DAU.`,
    description: `Step-by-step 5-stage journey for ${spec.name} (${Math.round(spec.readRatio * 100)}% reads${spec.strictAcidRequired ? ', Strict Accuracy' : ''}${spec.realTimeRequired ? ', Live Updates' : ''}${spec.mediaHeavy ? ', Media-Heavy' : ''}${spec.globalUsers ? ', Global' : ''}).`,
    accentColor: '#8b5cf6',
    starterNodes: starter.nodes,
    starterEdges: starter.edges,
    epochs,
  };
}
