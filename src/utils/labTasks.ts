import type { ArchEdge, ArchNode, LabTask } from '../types/system';

export function evaluateLabTask(
  task: LabTask,
  nodes: ArchNode[],
  edges: ArchEdge[],
  allScenariosPassed: boolean
): boolean {
  const { check } = task;

  if (check.type === 'all-scenarios-passed') {
    return allScenariosPassed;
  }

  if (check.type === 'has-component' && check.componentType) {
    return nodes.some((n) => n.data.componentType === check.componentType);
  }

  if (check.type === 'has-edge-between' && check.fromType && check.toType) {
    const byId = new Map(nodes.map((n) => [n.id, n.data.componentType]));
    return edges.some(
      (e) => byId.get(e.source) === check.fromType && byId.get(e.target) === check.toType
    );
  }

  if (check.type === 'config-check' && check.componentType && check.configKey) {
    const matchingNodes = nodes.filter((n) => n.data.componentType === check.componentType);
    if (matchingNodes.length === 0) return false;
    if (
      check.configKey === 'instances' &&
      check.minNumber !== undefined &&
      matchingNodes.length >= check.minNumber
    ) {
      return true;
    }
    return matchingNodes.some((n) => {
      const val = n.data.config?.[check.configKey!];
      if (check.minNumber !== undefined) {
        return typeof val === 'number' && val >= check.minNumber;
      }
      if (check.expectedValue !== undefined) {
        return val === check.expectedValue;
      }
      return Boolean(val);
    });
  }

  return false;
}
