import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  NotebookPen,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { RichMathText } from '@/components/math/MathTex';
import { Badge, Card, SubjectBadge } from '@/components/ui/primitives';
import { fsrsEngine } from '@/engine/fsrsEngine';
import { useMathStore } from '@/stores/useMathStore';
import {
  ERROR_CAUSE_META,
  type ErrorCause,
  type MathSubject,
  type MistakeRecord,
  type ReviewRating,
} from '@/types';

const CAUSE_KEYS: readonly ErrorCause[] = ['concept', 'strategy', 'calculation', 'misread'];

const RATING_BUTTONS: readonly { rating: ReviewRating; label: string; tone: string; bg: string }[] = [
  { rating: 1, label: '还没懂', tone: 'var(--accent-crimson)', bg: 'var(--accent-crimson-soft)' },
  { rating: 2, label: '磕绊做对', tone: 'var(--accent-amber)', bg: 'var(--accent-amber-soft)' },
  { rating: 3, label: '顺利拿下', tone: 'var(--accent-primary)', bg: 'var(--accent-primary-soft)' },
  { rating: 4, label: '彻底吃透', tone: 'var(--accent-emerald)', bg: 'var(--accent-emerald-soft)' },
];

/**
 * Math-Native FSRS Spaced-Repetition Center (`review` route):
 * strictly for Mistake Re-solving & Student-Bookmarked Weak Theorems (zero vocab-card spam!).
 */
export function MistakeReviewCenter(): React.ReactElement {
  const reviewTab = useMathStore((s) => s.reviewTab);
  const navigate = useMathStore((s) => s.navigate);
  const openLesson = useMathStore((s) => s.openLesson);
  const setRightPaneMode = useMathStore((s) => s.setRightPaneMode);
  const mistakesMap = useMathStore((s) => s.mistakesMap);
  const weakTheoremsMap = useMathStore((s) => s.weakTheoremsMap);
  const requestRetention = useMathStore((s) => s.settings.requestRetention);
  const reviewMistake = useMathStore((s) => s.reviewMistake);
  const deleteMistake = useMathStore((s) => s.deleteMistake);
  const reviewWeakTheorem = useMathStore((s) => s.reviewWeakTheorem);
  const markWeakTheoremMastered = useMathStore((s) => s.markWeakTheoremMastered);
  const logManualPaperMistake = useMathStore((s) => s.logManualPaperMistake);
  const getDueMistakes = useMathStore((s) => s.getDueMistakes);
  const getDueWeakTheorems = useMathStore((s) => s.getDueWeakTheorems);
  const showToast = useMathStore((s) => s.showToast);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showPaperForm, setShowPaperForm] = useState(false);
  const [paperSubject, setPaperSubject] = useState<MathSubject>('calculus');
  const [paperChapter, setPaperChapter] = useState('');
  const [paperStem, setPaperStem] = useState('');
  const [paperCause, setPaperCause] = useState<ErrorCause>('concept');
  const [paperNote, setPaperNote] = useState('');
  const [paperSolution, setPaperSolution] = useState('');
  const [showAllMistakes, setShowAllMistakes] = useState(false);

  const dueMistakes = useMemo(
    () => getDueMistakes(),
    [getDueMistakes, mistakesMap],
  );
  const allUnresolved = useMemo(
    () =>
      Object.values(mistakesMap)
        .filter((m) => !m.resolved)
        .sort((a, b) => a.fsrs.due - b.fsrs.due),
    [mistakesMap],
  );
  const displayedMistakes: MistakeRecord[] = showAllMistakes ? allUnresolved : dueMistakes;

  const dueWeakTheorems = useMemo(
    () => getDueWeakTheorems(),
    [getDueWeakTheorems, weakTheoremsMap],
  );
  const allWeakTheorems = useMemo(
    () =>
      Object.values(weakTheoremsMap)
        .filter((w) => !w.mastered)
        .sort((a, b) => a.fsrs.due - b.fsrs.due),
    [weakTheoremsMap],
  );

  // 4-Cause Root Distribution
  const causeStats = useMemo(() => {
    const counts: Record<ErrorCause, number> = {
      concept: 0,
      strategy: 0,
      calculation: 0,
      misread: 0,
    };
    let illusionCount = 0;
    for (const m of allUnresolved) {
      counts[m.errorCause] = (counts[m.errorCause] ?? 0) + 1;
      if (m.illusionFlag) illusionCount += 1;
    }
    const maxCount = Math.max(1, ...Object.values(counts));
    return { counts, maxCount, illusionCount, total: allUnresolved.length };
  }, [allUnresolved]);

  const handleSubmitPaper = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!paperStem.trim()) {
      showToast('请填写题目来源或题干摘要（如：660 第 42 题）', 'warning');
      return;
    }
    await logManualPaperMistake({
      subject: paperSubject,
      chapterTitle: paperChapter.trim() || '纸质习题集',
      stemSummary: paperStem.trim(),
      errorCause: paperCause,
      note: paperNote.trim(),
      customSolution: paperSolution.trim() || undefined,
    });
    setPaperChapter('');
    setPaperStem('');
    setPaperNote('');
    setPaperSolution('');
    setShowPaperForm(false);
    showToast('已录入 Dexie 错题本并纳入 FSRS 重做调度', 'success');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {/* Header & Tabs */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate('review', { reviewTab: 'mistakes' })}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
            style={
              reviewTab === 'mistakes'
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
            <RotateCcw className="h-3.5 w-3.5" />
            <span>待重做错题 ({dueMistakes.length} / {allUnresolved.length})</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('review', { reviewTab: 'theorems' })}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
            style={
              reviewTab === 'theorems'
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
            <BookmarkCheck className="h-3.5 w-3.5" />
            <span>薄弱定理复查 ({dueWeakTheorems.length} / {allWeakTheorems.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRightPaneMode('scratchpad')}
            className="inline-flex items-center gap-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-accent"
          >
            <NotebookPen className="h-3.5 w-3.5 text-accent" />
            打开草稿纸重算
          </button>
          <button
            type="button"
            onClick={() => setShowPaperForm((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            录入纸质错题
          </button>
        </div>
      </Card>

      {/* Manual Paper-Book Mistake Logger (Persisted in Dexie `mistakes`!) */}
      {showPaperForm && (
        <Card elevated className="animate-fade-up">
          <form onSubmit={(e) => void handleSubmitPaper(e)} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-base font-bold text-ink">
                录入纸质习题集错题（660 / 880 / 1000 题 / 历年真题）
              </h3>
              <Badge tone="sky">自动接入 FSRS 调度</Badge>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <select
                value={paperSubject}
                onChange={(e) => setPaperSubject(e.target.value as MathSubject)}
                className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              >
                <option value="calculus">高等数学</option>
                <option value="linear">线性代数</option>
                <option value="probability">概率统计</option>
              </select>
              <input
                type="text"
                value={paperChapter}
                onChange={(e) => setPaperChapter(e.target.value)}
                placeholder="章节（如：二重积分 / 特征值）"
                className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              />
              <select
                value={paperCause}
                onChange={(e) => setPaperCause(e.target.value as ErrorCause)}
                className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              >
                {CAUSE_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {ERROR_CAUSE_META[k].label}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={paperStem}
              onChange={(e) => setPaperStem(e.target.value)}
              placeholder="题目标题或题干摘要（支持 $...$ 公式，如：660 第 42 题：$\lim_{x\to 0}\frac{x-\sin x}{x^3}$）"
              className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent"
            />
            <textarea
              value={paperSolution}
              onChange={(e) => setPaperSolution(e.target.value)}
              rows={2}
              placeholder="你的正确解法或关键步骤备注（选填，重做时默认隐藏防剧透）"
              className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={paperNote}
                onChange={(e) => setPaperNote(e.target.value)}
                placeholder="一句话避坑提示（选填）"
                className="flex-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-accent"
              />
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-emerald)' }}
              >
                保存并加入复习
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Root-Cause Analytics Strip */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-ink">
            <AlertTriangle className="h-4 w-4 text-vermilion" />
            <span>未攻克错题 4 类错因分布</span>
          </div>
          {causeStats.illusionCount > 0 && (
            <Badge tone="crimson">含高自信误判 {causeStats.illusionCount} 题</Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CAUSE_KEYS.map((k) => {
            const count = causeStats.counts[k];
            const pct = causeStats.total > 0 ? Math.round((count / causeStats.maxCount) * 100) : 0;
            return (
              <div key={k} className="space-y-1.5 rounded-xl bg-subtle p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{ERROR_CAUSE_META[k].shortLabel}</span>
                  <span className="font-mono-tech font-bold text-accent">{count}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: k === 'concept' ? 'var(--accent-crimson)' : k === 'calculation' ? 'var(--accent-amber)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Tab 1: Mistakes Re-solving Queue */}
      {reviewTab === 'mistakes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">
              重做前默认隐藏提示与笔记；独立在右侧草稿纸演算后再自评 FSRS 等级
            </span>
            <button
              type="button"
              onClick={() => setShowAllMistakes((v) => !v)}
              className="font-semibold text-accent hover:underline"
            >
              {showAllMistakes ? `仅看今日到期 (${dueMistakes.length})` : `查看全部未攻克 (${allUnresolved.length})`}
            </button>
          </div>

          {displayedMistakes.length === 0 ? (
            <Card className="py-10 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-ink" />
              <div className="font-editorial text-lg font-bold text-ink">今日待重做错题已清空！</div>
              <p className="mt-1 text-xs text-ink-muted">去精讲教室继续推进下一节课程，或点击「录入纸质错题」沉淀纸质书卡壳题。</p>
            </Card>
          ) : (
            displayedMistakes.map((m) => {
              const revealed = Boolean(revealedIds[m.id]);
              const previews = fsrsEngine.previewRatings(m.fsrs, requestRetention);
              return (
                <Card key={m.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SubjectBadge subject={m.subject} />
                      <Badge tone="neutral">{m.chapterTitle}</Badge>
                      <Badge tone="vermilion">{ERROR_CAUSE_META[m.errorCause].shortLabel}</Badge>
                      <Badge tone="sky">已错 {m.wrongCount} 次</Badge>
                      {m.illusionFlag && <Badge tone="crimson">高自信误判</Badge>}
                    </div>
                    <div className="flex items-center gap-1">
                      {m.lessonId && (
                        <button
                          type="button"
                          onClick={() => void openLesson(m.lessonId!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2 py-1 text-[11px] font-medium text-accent hover:border-accent"
                        >
                          回原课
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteMistake(m.id)}
                        aria-label="删除错题"
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-crimson"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-edge-subtle bg-formula p-4 text-sm leading-relaxed text-ink">
                    <RichMathText text={m.stemSummary} />
                  </div>

                  {!revealed ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRevealedIds((p) => ({ ...p, [m.id]: true }))}
                        className="rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        我重算完了，查看错因备注与自评
                      </button>
                      <button
                        type="button"
                        onClick={() => setRightPaneMode('scratchpad')}
                        className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink-secondary"
                      >
                        右侧草稿纸演算
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-edge-subtle pt-3 animate-fade-up">
                      {(m.note || m.customSolution) && (
                        <div className="space-y-1.5 rounded-xl bg-subtle p-3 text-xs leading-relaxed text-ink-secondary">
                          {m.note && (
                            <p>
                              <strong className="text-ink">错因备注：</strong>
                              <RichMathText text={m.note} />
                            </p>
                          )}
                          {m.customSolution && (
                            <p>
                              <strong className="text-ink">正确解法：</strong>
                              <RichMathText text={m.customSolution} />
                            </p>
                          )}
                        </div>
                      )}
                      <p className="text-[11px] text-ink-muted">
                        改进建议：{ERROR_CAUSE_META[m.errorCause].remediationHint}
                      </p>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {RATING_BUTTONS.map((btn) => (
                          <button
                            key={btn.rating}
                            type="button"
                            onClick={() => void reviewMistake(m.id, btn.rating)}
                            className="flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                            style={{
                              backgroundColor: btn.bg,
                              borderColor: btn.tone,
                              color: btn.tone,
                            }}
                          >
                            <span>{btn.label}</span>
                            <span className="font-mono-tech text-[10px] opacity-80">
                              {previews[btn.rating].intervalLabel}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Bookmarked Weak Theorems ONLY */}
      {reviewTab === 'theorems' && (
        <div className="space-y-3">
          {allWeakTheorems.length === 0 ? (
            <Card className="py-10 text-center">
              <BookmarkCheck className="mx-auto mb-2 h-8 w-8 text-emerald-ink" />
              <div className="font-editorial text-lg font-bold text-ink">还没有标记薄弱定理</div>
              <p className="mt-1 text-xs text-ink-muted">
                平时精讲教室读到容易忘条件或推导的定理时，点击「标记薄弱定理」，这里才会出现精简的 FSRS 复查队列，绝不刷屏！
              </p>
            </Card>
          ) : (
            allWeakTheorems.map((wt) => {
              const previews = fsrsEngine.previewRatings(wt.fsrs, requestRetention);
              const isDue = fsrsEngine.isDue(wt.fsrs);
              return (
                <Card key={wt.conceptId} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <SubjectBadge subject={wt.subject} />
                      <h4 className="font-editorial text-base font-bold text-ink">
                        <RichMathText text={wt.title} />
                      </h4>
                      {isDue && <Badge tone="amber">今日待查</Badge>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void openLesson(wt.lessonId, {
                            conceptId: wt.conceptId,
                            section: 'concepts',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-2.5 py-1 text-xs font-medium text-accent hover:border-accent"
                      >
                        回精讲教室看推导
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void markWeakTheoremMastered(wt.conceptId, true)}
                        className="rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-xs text-emerald-ink hover:border-emerald-ink"
                      >
                        已吃透移出
                      </button>
                    </div>
                  </div>
                  {wt.reasonNote && (
                    <p className="text-xs text-ink-secondary">
                      <RichMathText text={wt.reasonNote} />
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {RATING_BUTTONS.map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => void reviewWeakTheorem(wt.conceptId, btn.rating)}
                        className="flex flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor: btn.bg,
                          borderColor: btn.tone,
                          color: btn.tone,
                        }}
                      >
                        <span>{btn.label}</span>
                        <span className="font-mono-tech text-[10px] opacity-80">
                          {previews[btn.rating].intervalLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
