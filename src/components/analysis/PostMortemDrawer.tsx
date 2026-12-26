import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../../data/components';
import { SCENARIOS } from '../../engine/scenarios';
import { useAppStore } from '../../store/useAppStore';
import type { ConsequenceFinding, CounterfactualSuggestion } from '../../types/system';

type DrawerTab = 'sla' | 'consequences' | 'counterfactuals';

export const PostMortemDrawer: React.FC = () => {
  const showPostMortem = useAppStore((s) => s.showPostMortem);
  const setShowPostMortem = useAppStore((s) => s.setShowPostMortem);
  const result = useAppStore((s) => s.lastSimulationResult);
  const applyCounterfactualAction = useAppStore((s) => s.applyCounterfactualAction);
  const activeView = useAppStore((s) => s.activeView);
  const activeModuleId = useAppStore((s) => s.activeModuleId);
  const nodes = useAppStore((s) =>
    s.activeView === 'self-project' ? s.projectNodes : s.nodes
  );

  const [activeTab, setActiveTab] = useState<DrawerTab>('sla');
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});

  if (!showPostMortem || !result) return null;

  const scenario = SCENARIOS[result.scenarioId];

  const visibleCounterfactuals =
    activeView === 'challenge'
      ? result.counterfactuals.filter((cf) => {
          const act = cf.suggestedAction;
          if (act.type === 'add-node' && act.componentType) {
            const def = COMPONENT_CATALOG[act.componentType];
            if (def && def.unlockModule > activeModuleId) return false;
          }
          if (act.type === 'update-config' && act.targetNodeId && act.configPatch) {
            const targetNode = nodes.find((n) => n.id === act.targetNodeId);
            const def = targetNode ? COMPONENT_CATALOG[targetNode.data.componentType] : null;
            if (def) {
              for (const key of Object.keys(act.configPatch)) {
                const field = def.configFields.find((f) => f.key === key);
                if (field && (field.unlockModule ?? 1) > activeModuleId) {
                  return false;
                }
              }
            }
          }
          return true;
        })
      : result.counterfactuals;

  const handleApplyCounterfactual = (cf: CounterfactualSuggestion) => {
    applyCounterfactualAction(cf.suggestedAction);
    setAppliedIds((prev) => ({ ...prev, [cf.id]: true }));
  };

  const renderSeverityIcon = (severity: ConsequenceFinding['severity']) => {
    switch (severity) {
      case 'critical':
        return <AlertOctagon size={16} style={{ color: 'var(--accent-crimson)', flexShrink: 0 }} />;
      case 'warning':
        return <AlertTriangle size={16} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />;
      case 'strength':
        return <CheckCircle2 size={16} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />;
      default:
        return <Info size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />;
    }
  };

  const getSeverityBorder = (severity: ConsequenceFinding['severity']) => {
    switch (severity) {
      case 'critical':
        return 'rgba(239, 68, 68, 0.4)';
      case 'warning':
        return 'rgba(245, 158, 11, 0.4)';
      case 'strength':
        return 'rgba(16, 185, 129, 0.4)';
      default:
        return 'rgba(56, 189, 248, 0.35)';
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Simulation Review: Why & Better Choices"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowPostMortem(false);
      }}
    >
      <aside className="drawer-panel">
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            background: 'var(--bg-panel)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div className={`grade-badge grade-${result.grade}`}>{result.grade}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>
                  Simulation Review: Why &amp; Better Choices
                </h2>
                <span className={`pill ${result.slaPassed ? 'pill-emerald' : 'pill-crimson'}`}>
                  {result.slaPassed ? 'SLA Passed' : 'SLA Breached'}
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                Scenario: {scenario?.name ?? result.scenarioId}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowPostMortem(false)}
            aria-label="Close post-mortem drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 8,
            padding: '12px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>p99 Latency</div>
            <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>
              {Math.round(result.p99Ms)} ms
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Availability</div>
            <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>
              {(result.availability * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Data Loss Risk</div>
            <div
              className="mono"
              style={{
                fontSize: 14,
                fontWeight: 700,
                textTransform: 'capitalize',
                color:
                  result.dataLossRisk === 'high'
                    ? 'var(--accent-crimson)'
                    : result.dataLossRisk === 'medium'
                      ? 'var(--accent-amber)'
                      : 'var(--accent-emerald)',
              }}
            >
              {result.dataLossRisk}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Monthly Cost</div>
            <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>
              ${result.monthlyCost.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            padding: '10px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-panel)',
            overflowX: 'auto',
          }}
        >
          <button
            type="button"
            className={`nav-tab ${activeTab === 'sla' ? 'active' : ''}`}
            onClick={() => setActiveTab('sla')}
          >
            <Clock size={14} />
            1. What Happened
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'consequences' ? 'active' : ''}`}
            onClick={() => setActiveTab('consequences')}
          >
            <ShieldAlert size={14} />
            2. Consequences &amp; Trade-Offs ({result.consequences.length})
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'counterfactuals' ? 'active' : ''}`}
            onClick={() => setActiveTab('counterfactuals')}
          >
            <Sparkles size={14} />
            3. Better Choices ({visibleCounterfactuals.length})
          </button>
        </div>

        {/* Tab Body */}
        <div style={{ flex: '1 1 auto', overflowY: 'auto', padding: '18px 20px 28px' }}>
          {activeTab === 'sla' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* SLA Checks */}
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>SLA Verification Checks</h3>
                {result.slaChecks.map((check) => (
                  <div
                    key={check.id}
                    className="card-elevated"
                    style={{
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      borderColor: check.passed
                        ? 'rgba(16, 185, 129, 0.35)'
                        : 'rgba(239, 68, 68, 0.4)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      {check.passed ? (
                        <CheckCircle2 size={16} style={{ color: 'var(--accent-emerald)' }} />
                      ) : (
                        <XCircle size={16} style={{ color: 'var(--accent-crimson)' }} />
                      )}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{check.label}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          Target: {check.target}
                        </div>
                      </div>
                    </div>
                    <span
                      className="mono"
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: check.passed ? 'var(--accent-emerald)' : '#fca5a5',
                      }}
                    >
                      {check.actual}
                    </span>
                  </div>
                ))}
              </section>

              {/* Incident Timeline */}
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Simulation Timeline</h3>
                <div
                  style={{
                    background: 'var(--bg-panel)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {result.timeline.map((ev, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        gap: 10,
                        fontSize: 12.5,
                        alignItems: 'flex-start',
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: 'var(--text-dim)',
                          minWidth: 52,
                          paddingTop: 2,
                        }}
                      >
                        +{ev.tMs}ms
                      </span>
                      <span
                        style={{
                          color:
                            ev.level === 'error'
                              ? '#fca5a5'
                              : ev.level === 'warn'
                                ? 'var(--accent-amber)'
                                : ev.level === 'success'
                                  ? 'var(--accent-emerald)'
                                  : 'var(--text-secondary)',
                          lineHeight: 1.45,
                        }}
                      >
                        {ev.message}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'consequences' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.consequences.length === 0 ? (
                <div className="card-elevated" style={{ textAlign: 'center', padding: 24 }}>
                  <p style={{ color: 'var(--text-muted)' }}>
                    No architectural consequences recorded for this run.
                  </p>
                </div>
              ) : (
                result.consequences.map((finding) => (
                  <article
                    key={finding.id}
                    className="card-elevated"
                    style={{
                      borderColor: getSeverityBorder(finding.severity),
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {renderSeverityIcon(finding.severity)}
                        <h3 style={{ fontSize: 14, fontWeight: 600 }}>{finding.title}</h3>
                      </div>
                      <span className="pill" style={{ textTransform: 'capitalize' }}>
                        {finding.category}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12.5 }}>
                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-xs)',
                          background: 'var(--bg-surface)',
                        }}
                      >
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                          WHAT YOU CHOSE
                        </div>
                        <div style={{ color: 'var(--text-primary)', marginTop: 2 }}>
                          {finding.whatYouChose}
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-xs)',
                          background: 'var(--bg-surface)',
                        }}
                      >
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                          CONSEQUENCE NOW
                        </div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                          {finding.consequenceNow}
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-xs)',
                          background: 'var(--bg-panel)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--accent-amber)',
                            fontWeight: 600,
                          }}
                        >
                          FUTURE CARRY-FORWARD RISK
                        </div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                          {finding.futureCarryForwardRisk}
                        </div>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {activeTab === 'counterfactuals' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {visibleCounterfactuals.length === 0 ? (
                <div className="card-elevated" style={{ textAlign: 'center', padding: 24 }}>
                  <CheckCircle2
                    size={24}
                    style={{ color: 'var(--accent-emerald)', marginBottom: 8 }}
                  />
                  <div style={{ fontWeight: 600 }}>Solid Architecture!</div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
                    No additional counterfactual improvements needed for this module&apos;s tools.
                  </p>
                </div>
              ) : (
                visibleCounterfactuals.map((cf) => {
                  const isApplied = Boolean(appliedIds[cf.id]);
                  return (
                    <article
                      key={cf.id}
                      className="card-elevated"
                      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Wrench size={15} style={{ color: 'var(--accent-cyan)' }} />
                          <h3 style={{ fontSize: 14, fontWeight: 600 }}>{cf.title}</h3>
                        </div>
                        <span
                          className={`pill ${
                            cf.migrationCost === 'low'
                              ? 'pill-emerald'
                              : cf.migrationCost === 'medium'
                                ? 'pill-amber'
                                : 'pill-crimson'
                          }`}
                        >
                          Migration: {cf.migrationCost}
                        </span>
                      </div>

                      {/* Your Choice vs Better Choice */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 8,
                          fontSize: 12.5,
                        }}
                      >
                        <div
                          style={{
                            padding: '8px 10px',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--accent-crimson-soft)',
                            border: '1px solid rgba(239, 68, 68, 0.28)',
                          }}
                        >
                          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#fca5a5' }}>
                            YOUR CHOICE
                          </div>
                          <div style={{ marginTop: 2 }}>{cf.yourChoice}</div>
                        </div>

                        <div
                          style={{
                            padding: '8px 10px',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--accent-emerald-soft)',
                            border: '1px solid rgba(16, 185, 129, 0.28)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: 'var(--accent-emerald)',
                            }}
                          >
                            BETTER CHOICE
                          </div>
                          <div style={{ marginTop: 2 }}>{cf.betterChoice}</div>
                        </div>
                      </div>

                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {cf.rationale}
                      </p>

                      {/* Impact Deltas */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <span className="pill pill-cyan mono">
                          p99: {cf.impactDelta.p99DeltaMs > 0 ? '+' : ''}
                          {cf.impactDelta.p99DeltaMs} ms
                        </span>
                        <span className="pill pill-emerald mono">
                          Avail: {cf.impactDelta.availabilityDelta >= 0 ? '+' : ''}
                          {(cf.impactDelta.availabilityDelta * 100).toFixed(2)}%
                        </span>
                        <span className="pill mono">
                          Cost: {cf.impactDelta.costDeltaMonthly >= 0 ? '+' : ''}$
                          {cf.impactDelta.costDeltaMonthly}/mo
                        </span>
                        {cf.impactDelta.dataLossImprovement && (
                          <span className="pill pill-violet">
                            {cf.impactDelta.dataLossImprovement}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          padding: '7px 10px',
                          background: 'var(--bg-surface)',
                          borderRadius: 'var(--radius-xs)',
                        }}
                      >
                        <strong style={{ color: 'var(--text-secondary)' }}>Trade-Off: </strong>
                        {cf.tradeoff}
                      </div>

                      <button
                        type="button"
                        className={isApplied ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
                        onClick={() => handleApplyCounterfactual(cf)}
                        disabled={isApplied}
                        style={{ alignSelf: 'flex-start' }}
                      >
                        {isApplied ? (
                          <>
                            <CheckCircle2 size={14} />
                            Applied to Graph
                          </>
                        ) : (
                          <>
                            Try This Improvement on Graph
                            <ArrowRight size={14} />
                          </>
                        )}
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
