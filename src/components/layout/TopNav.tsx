import React, { useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Calculator,
  Check,
  Compass,
  Database,
  Download,
  FlaskConical,
  GitBranch,
  Layers,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { resetProgressInLocalDb, saveProgressToLocalDb } from '../../utils/localDb';
import type { AppView } from '../../types/system';

interface NavTabItem {
  id: AppView;
  label: string;
  icon: React.ReactNode;
  matchViews: AppView[];
}

const NAV_TABS: NavTabItem[] = [
  {
    id: 'academy',
    label: 'Academy',
    icon: <BookOpen size={15} />,
    matchViews: ['academy', 'challenge'],
  },
  {
    id: 'self-project',
    label: 'My System',
    icon: <GitBranch size={15} />,
    matchViews: ['self-project'],
  },
  {
    id: 'sandbox',
    label: 'Playground',
    icon: <FlaskConical size={15} />,
    matchViews: ['sandbox'],
  },
  {
    id: 'compendium',
    label: 'Blueprints & Tools',
    icon: <Compass size={15} />,
    matchViews: ['compendium'],
  },
  {
    id: 'estimator',
    label: 'Napkin Math',
    icon: <Calculator size={15} />,
    matchViews: ['estimator'],
  },
];

function getArchitectRank(xp: number): string {
  if (xp >= 1400) return 'Principal Architect';
  if (xp >= 800) return 'Staff Architect';
  if (xp >= 400) return 'Senior Architect';
  if (xp >= 150) return 'System Builder';
  return 'Apprentice';
}

interface TopNavProps {
  onOpenGlossary?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenGlossary }) => {
  const activeView = useAppStore((s) => s.activeView);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const xp = useAppStore((s) => s.xp);
  const completedLessonIds = useAppStore((s) => s.completedLessonIds);
  const completedChallengeIds = useAppStore((s) => s.completedChallengeIds);
  const dbSyncStatus = useAppStore((s) => s.dbSyncStatus);
  const dbEngine = useAppStore((s) => s.dbEngine);
  const lastSavedAt = useAppStore((s) => s.lastSavedAt);
  const setDbMeta = useAppStore((s) => s.setDbMeta);
  const getPersistableSnapshot = useAppStore((s) => s.getPersistableSnapshot);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [dbMenuOpen, setDbMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveNow = async () => {
    setDbMeta({ dbSyncStatus: 'saving' });
    const res = await saveProgressToLocalDb(getPersistableSnapshot());
    setDbMeta({
      dbSyncStatus: res.ok ? 'saved' : 'error',
      dbEngine: res.engine,
      lastSavedAt: res.updatedAt,
    });
  };

  const handleResetAll = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await resetProgressInLocalDb();
    resetAllProgress();
    setConfirmReset(false);
    setDbMenuOpen(false);
  };

  const handleExport = () => {
    const s = useAppStore.getState();
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      state: {
        activeView: s.activeView,
        activeModuleId: s.activeModuleId,
        activeLessonId: s.activeLessonId,
        activeChallengeId: s.activeChallengeId,
        completedLessonIds: s.completedLessonIds,
        completedChallengeIds: s.completedChallengeIds,
        challengePassedScenarios: s.challengePassedScenarios,
        quizAnswers: s.quizAnswers,
        xp: s.xp,
        nodes: s.nodes,
        edges: s.edges,
        sandboxProfile: s.sandboxProfile,
        activeProject: s.activeProject,
        currentEpoch: s.currentEpoch,
        projectNodes: s.projectNodes,
        projectEdges: s.projectEdges,
        decisionLedger: s.decisionLedger,
        epochSnapshots: s.epochSnapshots,
        completedEpochs: s.completedEpochs,
        activeScenario: s.activeScenario,
      },
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sysforge-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { state?: Record<string, unknown> } | Record<string, unknown>;
      const candidate =
        parsed && typeof parsed === 'object' && 'state' in parsed && parsed.state
          ? (parsed.state as Record<string, unknown>)
          : (parsed as Record<string, unknown>);
      if (!candidate || typeof candidate !== 'object' || typeof candidate.xp !== 'number') {
        setImportStatus('err');
      } else {
        useAppStore.setState(candidate);
        setImportStatus('ok');
      }
    } catch {
      setImportStatus('err');
    } finally {
      e.target.value = '';
      setTimeout(() => setImportStatus('idle'), 2600);
    }
  };

  const rank = getArchitectRank(xp);

  return (
    <header className="top-nav">
      {/* Brand */}
      <button
        type="button"
        className="brand-lockup"
        onClick={() => setActiveView('academy')}
        style={{ textAlign: 'left' }}
      >
        <div className="brand-mark">
          <Layers size={16} />
        </div>
        <div>
          <div className="brand-title">SysForge</div>
          <div className="brand-sub">System Design Studio</div>
        </div>
      </button>

      {/* Navigation Tabs */}
      <nav className="nav-tabs" aria-label="Primary navigation">
        {NAV_TABS.map((tab) => {
          const isActive = tab.matchViews.includes(activeView);
          return (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab ${isActive ? 'active' : ''}`}
              onClick={() => setActiveView(tab.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Controls: Glossary + XP Rank + Local DB Menu */}
      <div className="nav-right" style={{ position: 'relative' }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onOpenGlossary?.()}
          title="Open Plain-English System Design Glossary"
        >
          <BookMarked size={14} />
          <span>Glossary</span>
        </button>

        <div className="pill pill-cyan" title="Architect Rank & Experience">
          <Sparkles size={12} />
          <span className="mono">{xp} XP</span>
          <span style={{ opacity: 0.5 }}>·</span>
          <span>{rank}</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setDbMenuOpen((v) => !v);
            setConfirmReset(false);
          }}
          title="Local database progress & backup controls"
        >
          <Database
            size={13}
            style={{
              color:
                dbSyncStatus === 'saving'
                  ? 'var(--accent-amber)'
                  : dbSyncStatus === 'error'
                  ? 'var(--accent-crimson)'
                  : 'var(--accent-emerald)',
            }}
          />
          <span>
            {dbSyncStatus === 'saving'
              ? 'Saving...'
              : dbSyncStatus === 'loading'
              ? 'Loading...'
              : 'DB Saved'}
          </span>
        </button>

        {dbMenuOpen && (
          <div
            className="card-elevated"
            style={{
              position: 'absolute',
              top: 44,
              right: 0,
              zIndex: 70,
              width: 300,
              boxShadow: 'var(--shadow-lg)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                Local Progress Database
              </span>
              <span className="pill pill-emerald" style={{ fontSize: 10 }}>
                <Check size={10} />
                {dbEngine === 'sqlite'
                  ? 'SQLite'
                  : dbEngine === 'json-file'
                  ? 'JSON File'
                  : 'IndexedDB'}
              </span>
            </div>

            <div
              style={{
                padding: '8px 10px',
                borderRadius: 'var(--radius-xs)',
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                Lessons: <strong>{completedLessonIds.length}</strong> · Labs:{' '}
                <strong>{completedChallengeIds.length}</strong> · <strong>{xp} XP</strong>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {dbEngine === 'sqlite'
                  ? 'Stored in data/sysforge.db'
                  : 'Stored in browser IndexedDB'}
                {lastSavedAt
                  ? ` · ${new Date(lastSavedAt).toLocaleTimeString()}`
                  : ''}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSaveNow}
            >
              <Save size={13} />
              Save Now
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExport}
              >
                <Download size={12} />
                Export JSON
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={12} />
                {importStatus === 'ok'
                  ? 'Imported'
                  : importStatus === 'err'
                  ? 'Invalid'
                  : 'Import JSON'}
              </button>
            </div>

            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleResetAll}
            >
              <Trash2 size={12} />
              {confirmReset ? 'Click Again to Confirm Reset' : 'Reset All Progress'}
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportChange}
          style={{ display: 'none' }}
          aria-label="Import workspace JSON file"
        />
      </div>
    </header>
  );
};
