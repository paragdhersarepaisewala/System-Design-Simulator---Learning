import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Compass,
  Cpu,
  FlaskConical,
  Layers,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  BLUEPRINTS,
  CAP_PACELC_CASES,
  LATENCY_REFERENCE_NUMBERS,
  STORAGE_COMPARISON_MATRIX,
} from '../../data/blueprints';
import { CATEGORY_META, COMPONENT_LIST } from '../../data/components';
import { useAppStore } from '../../store/useAppStore';
import type { ComponentCategory } from '../../types/system';

type CompendiumTab = 'tools' | 'blueprints' | 'framework';

const UNIVERSAL_6_STEPS = [
  {
    step: 1,
    title: 'Clarify Functional & Non-Functional Requirements',
    detail:
      'Lock down core user flows, read:write ratio, consistency guarantees (ACID vs eventual), target p99 latency, and availability SLA (99.9% vs 99.99%).',
  },
  {
    step: 2,
    title: 'Back-of-the-Envelope Capacity Estimation',
    detail:
      'Convert DAU and requests/day into Avg QPS, Peak QPS (3–5x), ingress/egress bandwidth, 5-year replicated storage, and cache working-set RAM.',
  },
  {
    step: 3,
    title: 'High-Level API & Core Data Flow',
    detail:
      'Sketch the end-to-end request path: Client → DNS/CDN → Load Balancer → API Gateway → Compute → Cache/DB. Separate read and write paths.',
  },
  {
    step: 4,
    title: 'Deep-Dive Storage, Caching & Partitioning',
    detail:
      'Select SQL vs NoSQL vs Object Storage, choose shard keys to avoid hot partitions, and configure cache-aside/write-through with stampede protection.',
  },
  {
    step: 5,
    title: 'Reliability, Bottlenecks & Failure Modes',
    detail:
      'Eliminate single points of failure with multi-AZ replicas, rate limiters, circuit breakers, DLQs, idempotency keys, and async event streams.',
  },
  {
    step: 6,
    title: 'Observability, Cost & Trade-Offs',
    detail:
      'Instrument RED/USE metrics, distributed tracing, and explicitly justify cost vs complexity trade-offs (what you deferred and why).',
  },
];

export const CompendiumView: React.FC = () => {
  const loadBlueprint = useAppStore((s) => s.loadBlueprint);
  const setActiveView = useAppStore((s) => s.setActiveView);

  const [activeTab, setActiveTab] = useState<CompendiumTab>('tools');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ComponentCategory | 'all'>('all');

  const filteredComponents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPONENT_LIST.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.whenToUse.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const handleOpenBlueprint = (blueprintId: string) => {
    loadBlueprint(blueprintId);
    setActiveView('sandbox');
  };

  return (
    <div className="scroll-page">
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="brand-mark">
                <Compass size={16} />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
                Architecture Blueprints &amp; Reference Compendium
              </h1>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 6 }}>
              Explore all {COMPONENT_LIST.length} building blocks, {BLUEPRINTS.length} production
              blueprints, and essential distributed systems cheat sheets.
            </p>
          </div>

          <div className="nav-tabs">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'tools' ? 'active' : ''}`}
              onClick={() => setActiveTab('tools')}
            >
              <Cpu size={14} />
              24 Tools Encyclopedia
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'blueprints' ? 'active' : ''}`}
              onClick={() => setActiveTab('blueprints')}
            >
              <Layers size={14} />
              10 Classic Blueprints
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'framework' ? 'active' : ''}`}
              onClick={() => setActiveTab('framework')}
            >
              <BookMarked size={14} />
              Framework &amp; Cheat Sheet
            </button>
          </div>
        </div>

        {/* TAB 1: 24 Tools Encyclopedia */}
        {activeTab === 'tools' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Search & Category Filter */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ position: 'relative', minWidth: 260, flex: '1 1 280px', maxWidth: 420 }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-dim)',
                  }}
                />
                <input
                  type="search"
                  className="field-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Search components, use cases, patterns..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    selectedCategory === 'all' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setSelectedCategory('all')}
                >
                  All ({COMPONENT_LIST.length})
                </button>
                {(Object.keys(CATEGORY_META) as ComponentCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`btn btn-sm ${
                      selectedCategory === cat ? 'btn-primary' : 'btn-secondary'
                    }`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Component Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 14,
              }}
            >
              {filteredComponents.map((comp) => {
                const catMeta = CATEGORY_META[comp.category];
                return (
                  <article
                    key={comp.type}
                    className="card"
                    style={{
                      borderTop: `3px solid ${catMeta.color}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div>
                        <h2 style={{ fontSize: 16, fontWeight: 700 }}>{comp.name}</h2>
                        <div style={{ fontSize: 12.5, color: 'var(--accent-cyan)', marginTop: 2 }}>
                          {comp.tagline}
                        </div>
                      </div>
                      <span className="pill">{catMeta.label}</span>
                    </div>

                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {comp.description}
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <span className="arch-chip">
                        {comp.baseCapacityRps.toLocaleString()} RPS base
                      </span>
                      <span className="arch-chip">{comp.baseLatencyMs} ms</span>
                      <span className="arch-chip">${comp.baseMonthlyCost}/mo</span>
                    </div>

                    <div
                      style={{
                        fontSize: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        paddingTop: 8,
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <strong style={{ color: 'var(--accent-emerald)' }}>When to use: </strong>
                        <span style={{ color: 'var(--text-secondary)' }}>{comp.whenToUse}</span>
                      </div>
                      <div>
                        <strong style={{ color: 'var(--accent-amber)' }}>Avoid when: </strong>
                        <span style={{ color: 'var(--text-muted)' }}>{comp.avoidWhen}</span>
                      </div>
                      {comp.failureModes.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5 }}>
                          <AlertTriangle
                            size={12}
                            style={{ color: 'var(--accent-crimson)', marginTop: 3, flexShrink: 0 }}
                          />
                          <span style={{ color: 'var(--text-muted)' }}>
                            {comp.failureModes.slice(0, 2).join(' · ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: 10 Classic Blueprints */}
        {activeTab === 'blueprints' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: 16,
            }}
          >
            {BLUEPRINTS.map((bp) => (
              <article
                key={bp.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span className="pill pill-cyan">{bp.category}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {bp.scaleSummary}
                    </span>
                  </div>

                  <div>
                    <h2 style={{ fontSize: 17, fontWeight: 700 }}>{bp.name}</h2>
                    <p
                      style={{
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        marginTop: 4,
                        lineHeight: 1.5,
                      }}
                    >
                      {bp.description}
                    </p>
                  </div>

                  <div style={{ fontSize: 12.5 }}>
                    <div style={{ fontWeight: 600, color: 'var(--accent-emerald)', marginBottom: 4 }}>
                      Key Decisions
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
                      {bp.keyDecisions.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ fontSize: 12.5 }}>
                    <div style={{ fontWeight: 600, color: 'var(--accent-amber)', marginBottom: 4 }}>
                      Trade-Offs
                    </div>
                    <ul
                      style={{
                        margin: 0,
                        paddingLeft: 18,
                        color: 'var(--text-muted)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      {bp.tradeoffs.map((t, idx) => (
                        <li key={idx}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>
                    {bp.nodes.length} nodes · {bp.edges.length} edges
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleOpenBlueprint(bp.id)}
                  >
                    <FlaskConical size={14} />
                    Open &amp; Stress-Test in Sandbox
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* TAB 3: Universal 6-Step Framework + Cheat Sheet */}
        {activeTab === 'framework' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Universal 6-Step Framework */}
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} style={{ color: 'var(--accent-cyan)' }} />
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>
                  Universal 6-Step System Design Framework
                </h2>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 12,
                }}
              >
                {UNIVERSAL_6_STEPS.map((item) => (
                  <div key={item.step} className="card-elevated" style={{ padding: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="pill pill-cyan mono">STEP 0{item.step}</span>
                      <h3 style={{ fontSize: 14, fontWeight: 600 }}>{item.title}</h3>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Latency Numbers */}
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Latency Numbers Every Architect Should Know</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-panel)', textAlign: 'left' }}>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Operation
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Latency
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Architectural Implication
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {LATENCY_REFERENCE_NUMBERS.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{row.operation}</td>
                        <td className="mono" style={{ padding: '8px 12px', color: 'var(--accent-cyan)' }}>
                          {row.latency}
                        </td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                          {row.notes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Storage Comparison Matrix */}
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Storage Comparison Matrix</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-panel)', textAlign: 'left' }}>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        System
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Data Model
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Consistency
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Best For
                      </th>
                      <th style={{ padding: '9px 12px', borderBottom: '1px solid var(--border-default)' }}>
                        Avoid For
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {STORAGE_COMPARISON_MATRIX.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 600 }}>{row.system}</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                          {row.model}
                        </td>
                        <td style={{ padding: '8px 12px', color: 'var(--accent-emerald)' }}>
                          {row.consistency}
                        </td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                          {row.bestFor}
                        </td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>
                          {row.avoidFor}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* CAP & PACELC Cases */}
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>CAP &amp; PACELC Real-World Cheat Sheet</h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 12,
                }}
              >
                {CAP_PACELC_CASES.map((item, idx) => (
                  <div key={idx} className="card-elevated" style={{ padding: 13 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{item.system}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <span className="pill pill-cyan mono">{item.cap}</span>
                        <span className="pill pill-violet mono">{item.pacelc}</span>
                      </div>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
