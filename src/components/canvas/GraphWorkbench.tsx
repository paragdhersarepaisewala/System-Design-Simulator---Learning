import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  reconnectEdge,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Maximize2,
  Play,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ArchEdge,
  ArchNode as ArchNodeType,
  ComponentType,
  ScenarioId,
  TrafficProfile,
} from '../../types/system';
import { SCENARIO_LIST, SCENARIOS } from '../../engine/scenarios';
import { useAppStore } from '../../store/useAppStore';
import { ArchNode, formatCompactRps } from './ArchNode';
import { FlowEdge } from './FlowEdge';
import { ComponentPalette } from './ComponentPalette';
import { NodeInspector } from './NodeInspector';

export interface GraphWorkbenchProps {
  mode: 'challenge' | 'self-project' | 'sandbox';
  profile: TrafficProfile;
  allowedScenarios?: ScenarioId[];
  recommendedComponents?: ComponentType[];
  maxModule?: number;
  strictFocus?: boolean;
  hideToolbar?: boolean;
  onResetStarter?: () => void;
  title?: string;
}

const NODE_TYPES = {
  archNode: ArchNode,
};

const EDGE_TYPES = {
  flowEdge: FlowEdge,
};

function WorkbenchInner({
  mode,
  profile,
  allowedScenarios,
  recommendedComponents,
  maxModule,
  strictFocus,
  hideToolbar,
  onResetStarter,
}: GraphWorkbenchProps) {
  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);
  const edgeReconnectSuccessful = useRef(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const nodes = useAppStore((s) =>
    mode === 'self-project' ? s.projectNodes : s.nodes
  );
  const rawEdges = useAppStore((s) =>
    mode === 'self-project' ? s.projectEdges : s.edges
  );
  const edges = useMemo(
    () =>
      rawEdges.map((e) =>
        e.type === 'flowEdge' ? e : { ...e, type: 'flowEdge' as const }
      ),
    [rawEdges]
  );
  const setGraph = useAppStore((s) => s.setGraph);
  const addNode = useAppStore((s) => s.addNode);
  const removeEdge = useAppStore((s) => s.removeEdge);
  const activeScenario = useAppStore((s) => s.activeScenario);
  const setActiveScenario = useAppStore((s) => s.setActiveScenario);
  const lastSimulationResult = useAppStore((s) => s.lastSimulationResult);
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId);
  const setShowPostMortem = useAppStore((s) => s.setShowPostMortem);
  const runCurrentSimulation = useAppStore((s) => s.runCurrentSimulation);

  const scenarioOptions = useMemo(() => {
    if (!allowedScenarios || allowedScenarios.length === 0) {
      return SCENARIO_LIST;
    }
    return allowedScenarios
      .map((id) => SCENARIOS[id])
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [allowedScenarios]);

  const onNodesChange = useCallback(
    (changes: NodeChange<ArchNodeType>[]) => {
      const nextNodes = applyNodeChanges(changes, nodes);
      setGraph(nextNodes, edges);
    },
    [nodes, edges, setGraph]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<ArchEdge>[]) => {
      const nextEdges = applyEdgeChanges(changes, edges);
      setGraph(nodes, nextEdges);
    },
    [nodes, edges, setGraph]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const nextEdges = addEdge(
        {
          ...connection,
          type: 'flowEdge',
          data: { protocol: 'http' },
        },
        edges
      );
      setGraph(nodes, nextEdges);
    },
    [nodes, edges, setGraph]
  );

  const onReconnectStart = useCallback(() => {
    edgeReconnectSuccessful.current = false;
  }, []);

  const onReconnect = useCallback(
    (oldEdge: ArchEdge, newConnection: Connection) => {
      edgeReconnectSuccessful.current = true;
      const nextEdges = reconnectEdge(oldEdge, newConnection, edges);
      setGraph(nodes, nextEdges);
    },
    [nodes, edges, setGraph]
  );

  const onReconnectEnd = useCallback(
    (_: MouseEvent | TouchEvent, edge: ArchEdge) => {
      if (!edgeReconnectSuccessful.current) {
        removeEdge(edge.id);
      }
      edgeReconnectSuccessful.current = true;
    },
    [removeEdge]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/sysforge-component') as ComponentType;
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      addNode(type, position);
    },
    [screenToFlowPosition, addNode]
  );

  const handleClickAdd = useCallback(
    (type: ComponentType) => {
      if (nodes.length === 0) {
        addNode(type, { x: 260, y: 180 });
        return;
      }
      const maxX = Math.max(...nodes.map((n) => n.position.x));
      const baseY = nodes[nodes.length - 1]?.position.y ?? 180;
      const candidateX = Math.round(maxX + 240);
      const candidateY = Math.round(baseY + ((nodes.length % 3) - 1) * 70);
      addNode(type, { x: candidateX, y: candidateY });
    },
    [nodes, addNode]
  );

  const handleScenarioChange = (scenarioId: ScenarioId) => {
    setActiveScenario(scenarioId);
  };

  const handleRunSimulation = () => {
    setBannerDismissed(false);
    runCurrentSimulation(profile);
  };

  const handleFitView = () => {
    fitView({ padding: 0.18, duration: 250 });
  };

  const sim = lastSimulationResult;
  const activeScenarioSpec = SCENARIOS[activeScenario];
  const targetAvailPct =
    profile.targetAvailability > 1
      ? profile.targetAvailability
      : profile.targetAvailability * 100;

  return (
    <div className="workbench-shell">
      {/* Unified Compact Toolbar + Inline Telemetry */}
      {!hideToolbar && (
      <div
        className="workbench-toolbar"
        style={{ padding: '6px 14px', gap: 10, minHeight: 44 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            id="scenario-select"
            aria-label="Scenario"
            className="field-select"
            value={activeScenario}
            onChange={(e) => handleScenarioChange(e.target.value as ScenarioId)}
            style={{ width: 195, padding: '4px 8px', fontSize: 12 }}
          >
            {scenarioOptions.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.shortName} ({sc.rpsMultiplier}x)
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleRunSimulation}
          >
            <Play size={13} />
            Run Simulation
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleFitView}
            title="Fit graph to view"
            aria-label="Fit view"
          >
            <Maximize2 size={13} />
          </button>

          {onResetStarter && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResetStarter}
              title="Reset to starter graph"
              aria-label="Reset starter"
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {sim ? (
            <>
              <span className={`grade-badge grade-${sim.grade}`} style={{ width: 24, height: 24, fontSize: 12 }}>
                {sim.grade}
              </span>
              <span className={`pill ${sim.slaPassed ? 'pill-emerald' : 'pill-crimson'}`}>
                {sim.slaPassed ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                {sim.slaPassed ? 'Passed' : 'Failed'}
              </span>
              <span
                className="pill mono"
                title="Response time for the slowest 1% of users (P99)"
                style={{
                  color: sim.p99Ms <= profile.targetP99Ms ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                }}
              >
                {Math.round(sim.p99Ms)}/{profile.targetP99Ms}ms
              </span>
              <span
                className="pill mono"
                title="Success rate / Availability"
                style={{
                  color:
                    sim.availability * 100 >= targetAvailPct
                      ? 'var(--accent-emerald)'
                      : '#fca5a5',
                }}
              >
                {(sim.availability * 100).toFixed(1)}%
              </span>
              <span
                className="pill mono"
                title="Monthly cost vs budget"
                style={{
                  color:
                    sim.monthlyCost <= profile.budgetMonthly
                      ? 'var(--text-primary)'
                      : 'var(--accent-amber)',
                }}
              >
                ${Math.round(sim.monthlyCost)}/${profile.budgetMonthly}
              </span>
            </>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--text-muted)' }}>
              <Activity size={13} style={{ color: 'var(--accent-cyan)' }} />
              Target: {formatCompactRps(profile.baseRps)}/s · P99 &le; {profile.targetP99Ms}ms · Avail &ge; {targetAvailPct.toFixed(1)}% · &le; ${profile.budgetMonthly}/mo
            </span>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowPostMortem(true)}
            disabled={!sim}
          >
            <ClipboardList size={13} />
            Why? &amp; Better Choices
            {sim && sim.counterfactuals.length > 0 && (
              <span className="pill pill-cyan" style={{ padding: '0 5px', fontSize: 10 }}>
                {sim.counterfactuals.length}
              </span>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Main Body */}
      <div className="workbench-body">
        <ComponentPalette
          onAddComponent={handleClickAdd}
          recommendedTypes={recommendedComponents}
          strictFocus={strictFocus}
        />

        <div className="canvas-stage">
          <div
            ref={reactFlowWrapper}
            className="canvas-flow-wrap"
            style={{ height: '100%', minHeight: 0 }}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={NODE_TYPES}
              edgeTypes={EDGE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onReconnectStart={onReconnectStart}
              onReconnect={onReconnect}
              onReconnectEnd={onReconnectEnd}
              edgesReconnectable
              reconnectRadius={24}
              onEdgeDoubleClick={(_, edge) => removeEdge(edge.id)}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              onPaneClick={() => setSelectedNodeId(null)}
              onDragOver={onDragOver}
              onDrop={onDrop}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              deleteKeyCode={['Backspace', 'Delete']}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1}
                color="var(--border-default)"
              />
              <Controls showInteractive={false} />
            </ReactFlow>

            {/* Unobtrusive Packet Legend when simulation is active */}
            {sim && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 14,
                  right: 14,
                  zIndex: 15,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(15, 22, 35, 0.88)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 10.5,
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: '#38bdf8' }} />
                  Read/HTTP
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: '#10b981' }} />
                  Cache Hit
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: '#a78bfa' }} />
                  Async
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: '#ef4444' }} />
                  Failed
                </span>
              </div>
            )}

            {/* Non-intrusive 1-line floating result pill (0px layout height) */}
            {sim && !bannerDismissed && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 14,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 20,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(15, 22, 35, 0.92)',
                  border: `1px solid ${sim.slaPassed ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.45)'}`,
                  boxShadow: 'var(--shadow-md)',
                  fontSize: 12,
                  color: 'var(--text-primary)',
                  maxWidth: '90%',
                }}
              >
                <span className="truncate">
                  {activeScenarioSpec?.shortName}: {formatCompactRps(sim.handledRps)}/{formatCompactRps(sim.totalIncomingRps)} req/s ·{' '}
                  {(sim.errorRate * 100).toFixed(1)}% errors · {sim.dataLossRisk === 'none' ? 'Data safe' : `Data ${sim.dataLossRisk} risk`}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowPostMortem(true)}
                  style={{ padding: '2px 7px', fontSize: 11, color: 'var(--accent-cyan)' }}
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  aria-label="Dismiss summary"
                  style={{ color: 'var(--text-muted)', display: 'flex' }}
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        </div>

        <NodeInspector maxModule={maxModule} />
      </div>
    </div>
  );
}

export function GraphWorkbench(props: GraphWorkbenchProps) {
  return (
    <ReactFlowProvider>
      <WorkbenchInner {...props} />
    </ReactFlowProvider>
  );
}
