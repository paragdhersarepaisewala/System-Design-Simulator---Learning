import { CURRICULUM_MODULES } from '../data/curriculum';
import type { AppView } from '../types/system';

export interface RouteState {
  activeView: AppView;
  activeModuleId?: number;
  activeLessonId: string;
  activeChallengeId: string | null;
}

export function stateToPath(params: {
  activeView: AppView;
  activeLessonId: string;
  activeChallengeId: string | null;
}): string {
  switch (params.activeView) {
    case 'academy':
      return params.activeLessonId ? `/lesson/${params.activeLessonId}` : '/academy';
    case 'challenge':
      return `/lab/${params.activeChallengeId || 'm1-c1'}`;
    case 'self-project':
      return '/my-system';
    case 'sandbox':
      return '/playground';
    case 'compendium':
      return '/blueprints';
    case 'estimator':
      return '/estimator';
    default:
      return '/academy';
  }
}

export function parsePath(rawPath: string): RouteState | null {
  let clean = rawPath.trim();
  if (clean.startsWith('#')) {
    clean = clean.slice(1);
  }
  clean = clean.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '') {
    return null;
  }

  if (clean === '/academy') {
    return {
      activeView: 'academy',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean === '/my-system') {
    return {
      activeView: 'self-project',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean === '/playground' || clean === '/sandbox') {
    return {
      activeView: 'sandbox',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean === '/blueprints' || clean === '/compendium') {
    return {
      activeView: 'compendium',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean === '/estimator' || clean === '/napkin-math') {
    return {
      activeView: 'estimator',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean.startsWith('/lesson/')) {
    const lessonId = clean.slice('/lesson/'.length);
    for (const mod of CURRICULUM_MODULES) {
      const lesson = mod.lessons.find((l) => l.id === lessonId);
      if (lesson) {
        return {
          activeView: 'academy',
          activeModuleId: mod.id,
          activeLessonId: lesson.id,
          activeChallengeId: null,
        };
      }
    }
    return {
      activeView: 'academy',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  if (clean.startsWith('/lab/')) {
    const challengeId = clean.slice('/lab/'.length);
    for (const mod of CURRICULUM_MODULES) {
      if (mod.challenge.id === challengeId) {
        return {
          activeView: 'challenge',
          activeModuleId: mod.id,
          activeLessonId: '',
          activeChallengeId: mod.challenge.id,
        };
      }
    }
    return {
      activeView: 'academy',
      activeLessonId: '',
      activeChallengeId: null,
    };
  }

  return null;
}

export function getPageTitle(params: {
  activeView: AppView;
  activeLessonId: string;
  activeChallengeId: string | null;
}): string {
  const base = 'SysForge';
  if (params.activeView === 'academy' && params.activeLessonId) {
    for (const mod of CURRICULUM_MODULES) {
      const lesson = mod.lessons.find((l) => l.id === params.activeLessonId);
      if (lesson) return `${lesson.title} · ${base}`;
    }
  }
  if (params.activeView === 'challenge' && params.activeChallengeId) {
    for (const mod of CURRICULUM_MODULES) {
      if (mod.challenge.id === params.activeChallengeId) {
        return `${mod.challenge.title} · ${base}`;
      }
    }
  }
  switch (params.activeView) {
    case 'academy':
      return `Academy · ${base}`;
    case 'self-project':
      return `My System · ${base}`;
    case 'sandbox':
      return `Playground · ${base}`;
    case 'compendium':
      return `Blueprints & Tools · ${base}`;
    case 'estimator':
      return `Napkin Math · ${base}`;
    default:
      return `${base} — Interactive System Design Academy`;
  }
}
