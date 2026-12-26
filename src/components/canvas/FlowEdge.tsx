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
  const badgeText = edgeMetric
    ? `${formatCompactRps(edgeMetric.rps)}/s`
    : data?.label ?? data?.protocol;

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
          opacity: edgeMetric?.status === 'failed' ? 0.8 : 0.92,
        }}
      />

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
