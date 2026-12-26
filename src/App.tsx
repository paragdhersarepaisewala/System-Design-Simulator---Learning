import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  Compass,
  Database,
  Flame,
  FlaskConical,
  Gauge,
  Lightbulb,
  RotateCcw,
  Server,
  Sliders,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { TopNav } from './components/layout/TopNav';
import { AcademyView } from './components/academy/AcademyView';
import { SelfProjectView } from './components/project/SelfProjectView';
import { GraphWorkbench } from './components/canvas/GraphWorkbench';
import { PostMortemDrawer } from './components/analysis/PostMortemDrawer';
import { CompendiumView } from './components/tools/CompendiumView';
import { CapacityEstimator } from './components/tools/CapacityEstimator';
import { GlossaryDrawer } from './components/tools/GlossaryDrawer';
import { COMPONENT_CATALOG } from './data/components';
import { CURRICULUM_MODULES } from './data/curriculum';
import { SCENARIOS } from './engine/scenarios';
import { runSimulation } from './engine/simulator';
import { useAppStore } from './store/useAppStore';
import { loadProgressFromLocalDb, saveProgressToLocalDb } from './utils/localDb';
import { evaluateLabTask } from './utils/labTasks';
import { getPageTitle, parsePath, stateToPath } from './utils/router';
import type { ArchEdge, ArchNode, ComponentType, NodeConfig, ScenarioId } from './types/system';

function ChallengeWorkspace() {
  const activeChallengeId = useAppStore((s) => s.activeChallengeId);
  const completedChallengeIds = useAppStore((s) => s.completedChallengeIds);
  const challengePassedScenarios = useAppStore((s) => s.challengePassedScenarios);
  const nodes = useAppStore((s) => s.nodes);
  const edges = useAppStore((s) => s.edges);
  const setActiveView = useAppStore((s) => s.setActiveView);
  const launchChallenge = useAppStore((s) => s.launchChallenge);
  const completeChallenge = useAppStore((s) => s.completeChallenge);
  const openLesson = useAppStore((s) => s.openLesson);
  const setActiveScenario = useAppStore((s) => s.setActiveScenario);
  const runCurrentSimulation = useAppStore((s) => s.runCurrentSimulation);
  const lastSimulationResult = useAppStore((s) => s.lastSimulationResult);
  const setShowPostMortem = useAppStore((s) => s.setShowPostMortem);

  const [revealedHintCount, setRevealedHintCount] = useState(0);
  const [showBriefPopover, setShowBriefPopover] = useState(false);
  const [showTodoCard, setShowTodoCard] = useState(true);
  const [suiteSummary, setSuiteSummary] = useState<Record<string, boolean> | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const challenge = useMemo(() => {
    for (const mod of CURRICULUM_MODULES) {
      if (mod.challenge.id === activeChallengeId) {
        return mod.challenge;
      }
    }
    return CURRICULUM_MODULES[0].challenge;
  }, [activeChallengeId]);

  const nextModule = useMemo(
    () => CURRICULUM_MODULES.find((m) => m.id === challenge.moduleId + 1) ?? null,
    [challenge.moduleId]
  );

  useEffect(() => {
    setRevealedHintCount(0);
    setSuiteSummary(null);
    setBannerDismissed(false);
    setShowTodoCard(true);
  }, [challenge.id]);

  const isCompleted = completedChallengeIds.includes(challenge.id);
  const passedList = challengePassedScenarios[challenge.id] ?? [];
  const allScenariosPassed = challenge.requiredScenarios.every((scId) =>
    suiteSummary !== null ? suiteSummary[scId] : passedList.includes(scId)
  );

  const labTasks = challenge.tasks ?? [];
  const taskResults = useMemo(
    () =>
      labTasks.map((t) => ({
        task: t,
        done: evaluateLabTask(t, nodes, edges, allScenariosPassed || isCompleted),
      })),
    [labTasks, nodes, edges, allScenariosPassed, isCompleted]
  );
  const doneTaskCount = taskResults.filter((r) => r.done).length;

  const handleGoNext = () => {
    if (nextModule && nextModule.lessons[0]) {
      openLesson(nextModule.id, nextModule.lessons[0].id);
    } else {
      setActiveView('self-project');
    }
  };

  const handleTestAllScenarios = () => {
    const results: Record<string, boolean> = {};
    for (const scId of challenge.requiredScenarios) {
      setActiveScenario(scId);
      runCurrentSimulation(challenge.profile);
      const res = runSimulation(nodes, edges, challenge.profile, scId);
      results[scId] = res.slaPassed;
    }
    setSuiteSummary(results);
  };

  return (
    <div className="workbench-shell" style={{ flex: 1, minHeight: 0, position: 'relative' }}>
      {/* Single Slim 44px Lab Header */}
      <div
        style={{
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          minHeight: 44,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setActiveView('academy')}
          >
            <ArrowLeft size={14} />
            Academy
          </button>
          <span className="pill pill-cyan">Mod {challenge.moduleId}</span>
          <h2 style={{ fontSize: '13.5px', fontWeight: 700 }}>{challenge.title}</h2>
          {isCompleted && (
            <span className="pill pill-emerald">
              <CheckCircle2 size={11} />
              Done
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
            {challenge.requiredScenarios.map((scId) => {
              const passed =
                suiteSummary !== null ? suiteSummary[scId] : passedList.includes(scId);
              const failedExplicitly = suiteSummary !== null && suiteSummary[scId] === false;
              return (
                <button
                  key={scId}
                  type="button"
                  className={`pill ${
                    passed ? 'pill-emerald' : failedExplicitly ? 'pill-crimson' : ''
                  }`}
                  onClick={() => {
                    setActiveScenario(scId);
                    runCurrentSimulation(challenge.profile);
                  }}
                  title={`Run ${SCENARIOS[scId].name}`}
                >
                  {passed ? 'Pass: ' : failedExplicitly ? 'Fail: ' : ''}
                  {SCENARIOS[scId].shortName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleTestAllScenarios}
          >
            <Zap size={13} />
            Test All
          </button>

          {lastSimulationResult && (
            <>
              <span
                className={`grade-badge grade-${lastSimulationResult.grade}`}
                style={{ width: 24, height: 24, fontSize: 12 }}
              >
                {lastSimulationResult.grade}
              </span>
              <span
                className="pill mono"
                style={{
                  color:
                    lastSimulationResult.p99Ms <= challenge.profile.targetP99Ms
                      ? 'var(--accent-emerald)'
                      : 'var(--accent-amber)',
                }}
              >
                {Math.round(lastSimulationResult.p99Ms)}/{challenge.profile.targetP99Ms}ms
              </span>
              <span
                className="pill mono"
                style={{
                  color:
                    lastSimulationResult.monthlyCost <= challenge.profile.budgetMonthly
                      ? 'var(--text-primary)'
                      : 'var(--accent-amber)',
                }}
              >
                ${Math.round(lastSimulationResult.monthlyCost)}/${challenge.profile.budgetMonthly}
              </span>
            </>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowPostMortem(true)}
            disabled={!lastSimulationResult}
          >
            <ClipboardList size={13} />
            Why?
          </button>

          {!isCompleted ? (
            <button
              type="button"
              className={`btn btn-sm ${allScenariosPassed ? 'btn-emerald' : 'btn-secondary'}`}
              onClick={() => completeChallenge(challenge.id)}
              title="Mark this lab complete (auto-completes when all required scenarios pass, or mark manually anytime)"
            >
              <CheckCircle2 size={13} />
              Mark Complete
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={handleGoNext}
            >
              {nextModule ? `Next: Mod ${nextModule.id}` : 'My System'}
              <ArrowRight size={13} />
            </button>
          )}

          <button
            type="button"
            className={`btn btn-sm ${showBriefPopover ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowBriefPopover((v) => !v)}
          >
            <Compass size={13} />
            Brief &amp; Hints
            {showBriefPopover ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          {labTasks.length > 0 && (
            <button
              type="button"
              className={`btn btn-sm ${showTodoCard ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowTodoCard((v) => !v)}
              title="Toggle Lab To-Do Checklist"
            >
              <CheckCircle2 size={13} />
              To-Do ({doneTaskCount}/{labTasks.length})
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => launchChallenge(challenge.id, true)}
            title="Reset to starter graph"
            aria-label="Reset starter graph"
            style={{ padding: '5px 7px' }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Floating Live Lab To-Do Checklist Card */}
      {showTodoCard && labTasks.length > 0 && (
        <div
          className="card-elevated"
          style={{
            position: 'absolute',
            top: 52,
            left: 240,
            zIndex: 30,
            width: 280,
            padding: '10px 12px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            background: 'rgba(17, 24, 39, 0.94)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-cyan)' }}>
              Lab To-Do ({doneTaskCount}/{labTasks.length})
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowTodoCard(false)}
              aria-label="Minimize To-Do"
              style={{ padding: 2 }}
            >
              <X size={13} />
            </button>
          </div>
          {challenge.moduleId > 1 && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.35 }}>
              Carrying forward your Lab {challenge.moduleId - 1} system — place &amp; wire the new pieces below:
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {taskResults.map(({ task, done }) => (
              <div
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 7,
                  fontSize: 11.5,
                  lineHeight: 1.35,
                  color: done ? 'var(--text-muted)' : 'var(--text-primary)',
                }}
              >
                {done ? (
                  <CheckCircle2 size={14} style={{ color: 'var(--accent-emerald)', flexShrink: 0, marginTop: 1 }} />
                ) : (
                  <Circle size={14} style={{ color: 'var(--text-dim)', flexShrink: 0, marginTop: 1 }} />
                )}
                <span style={{ textDecoration: done ? 'line-through' : 'none' }}>
                  {task.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Lab Complete Banner */}
      {isCompleted && !bannerDismissed && (
        <div
          style={{
            position: 'absolute',
            top: 96,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 14px',
            borderRadius: 'var(--radius-full)',
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            boxShadow: 'var(--shadow-md)',
            fontSize: 12.5,
            color: 'var(--text-primary)',
          }}
        >
          <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>
            <strong>Lab Complete!</strong> +{challenge.xpReward} XP earned.
          </span>
          <button
            type="button"
            className="btn btn-emerald btn-sm"
            onClick={handleGoNext}
            style={{ padding: '3px 9px', fontSize: 11.5 }}
          >
            {nextModule ? `Next: Mod ${nextModule.id}` : 'Go to My System'}
            <ArrowRight size={12} />
          </button>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss completion banner"
            style={{ color: 'var(--text-muted)', display: 'flex' }}
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Floating Brief & Progressive Hints Popover */}
      {showBriefPopover && (
        <div
          className="card-elevated"
          style={{
            position: 'absolute',
            top: 48,
            right: 16,
            zIndex: 40,
            width: 'min(440px, 92vw)',
            maxHeight: '76vh',
            overflowY: 'auto',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13, color: 'var(--accent-cyan)' }}>
              <Compass size={15} />
              Engineering Brief
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowBriefPopover(false)}
              aria-label="Close brief"
              style={{ padding: 4 }}
            >
              <X size={14} />
            </button>
          </div>

          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {challenge.starterProblem || challenge.brief}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="pill mono">P99 &le; {challenge.profile.targetP99Ms}ms</span>
            <span className="pill mono">
              Avail &ge;{' '}
              {(challenge.profile.targetAvailability > 1
                ? challenge.profile.targetAvailability
                : challenge.profile.targetAvailability * 100
              ).toFixed(1)}
              %
            </span>
            <span className="pill mono">Budget &le; ${challenge.profile.budgetMonthly.toLocaleString()}/mo</span>
            {challenge.profile.strictAcidRequired && (
              <span className="pill pill-amber">Strict Money/Data Safety</span>
            )}
          </div>

          {challenge.stepByStepGuide && challenge.stepByStepGuide.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                Investigation Goals
              </div>
              {challenge.stepByStepGuide.map((step, sIdx) => (
                <div
                  key={sIdx}
                  style={{
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 7,
                    lineHeight: 1.45,
                  }}
                >
                  <span
                    className="mono"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: 'var(--accent-cyan)',
                      background: 'var(--accent-cyan-soft)',
                      borderRadius: '999px',
                      width: 18,
                      height: 18,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 1,
                    }}
                  >
                    {sIdx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-amber)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Lightbulb size={13} />
                Progressive Hints ({revealedHintCount}/{challenge.hints.length})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setRevealedHintCount((c) => (c >= challenge.hints.length ? 0 : c + 1))
                }
              >
                {revealedHintCount === 0
                  ? 'Reveal Clue 1'
                  : revealedHintCount < challenge.hints.length
                  ? `Reveal Clue ${revealedHintCount + 1}`
                  : 'Hide Clues'}
              </button>
            </div>
            {revealedHintCount > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                {challenge.hints.slice(0, revealedHintCount).map((hint, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '6px 9px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-panel)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>Clue {idx + 1}:</strong> {hint}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <GraphWorkbench
        mode="challenge"
        profile={challenge.profile}
        allowedScenarios={challenge.requiredScenarios}
        recommendedComponents={challenge.recommendedComponents}
        maxModule={challenge.moduleId}
        strictFocus
        hideToolbar
        onResetStarter={() => launchChallenge(challenge.id, true)}
        title={challenge.title}
      />
    </div>
  );
}

function makePlaygroundNode(
  id: string,
  componentType: ComponentType,
  x: number,
  y: number,
  label?: string,
  configPatch?: Partial<NodeConfig>
): ArchNode {
  const def = COMPONENT_CATALOG[componentType];
  return {
    id,
    type: 'archNode',
    position: { x, y },
    data: {
      componentType,
      label: label ?? def?.name ?? componentType,
      config: {
        ...(def?.defaultConfig ?? {}),
        ...(configPatch ?? {}),
      },
    },
  };
}

function makePlaygroundEdge(id: string, source: string, target: string): ArchEdge {
  return {
    id,
    source,
    target,
    type: 'flowEdge',
    data: { protocol: 'http' },
  };
}

interface PlaygroundExperiment {
  id: string;
  label: string;
  description: string;
  scenario: ScenarioId;
  baseRps: number;
  runImmediately: boolean;
  build: () => { nodes: ArchNode[]; edges: ArchEdge[] };
}

const PLAYGROUND_EXPERIMENTS: PlaygroundExperiment[] = [
  {
    id: 'start-tiny',
    label: 'Start Tiny (1 User -> 1 Server)',
    description: 'Simple baseline: 1 Client, 1 App Server, 1 SQL Database at 50 req/s',
    scenario: 'normal',
    baseRps: 50,
    runImmediately: true,
    build: () => ({
      nodes: [
        makePlaygroundNode('pg-client', 'client', 80, 180, 'Users'),
        makePlaygroundNode('pg-app', 'app-server', 340, 180, 'App Server', { instances: 1, tier: 'small' }),
        makePlaygroundNode('pg-db', 'sql-db', 600, 180, 'SQL Database'),
      ],
      edges: [
        makePlaygroundEdge('pg-e1', 'pg-client', 'pg-app'),
        makePlaygroundEdge('pg-e2', 'pg-app', 'pg-db'),
      ],
    }),
  },
  {
    id: 'break-1-server',
    label: 'Break 1 Server (Viral Rush)',
    description: 'Watch 1 small server get overwhelmed when viral traffic hits',
    scenario: 'viral-spike',
    baseRps: 1000,
    runImmediately: true,
    build: () => ({
      nodes: [
        makePlaygroundNode('pg-client', 'client', 80, 180, 'Viral Crowd'),
        makePlaygroundNode('pg-app', 'app-server', 340, 180, 'Single Small Server', { instances: 1, tier: 'small' }),
        makePlaygroundNode('pg-db', 'sql-db', 600, 180, 'SQL Database'),
      ],
      edges: [
        makePlaygroundEdge('pg-e1', 'pg-client', 'pg-app'),
        makePlaygroundEdge('pg-e2', 'pg-app', 'pg-db'),
      ],
    }),
  },
  {
    id: 'cache-crash',
    label: 'Cache Crash (Write-Back Risk)',
    description: 'See what happens when a write-back cache crashes before saving to disk',
    scenario: 'cache-node-crash',
    baseRps: 2500,
    runImmediately: true,
    build: () => ({
      nodes: [
        makePlaygroundNode('pg-client', 'client', 60, 180, 'Users'),
        makePlaygroundNode('pg-lb', 'load-balancer', 270, 180, 'Load Balancer'),
        makePlaygroundNode('pg-app', 'app-server', 480, 180, 'App Servers', { instances: 3, tier: 'medium' }),
        makePlaygroundNode('pg-cache', 'redis-cache', 700, 100, 'Redis (Write-Back)', { cacheStrategy: 'write-back' }),
        makePlaygroundNode('pg-db', 'sql-db', 700, 260, 'SQL Database'),
      ],
      edges: [
        makePlaygroundEdge('pg-e1', 'pg-client', 'pg-lb'),
        makePlaygroundEdge('pg-e2', 'pg-lb', 'pg-app'),
        makePlaygroundEdge('pg-e3', 'pg-app', 'pg-cache'),
        makePlaygroundEdge('pg-e4', 'pg-app', 'pg-db'),
      ],
    }),
  },
  {
    id: 'frozen-partner',
    label: 'Frozen Partner (Chain Reaction)',
    description: 'A slow microservice hangs and locks up your servers without a Circuit Breaker',
    scenario: 'downstream-hang',
    baseRps: 2500,
    runImmediately: true,
    build: () => ({
      nodes: [
        makePlaygroundNode('pg-client', 'client', 60, 180, 'Users'),
        makePlaygroundNode('pg-lb', 'load-balancer', 270, 180, 'Load Balancer'),
        makePlaygroundNode('pg-app', 'app-server', 480, 180, 'App Servers', { instances: 2, tier: 'medium' }),
        makePlaygroundNode('pg-partner', 'microservice', 700, 110, 'Partner API (Hangs)'),
        makePlaygroundNode('pg-db', 'sql-db', 700, 260, 'SQL Database'),
      ],
      edges: [
        makePlaygroundEdge('pg-e1', 'pg-client', 'pg-lb'),
        makePlaygroundEdge('pg-e2', 'pg-lb', 'pg-app'),
        makePlaygroundEdge('pg-e3', 'pg-app', 'pg-partner'),
        makePlaygroundEdge('pg-e4', 'pg-app', 'pg-db'),
      ],
    }),
  },
  {
    id: 'blank-canvas',
    label: 'Blank Canvas',
    description: 'Clear everything and build your own architecture from scratch',
    scenario: 'normal',
    baseRps: 1000,
    runImmediately: false,
    build: () => ({ nodes: [], edges: [] }),
  },
];

const TRAFFIC_PRESETS = [
  { label: 'Tiny 50/s', rps: 50 },
  { label: 'Growing 1k/s', rps: 1000 },
  { label: 'Viral 10k/s', rps: 10000 },
  { label: 'Flash Sale 40k/s', rps: 40000 },
];

function SandboxWorkspace() {
  const sandboxProfile = useAppStore((s) => s.sandboxProfile);
  const setSandboxProfile = useAppStore((s) => s.setSandboxProfile);
  const setGraph = useAppStore((s) => s.setGraph);
  const setActiveScenario = useAppStore((s) => s.setActiveScenario);
  const runCurrentSimulation = useAppStore((s) => s.runCurrentSimulation);
  const [showProfileBar, setShowProfileBar] = useState(false);
  const [showExperimentsPopover, setShowExperimentsPopover] = useState(false);

  const handleLoadExperiment = (exp: PlaygroundExperiment) => {
    const { nodes, edges } = exp.build();
    setGraph(nodes, edges);
    setActiveScenario(exp.scenario);
    const nextProfile = { ...sandboxProfile, baseRps: exp.baseRps };
    setSandboxProfile({ baseRps: exp.baseRps });
    setShowExperimentsPopover(false);
    if (exp.runImmediately) {
      runCurrentSimulation(nextProfile);
    }
  };

  return (
    <div className="workbench-shell" style={{ flex: 1, minHeight: 0, position: 'relative' }}>
      {/* Single Slim 44px Playground Bar */}
      <div
        style={{
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          minHeight: 44,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Sparkles size={15} style={{ color: 'var(--accent-cyan)' }} />
          <span style={{ fontSize: '13.5px', fontWeight: 700 }}>Playground</span>
          <span className="pill mono">{sandboxProfile.baseRps.toLocaleString()} req/s</span>
          <span className="pill mono">Read {Math.round(sandboxProfile.readRatio * 100)}%</span>
          <span className="pill mono">Budget ${sandboxProfile.budgetMonthly.toLocaleString()}/mo</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${showExperimentsPopover ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setShowExperimentsPopover((v) => !v);
              setShowProfileBar(false);
            }}
          >
            <FlaskConical size={13} />
            Experiments
            {showExperimentsPopover ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          <button
            type="button"
            className={`btn btn-sm ${showProfileBar ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setShowProfileBar((v) => !v);
              setShowExperimentsPopover(false);
            }}
          >
            <Sliders size={13} />
            Traffic &amp; SLAs
            {showProfileBar ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {/* Floating Quick Experiments Popover */}
      {showExperimentsPopover && (
        <div
          className="card-elevated"
          style={{
            position: 'absolute',
            top: 48,
            right: 16,
            zIndex: 40,
            width: 'min(360px, 92vw)',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent-cyan)' }}>
              Quick Playground Experiments
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowExperimentsPopover(false)}
              aria-label="Close experiments"
              style={{ padding: 4 }}
            >
              <X size={14} />
            </button>
          </div>
          {PLAYGROUND_EXPERIMENTS.map((exp) => {
            const Icon =
              exp.id === 'start-tiny'
                ? Server
                : exp.id === 'break-1-server'
                ? Flame
                : exp.id === 'cache-crash'
                ? Database
                : exp.id === 'frozen-partner'
                ? Zap
                : Trash2;
            return (
              <button
                key={exp.id}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleLoadExperiment(exp)}
                style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '8px 10px', height: 'auto' }}
              >
                <Icon size={14} style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: 12 }}>{exp.label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'normal' }}>
                    {exp.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Floating Traffic & SLAs Popover */}
      {showProfileBar && (
        <div
          className="card-elevated"
          style={{
            position: 'absolute',
            top: 48,
            right: 16,
            zIndex: 40,
            width: 'min(480px, 92vw)',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent-cyan)' }}>
              Traffic &amp; SLA Controls
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowProfileBar(false)}
              aria-label="Close traffic controls"
              style={{ padding: 4 }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Gauge size={13} style={{ color: 'var(--accent-cyan)' }} />
              Traffic Scale Presets:
            </span>
            {TRAFFIC_PRESETS.map((preset) => {
              const isCurrent = sandboxProfile.baseRps === preset.rps;
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`pill ${isCurrent ? 'pill-cyan' : ''}`}
                  onClick={() => setSandboxProfile({ baseRps: preset.rps })}
                  style={{ cursor: 'pointer', fontSize: '11.5px' }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '12px',
            }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Base RPS: {sandboxProfile.baseRps.toLocaleString()}</span>
              <input
                type="range"
                min={50}
                max={100000}
                step={50}
                value={sandboxProfile.baseRps}
                onChange={(e) => setSandboxProfile({ baseRps: Number(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Read Ratio: {Math.round(sandboxProfile.readRatio * 100)}%</span>
              <input
                type="range"
                min={0.1}
                max={0.99}
                step={0.01}
                value={sandboxProfile.readRatio}
                onChange={(e) => setSandboxProfile({ readRatio: Number(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Target P99: {sandboxProfile.targetP99Ms} ms</span>
              <input
                type="range"
                min={20}
                max={1000}
                step={10}
                value={sandboxProfile.targetP99Ms}
                onChange={(e) => setSandboxProfile({ targetP99Ms: Number(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Budget: ${sandboxProfile.budgetMonthly.toLocaleString()}/mo</span>
              <input
                type="range"
                min={200}
                max={50000}
                step={200}
                value={sandboxProfile.budgetMonthly}
                onChange={(e) => setSandboxProfile({ budgetMonthly: Number(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={sandboxProfile.strictAcidRequired}
                onChange={(e) => setSandboxProfile({ strictAcidRequired: e.target.checked })}
              />
              <span>Strict ACID Required</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={sandboxProfile.globalUsers}
                onChange={(e) => setSandboxProfile({ globalUsers: e.target.checked })}
              />
              <span>Global Multi-Region Users</span>
            </label>
          </div>
        </div>
      )}

      <GraphWorkbench mode="sandbox" profile={sandboxProfile} title="Playground" />
    </div>
  );
}

export default function App() {
  const activeView = useAppStore((s) => s.activeView);
  const activeLessonId = useAppStore((s) => s.activeLessonId);
  const activeChallengeId = useAppStore((s) => s.activeChallengeId);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const isPopStateRef = useRef(false);
  const hasMountedRef = useRef(false);

  // Sync URL -> Store on initial load & browser Back/Forward
  useEffect(() => {
    const applyRouteFromUrl = (fromPopState: boolean) => {
      const candidate =
        window.location.pathname && window.location.pathname !== '/'
          ? window.location.pathname
          : window.location.hash;
      const route = parsePath(candidate);
      const store = useAppStore.getState();

      if (!route) {
        const initialPath = stateToPath({
          activeView: store.activeView,
          activeLessonId: store.activeLessonId,
          activeChallengeId: store.activeChallengeId,
        });
        window.history.replaceState(null, '', initialPath);
        document.title = getPageTitle({
          activeView: store.activeView,
          activeLessonId: store.activeLessonId,
          activeChallengeId: store.activeChallengeId,
        });
        return;
      }

      if (fromPopState) {
        isPopStateRef.current = true;
      }

      if (route.activeView === 'challenge' && route.activeChallengeId) {
        if (store.activeChallengeId === route.activeChallengeId && store.nodes.length > 0) {
          useAppStore.setState({
            activeView: 'challenge',
            activeModuleId: route.activeModuleId ?? store.activeModuleId,
          });
        } else {
          store.launchChallenge(route.activeChallengeId);
        }
      } else if (route.activeView === 'academy' && route.activeLessonId) {
        store.openLesson(route.activeModuleId ?? 1, route.activeLessonId);
      } else if (route.activeView === 'academy') {
        useAppStore.setState({ activeView: 'academy', activeLessonId: '' });
      } else {
        store.setActiveView(route.activeView);
      }

      document.title = getPageTitle({
        activeView: route.activeView,
        activeLessonId: route.activeLessonId,
        activeChallengeId: route.activeChallengeId,
      });
    };

    applyRouteFromUrl(false);
    hasMountedRef.current = true;

    const handlePopState = () => {
      applyRouteFromUrl(true);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync Store -> URL when user navigates inside the app
  useEffect(() => {
    if (!hasMountedRef.current) return;
    const targetPath = stateToPath({ activeView, activeLessonId, activeChallengeId });
    document.title = getPageTitle({ activeView, activeLessonId, activeChallengeId });

    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }

    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, [activeView, activeLessonId, activeChallengeId]);

  useEffect(() => {
    const handleOpenGlossary = () => setGlossaryOpen(true);
    window.addEventListener('sysforge:open-glossary', handleOpenGlossary);
    return () => window.removeEventListener('sysforge:open-glossary', handleOpenGlossary);
  }, []);

  // Hydrate from Local SQLite Database (or IndexedDB) on boot & auto-save on changes
  useEffect(() => {
    let cancelled = false;
    let saveTimer: ReturnType<typeof setTimeout> | null = null;
    let lastSerialized = '';

    const initLocalDb = async () => {
      const store = useAppStore.getState();
      store.setDbMeta({ dbSyncStatus: 'loading' });
      const loaded = await loadProgressFromLocalDb();
      if (cancelled) return;

      if (loaded.state) {
        const currentUrlRoute = parsePath(window.location.pathname);
        store.hydrateFromExternalState(loaded.state);
        // Keep the user on the explicit URL they loaded if one was specified
        if (currentUrlRoute) {
          if (currentUrlRoute.activeView === 'challenge' && currentUrlRoute.activeChallengeId) {
            useAppStore.getState().launchChallenge(currentUrlRoute.activeChallengeId);
          } else if (currentUrlRoute.activeView === 'academy' && currentUrlRoute.activeLessonId) {
            useAppStore
              .getState()
              .openLesson(currentUrlRoute.activeModuleId ?? 1, currentUrlRoute.activeLessonId);
          } else {
            useAppStore.getState().setActiveView(currentUrlRoute.activeView);
          }
        }
        lastSerialized = JSON.stringify(useAppStore.getState().getPersistableSnapshot());
        useAppStore.getState().setDbMeta({
          dbSyncStatus: 'saved',
          dbEngine: loaded.engine,
          lastSavedAt: loaded.updatedAt ?? Date.now(),
        });
      } else {
        const snap = store.getPersistableSnapshot();
        lastSerialized = JSON.stringify(snap);
        const saved = await saveProgressToLocalDb(snap);
        if (!cancelled) {
          useAppStore.getState().setDbMeta({
            dbSyncStatus: 'saved',
            dbEngine: saved.engine,
            lastSavedAt: saved.updatedAt,
          });
        }
      }
    };

    void initLocalDb();

    const unsubscribe = useAppStore.subscribe((state) => {
      if (state.dbSyncStatus === 'loading') return;
      const snap = state.getPersistableSnapshot();
      const serialized = JSON.stringify(snap);
      if (serialized === lastSerialized) return;
      lastSerialized = serialized;

      useAppStore.getState().setDbMeta({ dbSyncStatus: 'saving' });
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        void saveProgressToLocalDb(snap).then((res) => {
          if (!cancelled) {
            useAppStore.getState().setDbMeta({
              dbSyncStatus: res.ok ? 'saved' : 'error',
              dbEngine: res.engine,
              lastSavedAt: res.updatedAt,
            });
          }
        });
      }, 600);
    });

    return () => {
      cancelled = true;
      if (saveTimer) clearTimeout(saveTimer);
      unsubscribe();
    };
  }, []);

  return (
    <div className="app-shell">
      <TopNav onOpenGlossary={() => setGlossaryOpen(true)} />
      <main className="app-main">
        {activeView === 'academy' && (
          <AcademyView onOpenGlossary={() => setGlossaryOpen(true)} />
        )}
        {activeView === 'challenge' && <ChallengeWorkspace />}
        {activeView === 'self-project' && <SelfProjectView />}
        {activeView === 'sandbox' && <SandboxWorkspace />}
        {activeView === 'compendium' && <CompendiumView />}
        {activeView === 'estimator' && <CapacityEstimator />}
      </main>
      <PostMortemDrawer />
      <GlossaryDrawer isOpen={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
    </div>
  );
}
