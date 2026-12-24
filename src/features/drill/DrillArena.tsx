import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  Flame,
  Lightbulb,
  Network,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  SubjectBadge,
  SzuTierBadge,
} from '@/components/ui/primitives';
import { soundEngine } from '@/audio/soundEngine';
import {
  buildBlindZongceQueue,
  getKnowledgeNodeForChapter,
} from '@/engine/knowledgeGraph';
import {
  checkGeneratedAnswer,
  generateProblem,
  GENERATOR_CATALOG,
  type GeneratorId,
} from '@/engine/problemGenerator';
import {
  markMistakeCalibration,
  recordCalibrationStat,
  recordGeneratedSolveStat,
  useMathStore,
} from '@/stores/useMathStore';
import {
  MISTAKE_REASON_META,
  type ConfidenceLevel,
  type DrillOptionKey,
  type DrillQuestion,
  type GeneratedMathProblem,
  type MathSubject,
  type MistakeReason,
} from '@/types';

type DrillMode = 'all' | 'zongce' | 'generated' | 'mock15' | 'mistakes' | 'must';

const REASON_ORDER: readonly MistakeReason[] = [
  'concept',
  'formula',
  'calculation',
  'condition',
  'careless',
  'method',
];

const CONFIDENCE_OPTIONS: ReadonlyArray<{ id: ConfidenceLevel; label: string; desc: string }> = [
  { id: 'sure', label: '稳拿', desc: '确定会做' },
  { id: 'guess', label: '蒙的', desc: '有点犹豫' },
  { id: 'blank', label: '没思路', desc: '完全卡壳' },
];

export function DrillArena(): React.ReactElement {
  const drills = useMathStore((s) => s.drills);
  const mistakesMap = useMathStore((s) => s.mistakesMap);
  const progressMap = useMathStore((s) => s.progressMap);
  const settings = useMathStore((s) => s.settings);
  const recordDrillAttempt = useMathStore((s) => s.recordDrillAttempt);
  const updateMistakeReason = useMathStore((s) => s.updateMistakeReason);
  const toggleMistakeResolved = useMathStore((s) => s.toggleMistakeResolved);
  const navigate = useMathStore((s) => s.navigate);

  const [mode, setMode] = useState<DrillMode>(() => {
    try {
      const saved = sessionStorage.getItem('kaoyanmath_drill_mode');
      if (saved === 'zongce' || saved === 'generated') {
        sessionStorage.removeItem('kaoyanmath_drill_mode');
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'all';
  });

  const [subject, setSubject] = useState<MathSubject | 'all'>('all');
  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<DrillOptionKey | null>(null);
  const [blankInput, setBlankInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [selectedReason, setSelectedReason] = useState<MistakeReason>('concept');
  const [sessionStats, setSessionStats] = useState({ done: 0, correct: 0 });

  // v2.0 Blind Zongce confidence calibration
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [zongceNonce, setZongceNonce] = useState(0);
  const [illusionAlert, setIllusionAlert] = useState(false);

  // v2.0 Infinite procedural calculation state
  const [genFilter, setGenFilter] = useState<GeneratorId | 'mix'>('mix');
  const [genProblem, setGenProblem] = useState<GeneratedMathProblem>(() => generateProblem());
  const [genInput, setGenInput] = useState('');
  const [genChecked, setGenChecked] = useState<boolean | null>(null);
  const [genShowHint, setGenShowHint] = useState(false);
  const [genStreak, setGenStreak] = useState(0);

  // Paper / real-exam manual mistake logger (localStorage: 'kaoyanmath_paper_mistakes')
  interface PaperMistakeEntry {
    id: string;
    source: string;
    subject: MathSubject;
    reason: MistakeReason;
    note: string;
    status: 'mastered' | 'review-3d' | 'open';
    createdAt: number;
  }
  const [paperMistakes, setPaperMistakes] = useState<PaperMistakeEntry[]>(() => {
    try {
      const raw = localStorage.getItem('kaoyanmath_paper_mistakes');
      return raw ? (JSON.parse(raw) as PaperMistakeEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [pmSource, setPmSource] = useState('');
  const [pmSubject, setPmSubject] = useState<MathSubject>('calculus');
  const [pmReason, setPmReason] = useState<MistakeReason>('concept');
  const [pmNote, setPmNote] = useState('');
  const [pmOpen, setPmOpen] = useState(false);

  const persistPaperMistakes = (next: PaperMistakeEntry[]): void => {
    setPaperMistakes(next);
    try {
      localStorage.setItem('kaoyanmath_paper_mistakes', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddPaperMistake = (): void => {
    if (!pmSource.trim() && !pmNote.trim()) return;
    const entry: PaperMistakeEntry = {
      id: `pm-${Date.now()}`,
      source: pmSource.trim() || '纸质真题',
      subject: pmSubject,
      reason: pmReason,
      note: pmNote.trim(),
      status: 'open',
      createdAt: Date.now(),
    };
    persistPaperMistakes([entry, ...paperMistakes]);
    setPmSource('');
    setPmNote('');
    setPmOpen(false);
  };

  const handleUpdatePaperMistakeStatus = (
    id: string,
    status: PaperMistakeEntry['status'],
  ): void => {
    persistPaperMistakes(
      paperMistakes.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const handleDeletePaperMistake = (id: string): void => {
    persistPaperMistakes(paperMistakes.filter((item) => item.id !== id));
  };

  const shownAtRef = useRef<number>(Date.now());

  const zongceQueue = useMemo<DrillQuestion[]>(() => {
    if (mode !== 'zongce') return [];
    return buildBlindZongceQueue(drills, mistakesMap, progressMap, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, zongceNonce, drills.length]);

  const pool = useMemo<DrillQuestion[]>(() => {
    if (mode === 'zongce') return zongceQueue;
    let list = drills;
    if (mode === 'mistakes') {
      list = drills.filter((d) => {
        const m = mistakesMap[d.id];
        return m && !m.resolved;
      });
    } else if (mode === 'must') {
      list = drills.filter((d) => d.szuTier === 'must');
    } else if (mode === 'mock15') {
      list = drills.filter((d) => d.type === 'choice' || d.type === 'blank').slice(0, 10);
    }

    if (subject !== 'all') {
      list = list.filter((d) => d.subject === subject);
    }
    return list;
  }, [drills, mistakesMap, mode, subject, zongceQueue]);

  const current = pool[index % Math.max(1, pool.length)];

  const resetQuestionState = (): void => {
    setSelectedChoice(null);
    setBlankInput('');
    setShowHint(false);
    setRevealed(false);
    setIsCorrect(null);
    setConfidence(null);
    setIllusionAlert(false);
    shownAtRef.current = Date.now();
  };

  useEffect(() => {
    if (mode === 'generated') {
      setGenProblem(generateProblem(genFilter === 'mix' ? undefined : genFilter));
      setGenInput('');
      setGenChecked(null);
      setGenShowHint(false);
    }
  }, [mode, genFilter]);

  const handleModeChange = (nextMode: DrillMode): void => {
    setMode(nextMode);
    setIndex(0);
    if (nextMode === 'zongce') setZongceNonce((n) => n + 1);
    resetQuestionState();
  };

  const handleSubjectChange = (nextSubj: MathSubject | 'all'): void => {
    setSubject(nextSubj);
    setIndex(0);
    resetQuestionState();
  };

  const submitResult = async (correct: boolean): Promise<void> => {
    if (!current) return;
    const elapsedMs = Math.max(0, Date.now() - shownAtRef.current);
    setIsCorrect(correct);
    setRevealed(true);
    setSessionStats((s) => ({ done: s.done + 1, correct: s.correct + (correct ? 1 : 0) }));
    soundEngine.playEffect(correct ? 'correct' : 'wrong', settings.soundEffects);

    await recordDrillAttempt(current.id, correct, correct ? undefined : selectedReason, elapsedMs);

    if (mode === 'zongce' && confidence) {
      const isSure = confidence === 'sure';
      setIllusionAlert(isSure && !correct);
      await recordCalibrationStat(isSure, correct);
      await markMistakeCalibration(current.id, confidence, correct);
    }
  };

  const handleSelectChoice = (key: DrillOptionKey): void => {
    if (revealed || !current) return;
    if (mode === 'zongce' && !confidence) return;
    setSelectedChoice(key);
    const correct = key === current.answer.trim().toUpperCase();
    void submitResult(correct);
  };

  const handleCheckBlank = (): void => {
    if (!current || revealed) return;
    if (mode === 'zongce' && !confidence) return;
    const user = blankInput.replace(/\s+/g, '').toLowerCase();
    const canon = current.answer.replace(/\s+/g, '').toLowerCase();
    if (user && user === canon) {
      void submitResult(true);
    } else {
      setRevealed(true);
    }
  };

  const handleNext = (): void => {
    setIndex((i) => (pool.length > 0 ? (i + 1) % pool.length : 0));
    resetQuestionState();
  };

  const handleTagMistakeReason = async (reason: MistakeReason): Promise<void> => {
    setSelectedReason(reason);
    if (current && mistakesMap[current.id]) {
      await updateMistakeReason(current.id, reason);
    }
  };

  // Infinite Calculation actions
  const handleCheckGenerated = async (): Promise<void> => {
    if (!genInput.trim()) return;
    const ok = checkGeneratedAnswer(genProblem, genInput);
    setGenChecked(ok);
    soundEngine.playEffect(ok ? 'correct' : 'wrong', settings.soundEffects);
    setGenStreak((s) => (ok ? s + 1 : 0));
    await recordGeneratedSolveStat(ok);
  };

  const handleNextGenerated = (): void => {
    setGenProblem(generateProblem(genFilter === 'mix' ? undefined : genFilter));
    setGenInput('');
    setGenChecked(null);
    setGenShowHint(false);
  };

  const accuracy = sessionStats.done > 0 ? Math.round((sessionStats.correct / sessionStats.done) * 100) : 0;
  const unresolvedCount = useMemo(
    () => Object.values(mistakesMap).filter((m) => !m.resolved && m.itemType === 'drill').length,
    [mistakesMap],
  );
  const currentNode = useMemo(
    () => (current ? getKnowledgeNodeForChapter(current.subject, current.chapter) : null),
    [current],
  );
  const hideTagsForBlind = mode === 'zongce' && !revealed;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-12">
      {/* Mode & Filter Header */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['all', '章节精练'],
              ['zongce', '盲盒综测'],
              ['generated', '无限计算'],
              ['mock15', '15 分钟选填'],
              ['must', '深大保底'],
              ['mistakes', `错题本 (${unresolvedCount})`],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => handleModeChange(val)}
                className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={
                  mode === val
                    ? {
                        backgroundColor:
                          val === 'zongce' || val === 'mistakes'
                            ? 'var(--accent-vermilion-soft)'
                            : val === 'generated'
                              ? 'var(--accent-emerald-soft)'
                              : 'var(--accent-primary-soft)',
                        borderColor:
                          val === 'zongce' || val === 'mistakes'
                            ? 'var(--accent-vermilion-border)'
                            : val === 'generated'
                              ? 'var(--accent-emerald-border)'
                              : 'var(--accent-primary-border)',
                        color:
                          val === 'zongce' || val === 'mistakes'
                            ? 'var(--accent-vermilion)'
                            : val === 'generated'
                              ? 'var(--accent-emerald)'
                              : 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {val === 'zongce' && <Flame className="h-3.5 w-3.5" />}
                {val === 'generated' && <Zap className="h-3.5 w-3.5" />}
                {val === 'mock15' && <Timer className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-xs text-ink-secondary">
            {mode === 'generated' ? (
              <span className="inline-flex items-center gap-1">
                连对 <strong className="text-ink">{genStreak}</strong>
                {genStreak >= 5 && (
                  <Badge tone="emerald">
                    <Award className="h-3 w-3" />
                    5连对过关
                  </Badge>
                )}
              </span>
            ) : (
              <>
                <span>本轮 {sessionStats.done} 题</span>
                {sessionStats.done > 0 && (
                  <span style={{ color: accuracy >= 70 ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                    正确率 {accuracy}%
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {mode !== 'zongce' && mode !== 'generated' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-edge-subtle pt-2.5">
            {([
              ['all', '全科'],
              ['calculus', '高数'],
              ['linear', '线代'],
              ['probability', '概率'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => handleSubjectChange(val)}
                className="rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors"
                style={
                  subject === val
                    ? { backgroundColor: 'var(--bg-surface)', color: 'var(--accent-primary)', boxShadow: 'var(--shadow-xs)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {mode === 'zongce' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge-subtle pt-2.5 text-[11px] text-ink-secondary">
            <span>
              Rohrer 穿插盲测：作答前隐藏科目与章节标签，必须先完成「信心锚定」才能提交。
            </span>
            <button
              type="button"
              onClick={() => {
                setZongceNonce((n) => n + 1);
                setIndex(0);
                resetQuestionState();
              }}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              重抽 12 题盲盒
            </button>
          </div>
        )}

        {mode === 'generated' && (
          <div className="flex flex-wrap items-center gap-2 border-t border-edge-subtle pt-2.5">
            <select
              aria-label="选择计算题生成器"
              value={genFilter}
              onChange={(e) => setGenFilter(e.target.value as GeneratorId | 'mix')}
              className="rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-accent"
            >
              <option value="mix">全科随机混练（12 类生成器）</option>
              {GENERATOR_CATALOG.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}{g.math1Exclusive ? ' [数一专属]' : ''}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-ink-muted">
              支持输入分数 / 小数 / π / e，例如 <code className="font-mono-tech">3/2</code>、<code className="font-mono-tech">1.5</code>、<code className="font-mono-tech">2pi</code>
            </span>
          </div>
        )}
      </Card>

      {/* ============== MODE: INFINITE CALCULATION ============== */}
      {mode === 'generated' ? (
        <Card elevated padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <SubjectBadge subject={genProblem.subject} />
              <Badge tone="neutral">{genProblem.category}</Badge>
              {genProblem.math1Exclusive && <ExclusiveBadge />}
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-edge-subtle bg-subtle px-2.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
            >
              <NotebookPen className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
              <span>草稿纸 (D)</span>
            </button>
          </div>

          <div className="rounded-2xl border border-edge-subtle bg-formula p-5 text-base leading-relaxed text-ink">
            <RichMathText text={genProblem.stem} />
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={genInput}
              disabled={genChecked !== null}
              onChange={(e) => setGenInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && genChecked === null) {
                  void handleCheckGenerated();
                } else if (e.key === 'Enter' && genChecked !== null) {
                  handleNextGenerated();
                }
              }}
              placeholder="输入精确结果（如 3/2, -4, 2pi, e^2）…"
              className="flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 font-mono-tech text-sm text-ink outline-none focus:border-accent"
            />
            {genChecked === null ? (
              <button
                type="button"
                onClick={() => void handleCheckGenerated()}
                className="rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                判题
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextGenerated}
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-emerald)' }}
              >
                再来一题
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {genChecked === null && (
            <div>
              <button
                type="button"
                onClick={() => setGenShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <Lightbulb className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
                {genShowHint ? '收起提示' : '查看解题思路'}
              </button>
              {genShowHint && (
                <div
                  className="mt-2 rounded-xl border px-4 py-3 text-xs leading-relaxed text-ink-secondary"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'var(--accent-amber-border)',
                  }}
                >
                  <RichMathText text={genProblem.hint} />
                </div>
              )}
            </div>
          )}

          {genChecked !== null && (
            <div className="space-y-4 border-t border-edge-subtle pt-4 animate-fade-up">
              <div className="flex flex-wrap items-center gap-3">
                {genChecked ? (
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    计算正确！连对 {genStreak} 题
                  </Badge>
                ) : (
                  <Badge tone="crimson">
                    <XCircle className="h-3.5 w-3.5" />
                    结果有偏差，核对下方推导
                  </Badge>
                )}
                <span className="text-xs font-semibold text-ink">
                  标准答案：<MathTex tex={genProblem.answerLatex} />
                </span>
              </div>

              <div className="space-y-2 rounded-2xl border border-edge-subtle bg-subtle/60 p-4">
                <div className="text-xs font-bold text-ink">分步精确推导</div>
                {genProblem.steps.map((st, idx) => (
                  <div key={idx} className="rounded-xl bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                    <span className="mr-1.5 font-mono-tech font-bold text-accent">{idx + 1}.</span>
                    <RichMathText text={st} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      ) : !current ? (
        <Card elevated padding="lg" className="text-center">
          <CheckCircle2 className="mx-auto h-10 w-10" style={{ color: 'var(--accent-emerald)' }} />
          <h3 className="mt-3 font-editorial text-xl font-bold text-ink">
            {mode === 'mistakes' ? '当前筛选下没有未攻克错题' : '当前筛选下暂无题目'}
          </h3>
          <p className="mt-1.5 text-sm text-ink-muted">切换模式或科目继续刷题演练。</p>
          <button
            type="button"
            onClick={() => handleModeChange('all')}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            回到章节精练
          </button>
        </Card>
      ) : (
        <Card elevated padding="lg" className="space-y-5">
          {/* Meta Header (hidden in Blind Zongce before answering!) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {hideTagsForBlind ? (
                <Badge tone="vermilion">盲盒隐藏标签 · 自行判断考点</Badge>
              ) : (
                <>
                  <SubjectBadge subject={current.subject} />
                  <Badge tone="neutral">{current.chapter}</Badge>
                  <Badge tone="neutral">
                    {current.type === 'choice' ? '单选题' : current.type === 'blank' ? '填空题' : '引导解答'}
                  </Badge>
                  <FreqBadge tier={current.examFreq} compact />
                  <SzuTierBadge tier={current.szuTier} />
                  {current.math1Exclusive && <ExclusiveBadge />}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs text-ink-muted">
                {(index % pool.length) + 1} / {pool.length}
              </span>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('kaoyanmath:open-scratchpad'))}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-edge-subtle bg-subtle px-2.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
              >
                <NotebookPen className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>草稿纸</span>
              </button>
            </div>
          </div>

          {/* Stem */}
          <div className="rounded-2xl border border-edge-subtle bg-formula p-5 text-base leading-relaxed text-ink">
            <RichMathText text={current.stem} />
          </div>

          {/* Blind Zongce Pre-Answer Confidence Anchor */}
          {mode === 'zongce' && !revealed && (
            <div className="rounded-2xl border border-edge-subtle bg-subtle/70 p-3.5">
              <div className="mb-2 text-xs font-bold text-ink">
                第一步：做前信心锚定（选完解锁提交）
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CONFIDENCE_OPTIONS.map((opt) => {
                  const active = confidence === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfidence(opt.id)}
                      className="rounded-xl border px-3 py-2 text-center transition-all"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--accent-primary-soft)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-primary)',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className="text-[10px] opacity-80">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Options or Input */}
          {current.type === 'choice' && current.options ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {current.options.map((opt) => {
                const isSelected = selectedChoice === opt.key;
                const isAnswer = opt.key === current.answer.trim().toUpperCase();
                const locked = mode === 'zongce' && !confidence;
                let style: React.CSSProperties = {
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-default)',
                  opacity: locked ? 0.55 : 1,
                };
                if (revealed && isAnswer) {
                  style = {
                    backgroundColor: 'var(--accent-emerald-soft)',
                    borderColor: 'var(--accent-emerald)',
                  };
                } else if (revealed && isSelected && !isAnswer) {
                  style = {
                    backgroundColor: 'var(--accent-crimson-soft)',
                    borderColor: 'var(--accent-crimson)',
                  };
                }

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={revealed || locked}
                    onClick={() => handleSelectChoice(opt.key)}
                    className="flex items-start gap-3 rounded-2xl border p-4 text-left transition-all hover:border-accent disabled:cursor-default"
                    style={style}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-subtle font-mono-tech text-xs font-bold text-ink">
                      {opt.key}
                    </span>
                    <span className="min-w-0 flex-1 text-sm text-ink">
                      <RichMathText text={opt.text} />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {current.type === 'blank' && (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={blankInput}
                    disabled={revealed}
                    onChange={(e) => setBlankInput(e.target.value)}
                    placeholder="先在草稿纸演算，输入简短结果或直接对照详解…"
                    className="flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    disabled={revealed || (mode === 'zongce' && !confidence)}
                    onClick={handleCheckBlank}
                    className="rounded-xl px-4 py-2.5 text-xs font-semibold text-ink-inverse hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    核对答案
                  </button>
                </div>
              )}

              {!revealed && (
                <button
                  type="button"
                  disabled={mode === 'zongce' && !confidence}
                  onClick={() => setRevealed(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-subtle px-4 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong disabled:opacity-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  先自算完成，展开标准详解与自评
                </button>
              )}
            </div>
          )}

          {/* Hint */}
          {!revealed && (
            <div>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                <Lightbulb className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
                {showHint ? '隐藏解题提示' : '需要思路提示？'}
              </button>
              {showHint && (
                <div
                  className="mt-2 rounded-xl border px-4 py-3 text-xs leading-relaxed text-ink-secondary animate-hint-reveal"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'var(--accent-amber-border)',
                  }}
                >
                  <RichMathText text={current.hint} />
                </div>
              )}
            </div>
          )}

          {/* Revealed Solution */}
          {revealed && (
            <div className="space-y-4 border-t border-edge-subtle pt-4 animate-fade-up">
              {illusionAlert && (
                <div
                  className="flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs"
                  style={{
                    backgroundColor: 'var(--accent-crimson-soft)',
                    borderColor: 'var(--accent-crimson-border)',
                    color: 'var(--accent-crimson)',
                  }}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-bold">虚假熟练警报：你选了「稳拿」但答错了！</div>
                    <p className="mt-0.5 text-ink-secondary">
                      此类概念/计算盲区在考场最易失真分，已为你高优先级标记并建议顺手诊断前置知识节点。
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCorrect === true && (
                    <Badge tone="emerald">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      回答正确
                    </Badge>
                  )}
                  {isCorrect === false && (
                    <Badge tone="crimson">
                      <XCircle className="h-3.5 w-3.5" />
                      已加入错题本
                    </Badge>
                  )}
                  <span className="text-xs font-semibold text-ink">
                    标准答案：
                    {current.answerLatex ? (
                      <MathTex tex={current.answerLatex} />
                    ) : (
                      <span className="font-mono-tech">{current.answer}</span>
                    )}
                  </span>
                </div>

                {current.type !== 'choice' && isCorrect === null && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void submitResult(true)}
                      className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-ink-inverse"
                      style={{ backgroundColor: 'var(--accent-emerald)' }}
                    >
                      我算对了
                    </button>
                    <button
                      type="button"
                      onClick={() => void submitResult(false)}
                      className="rounded-xl px-3.5 py-1.5 text-xs font-semibold text-ink-inverse"
                      style={{ backgroundColor: 'var(--accent-crimson)' }}
                    >
                      没做对 · 记入错题
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 rounded-2xl border border-edge-subtle bg-subtle/60 p-4">
                <div className="text-xs font-bold text-ink">完整分步详解</div>
                {current.solutionSteps.map((st, idx) => (
                  <div key={idx} className="rounded-xl bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                    <span className="mr-1.5 font-mono-tech font-bold text-accent">{idx + 1}.</span>
                    <RichMathText text={st} />
                  </div>
                ))}
              </div>

              {(isCorrect === false || Boolean(mistakesMap[current.id])) && (
                <div className="rounded-2xl border border-edge-subtle bg-surface p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">标记错因（便于考前精准复盘）</span>
                    {mistakesMap[current.id] && (
                      <button
                        type="button"
                        onClick={() => void toggleMistakeResolved(current.id)}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        {mistakesMap[current.id].resolved ? '移回未攻克' : '标记已攻克'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {REASON_ORDER.map((r) => {
                      const meta = MISTAKE_REASON_META[r];
                      const active = (mistakesMap[current.id]?.reason ?? selectedReason) === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => void handleTagMistakeReason(r)}
                          className="rounded-xl border px-3 py-1 text-xs font-medium transition-colors"
                          style={
                            active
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
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentNode && (
                    <button
                      type="button"
                      onClick={() => navigate('explorer', { focusItemId: currentNode.id })}
                      className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-[11px] font-semibold text-accent hover:border-accent"
                    >
                      <Network className="h-3 w-3" />
                      图谱诊断：{currentNode.title}
                    </button>
                  )}
                  {current.relatedFormulaIds?.slice(0, 2).map((fid) => (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => navigate('explorer', { focusItemId: fid })}
                      className="rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-accent"
                    >
                      公式 {fid}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-sm font-semibold text-ink-inverse hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span>下一题</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Manual Paper / Real-Exam Mistake Logger (visible in Mistake Book tab) */}
      {mode === 'mistakes' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-base font-bold text-ink">
                纸质书 / 真题错题本（{paperMistakes.length} 条）
              </h3>
              <p className="text-xs text-ink-muted">
                随手记下 660 / 880 / 历年真题卡壳题，支持 LaTeX 笔记与 3 天后复盘标记
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPmOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {pmOpen ? '收起录入' : '＋ 录入纸质书 / 真题错题'}
            </button>
          </div>

          {pmOpen && (
            <div className="space-y-3 rounded-2xl border border-edge-subtle bg-subtle/70 p-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={pmSource}
                  onChange={(e) => setPmSource(e.target.value)}
                  placeholder="来源，如：2022数一 T4 / 880 P32"
                  className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                />
                <select
                  aria-label="选择错题科目"
                  value={pmSubject}
                  onChange={(e) => setPmSubject(e.target.value as MathSubject)}
                  className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                >
                  <option value="calculus">高等数学</option>
                  <option value="linear">线性代数</option>
                  <option value="probability">概率统计</option>
                </select>
                <select
                  aria-label="选择错因分类"
                  value={pmReason}
                  onChange={(e) => setPmReason(e.target.value as MistakeReason)}
                  className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
                >
                  {REASON_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {MISTAKE_REASON_META[r].label}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={pmNote}
                onChange={(e) => setPmNote(e.target.value)}
                placeholder="记录卡点、思路或 LaTeX 公式（如：忘记判断 $x\to 0^+$ 符号）…"
                className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-accent"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddPaperMistake}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-emerald)' }}
                >
                  保存至错题本
                </button>
              </div>
            </div>
          )}

          {paperMistakes.length > 0 && (
            <div className="space-y-2.5">
              {paperMistakes.map((entry) => (
                <div
                  key={entry.id}
                  className="space-y-2 rounded-2xl border border-edge-subtle bg-subtle/60 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SubjectBadge subject={entry.subject} />
                      <Badge tone="neutral">{entry.source}</Badge>
                      <Badge tone="vermilion">{MISTAKE_REASON_META[entry.reason].label}</Badge>
                      {entry.status === 'mastered' && <Badge tone="emerald">已掌握</Badge>}
                      {entry.status === 'review-3d' && <Badge tone="amber">3天后复盘</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdatePaperMistakeStatus(entry.id, 'mastered')}
                        className="rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] font-medium text-emerald-ink hover:border-accent"
                      >
                        已掌握
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdatePaperMistakeStatus(entry.id, 'review-3d')}
                        className="rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] font-medium text-amber-ink hover:border-accent"
                      >
                        3天后复盘
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePaperMistake(entry.id)}
                        className="rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] font-medium text-crimson hover:border-crimson"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                  {entry.note && (
                    <div className="leading-relaxed text-ink-secondary">
                      <RichMathText text={entry.note} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
