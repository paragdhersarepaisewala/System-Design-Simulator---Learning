import React from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  Activity,
  ArrowLeftRight,
  Boxes,
  Braces,
  Cloud,
  Copy,
  Cpu,
  Database,
  DoorOpen,
  Eye,
  Gauge,
  Globe,
  Globe2,
  Grid,
  HardDrive,
  Layers,
  ListOrdered,
  Network,
  Radio,
  Search,
  Server,
  ShieldAlert,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type {
  ArchNode as ArchNodeType,
  ComponentCategory,
  ComponentType,
  NodeHealthStatus,
} from '../../types/system';
import { COMPONENT_CATALOG } from '../../data/components';
import { useAppStore } from '../../store/useAppStore';

export const CATEGORY_COLOR_MAP: Record<ComponentCategory, string> = {
  traffic: 'var(--cat-traffic)',
  compute: 'var(--cat-compute)',
  cache: 'var(--cat-cache)',
  storage: 'var(--cat-storage)',
  async: 'var(--cat-async)',
  resilience: 'var(--cat-resilience)',
};

const COMPONENT_ICON_MAP: Record<ComponentType, LucideIcon> = {
  client: Users,
  dns: Globe,
  cdn: Cloud,
  'load-balancer': Network,
  'api-gateway': DoorOpen,
  'rate-limiter': Gauge,
  'app-server': Server,
  'ws-gateway': Radio,
  'worker-pool': Cpu,
  microservice: Boxes,
  'circuit-breaker': ShieldAlert,
  'redis-cache': Zap,
  'local-cache': Layers,
  'sql-db': Database,
  'read-replica': Copy,
  'sharded-db': Grid,
  'nosql-db': Braces,
  'object-storage': HardDrive,
  'search-index': Search,
  'message-queue': ListOrdered,
  'event-stream': Activity,
  'cdc-outbox': ArrowLeftRight,
  observability: Eye,
  'multi-region': Globe2,
};

export function getComponentIcon(type: ComponentType): LucideIcon {
  return COMPONENT_ICON_MAP[type] ?? Server;
}

export function formatCompactRps(rps: number): string {
  if (rps >= 1_000_000) return `${(rps / 1_000_000).toFixed(1)}M`;
  if (rps >= 1_000) return `${(rps / 1_000).toFixed(1)}k`;
  return `${Math.round(rps)}`;
}

function getStatusPillClass(status: NodeHealthStatus): string {
  switch (status) {
    case 'healthy':
      return 'pill-emerald';
    case 'saturated':
      return 'pill-amber';
    case 'failed':
    case 'chaos-hit':
      return 'pill-crimson';
    case 'bypassed':
    default:
      return '';
  }
}

function getMeterColor(utilization: number, status: NodeHealthStatus): string {
  if (status === 'failed' || status === 'chaos-hit' || utilization >= 0.95) {
    return 'var(--accent-crimson)';
  }
  if (status === 'saturated' || utilization >= 0.75) {
    return 'var(--accent-amber)';
  }
  return 'var(--accent-emerald)';
}

function ArchNodeComponent({ id, data, selected }: NodeProps<ArchNodeType>) {
  const metric = useAppStore((s) => s.lastSimulationResult?.nodeMetrics[id]);
  const def = COMPONENT_CATALOG[data.componentType];
  const Icon = getComponentIcon(data.componentType);
  const categoryColor = def ? CATEGORY_COLOR_MAP[def.category] : 'var(--accent-cyan)';
  const config = data.config ?? {};

  const chips: string[] = [];
  if (config.instances && config.instances > 1) chips.push(`${config.instances}x`);
  if (config.tier) chips.push(config.tier);
  if (config.autoScale) chips.push('autoscale');
  if (config.cacheStrategy) chips.push(config.cacheStrategy);
  if (config.replicationMode && config.replicationMode !== 'none') {
    chips.push(`repl:${config.replicationMode}`);
  }
  if (config.shardCount && config.shardCount > 1) chips.push(`${config.shardCount} shards`);
  if (config.multiRegionMode) chips.push(config.multiRegionMode);
  if (config.rateLimitRps) chips.push(`${formatCompactRps(config.rateLimitRps)} rps`);
  if (data.addedInEpoch !== undefined) chips.push(`E${data.addedInEpoch}`);

  const statusClass = metric ? `status-${metric.status}` : '';
  const utilPct = metric ? Math.min(100, Math.round(metric.utilization * 100)) : 0;

  return (
    <div
      className={`arch-node ${selected ? 'selected' : ''} ${statusClass}`}
      aria-label={`${data.label} (${def?.shortName ?? data.componentType})`}
    >
      <Handle type="target" position={Position.Left} id="target-left" />
      <Handle type="target" position={Position.Top} id="target-top" />

      <div className="arch-node-accent" style={{ background: categoryColor }} />

      <div className="arch-node-body">
        <div className="arch-node-header">
          <div className="arch-node-title-wrap">
            <div
              className="arch-node-icon"
              style={{
                background: `color-mix(in srgb, ${categoryColor} 16%, transparent)`,
                color: categoryColor,
                border: `1px solid color-mix(in srgb, ${categoryColor} 35%, transparent)`,
              }}
            >
              <Icon size={14} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="arch-node-title" title={data.label}>
                {data.label}
              </div>
              <div className="arch-node-sub">{def?.shortName ?? data.componentType}</div>
            </div>
          </div>

          {metric && (
            <span className={`pill ${getStatusPillClass(metric.status)}`} style={{ fontSize: 10, padding: '2px 6px' }}>
              {metric.status}
            </span>
          )}
        </div>

        {chips.length > 0 && (
          <div className="arch-node-chips">
            {chips.slice(0, 4).map((chip) => (
              <span key={chip} className="arch-chip">
                {chip}
              </span>
            ))}
          </div>
        )}

        {metric && (
          <div className="arch-node-metrics">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span className="arch-chip" style={{ color: 'var(--accent-cyan)' }}>
                {formatCompactRps(metric.handledRps)}/{formatCompactRps(metric.incomingRps)} rps
              </span>
              <span className="arch-chip">
                {Math.round(metric.latencyMs)}ms
              </span>
            </div>

            <div className="arch-meter-track" title={`Utilization: ${utilPct}%`}>
              <div
                className="arch-meter-fill"
                style={{
                  width: `${utilPct}%`,
                  background: getMeterColor(metric.utilization, metric.status),
                }}
              />
            </div>
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Right} id="source-right" />
      <Handle type="source" position={Position.Bottom} id="source-bottom" />
    </div>
  );
}

export const ArchNode = React.memo(ArchNodeComponent);
