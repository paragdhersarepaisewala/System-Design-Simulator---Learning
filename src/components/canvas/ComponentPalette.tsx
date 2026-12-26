import React, { useEffect, useMemo, useState } from 'react';
import { ChevronUp, Info, Plus, Search, Sparkles, X } from 'lucide-react';
import type { ComponentCategory, ComponentType } from '../../types/system';
import { CATEGORY_META, COMPONENT_LIST } from '../../data/components';
import {
  CATEGORY_COLOR_MAP,
  formatCompactRps,
  getComponentIcon,
} from './ArchNode';

interface ComponentPaletteProps {
  onAddComponent: (type: ComponentType) => void;
  recommendedTypes?: ComponentType[];
  strictFocus?: boolean;
}

const CATEGORIES: Array<{ id: 'all' | ComponentCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'traffic', label: CATEGORY_META?.traffic?.label ?? 'Traffic' },
  { id: 'compute', label: CATEGORY_META?.compute?.label ?? 'Compute' },
  { id: 'cache', label: CATEGORY_META?.cache?.label ?? 'Cache' },
  { id: 'storage', label: CATEGORY_META?.storage?.label ?? 'Storage' },
  { id: 'async', label: CATEGORY_META?.async?.label ?? 'Async' },
  { id: 'resilience', label: CATEGORY_META?.resilience?.label ?? 'Resilience' },
];

export function ComponentPalette({
  onAddComponent,
  recommendedTypes,
  strictFocus,
}: ComponentPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ComponentCategory>('all');
  const [expandedType, setExpandedType] = useState<ComponentType | null>(null);
  const hasRecommended = Boolean(recommendedTypes && recommendedTypes.length > 0);
  const [showAllTools, setShowAllTools] = useState<boolean>(!hasRecommended);

  useEffect(() => {
    setShowAllTools(!hasRecommended);
  }, [hasRecommended, recommendedTypes]);

  const recommendedSet = useMemo(
    () => new Set<ComponentType>(recommendedTypes ?? []),
    [recommendedTypes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPONENT_LIST.filter((def) => {
      if (hasRecommended && !showAllTools && !recommendedSet.has(def.type)) {
        return false;
      }
      if (activeCategory !== 'all' && def.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.shortName.toLowerCase().includes(q) ||
        def.tagline.toLowerCase().includes(q) ||
        (def.analogy?.toLowerCase().includes(q) ?? false) ||
        def.category.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory, hasRecommended, showAllTools, recommendedSet]);

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    type: ComponentType
  ) => {
    e.dataTransfer.setData('application/sysforge-component', type);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="palette-dock" aria-label="Component palette">
      <div
        style={{
          padding: '12px 12px 10px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: '-0.01em',
            }}
          >
            {hasRecommended && !showAllTools ? 'Lesson Tools' : 'Components'}
          </span>
          {(!hasRecommended || showAllTools) && (
            <span className="pill" style={{ fontSize: 10 }}>
              {filtered.length}/{COMPONENT_LIST.length}
            </span>
          )}
        </div>

        {hasRecommended && !strictFocus && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 4,
              padding: 3,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setShowAllTools(false)}
              style={{
                padding: '4px 6px',
                borderRadius: 'var(--radius-xs)',
                fontSize: 11,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                background: !showAllTools ? 'var(--accent-cyan-soft)' : 'transparent',
                color: !showAllTools ? 'var(--accent-cyan)' : 'var(--text-muted)',
              }}
            >
              <Sparkles size={11} />
              Lesson Tools ({recommendedTypes!.length})
            </button>
            <button
              type="button"
              onClick={() => setShowAllTools(true)}
              style={{
                padding: '4px 6px',
                borderRadius: 'var(--radius-xs)',
                fontSize: 11,
                fontWeight: 600,
                background: showAllTools ? 'var(--bg-elevated)' : 'transparent',
                color: showAllTools ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              All {COMPONENT_LIST.length} Tools
            </button>
          </div>
        )}

        {(!hasRecommended || showAllTools) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: 8,
                  color: 'var(--text-dim)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                className="field-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools..."
                aria-label="Search components"
                style={{ paddingLeft: 26, paddingRight: query ? 24 : 8, fontSize: 11.5, paddingTop: 5, paddingBottom: 5 }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: 6,
                    color: 'var(--text-muted)',
                    display: 'flex',
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <select
              className="field-select"
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value as 'all' | ComponentCategory)}
              aria-label="Filter by category"
              style={{ fontSize: 11.5, padding: '4px 8px' }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.id === 'all' ? 'All Categories' : cat.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          padding: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
        }}
      >
        {filtered.length === 0 && (
          <div
            style={{
              padding: '24px 12px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 12,
            }}
          >
            No components match &ldquo;{query}&rdquo;.
          </div>
        )}

        {filtered.map((def) => {
          const Icon = getComponentIcon(def.type);
          const color = CATEGORY_COLOR_MAP[def.category];
          const isExpanded = expandedType === def.type;

          return (
            <div
              key={def.type}
              draggable
              onDragStart={(e) => handleDragStart(e, def.type)}
              style={{
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                flexShrink: 0,
                transition: 'border-color 140ms ease',
              }}
            >
              <div
                onClick={() => onAddComponent(def.type)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onAddComponent(def.type);
                  }
                }}
                title="Drag to canvas or click to add"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 9px',
                  cursor: 'grab',
                }}
              >
                <div
                  className="arch-node-icon"
                  style={{
                    width: 28,
                    height: 28,
                    background: `color-mix(in srgb, ${color} 15%, transparent)`,
                    color,
                    border: `1px solid color-mix(in srgb, ${color} 32%, transparent)`,
                  }}
                >
                  <Icon size={14} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {def.name}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={def.analogy ?? def.tagline}
                  >
                    {def.analogy ?? def.tagline}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedType(isExpanded ? null : def.type);
                    }}
                    aria-label={`Details for ${def.name}`}
                    className="btn-ghost"
                    style={{ padding: 4, borderRadius: 'var(--radius-xs)' }}
                  >
                    {isExpanded ? <ChevronUp size={13} /> : <Info size={13} />}
                  </button>
                  <span
                    style={{
                      color: 'var(--text-dim)',
                      display: 'flex',
                      padding: 2,
                    }}
                  >
                    <Plus size={13} />
                  </span>
                </div>
              </div>

              {isExpanded && (
                <div
                  style={{
                    padding: '8px 10px 10px',
                    borderTop: '1px solid var(--border-subtle)',
                    background: 'var(--bg-canvas)',
                    fontSize: 11.5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="arch-chip">
                      {formatCompactRps(def.baseCapacityRps)} rps
                    </span>
                    <span className="arch-chip">{def.baseLatencyMs}ms</span>
                    <span className="arch-chip">${def.baseMonthlyCost}/mo</span>
                  </div>

                  {def.whereItGoes && (
                    <div>
                      <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                        Where it goes:{' '}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>{def.whereItGoes}</span>
                    </div>
                  )}

                  <div>
                    <span style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
                      When to use:{' '}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{def.whenToUse}</span>
                  </div>

                  {def.failureModes.length > 0 && (
                    <div>
                      <span style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>
                        Failure modes:{' '}
                      </span>
                      <ul
                        style={{
                          margin: '3px 0 0 14px',
                          padding: 0,
                          color: 'var(--text-muted)',
                        }}
                      >
                        {def.failureModes.slice(0, 3).map((fm) => (
                          <li key={fm}>{fm}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onAddComponent(def.type)}
                    style={{ marginTop: 2 }}
                  >
                    <Plus size={12} /> Add to Canvas
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {hasRecommended && strictFocus && !showAllTools && (
          <button
            type="button"
            onClick={() => setShowAllTools(true)}
            style={{
              marginTop: 4,
              padding: '6px 8px',
              fontSize: 11,
              color: 'var(--text-dim)',
              textAlign: 'center',
              borderRadius: 'var(--radius-xs)',
            }}
          >
            Need extra tools? Show all {COMPONENT_LIST.length}
          </button>
        )}
        {hasRecommended && strictFocus && showAllTools && (
          <button
            type="button"
            onClick={() => setShowAllTools(false)}
            style={{
              marginTop: 4,
              padding: '6px 8px',
              fontSize: 11,
              color: 'var(--accent-cyan)',
              textAlign: 'center',
              borderRadius: 'var(--radius-xs)',
            }}
          >
            Back to Lesson Tools ({recommendedTypes!.length})
          </button>
        )}
      </div>
    </aside>
  );
}
