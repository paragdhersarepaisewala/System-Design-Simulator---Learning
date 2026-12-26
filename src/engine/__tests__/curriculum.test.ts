import { describe, expect, it } from 'vitest';
import { COMPONENT_CATALOG, COMPONENT_LIST } from '../../data/components';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import type { ArchEdge, ArchNode, ComponentType, NodeConfig } from '../../types/system';
import { runSimulation } from '../simulator';

describe('Curriculum integrity and quality', () => {
  it('has 8 modules and 16 lessons', () => {
    expect(CURRICULUM_MODULES).toHaveLength(8);
    const allLessons = CURRICULUM_MODULES.flatMap((m) => m.lessons);
    expect(allLessons).toHaveLength(16);
  });

  it('gives every quiz 4 options (a-d), 1 correct answer, and an even distribution across a/b/c/d', () => {
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    let totalQuizzes = 0;

    for (const mod of CURRICULUM_MODULES) {
      for (const lesson of mod.lessons) {
        expect(lesson.quizzes.length).toBeGreaterThanOrEqual(2);
        for (const quiz of lesson.quizzes) {
          totalQuizzes += 1;
          expect(quiz.options).toHaveLength(4);
          expect(quiz.options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);

          const correctOptions = quiz.options.filter((o) => o.isCorrect);
          expect(correctOptions).toHaveLength(1);
          counts[correctOptions[0].id] += 1;

          for (const opt of quiz.options) {
            expect(opt.label.trim().length).toBeGreaterThan(10);
            expect(opt.consequence.trim().length).toBeGreaterThan(10);
          }
        }
      }
    }

    expect(totalQuizzes).toBeGreaterThanOrEqual(32);
    for (const key of ['a', 'b', 'c', 'd']) {
      const ratio = counts[key] / totalQuizzes;
      expect(ratio).toBeLessThanOrEqual(0.4);
      expect(counts[key]).toBeGreaterThan(0);
    }
  });

  it('has valid starterEdges referencing starterNodes and 3 progressive hints for every challenge', () => {
    for (const mod of CURRICULUM_MODULES) {
      const ch = mod.challenge;
      const nodeIds = new Set(ch.starterNodes.map((n) => n.id));
      expect(ch.starterNodes.length).toBeGreaterThan(0);
      expect(ch.starterEdges.length).toBeGreaterThan(0);

      for (const edge of ch.starterEdges) {
        expect(nodeIds.has(edge.source)).toBe(true);
        expect(nodeIds.has(edge.target)).toBe(true);
      }

      expect(ch.hints).toHaveLength(3);
      expect(ch.stepByStepGuide?.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('fails at least one requiredScenario when running runSimulation on every challenge starter graph', () => {
    for (const mod of CURRICULUM_MODULES) {
      const ch = mod.challenge;
      expect(ch.requiredScenarios.length).toBeGreaterThan(0);

      const results = ch.requiredScenarios.map((scenarioId) =>
        runSimulation(ch.starterNodes, ch.starterEdges, ch.profile, scenarioId)
      );

      const anyFailed = results.some((r) => !r.slaPassed);
      expect(anyFailed).toBe(true);
    }
  });

  it('tags every component and every configField in COMPONENT_LIST with unlockModule between 1 and 8', () => {
    for (const comp of COMPONENT_LIST) {
      expect(comp.unlockModule).toBeGreaterThanOrEqual(1);
      expect(comp.unlockModule).toBeLessThanOrEqual(8);

      for (const field of comp.configFields) {
        expect(field.unlockModule).toBeDefined();
        expect(field.unlockModule!).toBeGreaterThanOrEqual(1);
        expect(field.unlockModule!).toBeLessThanOrEqual(8);
      }
    }
  });

  it('proves all 8 Labs (m1-c1..m8-c1) are solvable using ONLY recommendedComponents and unlocked configFields', () => {
    const makeNode = (
      id: string,
      componentType: ComponentType,
      config: NodeConfig = {}
    ): ArchNode => ({
      id,
      type: 'archNode',
      position: { x: 0, y: 0 },
      data: { componentType, label: id, config },
    });

    const makeEdge = (id: string, source: string, target: string): ArchEdge => ({
      id,
      source,
      target,
      data: { protocol: 'http' },
    });

    const referenceSolutions: Record<string, { nodes: ArchNode[]; edges: ArchEdge[] }> = {
      'm1-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('a', 'app-server', { tier: 'small' }),
          makeNode('db', 'sql-db', { tier: 'small' }),
        ],
        edges: [makeEdge('e1', 'c', 'd'), makeEdge('e2', 'd', 'a'), makeEdge('e3', 'a', 'db')],
      },
      'm2-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn' }),
          makeNode('a', 'app-server', { instances: 2, tier: 'medium', autoScale: true }),
          makeNode('db', 'sql-db', { tier: 'large' }),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'lb'),
          makeEdge('e3', 'lb', 'a'),
          makeEdge('e4', 'a', 'db'),
        ],
      },
      'm3-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('cdn', 'cdn', { cdnTtlSec: 3600 }),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn' }),
          makeNode('a', 'app-server', { instances: 2, tier: 'medium', autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
            cacheTtlSec: 300,
          }),
          makeNode('db', 'sql-db', { tier: 'medium' }),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'cdn'),
          makeEdge('e3', 'cdn', 'lb'),
          makeEdge('e4', 'lb', 'a'),
          makeEdge('e5', 'a', 'r'),
          makeEdge('e6', 'a', 'db'),
        ],
      },
      'm4-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('rl', 'rate-limiter', { rateLimitAlgo: 'token-bucket', rateLimitRps: 1200 }),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
          makeNode('a', 'app-server', { instances: 2, tier: 'medium', autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
          }),
          makeNode('db', 'sql-db', { tier: 'medium' }),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'rl'),
          makeEdge('e3', 'rl', 'lb'),
          makeEdge('e4', 'lb', 'a'),
          makeEdge('e5', 'a', 'r'),
          makeEdge('e6', 'a', 'db'),
        ],
      },
      'm5-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('cdn', 'cdn', { cdnTtlSec: 3600 }),
          makeNode('rl', 'rate-limiter', { rateLimitAlgo: 'token-bucket', rateLimitRps: 15000 }),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
          makeNode('a', 'app-server', { instances: 4, tier: 'medium', autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
          }),
          makeNode('db', 'sql-db', { tier: 'large', replicationMode: 'sync' }),
          makeNode('rep', 'read-replica', { instances: 2, replicationMode: 'sync' }),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'cdn'),
          makeEdge('e3', 'cdn', 'rl'),
          makeEdge('e4', 'rl', 'lb'),
          makeEdge('e5', 'lb', 'a'),
          makeEdge('e6', 'a', 'r'),
          makeEdge('e7', 'a', 'db'),
          makeEdge('e8', 'a', 'rep'),
        ],
      },
      'm6-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('gw', 'api-gateway'),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
          makeNode('a', 'app-server', { instances: 6, tier: 'medium', autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
          }),
          makeNode('q', 'message-queue', { dlqEnabled: true, idempotent: true }),
          makeNode('w', 'worker-pool', { instances: 3, autoScale: true, idempotent: true }),
          makeNode('db', 'sql-db', { tier: 'large', replicationMode: 'sync' }),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'gw'),
          makeEdge('e3', 'gw', 'lb'),
          makeEdge('e4', 'lb', 'a'),
          makeEdge('e5', 'a', 'r'),
          makeEdge('e6', 'a', 'q'),
          makeEdge('e7', 'q', 'w'),
          makeEdge('e8', 'w', 'db'),
          makeEdge('e9', 'a', 'db'),
        ],
      },
      'm7-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns'),
          makeNode('gw', 'api-gateway'),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
          makeNode('a', 'app-server', { instances: 6, tier: 'medium', autoScale: true }),
          makeNode('cb', 'circuit-breaker', {
            circuitBreakerThreshold: 50,
            fallbackMode: 'cached-fallback',
          }),
          makeNode('ms', 'microservice', { instances: 2, autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
          }),
          makeNode('db', 'sharded-db', {
            shardCount: 4,
            shardKey: 'consistent-hash',
            replicationMode: 'sync',
          }),
          makeNode('obs', 'observability'),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'gw'),
          makeEdge('e3', 'gw', 'lb'),
          makeEdge('e4', 'lb', 'a'),
          makeEdge('e5', 'a', 'cb'),
          makeEdge('e6', 'cb', 'ms'),
          makeEdge('e7', 'a', 'r'),
          makeEdge('e8', 'a', 'db'),
          makeEdge('e9', 'a', 'obs'),
        ],
      },
      'm8-c1': {
        nodes: [
          makeNode('c', 'client'),
          makeNode('d', 'dns', { dnsRouting: 'latency' }),
          makeNode('cdn', 'cdn', { cdnTtlSec: 3600 }),
          makeNode('mr', 'multi-region', { multiRegionMode: 'active-active' }),
          makeNode('gw', 'api-gateway'),
          makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn', lbLayer: 'l7' }),
          makeNode('a', 'app-server', { instances: 6, tier: 'medium', autoScale: true }),
          makeNode('r', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
          }),
          makeNode('db', 'nosql-db', { instances: 3, nosqlConsistency: 'quorum' }),
          makeNode('obs', 'observability'),
        ],
        edges: [
          makeEdge('e1', 'c', 'd'),
          makeEdge('e2', 'd', 'cdn'),
          makeEdge('e3', 'cdn', 'mr'),
          makeEdge('e4', 'mr', 'gw'),
          makeEdge('e5', 'gw', 'lb'),
          makeEdge('e6', 'lb', 'a'),
          makeEdge('e7', 'a', 'r'),
          makeEdge('e8', 'a', 'db'),
          makeEdge('e9', 'a', 'obs'),
        ],
      },
    };

    for (const mod of CURRICULUM_MODULES) {
      const ch = mod.challenge;
      const solution = referenceSolutions[ch.id];
      expect(solution).toBeDefined();

      const allowedTypes = new Set(ch.recommendedComponents);
      for (const n of solution.nodes) {
        const def = COMPONENT_CATALOG[n.data.componentType];
        expect(allowedTypes.has(n.data.componentType)).toBe(true);
        expect(def.unlockModule).toBeLessThanOrEqual(ch.moduleId);

        for (const key of Object.keys(n.data.config ?? {})) {
          const field = def.configFields.find((f) => f.key === key);
          expect(field).toBeDefined();
          expect(field!.unlockModule ?? 1).toBeLessThanOrEqual(ch.moduleId);
        }
      }

      const starterFails = ch.requiredScenarios.some(
        (s) => !runSimulation(ch.starterNodes, ch.starterEdges, ch.profile, s).slaPassed
      );
      expect(starterFails).toBe(true);

      for (const scenarioId of ch.requiredScenarios) {
        const result = runSimulation(solution.nodes, solution.edges, ch.profile, scenarioId);
        expect(result.slaPassed, `${ch.id} failed ${scenarioId}: ${JSON.stringify(result.slaChecks)}`).toBe(
          true
        );
      }
    }
  });
});
