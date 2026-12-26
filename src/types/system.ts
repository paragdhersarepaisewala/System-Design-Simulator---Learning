import type { Edge, Node } from '@xyflow/react';

export type ComponentCategory =
  | 'traffic'
  | 'compute'
  | 'cache'
  | 'storage'
  | 'async'
  | 'resilience';

export type ComponentType =
  | 'client'
  | 'dns'
  | 'cdn'
  | 'load-balancer'
  | 'api-gateway'
  | 'rate-limiter'
  | 'app-server'
  | 'ws-gateway'
  | 'worker-pool'
  | 'microservice'
  | 'circuit-breaker'
  | 'redis-cache'
  | 'local-cache'
  | 'sql-db'
  | 'read-replica'
  | 'sharded-db'
  | 'nosql-db'
  | 'object-storage'
  | 'search-index'
  | 'message-queue'
  | 'event-stream'
  | 'cdc-outbox'
  | 'observability'
  | 'multi-region';

export type CacheStrategy = 'cache-aside' | 'write-through' | 'write-back' | 'read-through';
export type EvictionPolicy = 'lru' | 'lfu' | 'ttl';
export type ReplicationMode = 'none' | 'async' | 'sync';
export type ShardKey = 'hash' | 'consistent-hash' | 'range' | 'timestamp';
export type NosqlConsistency = 'eventual' | 'quorum' | 'strong';
export type RateLimitAlgo = 'token-bucket' | 'sliding-window' | 'fixed-window';
export type LbAlgorithm = 'round-robin' | 'least-conn' | 'ip-hash';
export type LbLayer = 'l4' | 'l7';
export type MultiRegionMode = 'active-passive' | 'active-active';
export type DnsRouting = 'simple' | 'latency' | 'failover';
export type InstanceTier = 'small' | 'medium' | 'large';
export type FallbackMode = 'fail-fast' | 'cached-fallback' | 'degraded-response';

export interface NodeConfig {
  instances?: number;
  autoScale?: boolean;
  tier?: InstanceTier;
  lbAlgorithm?: LbAlgorithm;
  lbLayer?: LbLayer;
  cacheStrategy?: CacheStrategy;
  evictionPolicy?: EvictionPolicy;
  stampedeProtection?: boolean;
  cacheTtlSec?: number;
  replicationMode?: ReplicationMode;
  shardCount?: number;
  shardKey?: ShardKey;
  nosqlConsistency?: NosqlConsistency;
  rateLimitAlgo?: RateLimitAlgo;
  rateLimitRps?: number;
  dlqEnabled?: boolean;
  idempotent?: boolean;
  partitions?: number;
  circuitBreakerThreshold?: number;
  fallbackMode?: FallbackMode;
  multiRegionMode?: MultiRegionMode;
  dnsRouting?: DnsRouting;
  cdnTtlSec?: number;
}

export interface ConfigOptionChoice {
  value: string;
  label: string;
  hint?: string;
}

export interface ConfigOptionDef {
  key: keyof NodeConfig;
  label: string;
  type: 'number' | 'boolean' | 'select';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ConfigOptionChoice[];
  description: string;
  consequenceHints?: Record<string, string>;
  unlockModule?: number;
}

export interface ComponentDefinition {
  type: ComponentType;
  name: string;
  shortName: string;
  category: ComponentCategory;
  icon: string;
  tagline: string;
  description: string;
  whenToUse: string;
  avoidWhen: string;
  failureModes: string[];
  analogy?: string;
  whatYouGain?: string;
  whatYouSacrifice?: string;
  skillLevel?: 'basics' | 'growing' | 'scale';
  flowZone?: 'before-server' | 'app-server' | 'behind-server' | 'flexible';
  whereItGoes?: string;
  unlockModule: number;
  baseCapacityRps: number;
  baseLatencyMs: number;
  baseMonthlyCost: number;
  complexityScore: number;
  defaultConfig: NodeConfig;
  configFields: ConfigOptionDef[];
}

export interface ArchNodeData extends Record<string, unknown> {
  componentType: ComponentType;
  label: string;
  config: NodeConfig;
  addedInEpoch?: number;
  notes?: string;
}

export interface ArchEdgeData extends Record<string, unknown> {
  protocol?: 'http' | 'grpc' | 'tcp' | 'async' | 'replication';
  label?: string;
}

export type ArchNode = Node<ArchNodeData>;
export type ArchEdge = Edge<ArchEdgeData>;

export type ScenarioId =
  | 'normal'
  | 'viral-spike'
  | 'cache-stampede'
  | 'db-primary-crash'
  | 'hot-shard'
  | 'bot-ddos'
  | 'downstream-hang'
  | 'cache-node-crash'
  | 'region-outage'
  | 'network-partition';

export interface ScenarioSpec {
  id: ScenarioId;
  name: string;
  shortName: string;
  severity: 'baseline' | 'surge' | 'chaos';
  description: string;
  realWorldExample: string;
  rpsMultiplier: number;
  botTrafficRatio: number;
  hotKeySkew: number;
  cacheInvalidationBurst: boolean;
  killPrimaryDb: boolean;
  killCacheNode: boolean;
  downstreamHangMs: number;
  regionOutage: boolean;
  networkPartition: boolean;
  learningTakeaway: string;
}

export interface TrafficProfile {
  baseRps: number;
  readRatio: number;
  staticRatio: number;
  avgPayloadKb: number;
  strictAcidRequired: boolean;
  realTimeRequired: boolean;
  globalUsers: boolean;
  budgetMonthly: number;
  targetP99Ms: number;
  targetAvailability: number;
  targetErrorRate: number;
}

export type NodeHealthStatus = 'healthy' | 'saturated' | 'failed' | 'bypassed' | 'chaos-hit';
export type TrafficPacketKind = 'read' | 'write' | 'cache-hit' | 'blocked' | 'async' | 'error';

export interface NodeVisuals {
  hitRatePct?: number;
  blockedRps?: number;
  queueFillPct?: number;
  breakerTripped?: boolean;
  podLoads?: number[];
  lbAlgorithm?: string;
  lbTargetCount?: number;
}

export interface NodeMetric {
  nodeId: string;
  incomingRps: number;
  handledRps: number;
  droppedRps: number;
  effectiveCapacityRps: number;
  utilization: number;
  latencyMs: number;
  errorRate: number;
  status: NodeHealthStatus;
  monthlyCost: number;
  notes: string[];
  actionBadge?: string;
  actionTone?: 'emerald' | 'cyan' | 'amber' | 'crimson' | 'violet';
  visuals?: NodeVisuals;
}

export interface EdgeMetric {
  edgeId: string;
  rps: number;
  status: 'healthy' | 'saturated' | 'failed' | 'async';
  droppedRps?: number;
  packetKind?: TrafficPacketKind;
  phaseIndex?: number;
  siblingCount?: number;
  flowNote?: string;
}

export interface SimulationTimelineEvent {
  tMs: number;
  level: 'info' | 'warn' | 'error' | 'success';
  nodeId?: string;
  message: string;
}

export type DataLossRisk = 'none' | 'low' | 'medium' | 'high';
export type ConsistencyLevel = 'strong' | 'read-your-writes' | 'eventual' | 'broken';
export type ArchitectureGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface SlaCheck {
  id: string;
  label: string;
  target: string;
  actual: string;
  passed: boolean;
}

export interface ConsequenceFinding {
  id: string;
  severity: 'critical' | 'warning' | 'info' | 'strength';
  category:
    | 'reliability'
    | 'performance'
    | 'consistency'
    | 'cost'
    | 'scalability'
    | 'complexity';
  title: string;
  whatYouChose: string;
  consequenceNow: string;
  futureCarryForwardRisk: string;
  affectedNodeIds: string[];
}

export interface CounterfactualAction {
  type: 'add-node' | 'update-config' | 'remove-node';
  targetNodeId?: string;
  componentType?: ComponentType;
  configPatch?: Partial<NodeConfig>;
  connectFromNodeId?: string;
  connectToNodeId?: string;
}

export interface CounterfactualSuggestion {
  id: string;
  title: string;
  yourChoice: string;
  betterChoice: string;
  rationale: string;
  tradeoff: string;
  migrationCost: 'low' | 'medium' | 'high';
  impactDelta: {
    p99DeltaMs: number;
    availabilityDelta: number;
    costDeltaMonthly: number;
    dataLossImprovement: string;
  };
  suggestedAction: CounterfactualAction;
}

export interface SimulationResult {
  scenarioId: ScenarioId;
  totalIncomingRps: number;
  handledRps: number;
  droppedRps: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errorRate: number;
  availability: number;
  dataLossRisk: DataLossRisk;
  consistencyLevel: ConsistencyLevel;
  monthlyCost: number;
  complexityScore: number;
  grade: ArchitectureGrade;
  slaPassed: boolean;
  slaChecks: SlaCheck[];
  nodeMetrics: Record<string, NodeMetric>;
  edgeMetrics: Record<string, EdgeMetric>;
  timeline: SimulationTimelineEvent[];
  consequences: ConsequenceFinding[];
  counterfactuals: CounterfactualSuggestion[];
}

export interface DecisionQuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
  consequence: string;
}

export interface DecisionQuiz {
  id: string;
  question: string;
  context: string;
  options: DecisionQuizOption[];
}

export interface LessonSection {
  heading: string;
  body: string;
  bullets?: string[];
  callout?: {
    type: 'tip' | 'warning' | 'example';
    title: string;
    text: string;
  };
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  analogy?: {
    title: string;
    text: string;
  };
  tradeoffCard?: {
    gain: string[];
    sacrifice: string[];
    bestWhen: string;
    avoidWhen: string;
  };
}

export interface Lesson {
  id: string;
  moduleId: number;
  title: string;
  durationMinutes: number;
  summary: string;
  toolsCovered: ComponentType[];
  sections: LessonSection[];
  quizzes: DecisionQuiz[];
}

export interface LabTaskCheck {
  type: 'has-component' | 'has-edge-between' | 'config-check' | 'all-scenarios-passed';
  componentType?: ComponentType;
  fromType?: ComponentType;
  toType?: ComponentType;
  configKey?: keyof NodeConfig;
  expectedValue?: string | number | boolean;
  minNumber?: number;
}

export interface LabTask {
  id: string;
  label: string;
  check: LabTaskCheck;
}

export interface ChallengeSpec {
  id: string;
  moduleId: number;
  title: string;
  brief: string;
  difficulty: 'foundations' | 'intermediate' | 'advanced' | 'principal';
  xpReward: number;
  profile: TrafficProfile;
  requiredScenarios: ScenarioId[];
  starterNodes: ArchNode[];
  starterEdges: ArchEdge[];
  hints: string[];
  recommendedComponents: ComponentType[];
  starterProblem?: string;
  stepByStepGuide?: string[];
  tasks?: LabTask[];
}

export interface CurriculumModule {
  id: number;
  title: string;
  subtitle: string;
  outcomes: string[];
  lessons: Lesson[];
  challenge: ChallengeSpec;
}

export interface EpochSpec {
  epoch: number;
  title: string;
  scaleLabel: string;
  dauLabel: string;
  businessContext: string;
  carryForwardWatchouts: string[];
  mentorBriefing: string;
  profile: TrafficProfile;
  requiredScenarios: ScenarioId[];
}

export interface SelfProjectPreset {
  id: string;
  name: string;
  domain: string;
  tagline: string;
  description: string;
  accentColor: string;
  starterNodes: ArchNode[];
  starterEdges: ArchEdge[];
  epochs: EpochSpec[];
}

export interface CustomProjectSpec {
  id: string;
  name: string;
  domain: string;
  readRatio: number;
  strictAcidRequired: boolean;
  mediaHeavy: boolean;
  realTimeRequired: boolean;
  globalUsers: boolean;
}

export interface DecisionRecord {
  id: string;
  timestamp: number;
  epoch: number;
  action: 'added-node' | 'removed-node' | 'updated-config' | 'connected-edge' | 'applied-counterfactual' | 'advanced-epoch';
  summary: string;
  details: string;
}

export interface EpochSnapshot {
  epoch: number;
  completedAt: number;
  grade: ArchitectureGrade;
  slaPassed: boolean;
  monthlyCost: number;
  p99Ms: number;
  availability: number;
  nodeCount: number;
  techDebtCount: number;
}

export interface BlueprintTemplate {
  id: string;
  name: string;
  category: string;
  scaleSummary: string;
  description: string;
  keyDecisions: string[];
  tradeoffs: string[];
  profile: TrafficProfile;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

export type AppView =
  | 'academy'
  | 'challenge'
  | 'self-project'
  | 'sandbox'
  | 'compendium'
  | 'estimator';
