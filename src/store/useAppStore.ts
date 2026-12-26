import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppView,
  ArchEdge,
  ArchNode,
  ComponentType,
  CounterfactualAction,
  CustomProjectSpec,
  DecisionRecord,
  EpochSnapshot,
  NodeConfig,
  ScenarioId,
  SelfProjectPreset,
  SimulationResult,
  TrafficProfile,
} from '../types/system';
import { COMPONENT_CATALOG } from '../data/components';
import { CURRICULUM_MODULES } from '../data/curriculum';
import { BLUEPRINTS } from '../data/blueprints';
import { buildCustomProjectPreset, SELF_PROJECT_PRESETS } from '../data/selfProjects';
import { runSimulation } from '../engine/simulator';
import type { ClientDbEngine } from '../utils/localDb';

function syncLabPatch(
  state: Pick<AppState, 'activeView' | 'activeChallengeId' | 'labGraphs'>,
  nextNodes: ArchNode[],
  nextEdges: ArchEdge[]
): Partial<AppState> {
  if (state.activeView === 'challenge' && state.activeChallengeId) {
    return {
      labGraphs: {
        ...state.labGraphs,
        [state.activeChallengeId]: {
          nodes: nextNodes,
          edges: nextEdges,
        },
      },
    };
  }
  return {};
}

const DEFAULT_SANDBOX_PROFILE: TrafficProfile = {
  baseRps: 2500,
  readRatio: 0.85,
  staticRatio: 0.25,
  avgPayloadKb: 14,
  strictAcidRequired: true,
  realTimeRequired: false,
  globalUsers: false,
  budgetMonthly: 2800,
  targetP99Ms: 120,
  targetAvailability: 99.9,
  targetErrorRate: 0.01,
};

function cloneNodes(nodes: ArchNode[]): ArchNode[] {
  return nodes.map((node) => ({
    ...node,
    position: { ...node.position },
    data: {
      ...node.data,
      config: { ...(node.data?.config ?? {}) },
    },
  }));
}

function cloneEdges(edges: ArchEdge[]): ArchEdge[] {
  return edges.map((edge) => ({
    ...edge,
    data: edge.data ? { ...edge.data } : undefined,
  }));
}

function createNodeId(type: ComponentType): string {
  return `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildArchNode(
  type: ComponentType,
  position: { x: number; y: number },
  addedInEpoch?: number,
  configPatch?: Partial<NodeConfig>
): ArchNode {
  const def = COMPONENT_CATALOG[type];
  return {
    id: createNodeId(type),
    type: 'archNode',
    position,
    data: {
      componentType: type,
      label: def ? def.name : type,
      config: {
        ...(def?.defaultConfig ?? {}),
        ...(configPatch ?? {}),
      },
      ...(addedInEpoch !== undefined ? { addedInEpoch } : {}),
    },
  };
}

function countTechDebt(result: SimulationResult | null): number {
  if (!result) return 0;
  return result.consequences.filter(
    (c) => c.severity === 'critical' || c.severity === 'warning'
  ).length;
}

export interface AppState {
  // Navigation
  activeView: AppView;
  setActiveView: (view: AppView) => void;

  // Academy
  activeModuleId: number;
  activeLessonId: string;
  activeChallengeId: string | null;
  completedLessonIds: string[];
  completedChallengeIds: string[];
  challengePassedScenarios: Record<string, ScenarioId[]>;
  quizAnswers: Record<string, string>;
  xp: number;
  openLesson: (moduleId: number, lessonId: string) => void;
  answerQuiz: (quizId: string, optionId: string, isCorrect: boolean) => void;
  completeLesson: (lessonId: string) => void;
  completeChallenge: (challengeId: string) => void;
  launchChallenge: (challengeId: string, resetToStarter?: boolean) => void;

  // Active Workbench Graph (Challenge & Sandbox)
  nodes: ArchNode[];
  edges: ArchEdge[];
  labGraphs: Record<string, { nodes: ArchNode[]; edges: ArchEdge[] }>;
  sandboxProfile: TrafficProfile;
  setSandboxProfile: (profileOrPatch: TrafficProfile | Partial<TrafficProfile>) => void;
  setGraph: (nodes: ArchNode[], edges: ArchEdge[]) => void;
  addNode: (type: ComponentType, position: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, patch: Partial<NodeConfig>) => void;
  updateNodeLabel: (nodeId: string, label: string) => void;
  removeNode: (nodeId: string) => void;
  removeEdge: (edgeId: string) => void;
  splitNodeIntoInstances: (nodeId: string) => void;
  loadBlueprint: (blueprintId: string) => void;

  // Self-Project Carry-Forward State
  activeProject: SelfProjectPreset | null;
  currentEpoch: number;
  projectNodes: ArchNode[];
  projectEdges: ArchEdge[];
  decisionLedger: DecisionRecord[];
  epochSnapshots: Record<number, EpochSnapshot>;
  completedEpochs: number[];
  startSelfProject: (presetId: string) => void;
  startCustomSelfProject: (spec: CustomProjectSpec) => void;
  resetSelfProject: () => void;
  advanceEpoch: (forceWithDebt?: boolean) => void;
  applyCounterfactualAction: (action: CounterfactualAction) => void;

  // Simulation
  activeScenario: ScenarioId;
  setActiveScenario: (scenarioId: ScenarioId) => void;
  lastSimulationResult: SimulationResult | null;
  selectedNodeId: string | null;
  setSelectedNodeId: (nodeId: string | null) => void;
  showPostMortem: boolean;
  setShowPostMortem: (show: boolean) => void;
  runCurrentSimulation: (profileOverride?: TrafficProfile) => void;

  // Local Database Sync
  dbSyncStatus: 'idle' | 'loading' | 'saving' | 'saved' | 'error';
  dbEngine: ClientDbEngine;
  lastSavedAt: number | null;
  setDbMeta: (patch: Partial<Pick<AppState, 'dbSyncStatus' | 'dbEngine' | 'lastSavedAt'>>) => void;
  getPersistableSnapshot: () => Record<string, unknown>;
  hydrateFromExternalState: (external: Record<string, unknown>) => void;
  resetAllProgress: () => void;
}

function resolveProfileForState(
  state: Pick<AppState, 'activeView' | 'activeChallengeId' | 'activeProject' | 'currentEpoch' | 'sandboxProfile'>,
  profileOverride?: TrafficProfile
): TrafficProfile {
  if (profileOverride) return profileOverride;

  if (state.activeView === 'challenge' && state.activeChallengeId) {
    const mod = CURRICULUM_MODULES.find((m) => m.challenge.id === state.activeChallengeId);
    if (mod) return mod.challenge.profile;
  }

  if (state.activeView === 'self-project' && state.activeProject) {
    const epochSpec = state.activeProject.epochs.find((e) => e.epoch === state.currentEpoch);
    if (epochSpec) return epochSpec.profile;
  }

  return state.sandboxProfile;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Navigation
      activeView: 'academy',
      setActiveView: (view) => set({ activeView: view, selectedNodeId: null }),

      // Academy
      activeModuleId: CURRICULUM_MODULES[0]?.id ?? 1,
      activeLessonId: CURRICULUM_MODULES[0]?.lessons[0]?.id ?? '',
      activeChallengeId: null,
      completedLessonIds: [],
      completedChallengeIds: [],
      challengePassedScenarios: {},
      quizAnswers: {},
      xp: 0,

      openLesson: (moduleId, lessonId) =>
        set({
          activeModuleId: moduleId,
          activeLessonId: lessonId,
          activeView: 'academy',
        }),

      answerQuiz: (quizId, optionId, isCorrect) =>
        set((state) => {
          const alreadyAnswered = Boolean(state.quizAnswers[quizId]);
          return {
            quizAnswers: { ...state.quizAnswers, [quizId]: optionId },
            xp: !alreadyAnswered && isCorrect ? state.xp + 25 : state.xp,
          };
        }),

      completeLesson: (lessonId) =>
        set((state) => {
          if (state.completedLessonIds.includes(lessonId)) {
            return state;
          }
          return {
            completedLessonIds: [...state.completedLessonIds, lessonId],
            xp: state.xp + 50,
          };
        }),

      launchChallenge: (challengeId, resetToStarter = false) => {
        const mod = CURRICULUM_MODULES.find((m) => m.challenge.id === challengeId);
        if (!mod) return;
        const currentState = get();
        const savedLab = !resetToStarter ? currentState.labGraphs[challengeId] : undefined;
        const hasSavedLab = Boolean(savedLab && savedLab.nodes.length > 0);

        // Carry forward from Lab N-1 if user has built a graph there and Lab N is fresh (or being reset)
        const prevMod =
          mod.id > 1 ? CURRICULUM_MODULES.find((m) => m.id === mod.id - 1) : undefined;
        const prevSaved = prevMod
          ? currentState.labGraphs[prevMod.challenge.id]
          : undefined;
        const hasPrevLab = Boolean(prevSaved && prevSaved.nodes.length > 0);

        const targetNodes = hasSavedLab
          ? cloneNodes(savedLab!.nodes)
          : hasPrevLab
          ? cloneNodes(prevSaved!.nodes)
          : cloneNodes(mod.challenge.starterNodes);
        const targetEdges = hasSavedLab
          ? cloneEdges(savedLab!.edges)
          : hasPrevLab
          ? cloneEdges(prevSaved!.edges)
          : cloneEdges(mod.challenge.starterEdges);
        const initialScenario: ScenarioId = mod.challenge.requiredScenarios[0] ?? 'normal';
        const simResult = runSimulation(
          targetNodes,
          targetEdges,
          mod.challenge.profile,
          initialScenario
        );

        let nextLabGraphs = currentState.labGraphs;
        if (resetToStarter && currentState.labGraphs[challengeId]) {
          const rest = { ...currentState.labGraphs };
          delete rest[challengeId];
          nextLabGraphs = rest;
        }

        set({
          activeModuleId: mod.id,
          activeChallengeId: challengeId,
          activeView: 'challenge',
          nodes: targetNodes,
          edges: targetEdges,
          labGraphs: nextLabGraphs,
          activeScenario: initialScenario,
          selectedNodeId: null,
          showPostMortem: false,
          lastSimulationResult: simResult,
        });
      },

      completeChallenge: (challengeId) =>
        set((state) => {
          if (state.completedChallengeIds.includes(challengeId)) return {};
          const mod = CURRICULUM_MODULES.find((m) => m.challenge.id === challengeId);
          return {
            completedChallengeIds: [...state.completedChallengeIds, challengeId],
            xp: state.xp + (mod?.challenge.xpReward ?? 150),
          };
        }),

      // Active Workbench Graph
      nodes: cloneNodes(BLUEPRINTS[0]?.nodes ?? []),
      edges: cloneEdges(BLUEPRINTS[0]?.edges ?? []),
      labGraphs: {},
      sandboxProfile: BLUEPRINTS[0]?.profile ?? DEFAULT_SANDBOX_PROFILE,

      setSandboxProfile: (profileOrPatch) =>
        set((state) => ({
          sandboxProfile: { ...state.sandboxProfile, ...profileOrPatch },
        })),

      setGraph: (nodes, edges) =>
        set((state) => {
          if (state.activeView === 'self-project') {
            return { projectNodes: nodes, projectEdges: edges };
          }
          return {
            nodes,
            edges,
            ...syncLabPatch(state, nodes, edges),
          };
        }),

      addNode: (type, position) =>
        set((state) => {
          const isSelfProject = state.activeView === 'self-project';
          const newNode = buildArchNode(
            type,
            position,
            isSelfProject ? state.currentEpoch : undefined
          );
          const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
          const nextNodes = [...targetNodes, newNode];

          if (isSelfProject) {
            const record: DecisionRecord = {
              id: `dec-${Date.now().toString(36)}`,
              timestamp: Date.now(),
              epoch: state.currentEpoch,
              action: 'added-node',
              summary: `Added ${newNode.data.label}`,
              details: `Introduced ${type} component in Epoch ${state.currentEpoch}.`,
            };
            return {
              projectNodes: nextNodes,
              selectedNodeId: newNode.id,
              decisionLedger: [record, ...state.decisionLedger],
            };
          }

          return {
            nodes: nextNodes,
            selectedNodeId: newNode.id,
            ...syncLabPatch(state, nextNodes, state.edges),
          };
        }),

      updateNodeConfig: (nodeId, patch) =>
        set((state) => {
          const isSelfProject = state.activeView === 'self-project';
          const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
          let updatedLabel = nodeId;
          const nextNodes = targetNodes.map((node) => {
            if (node.id !== nodeId) return node;
            updatedLabel = node.data.label;
            return {
              ...node,
              data: {
                ...node.data,
                config: {
                  ...node.data.config,
                  ...patch,
                },
              },
            };
          });

          if (isSelfProject) {
            const patchSummary = Object.entries(patch)
              .map(([k, v]) => `${k}=${String(v)}`)
              .join(', ');
            const record: DecisionRecord = {
              id: `dec-${Date.now().toString(36)}`,
              timestamp: Date.now(),
              epoch: state.currentEpoch,
              action: 'updated-config',
              summary: `Configured ${updatedLabel}`,
              details: `Updated ${patchSummary} in Epoch ${state.currentEpoch}.`,
            };
            return {
              projectNodes: nextNodes,
              decisionLedger: [record, ...state.decisionLedger],
            };
          }

          return { nodes: nextNodes, ...syncLabPatch(state, nextNodes, state.edges) };
        }),

      updateNodeLabel: (nodeId, label) =>
        set((state) => {
          const isSelfProject = state.activeView === 'self-project';
          const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
          const nextNodes = targetNodes.map((node) =>
            node.id === nodeId
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    label,
                  },
                }
              : node
          );

          return isSelfProject
            ? { projectNodes: nextNodes }
            : { nodes: nextNodes, ...syncLabPatch(state, nextNodes, state.edges) };
        }),

      removeNode: (nodeId) =>
        set((state) => {
          const isSelfProject = state.activeView === 'self-project';
          const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
          const targetEdges = isSelfProject ? state.projectEdges : state.edges;
          const removed = targetNodes.find((n) => n.id === nodeId);

          const nextNodes = targetNodes.filter((n) => n.id !== nodeId);
          const nextEdges = targetEdges.filter(
            (e) => e.source !== nodeId && e.target !== nodeId
          );
          const nextSelected = state.selectedNodeId === nodeId ? null : state.selectedNodeId;

          if (isSelfProject) {
            const record: DecisionRecord = {
              id: `dec-${Date.now().toString(36)}`,
              timestamp: Date.now(),
              epoch: state.currentEpoch,
              action: 'removed-node',
              summary: `Removed ${removed?.data.label ?? nodeId}`,
              details: `Decommissioned component in Epoch ${state.currentEpoch}.`,
            };
            return {
              projectNodes: nextNodes,
              projectEdges: nextEdges,
              selectedNodeId: nextSelected,
              decisionLedger: [record, ...state.decisionLedger],
            };
          }

          return {
            nodes: nextNodes,
            edges: nextEdges,
            selectedNodeId: nextSelected,
            ...syncLabPatch(state, nextNodes, nextEdges),
          };
        }),

      removeEdge: (edgeId) =>
        set((state) => {
          const isSelfProject = state.activeView === 'self-project';
          const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
          const targetEdges = isSelfProject ? state.projectEdges : state.edges;
          const removed = targetEdges.find((e) => e.id === edgeId);
          if (!removed) return {};

          const nextEdges = targetEdges.filter((e) => e.id !== edgeId);

          if (isSelfProject) {
            const fromLabel =
              targetNodes.find((n) => n.id === removed.source)?.data.label ?? removed.source;
            const toLabel =
              targetNodes.find((n) => n.id === removed.target)?.data.label ?? removed.target;
            const record: DecisionRecord = {
              id: `dec-${Date.now().toString(36)}`,
              timestamp: Date.now(),
              epoch: state.currentEpoch,
              action: 'removed-node',
              summary: `Detached ${fromLabel} -> ${toLabel}`,
              details: `Disconnected wire in Epoch ${state.currentEpoch}.`,
            };
            return {
              projectEdges: nextEdges,
              decisionLedger: [record, ...state.decisionLedger],
            };
          }

          return {
            edges: nextEdges,
            ...syncLabPatch(state, targetNodes, nextEdges),
          };
        }),

      splitNodeIntoInstances: (nodeId) => {
        const state = get();
        const isSelfProject = state.activeView === 'self-project';
        const targetNodes = isSelfProject ? state.projectNodes : state.nodes;
        const targetEdges = isSelfProject ? state.projectEdges : state.edges;
        const sourceNode = targetNodes.find((n) => n.id === nodeId);
        if (!sourceNode) return;
        const count = Math.min(4, Math.max(2, sourceNode.data.config.instances ?? 2));
        const baseLabel = sourceNode.data.label.replace(/\s*#\d+$/, '');

        const updatedOriginal: ArchNode = {
          ...sourceNode,
          data: {
            ...sourceNode.data,
            label: `${baseLabel} #1`,
            config: {
              ...sourceNode.data.config,
              instances: 1,
            },
          },
        };

        const incomingEdges = targetEdges.filter((e) => e.target === nodeId);
        const outgoingEdges = targetEdges.filter((e) => e.source === nodeId);

        const newSiblings: ArchNode[] = [];
        const newEdges: ArchEdge[] = [];
        const stamp = Date.now().toString(36);

        for (let i = 2; i <= count; i++) {
          const sibId = `${nodeId}-split-${i}-${stamp}`;
          newSiblings.push({
            id: sibId,
            type: 'archNode',
            position: {
              x: sourceNode.position.x,
              y: sourceNode.position.y + (i - 1) * 135,
            },
            data: {
              componentType: sourceNode.data.componentType,
              label: `${baseLabel} #${i}`,
              config: {
                ...sourceNode.data.config,
                instances: 1,
              },
              ...(isSelfProject ? { addedInEpoch: state.currentEpoch } : {}),
            },
          });

          for (const e of incomingEdges) {
            newEdges.push({
              ...e,
              id: `e-split-in-${i}-${e.id}-${stamp}`,
              target: sibId,
            });
          }
          for (const e of outgoingEdges) {
            newEdges.push({
              ...e,
              id: `e-split-out-${i}-${e.id}-${stamp}`,
              source: sibId,
            });
          }
        }

        const nextNodes = targetNodes
          .map((n) => (n.id === nodeId ? updatedOriginal : n))
          .concat(newSiblings);
        const nextEdges = [...targetEdges, ...newEdges];

        if (isSelfProject) {
          const record: DecisionRecord = {
            id: `dec-${stamp}`,
            timestamp: Date.now(),
            epoch: state.currentEpoch,
            action: 'added-node',
            summary: `Split ${baseLabel} into ${count} separate servers`,
            details: `Converted ${count} instances into ${count} visual nodes in Epoch ${state.currentEpoch}.`,
          };
          set({
            projectNodes: nextNodes,
            projectEdges: nextEdges,
            decisionLedger: [record, ...state.decisionLedger],
          });
        } else {
          set({
            nodes: nextNodes,
            edges: nextEdges,
            ...syncLabPatch(state, nextNodes, nextEdges),
          });
        }

        get().runCurrentSimulation();
      },

      loadBlueprint: (blueprintId) => {
        const bp = BLUEPRINTS.find((b) => b.id === blueprintId);
        if (!bp) return;
        const clonedNodes = cloneNodes(bp.nodes);
        const clonedEdges = cloneEdges(bp.edges);
        const simResult = runSimulation(clonedNodes, clonedEdges, bp.profile, 'normal');

        set({
          activeView: 'sandbox',
          nodes: clonedNodes,
          edges: clonedEdges,
          sandboxProfile: { ...bp.profile },
          activeScenario: 'normal',
          selectedNodeId: null,
          showPostMortem: false,
          lastSimulationResult: simResult,
        });
      },

      // Self-Project Carry-Forward State
      activeProject: null,
      currentEpoch: 1,
      projectNodes: [],
      projectEdges: [],
      decisionLedger: [],
      epochSnapshots: {},
      completedEpochs: [],

      startSelfProject: (presetId) => {
        const preset = SELF_PROJECT_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;

        const starterNodes = cloneNodes(preset.starterNodes);
        const starterEdges = cloneEdges(preset.starterEdges);
        const epoch1 = preset.epochs[0];
        const initialScenario: ScenarioId = epoch1?.requiredScenarios[0] ?? 'normal';
        const simResult = epoch1
          ? runSimulation(starterNodes, starterEdges, epoch1.profile, initialScenario)
          : null;

        set({
          activeProject: preset,
          currentEpoch: 1,
          projectNodes: starterNodes,
          projectEdges: starterEdges,
          decisionLedger: [],
          epochSnapshots: {},
          completedEpochs: [],
          activeScenario: initialScenario,
          selectedNodeId: null,
          showPostMortem: false,
          lastSimulationResult: simResult,
          activeView: 'self-project',
        });
      },

      startCustomSelfProject: (spec) => {
        const customPreset = buildCustomProjectPreset(spec);
        const epochs = customPreset.epochs;
        const starterNodes = customPreset.starterNodes;
        const starterEdges = customPreset.starterEdges;

        const epoch1 = epochs[0];
        const initialScenario: ScenarioId = epoch1?.requiredScenarios[0] ?? 'normal';
        const simResult = epoch1
          ? runSimulation(starterNodes, starterEdges, epoch1.profile, initialScenario)
          : null;

        set({
          activeProject: customPreset,
          currentEpoch: 1,
          projectNodes: cloneNodes(starterNodes),
          projectEdges: cloneEdges(starterEdges),
          decisionLedger: [],
          epochSnapshots: {},
          completedEpochs: [],
          activeScenario: initialScenario,
          selectedNodeId: null,
          showPostMortem: false,
          lastSimulationResult: simResult,
          activeView: 'self-project',
        });
      },

      resetSelfProject: () =>
        set((state) => {
          if (!state.activeProject) {
            return {
              currentEpoch: 1,
              projectNodes: [],
              projectEdges: [],
              decisionLedger: [],
              epochSnapshots: {},
              completedEpochs: [],
              lastSimulationResult: null,
              selectedNodeId: null,
            };
          }
          const starterNodes = cloneNodes(state.activeProject.starterNodes);
          const starterEdges = cloneEdges(state.activeProject.starterEdges);
          const epoch1 = state.activeProject.epochs[0];
          const initialScenario: ScenarioId = epoch1?.requiredScenarios[0] ?? 'normal';
          const simResult = epoch1
            ? runSimulation(starterNodes, starterEdges, epoch1.profile, initialScenario)
            : null;

          return {
            currentEpoch: 1,
            projectNodes: starterNodes,
            projectEdges: starterEdges,
            decisionLedger: [],
            epochSnapshots: {},
            completedEpochs: [],
            activeScenario: initialScenario,
            selectedNodeId: null,
            showPostMortem: false,
            lastSimulationResult: simResult,
          };
        }),

      advanceEpoch: (forceWithDebt = false) => {
        const state = get();
        const project = state.activeProject;
        if (!project) return;
        const maxEpoch = project.epochs.length;
        if (state.currentEpoch >= maxEpoch) return;

        const currentEpochSpec = project.epochs.find((e) => e.epoch === state.currentEpoch);
        if (!currentEpochSpec) return;

        const currentSim =
          state.lastSimulationResult ??
          runSimulation(
            state.projectNodes,
            state.projectEdges,
            currentEpochSpec.profile,
            state.activeScenario
          );

        if (!currentSim.slaPassed && !forceWithDebt) {
          return;
        }

        const snapshot: EpochSnapshot = {
          epoch: state.currentEpoch,
          completedAt: Date.now(),
          grade: currentSim.grade,
          slaPassed: currentSim.slaPassed,
          monthlyCost: currentSim.monthlyCost,
          p99Ms: currentSim.p99Ms,
          availability: currentSim.availability,
          nodeCount: state.projectNodes.length,
          techDebtCount: countTechDebt(currentSim),
        };

        const nextEpoch = state.currentEpoch + 1;
        const nextEpochSpec = project.epochs.find((e) => e.epoch === nextEpoch);
        const nextScenario: ScenarioId = nextEpochSpec?.requiredScenarios[0] ?? 'normal';

        // Preserve exact projectNodes and projectEdges forward without resetting!
        const nextSim = nextEpochSpec
          ? runSimulation(
              state.projectNodes,
              state.projectEdges,
              nextEpochSpec.profile,
              nextScenario
            )
          : currentSim;

        const record: DecisionRecord = {
          id: `dec-${Date.now().toString(36)}`,
          timestamp: Date.now(),
          epoch: state.currentEpoch,
          action: 'advanced-epoch',
          summary: `Advanced to Epoch ${nextEpoch}: ${nextEpochSpec?.title ?? ''}`,
          details: forceWithDebt && !currentSim.slaPassed
            ? `Carried forward ${snapshot.techDebtCount} unresolved architectural debt items.`
            : `Passed Epoch ${state.currentEpoch} with grade ${currentSim.grade}.`,
        };

        const completedSet = new Set(state.completedEpochs);
        completedSet.add(state.currentEpoch);

        set({
          currentEpoch: nextEpoch,
          completedEpochs: Array.from(completedSet),
          epochSnapshots: {
            ...state.epochSnapshots,
            [state.currentEpoch]: snapshot,
          },
          decisionLedger: [record, ...state.decisionLedger],
          activeScenario: nextScenario,
          lastSimulationResult: nextSim,
          showPostMortem: false,
        });
      },

      applyCounterfactualAction: (action) => {
        const state = get();
        const isSelfProject = state.activeView === 'self-project';
        let nextNodes = cloneNodes(isSelfProject ? state.projectNodes : state.nodes);
        let nextEdges = cloneEdges(isSelfProject ? state.projectEdges : state.edges);
        let actionSummary = 'Applied counterfactual recommendation';

        if (action.type === 'add-node' && action.componentType) {
          const anchorFrom = nextNodes.find((n) => n.id === action.connectFromNodeId);
          const anchorTo = nextNodes.find((n) => n.id === action.connectToNodeId);
          const fallbackX =
            nextNodes.length > 0
              ? Math.max(...nextNodes.map((n) => n.position.x)) + 220
              : 240;
          const pos = anchorFrom
            ? { x: anchorFrom.position.x + 210, y: anchorFrom.position.y + 70 }
            : anchorTo
            ? { x: Math.max(40, anchorTo.position.x - 210), y: anchorTo.position.y + 70 }
            : { x: fallbackX, y: 180 };

          const newNode = buildArchNode(
            action.componentType,
            pos,
            isSelfProject ? state.currentEpoch : undefined,
            action.configPatch
          );
          nextNodes = [...nextNodes, newNode];
          actionSummary = `Added ${newNode.data.label}`;

          if (action.connectFromNodeId) {
            nextEdges.push({
              id: `e-cf-from-${Date.now().toString(36)}`,
              source: action.connectFromNodeId,
              target: newNode.id,
              type: 'flowEdge',
              data: { protocol: 'http' },
            });
          }
          if (action.connectToNodeId) {
            nextEdges.push({
              id: `e-cf-to-${Date.now().toString(36)}`,
              source: newNode.id,
              target: action.connectToNodeId,
              type: 'flowEdge',
              data: { protocol: 'http' },
            });
          }
        } else if (action.type === 'update-config' && action.targetNodeId && action.configPatch) {
          nextNodes = nextNodes.map((node) => {
            if (node.id !== action.targetNodeId) return node;
            actionSummary = `Updated ${node.data.label} config`;
            return {
              ...node,
              data: {
                ...node.data,
                config: {
                  ...node.data.config,
                  ...action.configPatch,
                },
              },
            };
          });
        } else if (action.type === 'remove-node' && action.targetNodeId) {
          const target = nextNodes.find((n) => n.id === action.targetNodeId);
          actionSummary = `Removed ${target?.data.label ?? action.targetNodeId}`;
          nextNodes = nextNodes.filter((n) => n.id !== action.targetNodeId);
          nextEdges = nextEdges.filter(
            (e) => e.source !== action.targetNodeId && e.target !== action.targetNodeId
          );
        }

        if (isSelfProject) {
          const record: DecisionRecord = {
            id: `dec-${Date.now().toString(36)}`,
            timestamp: Date.now(),
            epoch: state.currentEpoch,
            action: 'applied-counterfactual',
            summary: actionSummary,
            details: `Applied post-mortem counterfactual fix in Epoch ${state.currentEpoch}.`,
          };
          set({
            projectNodes: nextNodes,
            projectEdges: nextEdges,
            decisionLedger: [record, ...state.decisionLedger],
          });
        } else {
          set((curr) => ({
            nodes: nextNodes,
            edges: nextEdges,
            ...syncLabPatch(curr, nextNodes, nextEdges),
          }));
        }

        get().runCurrentSimulation();
      },

      // Simulation
      activeScenario: 'normal',
      setActiveScenario: (scenarioId) => set({ activeScenario: scenarioId }),
      lastSimulationResult: null,
      selectedNodeId: null,
      setSelectedNodeId: (nodeId) => set({ selectedNodeId: nodeId }),
      showPostMortem: false,
      setShowPostMortem: (show) => set({ showPostMortem: show }),

      runCurrentSimulation: (profileOverride) => {
        const state = get();
        const isSelfProject = state.activeView === 'self-project';
        const activeNodes = isSelfProject ? state.projectNodes : state.nodes;
        const activeEdges = isSelfProject ? state.projectEdges : state.edges;
        const profile = resolveProfileForState(state, profileOverride);

        const result = runSimulation(
          activeNodes,
          activeEdges,
          profile,
          state.activeScenario
        );

        let nextChallengePassed = state.challengePassedScenarios;
        let nextCompletedChallenges = state.completedChallengeIds;
        let nextXp = state.xp;

        if (state.activeView === 'challenge' && state.activeChallengeId && result.slaPassed) {
          const mod = CURRICULUM_MODULES.find((m) => m.challenge.id === state.activeChallengeId);
          const challengeId = state.activeChallengeId;
          const prevPassed = state.challengePassedScenarios[challengeId] ?? [];
          const updatedPassed = prevPassed.includes(state.activeScenario)
            ? prevPassed
            : [...prevPassed, state.activeScenario];

          nextChallengePassed = {
            ...state.challengePassedScenarios,
            [challengeId]: updatedPassed,
          };

          if (mod && !state.completedChallengeIds.includes(challengeId)) {
            const allRequiredPassed = mod.challenge.requiredScenarios.every((req) =>
              updatedPassed.includes(req)
            );
            if (allRequiredPassed) {
              nextCompletedChallenges = [...state.completedChallengeIds, challengeId];
              nextXp += mod.challenge.xpReward;
            }
          }
        }

        set({
          lastSimulationResult: result,
          challengePassedScenarios: nextChallengePassed,
          completedChallengeIds: nextCompletedChallenges,
          xp: nextXp,
        });
      },

      // Local Database Sync
      dbSyncStatus: 'idle',
      dbEngine: 'sqlite',
      lastSavedAt: null,
      setDbMeta: (patch) => set(patch),
      getPersistableSnapshot: () => {
        const s = get();
        return {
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
          labGraphs: s.labGraphs,
          sandboxProfile: s.sandboxProfile,
          activeProject: s.activeProject,
          currentEpoch: s.currentEpoch,
          projectNodes: s.projectNodes,
          projectEdges: s.projectEdges,
          decisionLedger: s.decisionLedger,
          epochSnapshots: s.epochSnapshots,
          completedEpochs: s.completedEpochs,
          activeScenario: s.activeScenario,
        };
      },
      hydrateFromExternalState: (external) => {
        set((state) => ({
          ...state,
          ...external,
        }));
      },
      resetAllProgress: () => {
        set({
          activeView: 'academy',
          activeModuleId: CURRICULUM_MODULES[0]?.id ?? 1,
          activeLessonId: '',
          activeChallengeId: null,
          completedLessonIds: [],
          completedChallengeIds: [],
          challengePassedScenarios: {},
          quizAnswers: {},
          xp: 0,
          nodes: cloneNodes(BLUEPRINTS[0]?.nodes ?? []),
          edges: cloneEdges(BLUEPRINTS[0]?.edges ?? []),
          labGraphs: {},
          sandboxProfile: BLUEPRINTS[0]?.profile ?? DEFAULT_SANDBOX_PROFILE,
          activeProject: null,
          currentEpoch: 1,
          projectNodes: [],
          projectEdges: [],
          decisionLedger: [],
          epochSnapshots: {},
          completedEpochs: [],
          activeScenario: 'normal',
          selectedNodeId: null,
          showPostMortem: false,
          lastSimulationResult: null,
        });
      },
    }),
    {
      name: 'sysforge-state-v1',
      partialize: (state) => ({
        activeView: state.activeView,
        activeModuleId: state.activeModuleId,
        activeLessonId: state.activeLessonId,
        activeChallengeId: state.activeChallengeId,
        completedLessonIds: state.completedLessonIds,
        completedChallengeIds: state.completedChallengeIds,
        challengePassedScenarios: state.challengePassedScenarios,
        quizAnswers: state.quizAnswers,
        xp: state.xp,
        nodes: state.nodes,
        edges: state.edges,
        labGraphs: state.labGraphs,
        sandboxProfile: state.sandboxProfile,
        activeProject: state.activeProject,
        currentEpoch: state.currentEpoch,
        projectNodes: state.projectNodes,
        projectEdges: state.projectEdges,
        decisionLedger: state.decisionLedger,
        epochSnapshots: state.epochSnapshots,
        completedEpochs: state.completedEpochs,
        activeScenario: state.activeScenario,
      }),
    }
  )
);
