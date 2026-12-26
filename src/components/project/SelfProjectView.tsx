import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  GitBranch,
  Layers,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { SELF_PROJECT_PRESETS } from '../../data/selfProjects';
import { useAppStore } from '../../store/useAppStore';
import type { CustomProjectSpec } from '../../types/system';
import { GraphWorkbench } from '../canvas/GraphWorkbench';

export const SelfProjectView: React.FC = () => {
  const activeProject = useAppStore((s) => s.activeProject);
  const currentEpoch = useAppStore((s) => s.currentEpoch);
  const decisionLedger = useAppStore((s) => s.decisionLedger);
  const epochSnapshots = useAppStore((s) => s.epochSnapshots);
  const completedEpochs = useAppStore((s) => s.completedEpochs);
  const lastSimulationResult = useAppStore((s) => s.lastSimulationResult);

  const startSelfProject = useAppStore((s) => s.startSelfProject);
  const startCustomSelfProject = useAppStore((s) => s.startCustomSelfProject);
  const resetSelfProject = useAppStore((s) => s.resetSelfProject);
  const advanceEpoch = useAppStore((s) => s.advanceEpoch);

  const [briefingOpen, setBriefingOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [copiedAdr, setCopiedAdr] = useState(false);

  // Custom project form state
  const [customName, setCustomName] = useState('');
  const [customDomain, setCustomDomain] = useState('SaaS / Marketplace');
  const [customReadRatio, setCustomReadRatio] = useState(85);
  const [strictAcid, setStrictAcid] = useState(true);
  const [mediaHeavy, setMediaHeavy] = useState(false);
  const [realTime, setRealTime] = useState(false);
  const [globalUsers, setGlobalUsers] = useState(false);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const spec: CustomProjectSpec = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      domain: customDomain.trim() || 'Custom System',
      readRatio: customReadRatio / 100,
      strictAcidRequired: strictAcid,
      mediaHeavy,
      realTimeRequired: realTime,
      globalUsers,
    };
    startCustomSelfProject(spec);
  };

  // Project Chooser when no project is active
  if (!activeProject) {
    return (
      <div className="scroll-page">
        <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="pill pill-emerald">5-Epoch Carry-Forward Mode</span>
              <span className="pill">Evolving Architecture</span>
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Build &amp; Evolve Your Own System
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 4, maxWidth: 740 }}>
              Choose a system or forge your own. Every component, config, and shortcut you take in
              Epoch 1 carries forward into Epoch 5 — letting you experience technical debt,
              migrations, and real scaling trade-offs firsthand.
            </p>
          </div>

          {/* 4 Preset Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {SELF_PROJECT_PRESETS.map((preset) => (
              <article
                key={preset.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  borderTop: `3px solid ${preset.accentColor}`,
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span className="pill">{preset.domain}</span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {preset.epochs.length} Epochs
                    </span>
                  </div>
                  <h2 style={{ fontSize: 17, fontWeight: 700 }}>{preset.name}</h2>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: 'var(--accent-cyan)',
                      fontWeight: 500,
                      marginTop: 3,
                    }}
                  >
                    {preset.tagline}
                  </div>
                  <p
                    style={{
                      fontSize: 13,
                      color: 'var(--text-secondary)',
                      marginTop: 8,
                      lineHeight: 1.5,
                    }}
                  >
                    {preset.description}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => startSelfProject(preset.id)}
                  style={{ width: '100%' }}
                >
                  <GitBranch size={15} />
                  Start This System
                </button>
              </article>
            ))}
          </div>

          {/* Design Your Own Custom System */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={17} style={{ color: 'var(--accent-violet)' }} />
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>Design Your Own Custom System</h2>
            </div>

            <form
              onSubmit={handleCreateCustom}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 14,
                alignItems: 'end',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="custom-name" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  System Name
                </label>
                <input
                  id="custom-name"
                  type="text"
                  required
                  placeholder="e.g. FleetPulse Telemetry"
                  className="field-input"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="custom-domain" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Domain
                </label>
                <input
                  id="custom-domain"
                  type="text"
                  className="field-input"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <label htmlFor="custom-read" style={{ color: 'var(--text-secondary)' }}>
                    Read Ratio
                  </label>
                  <span className="mono" style={{ color: 'var(--accent-cyan)' }}>
                    {customReadRatio}% R
                  </span>
                </div>
                <input
                  id="custom-read"
                  type="range"
                  min={30}
                  max={98}
                  value={customReadRatio}
                  onChange={(e) => setCustomReadRatio(Number(e.target.value))}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, gridColumn: '1 / -1' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={strictAcid}
                    onChange={(e) => setStrictAcid(e.target.checked)}
                  />
                  Strict ACID Transactions
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={mediaHeavy}
                    onChange={(e) => setMediaHeavy(e.target.checked)}
                  />
                  Media / Static Heavy
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={realTime}
                    onChange={(e) => setRealTime(e.target.checked)}
                  />
                  Real-Time / Low Latency
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={globalUsers}
                    onChange={(e) => setGlobalUsers(e.target.checked)}
                  />
                  Global Multi-Region Users
                </label>
              </div>

              <div>
                <button type="submit" className="btn btn-emerald">
                  <Plus size={15} />
                  Forge Custom 5-Epoch Project
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    );
  }

  const epochSpec =
    activeProject.epochs.find((ep) => ep.epoch === currentEpoch) ?? activeProject.epochs[0];
  const isFinalEpoch = currentEpoch >= activeProject.epochs.length;
  const currentSlaPassed = Boolean(lastSimulationResult?.slaPassed);

  const buildMarkdownAdr = () => {
    const lines: string[] = [
      `# Architecture Decision Record: ${activeProject.name}`,
      ``,
      `- **Domain**: ${activeProject.domain}`,
      `- **Current Epoch**: ${currentEpoch} / ${activeProject.epochs.length}`,
      `- **Generated**: ${new Date().toISOString()}`,
      ``,
      `## Epoch Snapshots`,
      ``,
    ];

    for (const ep of activeProject.epochs) {
      const snap = epochSnapshots[ep.epoch];
      if (snap) {
        lines.push(
          `- **Epoch ${ep.epoch} (${ep.title})**: Grade **${snap.grade}** | SLA ${
            snap.slaPassed ? 'Passed' : 'Tech Debt'
          } | p99 ${Math.round(snap.p99Ms)}ms | Avail ${snap.availability.toFixed(
            2
          )}% | Cost $${snap.monthlyCost}/mo | Nodes: ${snap.nodeCount}`
        );
      } else {
        lines.push(`- **Epoch ${ep.epoch} (${ep.title})**: Pending`);
      }
    }

    lines.push('', '## Decision Ledger', '');
    if (decisionLedger.length === 0) {
      lines.push('_No recorded graph mutations yet._');
    } else {
      for (const rec of decisionLedger) {
        const ts = new Date(rec.timestamp).toLocaleTimeString();
        lines.push(`- **[Epoch ${rec.epoch} · ${ts}] \`${rec.action}\`**: ${rec.summary} — ${rec.details}`);
      }
    }
    return lines.join('\n');
  };

  const handleDownloadAdr = () => {
    const md = buildMarkdownAdr();
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adr-${activeProject.id}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyAdr = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownAdr());
      setCopiedAdr(true);
      setTimeout(() => setCopiedAdr(false), 2000);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  return (
    <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
      {/* Single Slim 46px Project Bar */}
      <div
        style={{
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          minHeight: 44,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Layers size={15} style={{ color: 'var(--accent-cyan)' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13.5 }}>
              {activeProject.name}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {activeProject.epochs.map((ep) => {
              const snap = epochSnapshots[ep.epoch];
              const isCurrent = ep.epoch === currentEpoch;
              const isDone = completedEpochs.includes(ep.epoch);
              return (
                <span
                  key={ep.epoch}
                  className={`pill mono ${isCurrent ? 'pill-cyan' : isDone ? 'pill-emerald' : ''}`}
                  style={{
                    fontSize: 11,
                    padding: '2px 7px',
                    opacity: !isCurrent && !isDone && ep.epoch > currentEpoch ? 0.5 : 1,
                  }}
                  title={`Epoch ${ep.epoch}: ${ep.title} (${ep.scaleLabel})`}
                >
                  E{ep.epoch}
                  {snap ? ` · ${snap.grade}` : ''}
                </span>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${briefingOpen ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setBriefingOpen((v) => !v)}
          >
            {briefingOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            Briefing
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setLedgerOpen(true)}
          >
            <FileText size={13} />
            Ledger ({decisionLedger.length})
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={resetSelfProject}
            title="Switch Project"
          >
            <RefreshCw size={13} />
            Switch
          </button>

          {!isFinalEpoch ? (
            currentSlaPassed ? (
              <button
                type="button"
                className="btn btn-emerald btn-sm"
                onClick={() => advanceEpoch(false)}
              >
                Epoch {currentEpoch + 1}
                <ArrowRight size={13} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ borderColor: 'rgba(245, 158, 11, 0.45)', color: 'var(--accent-amber)' }}
                onClick={() => advanceEpoch(true)}
                title="Advance without passing SLA — carries technical debt into the next epoch"
              >
                <AlertTriangle size={13} />
                Ship w/ Debt → E{currentEpoch + 1}
              </button>
            )
          ) : (
            <span className="pill pill-emerald">
              <CheckCircle2 size={12} />
              {completedEpochs.includes(currentEpoch) ? 'Complete' : 'Final Epoch'}
            </span>
          )}
        </div>
      </div>

      {/* Floating Epoch Briefing Popover */}
      {briefingOpen && (
        <div
          className="card-elevated"
          style={{
            position: 'absolute',
            top: 50,
            right: 16,
            zIndex: 40,
            width: 'min(460px, 92vw)',
            maxHeight: '72vh',
            overflowY: 'auto',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            fontSize: 12.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>
              Epoch {epochSpec.epoch}: {epochSpec.title} ({epochSpec.dauLabel})
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setBriefingOpen(false)}
              aria-label="Close briefing"
              style={{ padding: 4 }}
            >
              <X size={14} />
            </button>
          </div>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {epochSpec.businessContext}
          </p>
          <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Mentor: &ldquo;{epochSpec.mentorBriefing}&rdquo;
          </p>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                color: 'var(--accent-amber)',
                marginBottom: 4,
              }}
            >
              <AlertTriangle size={13} />
              Carry-Forward Watchouts
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              }}
            >
              {epochSpec.carryForwardWatchouts.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Embedded GraphWorkbench */}
      <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <GraphWorkbench
          mode="self-project"
          profile={epochSpec.profile}
          allowedScenarios={epochSpec.requiredScenarios}
          title={`${activeProject.name} — Epoch ${epochSpec.epoch}`}
        />
      </div>

      {/* Decision Ledger Modal */}
      {ledgerOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Architecture Decision Ledger"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLedgerOpen(false);
          }}
        >
          <div className="modal-panel">
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                background: 'var(--bg-panel)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} style={{ color: 'var(--accent-cyan)' }} />
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>
                  Architecture Decision Ledger (ADR)
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyAdr}>
                  {copiedAdr ? <Check size={13} /> : <Copy size={13} />}
                  {copiedAdr ? 'Copied' : 'Copy Markdown'}
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleDownloadAdr}>
                  <Download size={13} />
                  Export ADR (.md)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLedgerOpen(false)}
                  aria-label="Close decision ledger"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div style={{ flex: '1 1 auto', overflowY: 'auto', padding: 18 }}>
              {decisionLedger.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 24 }}>
                  No architecture decisions recorded yet. Add, configure, or connect components on
                  the graph to build your ADR history.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {decisionLedger.map((rec) => (
                    <div
                      key={rec.id}
                      className="card-elevated"
                      style={{
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                          <span className="pill pill-cyan mono">Epoch {rec.epoch}</span>
                          <span className="pill mono">{rec.action}</span>
                          <span style={{ fontWeight: 600, fontSize: 13 }}>{rec.summary}</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {rec.details}
                        </div>
                      </div>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-dim)', flexShrink: 0 }}>
                        {new Date(rec.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
