import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import { X } from 'lucide-react';
import type { ArchEdge as ArchEdgeType, EdgeMetric } from '../../types/system';
import { useAppStore } from '../../store/useAppStore';
import { formatCompactRps } from './ArchNode';

function getEdgeColor(
  status?: EdgeMetric['status'],
  protocol?: string,
  selected?: boolean
): string {
  if (selected) return 'var(--accent-cyan)';
  if (status === 'failed') return 'var(--accent-crimson)';
  if (status === 'saturated') return 'var(--accent-amber)';
  if (status === 'async') return 'var(--accent-violet)';
  if (status === 'healthy') return 'var(--accent-cyan)';

  if (protocol === 'replication') return 'var(--accent-emerald)';
  if (protocol === 'async') return 'var(--accent-violet)';
  return 'var(--border-strong)';
}

function getPacketColor(edgeMetric?: EdgeMetric): string {
  if (!edgeMetric) return '#38bdf8';
  if (edgeMetric.status === 'failed' || edgeMetric.packetKind === 'error') {
    return '#ef4444';
  }
  if (edgeMetric.status === 'saturated') return '#f59e0b';
  if (edgeMetric.packetKind === 'cache-hit') return '#10b981';
  if (edgeMetric.packetKind === 'async' || edgeMetric.status === 'async') {
    return '#a78bfa';
  }
  return '#38bdf8';
}

function FlowEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
  markerEnd,
}: EdgeProps<ArchEdgeType>) {
  const edgeMetric = useAppStore((s) => s.lastSimulationResult?.edgeMetrics[id]);
  const removeEdge = useAppStore((s) => s.removeEdge);
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const isFlowing = Boolean(
    edgeMetric && edgeMetric.rps > 0 && edgeMetric.status !== 'failed'
  );
  const strokeColor = getEdgeColor(edgeMetric?.status, data?.protocol, selected);
  const packetColor = getPacketColor(edgeMetric);
  const badgeText = edgeMetric
    ? edgeMetric.flowNote
      ? `${formatCompactRps(edgeMetric.rps)}/s · ${edgeMetric.flowNote}`
      : `${formatCompactRps(edgeMetric.rps)}/s`
    : data?.label ?? data?.protocol;

  // Compute packet count & speed from RPS & saturation
  const rps = edgeMetric?.rps ?? 0;
  const packetCount =
    rps >= 5000 ? 4 : rps >= 1200 ? 3 : rps >= 200 ? 2 : rps > 0 ? 1 : 0;
  const durationSec =
    edgeMetric?.status === 'saturated'
      ? 2.4
      : rps >= 3000
      ? 0.95
      : rps >= 800
      ? 1.25
      : 1.6;
  const siblingCount = Math.max(1, edgeMetric?.siblingCount ?? 1);
  const phaseIndex = edgeMetric?.phaseIndex ?? 0;
  const phaseOffset = (phaseIndex / siblingCount) * (durationSec / Math.max(1, packetCount));

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={24}
        className={isFlowing && !prefersReducedMotion ? 'flow-edge-animated' : undefined}
        style={{
          stroke: strokeColor,
          strokeWidth: selected ? 2.5 : isFlowing ? 2 : 1.5,
          opacity: edgeMetric?.status === 'failed' ? 0.78 : 0.92,
        }}
      />

      {/* Live Animated Traffic Packets along the exact bezier path */}
      {!prefersReducedMotion && isFlowing && packetCount > 0 && (
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: packetCount }).map((_, idx) => {
            const beginSec = (
              (idx * durationSec) / packetCount +
              phaseOffset
            ).toFixed(2);
            return (
              <circle
                key={`${id}-pkt-${idx}`}
                r={edgeMetric?.status === 'saturated' ? 3.5 : 3}
                fill={packetColor}
                style={{ filter: `drop-shadow(0 0 4px ${packetColor})` }}
              >
                <animateMotion
                  dur={`${durationSec}s`}
                  begin={`${beginSec}s`}
                  repeatCount="indefinite"
                  path={edgePath}
                />
              </circle>
            );
          })}
        </g>
      )}

      {/* Failed / Blocked X pulse indicator on broken wire */}
      {!prefersReducedMotion && edgeMetric?.status === 'failed' && (
        <g style={{ pointerEvents: 'none' }}>
          <circle r={4} fill="#ef4444" opacity={0.85}>
            <animateMotion
              dur="1.8s"
              repeatCount="indefinite"
              keyPoints="0;0.45;0.45"
              keyTimes="0;0.6;1"
              calcMode="linear"
              path={edgePath}
            />
          </circle>
        </g>
      )}

      <EdgeLabelRenderer>
        <div
          className="nodrag nopan"
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: 'var(--bg-panel)',
            border: `1px solid ${strokeColor}`,
            borderRadius: 'var(--radius-full)',
            padding: '1px 5px 1px 7px',
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            color:
              edgeMetric?.status === 'failed'
                ? '#fca5a5'
                : edgeMetric?.status === 'saturated'
                ? 'var(--accent-amber)'
                : 'var(--text-secondary)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {badgeText && <span>{badgeText}</span>}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeEdge(id);
            }}
            title="Detach wire (or drag wire end off handle)"
            aria-label="Detach wire"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 14,
              height: 14,
              borderRadius: 'var(--radius-full)',
              color: 'var(--text-muted)',
              background: 'rgba(239, 68, 68, 0.14)',
            }}
          >
            <X size={10} />
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export const FlowEdge = React.memo(FlowEdgeComponent);
