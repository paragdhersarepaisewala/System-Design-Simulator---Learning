import { describe, expect, it } from 'vitest';
import { COMPONENT_CATALOG, COMPONENT_LIST } from '../../data/components';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import type { ArchEdge, ArchNode, ComponentType, NodeConfig } from '../../types/system';
import { evaluateLabTask } from '../../utils/labTasks';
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

  it('starts Lab 1 with 1 client node and 0 edges, has valid starterEdges for Labs 2-8, and has tasks & hints', () => {
    for (const mod of CURRICULUM_MODULES) {
      const ch = mod.challenge;
      const nodeIds = new Set(ch.starterNodes.map((n) => n.id));
      expect(ch.starterNodes.length).toBeGreaterThan(0);

      if (ch.id === 'm1-c1') {
        expect(ch.starterNodes).toHaveLength(1);
        expect(ch.starterNodes[0].data.componentType).toBe('client');
        expect(ch.starterEdges).toHaveLength(0);
      } else {
        expect(ch.starterEdges.length).toBeGreaterThan(0);
      }

      for (const edge of ch.starterEdges) {
        expect(nodeIds.has(edge.source)).toBe(true);
        expect(nodeIds.has(edge.target)).toBe(true);
      }

      expect(ch.hints).toHaveLength(3);
      expect(ch.stepByStepGuide?.length).toBeGreaterThanOrEqual(3);
      expect(ch.tasks?.length).toBeGreaterThanOrEqual(3);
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
      expect(anyFailed, `${ch.id} starter graph unexpectedly passed all requiredScenarios`).toBe(
        true
      );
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

  it('proves continuous carry-forward solvability from Lab 1 -> Lab 8 using ONLY recommendedComponents, unlocked configs, and satisfying all LabTasks', () => {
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

    // Start from Lab 1's exact starter graph (1 client node, 0 edges)
    const lab1Starter = CURRICULUM_MODULES[0].challenge;
    let nodes: ArchNode[] = lab1Starter.starterNodes.map((n) => ({
      ...n,
      data: { ...n.data, config: { ...n.data.config } },
    }));
    let edges: ArchEdge[] = [...lab1Starter.starterEdges];

    const clientId = nodes[0].id;

    const applyModuleStep: Record<number, () => void> = {
      1: () => {
        // Lab 1: add dns, app-server (small), sql-db (small)
        nodes.push(
          makeNode('dns', 'dns'),
          makeNode('app', 'app-server', { tier: 'small' }),
          makeNode('db', 'sql-db', { tier: 'small' })
        );
        edges.push(
          makeEdge('e-c-dns', clientId, 'dns'),
          makeEdge('e-dns-app', 'dns', 'app'),
          makeEdge('e-app-db', 'app', 'db')
        );
      },
      2: () => {
        // Lab 2: add load-balancer between dns & app; scale app-server & upgrade sql-db
        nodes.push(makeNode('lb', 'load-balancer', { lbAlgorithm: 'least-conn' }));
        edges = edges.filter((e) => !(e.source === 'dns' && e.target === 'app'));
        edges.push(makeEdge('e-dns-lb', 'dns', 'lb'), makeEdge('e-lb-app', 'lb', 'app'));

        const app = nodes.find((n) => n.id === 'app')!;
        app.data.config = { instances: 2, tier: 'medium', autoScale: true };
        const db = nodes.find((n) => n.id === 'db')!;
        db.data.config = { tier: 'large' };
      },
      3: () => {
        // Lab 3: add cdn between dns & lb, and redis-cache (2x, cache-aside, stampedeProtection)
        nodes.push(
          makeNode('cdn', 'cdn', { cdnTtlSec: 3600 }),
          makeNode('cache', 'redis-cache', {
            instances: 2,
            cacheStrategy: 'cache-aside',
            stampedeProtection: true,
            cacheTtlSec: 300,
          })
        );
        edges = edges.filter((e) => !(e.source === 'dns' && e.target === 'lb'));
        edges.push(
          makeEdge('e-dns-cdn', 'dns', 'cdn'),
          makeEdge('e-cdn-lb', 'cdn', 'lb'),
          makeEdge('e-app-cache', 'app', 'cache')
        );
      },
      4: () => {
        // Lab 4: add rate-limiter between cdn & lb
        nodes.push(
          makeNode('rl', 'rate-limiter', {
            rateLimitAlgo: 'token-bucket',
            rateLimitRps: 2000,
          })
        );
        edges = edges.filter((e) => !(e.source === 'cdn' && e.target === 'lb'));
        edges.push(makeEdge('e-cdn-rl', 'cdn', 'rl'), makeEdge('e-rl-lb', 'rl', 'lb'));
      },
      5: () => {
        // Lab 5: enable sync replication on sql-db, add read-replica, tune rate-limiter & app-server for 11.2k viral RPS
        const db = nodes.find((n) => n.id === 'db')!;
        db.data.config = { ...db.data.config, replicationMode: 'sync' };
        const rl = nodes.find((n) => n.id === 'rl')!;
        rl.data.config = { ...rl.data.config, rateLimitRps: 15000 };
        const app = nodes.find((n) => n.id === 'app')!;
        app.data.config = { ...app.data.config, instances: 4 };

        nodes.push(makeNode('rep', 'read-replica', { instances: 2, replicationMode: 'sync' }));
        edges.push(makeEdge('e-app-rep', 'app', 'rep'));
      },
      6: () => {
        // Lab 6: add message-queue + worker-pool; scale app-server to 6 instances
        const app = nodes.find((n) => n.id === 'app')!;
        app.data.config = { ...app.data.config, instances: 6 };

        nodes.push(
          makeNode('q', 'message-queue', { dlqEnabled: true, idempotent: true }),
          makeNode('w', 'worker-pool', { instances: 3, autoScale: true, idempotent: true })
        );
        edges.push(
          makeEdge('e-app-q', 'app', 'q'),
          makeEdge('e-q-w', 'q', 'w'),
          makeEdge('e-w-db', 'w', 'db')
        );
      },
      7: () => {
        // Lab 7: replace sql-db with sharded-db (consistent-hash), add circuit-breaker -> microservice, and observability
        nodes = nodes.filter((n) => n.id !== 'db');
        nodes.push(
          makeNode('db', 'sharded-db', {
            shardCount: 4,
            shardKey: 'consistent-hash',
            replicationMode: 'sync',
          }),
          makeNode('cb', 'circuit-breaker', {
            circuitBreakerThreshold: 50,
            fallbackMode: 'cached-fallback',
          }),
          makeNode('ms', 'microservice', { instances: 2, autoScale: true }),
          makeNode('obs', 'observability')
        );
        edges.push(
          makeEdge('e-app-cb', 'app', 'cb'),
          makeEdge('e-cb-ms', 'cb', 'ms'),
          makeEdge('e-app-obs', 'app', 'obs')
        );
      },
      8: () => {
        // Lab 8: add multi-region (active-active), set dnsRouting to latency, replace sharded-db with quorum nosql-db
        const dns = nodes.find((n) => n.id === 'dns')!;
        dns.data.config = { ...dns.data.config, dnsRouting: 'latency' };

        nodes = nodes.filter((n) => n.id !== 'db');
        nodes.push(
          makeNode('mr', 'multi-region', { multiRegionMode: 'active-active' }),
          makeNode('db', 'nosql-db', { instances: 3, nosqlConsistency: 'quorum' })
        );
        edges = edges.filter((e) => !(e.source === 'cdn' && e.target === 'rl'));
        edges.push(makeEdge('e-cdn-mr', 'cdn', 'mr'), makeEdge('e-mr-rl', 'mr', 'rl'));
      },
    };

    for (const mod of CURRICULUM_MODULES) {
      const ch = mod.challenge;

      // (a) Before adding Module N's tools, the previous carry-forward graph must fail >= 1 requiredScenario of Lab N
      const preStepFails = ch.requiredScenarios.some(
        (s) => !runSimulation(nodes, edges, ch.profile, s).slaPassed
      );
      expect(
        preStepFails,
        `Expected Lab ${ch.moduleId - 1} carry-forward graph to fail at least 1 scenario of ${ch.id}`
      ).toBe(true);

      // (b) Incrementally apply Module N's tools on top of Lab N-1's exact graph
      applyModuleStep[ch.moduleId]();

      // (c) Validate all nodes & configFields are allowed in Module N
      const allowedTypes = new Set(ch.recommendedComponents);
      for (const n of nodes) {
        const def = COMPONENT_CATALOG[n.data.componentType];
        expect(
          allowedTypes.has(n.data.componentType),
          `${ch.id}: ${n.data.componentType} not in recommendedComponents`
        ).toBe(true);
        expect(def.unlockModule).toBeLessThanOrEqual(ch.moduleId);

        for (const key of Object.keys(n.data.config ?? {})) {
          const field = def.configFields.find((f) => f.key === key);
          expect(field, `${ch.id}: missing configField ${key} on ${n.data.componentType}`).toBeDefined();
          expect(field!.unlockModule ?? 1).toBeLessThanOrEqual(ch.moduleId);
        }
      }

      // (d) 100% of Lab N's requiredScenarios pass
      for (const scenarioId of ch.requiredScenarios) {
        const result = runSimulation(nodes, edges, ch.profile, scenarioId);
        expect(
          result.slaPassed,
          `${ch.id} failed ${scenarioId}: ${JSON.stringify(result.slaChecks)}`
        ).toBe(true);
      }

      // (e) 100% of Lab N's LabTasks pass
      for (const task of ch.tasks ?? []) {
        expect(
          evaluateLabTask(task, nodes, edges, true),
          `${ch.id} failed LabTask "${task.id}: ${task.label}"`
        ).toBe(true);
      }
    }
  });
});
