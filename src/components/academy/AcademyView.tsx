import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  FlaskConical,
  Play,
  Target,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import { getComponentDef } from '../../data/components';
import { useAppStore } from '../../store/useAppStore';
import { LessonReader } from './LessonReader';

interface AcademyViewProps {
  onOpenGlossary?: () => void;
}

export const AcademyView: React.FC<AcademyViewProps> = ({ onOpenGlossary }) => {
  const activeModuleId = useAppStore((s) => s.activeModuleId);
  const activeLessonId = useAppStore((s) => s.activeLessonId);
  const completedLessonIds = useAppStore((s) => s.completedLessonIds);
  const completedChallengeIds = useAppStore((s) => s.completedChallengeIds);
  const openLesson = useAppStore((s) => s.openLesson);
  const launchChallenge = useAppStore((s) => s.launchChallenge);
  const setActiveView = useAppStore((s) => s.setActiveView);

  // If a lesson is active, render the LessonReader
  if (activeLessonId) {
    for (const mod of CURRICULUM_MODULES) {
      const found = mod.lessons.find((l) => l.id === activeLessonId);
      if (found) {
        return (
          <LessonReader
            module={mod}
            lesson={found}
            onBack={() => openLesson(mod.id, '')}
            onOpenGlossary={onOpenGlossary}
          />
        );
      }
    }
  }

  const totalLessons = CURRICULUM_MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
  const totalChallenges = CURRICULUM_MODULES.length;
  const completedLessonsCount = completedLessonIds.length;
  const completedChallengesCount = completedChallengeIds.length;
  const progressPct =
    totalLessons + totalChallenges > 0
      ? Math.round(
          ((completedLessonsCount + completedChallengesCount) /
            (totalLessons + totalChallenges)) *
            100
        )
      : 0;

  return (
    <div className="scroll-page">
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Header & Progress */}
        <section
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ flex: '1 1 420px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="pill pill-cyan">Beginner-Friendly Path</span>
              <span className="pill">8 Hands-On Modules</span>
            </div>
            <h1 style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em' }}>
              Learn System Design From Scratch
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 6, maxWidth: 660, lineHeight: 1.55 }}>
              Start with 1 user and 1 server, then watch what breaks as traffic grows. Plain-English
              lessons, real-world analogies, and interactive simulations—no prior architecture
              experience needed.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              {CURRICULUM_MODULES[0]?.lessons[0] && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    openLesson(CURRICULUM_MODULES[0].id, CURRICULUM_MODULES[0].lessons[0].id)
                  }
                >
                  <Play size={14} />
                  <span>Start Lesson 1</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setActiveView('sandbox')}
              >
                <FlaskConical size={14} />
                <span>Open Playground</span>
              </button>
            </div>
          </div>

          <div
            className="card-elevated"
            style={{ minWidth: 260, display: 'flex', flexDirection: 'column', gap: 8, padding: 14 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ color: 'var(--text-muted)' }}>Curriculum Mastery</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                {progressPct}%
              </span>
            </div>
            <div className="arch-meter-track" style={{ height: 6 }}>
              <div
                className="arch-meter-fill"
                style={{ width: `${progressPct}%`, background: 'var(--accent-cyan)' }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11.5,
                color: 'var(--text-muted)',
              }}
            >
              <span>
                Lessons: {completedLessonsCount}/{totalLessons}
              </span>
              <span>
                Labs: {completedChallengesCount}/{totalChallenges}
              </span>
            </div>
          </div>
        </section>

        {/* 8-Module Progression Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {CURRICULUM_MODULES.map((mod) => {
            const challengeDone = completedChallengeIds.includes(mod.challenge.id);
            const lessonsDone = mod.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;
            const isSelected = mod.id === activeModuleId;

            return (
              <section
                key={mod.id}
                className="card"
                style={{
                  borderColor: challengeDone
                    ? 'rgba(16, 185, 129, 0.4)'
                    : isSelected
                      ? 'var(--border-strong)'
                      : 'var(--border-default)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {/* Module Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span className="pill pill-cyan mono">
                        MOD {String(mod.id).padStart(2, '0')}
                      </span>
                      <span className="pill">
                        {lessonsDone}/{mod.lessons.length} Lessons
                      </span>
                      {challengeDone && (
                        <span className="pill pill-emerald">
                          <Award size={12} />
                          Lab Passed
                        </span>
                      )}
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{mod.title}</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
                      {mod.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={challengeDone ? 'btn btn-secondary' : 'btn btn-primary'}
                    onClick={() => launchChallenge(mod.challenge.id)}
                  >
                    <FlaskConical size={15} />
                    <span>{challengeDone ? 'Replay Graph Lab' : 'Launch Graph Lab'}</span>
                    <span className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                      +{mod.challenge.xpReward} XP
                    </span>
                  </button>
                </div>

                {/* Outcomes */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '10px 12px',
                    background: 'var(--bg-panel)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      fontWeight: 600,
                      marginRight: 4,
                    }}
                  >
                    <Target size={13} style={{ color: 'var(--accent-cyan)' }} />
                    Outcomes:
                  </div>
                  {mod.outcomes.map((outcome, oIdx) => (
                    <span key={oIdx} className="pill" style={{ fontWeight: 500 }}>
                      {outcome}
                    </span>
                  ))}
                </div>

                {/* Lessons + Challenge Split */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                    gap: 12,
                  }}
                >
                  {/* Lessons List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {mod.lessons.map((lesson) => {
                      const done = completedLessonIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => openLesson(mod.id, lesson.id)}
                          style={{
                            textAlign: 'left',
                            padding: '11px 13px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-elevated)',
                            border: `1px solid ${
                              done ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-default)'
                            }`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            transition: 'border-color 140ms ease, background-color 140ms ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            {done ? (
                              <CheckCircle2
                                size={16}
                                style={{ color: 'var(--accent-emerald)', flexShrink: 0 }}
                              />
                            ) : (
                              <Circle
                                size={16}
                                style={{ color: 'var(--text-dim)', flexShrink: 0 }}
                              />
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div
                                className="truncate"
                                style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}
                              >
                                {lesson.title}
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  fontSize: 11.5,
                                  color: 'var(--text-muted)',
                                  marginTop: 2,
                                }}
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Clock size={11} />
                                  {lesson.durationMinutes}m
                                </span>
                                <span className="truncate">
                                  {lesson.toolsCovered
                                    .slice(0, 3)
                                    .map((t) => getComponentDef(t).shortName)
                                    .join(', ')}
                                </span>
                              </div>
                            </div>
                          </div>

                          <BookOpen size={14} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                        </button>
                      );
                    })}
                  </div>

                  {/* Challenge Summary Card */}
                  <div
                    className="card-elevated"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: 14,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <span className="pill pill-violet">Hands-On Graph Lab</span>
                        <span className="pill" style={{ textTransform: 'capitalize' }}>
                          {mod.challenge.difficulty}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{mod.challenge.title}</div>
                      <p
                        style={{
                          color: 'var(--text-muted)',
                          fontSize: 12.5,
                          marginTop: 5,
                          lineHeight: 1.5,
                        }}
                      >
                        {mod.challenge.brief}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        paddingTop: 8,
                        borderTop: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {mod.challenge.profile.baseRps.toLocaleString()} RPS ·{' '}
                        {mod.challenge.requiredScenarios.length} scenarios
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => launchChallenge(mod.challenge.id)}
                      >
                        <Play size={12} />
                        Open Lab
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
