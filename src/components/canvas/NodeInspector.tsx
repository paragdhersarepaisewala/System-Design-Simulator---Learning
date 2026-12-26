import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  GitFork,
  MapPin,
  Sparkles,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import type { ConfigOptionDef, NodeConfig } from '../../types/system';
import { COMPONENT_CATALOG } from '../../data/components';
import { useAppStore } from '../../store/useAppStore';
import {
  CATEGORY_COLOR_MAP,
  formatCompactRps,
  getComponentIcon,
} from './ArchNode';

function renderConsequenceHint(
  field: ConfigOptionDef,
  currentValue: unknown
): string | null {
  if (field.consequenceHints) {
    const key = String(currentValue ?? '');
    if (field.consequenceHints[key]) {
      return field.consequenceHints[key];
    }
  }
  if (field.type === 'select' && field.options) {
    const matched = field.options.find((o) => o.value === String(currentValue));
    if (matched?.hint) return matched.hint;
  }
  return null;
}

export function NodeInspector({ maxModule }: { maxModule?: number }) {
  const nodes = useAppStore((s) =>
    s.activeView === 'self-project' ? s.projectNodes : s.nodes
  );
  const edges = useAppStore((s) =>
    s.activeView === 'self-project' ? s.projectEdges : s.edges
  );
  const selectedNodeId = useAppStore((s) => s.selectedNodeId);
  const lastSimulationResult = useAppStore((s) => s.lastSimulationResult);
  const updateNodeConfig = useAppStore((s) => s.updateNodeConfig);
  const updateNodeLabel = useAppStore((s) => s.updateNodeLabel);
  const removeNode = useAppStore((s) => s.removeNode);
  const removeEdge = useAppStore((s) => s.removeEdge);
  const splitNodeIntoInstances = useAppStore((s) => s.splitNodeIntoInstances);
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  if (!selectedNode) {
    return null;
  }

  const def = COMPONENT_CATALOG[selectedNode.data.componentType];
  const Icon = getComponentIcon(selectedNode.data.componentType);
  const categoryColor = def ? CATEGORY_COLOR_MAP[def.category] : 'var(--accent-cyan)';
  const config: NodeConfig = selectedNode.data.config ?? {};
  const metric = lastSimulationResult?.nodeMetrics[selectedNode.id];
  const allFields = def?.configFields ?? [];
  const visibleFields =
    maxModule !== undefined
      ? allFields.filter((f) => (f.unlockModule ?? 1) <= maxModule)
      : allFields;
  const lockedFieldCount = allFields.length - visibleFields.length;

  return (
    <aside className="inspector-dock" aria-label="Node inspector">
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <div
            className="arch-node-icon"
            style={{
              background: `color-mix(in srgb, ${categoryColor} 16%, transparent)`,
              color: categoryColor,
              border: `1px solid color-mix(in srgb, ${categoryColor} 35%, transparent)`,
            }}
          >
            <Icon size={15} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 13.5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {def?.name ?? selectedNode.data.componentType}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {def?.category.toUpperCase()}
              {selectedNode.data.addedInEpoch !== undefined
                ? ` · Epoch ${selectedNode.data.addedInEpoch}`
                : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => removeNode(selectedNode.id)}
            title="Remove node from canvas"
            aria-label="Delete selected node"
          >
            <Trash2 size={13} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setSelectedNodeId(null)}
            title="Close inspector"
            aria-label="Close inspector"
            style={{ padding: '5px 7px' }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* In Plain English Card */}
        {(def?.analogy || def?.whatYouGain || def?.whatYouSacrifice) && (
          <div
            style={{
              padding: 11,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-panel)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--accent-cyan)',
              }}
            >
              <Sparkles size={13} />
              <span>In Plain English</span>
            </div>

            {def?.analogy && (
              <div style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                {def.analogy}
              </div>
            )}

            {def?.whatYouGain && (
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 6,
                }}
              >
                <CheckCircle2 size={12} style={{ color: 'var(--accent-emerald)', flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong style={{ color: 'var(--accent-emerald)' }}>What You Gain: </strong>
                  {def.whatYouGain}
                </span>
              </div>
            )}

            {def?.whatYouSacrifice && (
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 6,
                }}
              >
                <AlertTriangle size={12} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong style={{ color: 'var(--accent-amber)' }}>What You Sacrifice: </strong>
                  {def.whatYouSacrifice}
                </span>
              </div>
            )}

            {def?.whereItGoes && (
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 6,
                }}
              >
                <MapPin size={12} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong style={{ color: 'var(--accent-cyan)' }}>Where it goes: </strong>
                  {def.whereItGoes}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Config Fields (immediately accessible without scrolling) */}
        {def && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Configuration
            </div>

            {visibleFields.length === 0 ? (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 11.5,
                  color: 'var(--text-muted)',
                }}
              >
                No settings to tune yet — default behavior is ready for this module.
                {lockedFieldCount > 0 && (
                  <div style={{ marginTop: 4, color: 'var(--text-dim)', fontSize: 11 }}>
                    {lockedFieldCount} advanced setting{lockedFieldCount > 1 ? 's' : ''} unlock in later modules.
                  </div>
                )}
              </div>
            ) : (
              <>
                {visibleFields.map((field) => {
                  const rawValue = config[field.key] ?? def.defaultConfig[field.key];
                  const hint = renderConsequenceHint(field, rawValue);

                  return (
                    <div
                      key={String(field.key)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                        paddingBottom: 10,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <label
                          htmlFor={`cfg-${String(field.key)}`}
                          style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}
                        >
                          {field.label}
                        </label>
                        {field.type === 'number' && (
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: 11.5,
                              color: 'var(--accent-cyan)',
                            }}
                          >
                            {String(rawValue ?? field.min ?? 0)}
                            {field.unit ? ` ${field.unit}` : ''}
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                        {field.description}
                      </div>

                      {field.type === 'number' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {field.min !== undefined && field.max !== undefined && (
                            <input
                              type="range"
                              min={field.min}
                              max={field.max}
                              step={field.step ?? 1}
                              value={Number(rawValue ?? field.min)}
                              onChange={(e) =>
                                updateNodeConfig(selectedNode.id, {
                                  [field.key]: Number(e.target.value),
                                })
                              }
                              style={{ flex: 1, accentColor: 'var(--accent-cyan)' }}
                            />
                          )}
                          <input
                            id={`cfg-${String(field.key)}`}
                            type="number"
                            className="field-input"
                            min={field.min}
                            max={field.max}
                            step={field.step ?? 1}
                            value={Number(rawValue ?? 0)}
                            onChange={(e) =>
                              updateNodeConfig(selectedNode.id, {
                                [field.key]: Number(e.target.value),
                              })
                            }
                            style={{ width: 82 }}
                          />
                        </div>
                      )}

                      {field.type === 'boolean' && (
                        <button
                          id={`cfg-${String(field.key)}`}
                          type="button"
                          role="switch"
                          aria-checked={Boolean(rawValue)}
                          onClick={() =>
                            updateNodeConfig(selectedNode.id, {
                              [field.key]: !Boolean(rawValue),
                            })
                          }
                          className={`btn btn-sm ${rawValue ? 'btn-emerald' : 'btn-secondary'}`}
                          style={{ alignSelf: 'flex-start' }}
                        >
                          {rawValue ? 'Enabled' : 'Disabled'}
                        </button>
                      )}

                      {field.type === 'select' && field.options && (
                        <select
                          id={`cfg-${String(field.key)}`}
                          className="field-select"
                          value={String(rawValue ?? field.options[0]?.value ?? '')}
                          onChange={(e) =>
                            updateNodeConfig(selectedNode.id, {
                              [field.key]: e.target.value,
                            })
                          }
                        >
                          {field.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      )}

                      {hint && (
                        <div
                          style={{
                            marginTop: 2,
                            padding: '5px 8px',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--accent-cyan-soft)',
                            border: '1px solid rgba(56, 189, 248, 0.25)',
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            lineHeight: 1.4,
                          }}
                        >
                          {hint}
                        </div>
                      )}
                    </div>
                  );
                })}
                {lockedFieldCount > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                    {lockedFieldCount} advanced setting{lockedFieldCount > 1 ? 's' : ''} unlock in later modules.
                  </div>
                )}

                {(selectedNode.data.componentType === 'app-server' ||
                  selectedNode.data.componentType === 'microservice') &&
                  (config.instances ?? 1) >= 2 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => splitNodeIntoInstances(selectedNode.id)}
                      title="Convert instances into separate server boxes on the canvas so you can watch Load Balancer distribution"
                      style={{ marginTop: 4 }}
                    >
                      <GitFork size={13} />
                      Split into {Math.min(4, config.instances ?? 2)} Separate Server Nodes
                    </button>
                  )}
              </>
            )}
          </div>
        )}

        {/* Label Editor */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label
            htmlFor="node-label-input"
            style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}
          >
            Node Label
          </label>
          <input
            id="node-label-input"
            type="text"
            className="field-input"
            value={selectedNode.data.label}
            onChange={(e) => updateNodeLabel(selectedNode.id, e.target.value)}
          />
        </div>

        {/* Live Node Metrics */}
        {metric && (
          <div
            style={{
              padding: 11,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                }}
              >
                <Activity size={13} style={{ color: 'var(--accent-cyan)' }} />
                Live Telemetry
              </span>
              <span
                className={`pill ${
                  metric.status === 'healthy'
                    ? 'pill-emerald'
                    : metric.status === 'saturated'
                    ? 'pill-amber'
                    : metric.status === 'failed' || metric.status === 'chaos-hit'
                    ? 'pill-crimson'
                    : ''
                }`}
                style={{ fontSize: 10 }}
              >
                {metric.status}
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
                fontSize: 11.5,
              }}
            >
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: 10.5 }}>Handled / In</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {formatCompactRps(metric.handledRps)} / {formatCompactRps(metric.incomingRps)} rps
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: 10.5 }}>Utilization</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {Math.round(metric.utilization * 100)}%
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: 10.5 }}>Node Latency</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  {Math.round(metric.latencyMs)} ms
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-dim)', fontSize: 10.5 }}>Monthly Cost</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  ${Math.round(metric.monthlyCost)}/mo
                </div>
              </div>
              {metric.droppedRps > 0 && (
                <div style={{ gridColumn: '1 / -1', color: '#fca5a5', fontFamily: 'var(--font-mono)' }}>
                  Dropped: {formatCompactRps(metric.droppedRps)} rps ({(metric.errorRate * 100).toFixed(1)}% err)
                </div>
              )}
            </div>

            {metric.notes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
                {metric.notes.map((note, idx) => (
                  <div key={idx}>• {note}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Connected Wires */}
        <div
          style={{
            padding: 10,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
              Connected Wires
            </span>
            <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              {edges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length}
            </span>
          </div>
          {edges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
              No wires attached. Drag from a dot handle to connect this node.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {edges
                .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                .map((edge) => {
                  const isOutgoing = edge.source === selectedNode.id;
                  const neighborId = isOutgoing ? edge.target : edge.source;
                  const neighbor = nodes.find((n) => n.id === neighborId);
                  return (
                    <div
                      key={edge.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '5px 7px',
                        borderRadius: 'var(--radius-xs)',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: 11.5,
                      }}
                    >
                      <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                        {isOutgoing ? 'To: ' : 'From: '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {neighbor?.data.label ?? neighborId}
                        </strong>
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removeEdge(edge.id)}
                        title="Detach this wire"
                        style={{ padding: '3px 7px', fontSize: 11 }}
                      >
                        <Unlink size={11} />
                        Detach
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Quick Reference */}
        {def && (
          <div
            style={{
              padding: 10,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              fontSize: 11.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, color: 'var(--accent-amber)' }}>
              <AlertTriangle size={12} />
              Watchouts
            </div>
            <div style={{ color: 'var(--text-muted)', lineHeight: 1.45 }}>
              {def.avoidWhen}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
