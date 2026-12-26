import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { GLOSSARY_TERMS, type GlossaryCategory } from '../../data/glossary';

interface GlossaryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_FILTERS: Array<{ id: 'all' | GlossaryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'basics', label: 'Basics' },
  { id: 'speed', label: 'Speed' },
  { id: 'reliability', label: 'Reliability' },
  { id: 'scale', label: 'Scale' },
];

const CATEGORY_BADGE_CLASS: Record<GlossaryCategory, string> = {
  basics: 'pill-cyan',
  speed: 'pill-amber',
  reliability: 'pill-emerald',
  scale: 'pill-violet',
};

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | GlossaryCategory>('all');

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'all' && item.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        (item.alsoKnownAs?.toLowerCase().includes(q) ?? false) ||
        item.simpleDefinition.toLowerCase().includes(q) ||
        item.realWorldAnalogy.toLowerCase().includes(q) ||
        item.whyItMatters.toLowerCase().includes(q) ||
        item.whatYouSacrifice.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Plain-English System Design Glossary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-cyan-soft)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: 'var(--accent-cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <BookOpen size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Plain-English Glossary</h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                Every system design term explained without jargon, with real-world analogies.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close glossary"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                color: 'var(--text-dim)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              className="field-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search terms like cache, latency, sharding, P99..."
              aria-label="Search glossary terms"
              style={{ paddingLeft: 32, paddingRight: query ? 28 : 10, fontSize: 13 }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: 8,
                  color: 'var(--text-muted)',
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {CATEGORY_FILTERS.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`pill ${active ? 'pill-cyan' : ''}`}
                    style={{ cursor: 'pointer', fontSize: 11.5 }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {filteredTerms.length} {filteredTerms.length === 1 ? 'term' : 'terms'}
            </span>
          </div>
        </div>

        {/* Terms List */}
        <div
          style={{
            flex: '1 1 auto',
            overflowY: 'auto',
            padding: '16px 20px 28px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {filteredTerms.length === 0 ? (
            <div className="card-elevated" style={{ textAlign: 'center', padding: 24 }}>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                No glossary terms match &ldquo;{query}&rdquo;.
              </p>
            </div>
          ) : (
            filteredTerms.map((item) => (
              <article
                key={item.id}
                className="card-elevated"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: '14px 16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {item.term}
                    </h3>
                    {item.alsoKnownAs && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                        Also known as: {item.alsoKnownAs}
                      </div>
                    )}
                  </div>
                  <span
                    className={`pill ${CATEGORY_BADGE_CLASS[item.category]}`}
                    style={{ textTransform: 'capitalize', flexShrink: 0 }}
                  >
                    {item.category}
                  </span>
                </div>

                {/* Simple Definition */}
                <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.55 }}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: 'var(--accent-cyan)',
                      marginBottom: 3,
                    }}
                  >
                    Simple Definition
                  </span>
                  {item.simpleDefinition}
                </div>

                {/* Real-World Analogy */}
                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 'var(--radius-xs)',
                    background: 'var(--accent-violet-soft)',
                    border: '1px solid rgba(167, 139, 250, 0.28)',
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--accent-violet)',
                      marginBottom: 3,
                    }}
                  >
                    <Sparkles size={12} />
                    REAL-WORLD ANALOGY
                  </div>
                  {item.realWorldAnalogy}
                </div>

                {/* Why It Matters & What You Sacrifice */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                      lineHeight: 1.45,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--accent-emerald)',
                        marginBottom: 3,
                      }}
                    >
                      <CheckCircle2 size={12} />
                      WHY IT MATTERS
                    </div>
                    {item.whyItMatters}
                  </div>

                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                      lineHeight: 1.45,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--accent-amber)',
                        marginBottom: 3,
                      }}
                    >
                      <AlertTriangle size={12} />
                      WHAT YOU SACRIFICE
                    </div>
                    {item.whatYouSacrifice}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Footer tip */}
        <div
          style={{
            padding: '10px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-panel)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            color: 'var(--text-muted)',
          }}
        >
          <Lightbulb size={14} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
          <span>
            Tip: Every tool on the canvas also shows its plain-English summary when selected.
          </span>
        </div>
      </aside>
    </div>
  );
};
