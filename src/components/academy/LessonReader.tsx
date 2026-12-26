import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  MinusCircle,
  Scale,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { getComponentDef } from '../../data/components';
import { useAppStore } from '../../store/useAppStore';
import type { CurriculumModule, Lesson } from '../../types/system';

interface LessonReaderProps {
  module: CurriculumModule;
  lesson: Lesson;
  onBack: () => void;
  onOpenGlossary?: () => void;
}

export const LessonReader: React.FC<LessonReaderProps> = ({
  module,
  lesson,
  onBack,
  onOpenGlossary,
}) => {
  const completedLessonIds = useAppStore((s) => s.completedLessonIds);
  const quizAnswers = useAppStore((s) => s.quizAnswers);
  const answerQuiz = useAppStore((s) => s.answerQuiz);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const launchChallenge = useAppStore((s) => s.launchChallenge);
  const openLesson = useAppStore((s) => s.openLesson);
  const [inspectedOptions, setInspectedOptions] = useState<Record<string, string>>({});

  const isCompleted = completedLessonIds.includes(lesson.id);
  const lessonIndex = module.lessons.findIndex((l) => l.id === lesson.id);
  const nextLesson =
    lessonIndex >= 0 && lessonIndex < module.lessons.length - 1
      ? module.lessons[lessonIndex + 1]
      : null;

  return (
    <div className="scroll-page">
      <div
        className="page-container"
        style={{ maxWidth: 920, display: 'flex', flexDirection: 'column', gap: 22 }}
      >
        {/* Top Breadcrumb */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={14} />
            Back to Roadmap
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (onOpenGlossary) {
                  onOpenGlossary();
                } else {
                  window.dispatchEvent(new CustomEvent('sysforge:open-glossary'));
                }
              }}
              style={{ color: 'var(--accent-cyan)', fontSize: 12 }}
            >
              <BookOpen size={13} />
              Need a term explained? Open Glossary
            </button>
            <span className="pill pill-cyan">Module {module.id}</span>
            <span className="pill">
              <Clock size={12} />
              {lesson.durationMinutes} min
            </span>
            {isCompleted && (
              <span className="pill pill-emerald">
                <CheckCircle2 size={12} />
                Completed
              </span>
            )}
          </div>
        </div>

        {/* Lesson Header */}
        <header className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
            {module.title}
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {lesson.title}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, lineHeight: 1.6 }}>
            {lesson.summary}
          </p>

          {lesson.toolsCovered.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', alignSelf: 'center' }}>
                Components covered:
              </span>
              {lesson.toolsCovered.map((tool) => {
                const def = getComponentDef(tool);
                return (
                  <span key={tool} className="pill pill-violet">
                    {def.shortName}
                  </span>
                );
              })}
            </div>
          )}
        </header>

        {/* Sections */}
        {lesson.sections.map((section, idx) => (
          <section
            key={idx}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <h2 style={{ fontSize: 17, fontWeight: 600 }}>{section.heading}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.65 }}>
              {section.body}
            </p>

            {section.bullets && section.bullets.length > 0 && (
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  color: 'var(--text-secondary)',
                  fontSize: 13.5,
                  lineHeight: 1.55,
                }}
              >
                {section.bullets.map((b, bIdx) => (
                  <li key={bIdx}>{b}</li>
                ))}
              </ul>
            )}

            {section.comparisonTable && (
              <div
                style={{
                  overflowX: 'auto',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  marginTop: 4,
                }}
              >
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 13,
                    textAlign: 'left',
                  }}
                >
                  <thead>
                    <tr style={{ background: 'var(--bg-panel)' }}>
                      {section.comparisonTable.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          style={{
                            padding: '10px 12px',
                            borderBottom: '1px solid var(--border-default)',
                            color: 'var(--text-primary)',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.comparisonTable.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        style={{
                          borderBottom:
                            rIdx < section.comparisonTable!.rows.length - 1
                              ? '1px solid var(--border-subtle)'
                              : 'none',
                        }}
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            style={{
                              padding: '9px 12px',
                              color: cIdx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                              fontWeight: cIdx === 0 ? 600 : 400,
                              verticalAlign: 'top',
                            }}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {section.analogy && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-violet-soft)',
                  border: '1px solid rgba(167, 139, 250, 0.35)',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ marginTop: 2, flexShrink: 0 }}>
                  <Sparkles size={16} style={{ color: 'var(--accent-violet)' }} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3, color: 'var(--text-primary)' }}>
                    Real-World Analogy: {section.analogy.title}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {section.analogy.text}
                  </div>
                </div>
              </div>
            )}

            {section.tradeoffCard && (
              <div
                className="card-elevated"
                style={{
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  borderColor: 'var(--border-default)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  <Scale size={15} style={{ color: 'var(--accent-cyan)' }} />
                  <span>The Engineering Trade-Off</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--accent-emerald-soft)',
                      border: '1px solid rgba(16, 185, 129, 0.28)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: 'var(--accent-emerald)',
                        marginBottom: 6,
                      }}
                    >
                      <CheckCircle2 size={13} />
                      WHAT YOU GAIN
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {section.tradeoffCard.gain.map((item, gIdx) => (
                        <li key={gIdx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--accent-amber-soft)',
                      border: '1px solid rgba(245, 158, 11, 0.28)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: 'var(--accent-amber)',
                        marginBottom: 6,
                      }}
                    >
                      <MinusCircle size={13} />
                      WHAT YOU SACRIFICE
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {section.tradeoffCard.sacrifice.map((item, sIdx) => (
                        <li key={sIdx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                    gap: 10,
                    fontSize: 12.5,
                  }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--accent-emerald)' }}>Best When: </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{section.tradeoffCard.bestWhen}</span>
                  </div>
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: '#fca5a5' }}>Avoid When: </span>
                    <span style={{ color: 'var(--text-secondary)' }}>{section.tradeoffCard.avoidWhen}</span>
                  </div>
                </div>
              </div>
            )}

            {section.callout && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background:
                    section.callout.type === 'warning'
                      ? 'var(--accent-amber-soft)'
                      : section.callout.type === 'example'
                        ? 'var(--accent-violet-soft)'
                        : 'var(--accent-cyan-soft)',
                  border: `1px solid ${
                    section.callout.type === 'warning'
                      ? 'rgba(245, 158, 11, 0.35)'
                      : section.callout.type === 'example'
                        ? 'rgba(167, 139, 250, 0.35)'
                        : 'rgba(56, 189, 248, 0.35)'
                  }`,
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ marginTop: 2, flexShrink: 0 }}>
                  {section.callout.type === 'warning' ? (
                    <AlertTriangle size={16} style={{ color: 'var(--accent-amber)' }} />
                  ) : section.callout.type === 'example' ? (
                    <Terminal size={16} style={{ color: 'var(--accent-violet)' }} />
                  ) : (
                    <Lightbulb size={16} style={{ color: 'var(--accent-cyan)' }} />
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>
                    {section.callout.title}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {section.callout.text}
                  </div>
                </div>
              </div>
            )}
          </section>
        ))}

        {/* Interactive Decision Check Quizzes */}
        {lesson.quizzes.length > 0 && (
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={17} style={{ color: 'var(--accent-cyan)' }} />
                <h2 style={{ fontSize: 16, fontWeight: 600 }}>Decision Check</h2>
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Think carefully — every option sounds plausible. After answering, click any option to see why it succeeds or fails.
              </span>
            </div>

            {lesson.quizzes.map((quiz) => {
              const selectedOptionId = quizAnswers[quiz.id];
              const inspectedId = inspectedOptions[quiz.id] ?? selectedOptionId;
              const displayedOption = quiz.options.find((o) => o.id === inspectedId);

              return (
                <div
                  key={quiz.id}
                  className="card-elevated"
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{quiz.question}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{quiz.context}</div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 4 }}>
                    {quiz.options.map((opt) => {
                      const isChosen = selectedOptionId === opt.id;
                      const showResult = Boolean(selectedOptionId);

                      let borderColor = 'var(--border-default)';
                      let bg = 'var(--bg-surface)';
                      if (isChosen) {
                        borderColor = opt.isCorrect
                          ? 'var(--accent-emerald)'
                          : 'var(--accent-crimson)';
                        bg = opt.isCorrect
                          ? 'var(--accent-emerald-soft)'
                          : 'var(--accent-crimson-soft)';
                      } else if (showResult && opt.isCorrect) {
                        borderColor = 'rgba(16, 185, 129, 0.45)';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (!selectedOptionId) {
                              answerQuiz(quiz.id, opt.id, opt.isCorrect);
                            }
                            setInspectedOptions((prev) => ({ ...prev, [quiz.id]: opt.id }));
                          }}
                          style={{
                            textAlign: 'left',
                            padding: '10px 12px',
                            borderRadius: 'var(--radius-sm)',
                            border: `1px solid ${borderColor}`,
                            background: bg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            fontSize: 13,
                            color: 'var(--text-primary)',
                            transition: 'border-color 140ms ease, background-color 140ms ease',
                          }}
                        >
                          <span>{opt.label}</span>
                          {isChosen &&
                            (opt.isCorrect ? (
                              <CheckCircle2
                                size={16}
                                style={{ color: 'var(--accent-emerald)', flexShrink: 0 }}
                              />
                            ) : (
                              <XCircle
                                size={16}
                                style={{ color: 'var(--accent-crimson)', flexShrink: 0 }}
                              />
                            ))}
                        </button>
                      );
                    })}
                  </div>

                  {displayedOption && (
                    <div
                      style={{
                        marginTop: 4,
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: displayedOption.isCorrect
                          ? 'var(--accent-emerald-soft)'
                          : 'var(--accent-amber-soft)',
                        border: `1px solid ${
                          displayedOption.isCorrect
                            ? 'rgba(16, 185, 129, 0.35)'
                            : 'rgba(245, 158, 11, 0.35)'
                        }`,
                        fontSize: 12.5,
                        color: 'var(--text-primary)',
                        lineHeight: 1.5,
                      }}
                    >
                      <strong style={{ marginRight: 6 }}>
                        {displayedOption.isCorrect ? 'Good call:' : 'Why this falls short:'}
                      </strong>
                      {displayedOption.consequence}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* Footer Actions */}
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={isCompleted ? 'btn btn-secondary' : 'btn btn-emerald'}
              onClick={() => completeLesson(lesson.id)}
              disabled={isCompleted}
            >
              <CheckCircle2 size={15} />
              {isCompleted ? 'Lesson Completed' : 'Mark Lesson Complete (+50 XP)'}
            </button>

            {nextLesson && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openLesson(module.id, nextLesson.id)}
              >
                Next: {nextLesson.title}
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => launchChallenge(module.challenge.id)}
          >
            <FlaskConical size={15} />
            Launch Hands-On Graph Lab
          </button>
        </div>
      </div>
    </div>
  );
};
