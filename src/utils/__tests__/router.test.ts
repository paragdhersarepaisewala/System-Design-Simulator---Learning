import { describe, expect, it } from 'vitest';
import { getPageTitle, parsePath, stateToPath } from '../router';

describe('SysForge URL Router', () => {
  it('serializes and parses all top-level views cleanly', () => {
    const views = [
      { activeView: 'academy' as const, activeLessonId: '', activeChallengeId: null, path: '/academy' },
      { activeView: 'self-project' as const, activeLessonId: '', activeChallengeId: null, path: '/my-system' },
      { activeView: 'sandbox' as const, activeLessonId: '', activeChallengeId: null, path: '/playground' },
      { activeView: 'compendium' as const, activeLessonId: '', activeChallengeId: null, path: '/blueprints' },
      { activeView: 'estimator' as const, activeLessonId: '', activeChallengeId: null, path: '/estimator' },
    ];

    for (const v of views) {
      const url = stateToPath(v);
      expect(url).toBe(v.path);
      const parsed = parsePath(url);
      expect(parsed?.activeView).toBe(v.activeView);
    }
  });

  it('serializes and parses specific lessons and labs', () => {
    const lessonPath = stateToPath({
      activeView: 'academy',
      activeLessonId: 'm2-l1',
      activeChallengeId: null,
    });
    expect(lessonPath).toBe('/lesson/m2-l1');
    expect(parsePath(lessonPath)).toEqual({
      activeView: 'academy',
      activeModuleId: 2,
      activeLessonId: 'm2-l1',
      activeChallengeId: null,
    });

    const labPath = stateToPath({
      activeView: 'challenge',
      activeLessonId: '',
      activeChallengeId: 'm3-c1',
    });
    expect(labPath).toBe('/lab/m3-c1');
    expect(parsePath(labPath)).toEqual({
      activeView: 'challenge',
      activeModuleId: 3,
      activeLessonId: '',
      activeChallengeId: 'm3-c1',
    });
  });

  it('handles root, trailing slashes, and invalid IDs safely', () => {
    expect(parsePath('/')).toBeNull();
    expect(parsePath('/playground/')).toEqual({
      activeView: 'sandbox',
      activeLessonId: '',
      activeChallengeId: null,
    });
    expect(parsePath('/lesson/nonexistent')).toEqual({
      activeView: 'academy',
      activeLessonId: '',
      activeChallengeId: null,
    });
    expect(getPageTitle({ activeView: 'challenge', activeLessonId: '', activeChallengeId: 'm2-c1' })).toContain('Lab 2');
  });
});
