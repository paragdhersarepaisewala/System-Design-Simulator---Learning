import { describe, expect, it } from 'vitest';
import { CURRICULUM_MODULES } from '../../data/curriculum';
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
});
