import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  SubjectBadge,
} from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { MathSubject, MethodPlaybook } from '@/types';

export function MethodPlaybooks(): React.ReactElement {
  const methods = useMathStore((s) => s.methods);
  const bookmarksMap = useMathStore((s) => s.bookmarksMap);
  const focusedItemId = useMathStore((s) => s.focusedItemId);
  const setFocusedItemId = useMathStore((s) => s.setFocusedItemId);
  const toggleBookmark = useMathStore((s) => s.toggleBookmark);
  const recordMethodStudied = useMathStore((s) => s.recordMethodStudied);

  const [subject, setSubject] = useState<MathSubject | 'all'>('all');
  const [exclusiveOnly, setExclusiveOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({});
  const [studiedIds, setStudiedIds] = useState<Record<string, boolean>>({});
  const [fadedMode, setFadedMode] = useState<Record<string, boolean>>({});
  const [checkpointPick, setCheckpointPick] = useState<Record<string, number>>({});

  useEffect(() => {
    if (focusedItemId && methods.some((m) => m.id === focusedItemId)) {
      setExpandedId(focusedItemId);
      setFocusedItemId(null);
    }
  }, [focusedItemId, methods, setFocusedItemId]);

  const filtered = useMemo<MethodPlaybook[]>(() => {
    const q = query.trim().toLowerCase();
    return methods.filter((m) => {
      if (subject !== 'all' && m.subject !== subject) return false;
      if (exclusiveOnly && !m.math1Exclusive) return false;
      if (bookmarkedOnly && !bookmarksMap[m.id]) return false;
      if (q) {
        const hay = `${m.title} ${m.chapter} ${m.tags.join(' ')} ${m.triggerSignals.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [methods, subject, exclusiveOnly, bookmarkedOnly, query, bookmarksMap]);

  const handleToggleExpand = (id: string): void => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleRevealNextStep = (m: MethodPlaybook): void => {
    setRevealedSteps((prev) => ({
      ...prev,
      [m.id]: Math.min(m.steps.length, (prev[m.id] ?? 1) + 1),
    }));
  };

  const handleRevealAll = (m: MethodPlaybook): void => {
    setRevealedSteps((prev) => ({ ...prev, [m.id]: m.steps.length }));
  };

  const handleMarkStudied = async (id: string): Promise<void> => {
    await recordMethodStudied(id);
    setStudiedIds((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Filter Bar */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['all', '全部'],
              ['calculus', '高数'],
              ['linear', '线代'],
              ['probability', '概率'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSubject(val)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={
                  subject === val
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary-border)',
                        color: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setExclusiveOnly((v) => !v)}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                exclusiveOnly
                  ? {
                      backgroundColor: 'var(--badge-math1-bg)',
                      borderColor: 'var(--badge-math1-border)',
                      color: 'var(--badge-math1-fg)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              数一专属
            </button>

            <button
              type="button"
              onClick={() => setBookmarkedOnly((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                bookmarkedOnly
                  ? {
                      backgroundColor: 'var(--accent-amber-soft)',
                      borderColor: 'var(--accent-amber-border)',
                      color: 'var(--accent-amber)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Bookmark className="h-3.5 w-3.5" />
              已收藏
            </button>
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜母题、章节或触发词…"
              className="w-full rounded-xl border border-edge bg-surface py-1.5 pl-9 pr-3 text-xs text-ink outline-none focus:border-accent"
            />
          </div>
        </div>
      </Card>

      <div className="text-xs text-ink-muted">
        共匹配 <strong className="font-mono-tech text-ink">{filtered.length}</strong> 套高频母题解题套路
      </div>

      {/* Playbook Cards */}
      <div className="space-y-3.5">
        {filtered.map((m) => {
          const isOpen = expandedId === m.id;
          const isBookmarked = Boolean(bookmarksMap[m.id]);
          const visibleStepCount = revealedSteps[m.id] ?? 1;
          const isStudied = Boolean(studiedIds[m.id]);

          return (
            <Card key={m.id} padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => handleToggleExpand(m.id)}
                className="flex w-full items-start justify-between gap-3 p-5 text-left transition-colors hover:bg-subtle/40"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SubjectBadge subject={m.subject} />
                    <Badge tone="neutral">{m.chapter}</Badge>
                    <FreqBadge tier={m.examFreq} />
                    {m.math1Exclusive && <ExclusiveBadge />}
                    {isStudied && <Badge tone="emerald">本轮已研读</Badge>}
                  </div>
                  <h3 className="font-editorial text-lg font-bold text-ink">
                    <RichMathText text={m.title} />
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {m.triggerSignals.slice(0, 3).map((sig, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-subtle px-2 py-0.5 text-[11px] text-ink-secondary"
                      >
                        <RichMathText text={sig} />
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      void toggleBookmark(m.id, 'method');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        void toggleBookmark(m.id, 'method');
                      }
                    }}
                    aria-label="收藏母题"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-edge-subtle bg-surface hover:border-edge-strong"
                  >
                    <Bookmark
                      className="h-4 w-4"
                      style={{
                        color: isBookmarked ? 'var(--accent-amber)' : 'var(--text-muted)',
                        fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                      }}
                    />
                  </span>
                  {isOpen ? (
                    <ChevronUp className="h-5 w-5 text-ink-muted" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-ink-muted" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="space-y-5 border-t border-edge-subtle bg-elevated/60 p-5 animate-fade-up">
                  {/* Trigger Signals */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--accent-vermilion)' }} />
                      考题触发信号
                    </div>
                    <ul className="space-y-1 text-xs leading-relaxed text-ink-secondary">
                      {m.triggerSignals.map((sig, idx) => (
                        <li key={idx}>• <RichMathText text={sig} /></li>
                      ))}
                    </ul>
                  </div>

                  {/* Progressive Step-by-Step Blueprint + Sweller/Renkl Faded Checkpoint */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        分步解题蓝图（已展开 {Math.min(visibleStepCount, m.steps.length)} / {m.steps.length}）
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {m.fadedCheckpoint && (
                          <button
                            type="button"
                            onClick={() =>
                              setFadedMode((prev) => ({ ...prev, [m.id]: !(prev[m.id] ?? true) }))
                            }
                            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
                            style={
                              (fadedMode[m.id] ?? true)
                                ? {
                                    backgroundColor: 'var(--accent-vermilion-soft)',
                                    borderColor: 'var(--accent-vermilion-border)',
                                    color: 'var(--accent-vermilion)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-subtle)',
                                    borderColor: 'var(--border-subtle)',
                                    color: 'var(--text-secondary)',
                                  }
                            }
                          >
                            {(fadedMode[m.id] ?? true) ? '半填空实战中 · 切完整步骤' : '切换半填空实战'}
                          </button>
                        )}
                        {visibleStepCount < m.steps.length && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRevealNextStep(m)}
                              className="rounded-lg border border-edge bg-surface px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent"
                            >
                              下一步
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRevealAll(m)}
                              className="text-[11px] font-medium text-ink-muted hover:text-ink"
                            >
                              展开全部
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      {m.steps.slice(0, visibleStepCount).map((st, idx) => {
                        const cp = m.fadedCheckpoint;
                        const isFadedHere =
                          Boolean(cp) &&
                          (fadedMode[m.id] ?? true) &&
                          cp!.stepIndex === idx;
                        const pickedIdx = checkpointPick[m.id];
                        const answeredCp = pickedIdx !== undefined;

                        return (
                          <div
                            key={idx}
                            className="rounded-xl border border-edge-subtle bg-surface p-3.5 animate-hint-reveal"
                          >
                            <div className="text-xs font-bold text-ink">
                              第 {idx + 1} 步 · {st.stepTitle}
                            </div>

                            {isFadedHere && cp && !answeredCp ? (
                              <div className="mt-2 space-y-2.5 rounded-xl border p-3"
                                style={{
                                  backgroundColor: 'var(--accent-vermilion-soft)',
                                  borderColor: 'var(--accent-vermilion-border)',
                                }}
                              >
                                <div className="text-xs font-semibold text-ink">
                                  关键决策填空：<RichMathText text={cp.prompt} />
                                </div>
                                <div className="space-y-1.5">
                                  {cp.options.map((opt, optIdx) => (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() =>
                                        setCheckpointPick((prev) => ({ ...prev, [m.id]: optIdx }))
                                      }
                                      className="flex w-full items-start gap-2 rounded-lg border border-edge bg-surface px-3 py-2 text-left text-xs text-ink transition-colors hover:border-accent"
                                    >
                                      <span className="font-mono-tech font-bold text-accent">
                                        {String.fromCharCode(65 + optIdx)}.
                                      </span>
                                      <span className="flex-1"><RichMathText text={opt} /></span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                                  <RichMathText text={st.explanation} />
                                </p>
                                {st.latex && (
                                  <div className="mt-2 ky-formula-box py-2.5">
                                    <MathTex tex={st.latex} display />
                                  </div>
                                )}
                                {isFadedHere && cp && answeredCp && (
                                  <div
                                    className="mt-2.5 rounded-xl border p-3 text-xs leading-relaxed animate-fade-up"
                                    style={
                                      pickedIdx === cp.correctIndex
                                        ? {
                                            backgroundColor: 'var(--accent-emerald-soft)',
                                            borderColor: 'var(--accent-emerald-border)',
                                          }
                                        : {
                                            backgroundColor: 'var(--accent-crimson-soft)',
                                            borderColor: 'var(--accent-crimson-border)',
                                          }
                                    }
                                  >
                                    <div className="mb-1 flex items-center justify-between gap-2 font-bold text-ink">
                                      <span>
                                        {pickedIdx === cp.correctIndex
                                          ? '决策精准！已揭示本步解析'
                                          : `选偏了（正确为 ${String.fromCharCode(65 + cp.correctIndex)}）`}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCheckpointPick((prev) => {
                                            const next = { ...prev };
                                            delete next[m.id];
                                            return next;
                                          })
                                        }
                                        className="text-[11px] font-medium text-accent hover:underline"
                                      >
                                        重选
                                      </button>
                                    </div>
                                    <p className="text-ink-secondary">
                                      <RichMathText text={cp.explanation} />
                                    </p>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Classic Worked Example */}
                  <div className="space-y-2.5 rounded-2xl border border-edge-subtle bg-subtle/60 p-4">
                    <div className="text-xs font-bold text-ink">经典母题示范</div>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      <RichMathText text={m.classicExample.prompt} />
                    </p>
                    <div className="space-y-2">
                      {m.classicExample.steps.map((ws, idx) => (
                        <div key={idx} className="rounded-xl bg-surface p-3 text-xs">
                          <div className="font-semibold text-ink">{ws.label}</div>
                          <p className="mt-1 text-ink-secondary">
                            <RichMathText text={ws.content} />
                          </p>
                          {ws.latex && (
                            <div className="mt-1.5 overflow-x-auto">
                              <MathTex tex={ws.latex} display />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="ky-formula-box bg-surface py-2.5">
                      <span className="mb-1 block text-[11px] font-semibold text-ink-muted">最终答案</span>
                      <MathTex tex={m.classicExample.answerLatex} display />
                    </div>
                  </div>

                  {/* Pitfalls */}
                  {m.pitfalls.length > 0 && (
                    <div
                      className="rounded-xl border px-4 py-3 text-xs"
                      style={{
                        backgroundColor: 'var(--accent-vermilion-soft)',
                        borderColor: 'var(--accent-vermilion-border)',
                      }}
                    >
                      <div className="mb-1 flex items-center gap-1.5 font-semibold" style={{ color: 'var(--accent-vermilion)' }}>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        考场易错点
                      </div>
                      <ul className="space-y-1 text-ink-secondary">
                        {m.pitfalls.map((pf, idx) => (
                          <li key={idx}>• <RichMathText text={pf} /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Footer action */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleMarkStudied(m.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--accent-emerald)' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isStudied ? '已记录今日研读' : '标记已研读掌握'}
                    </button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <Card className="py-12 text-center text-sm text-ink-muted">
            没有匹配的母题套路，试试切换科目或清空搜索词。
          </Card>
        )}
      </div>
    </div>
  );
}
