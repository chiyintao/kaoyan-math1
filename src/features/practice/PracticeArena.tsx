import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Dices,
  FileSpreadsheet,
  Layers,
  NotebookPen,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  SubjectBadge,
  TierBadge,
} from '@/components/ui/primitives';
import {
  checkGeneratedAnswer,
  generateProblem,
  GENERATOR_CATALOG,
  type GeneratorId,
} from '@/engine/problemGenerator';
import { useMathStore } from '@/stores/useMathStore';
import type {
  ExamPaperRecord,
  LessonExercise,
  MathSubject,
  PracticeModeTab,
} from '@/types';

interface IndexedExercise {
  lessonId: string;
  lessonTitle: string;
  chapterId: string;
  chapterTitle: string;
  subject: MathSubject;
  exercise: LessonExercise;
}

const DEFAULT_EXAM_TIME_PLAN = [
  { section: '选择题（1–10 题）', questions: '10 题 × 5 分', points: 50, minutes: 45, tactic: '善用特例法、几何直观与排除法，严防超过 50 分钟' },
  { section: '填空题（11–16 题）', questions: '6 题 × 5 分', points: 30, minutes: 30, tactic: '零步骤分，落笔后务必反代或估阶复核符号与常数' },
  { section: '解答题（17–22 题）', questions: '6 题共 70 分', points: 70, minutes: 90, tactic: '先稳拿计算类（高数积分/方程/级数 + 线代 + 概率），再攻中值/场论压轴' },
  { section: '全局检查与涂卡', questions: '全卷复核', points: 0, minutes: 15, tactic: '重点检查定义域、上下限、负号、单位化与答题卡填涂位置' },
] as const;

export function PracticeArena(): React.ReactElement {
  const practiceTab = useMathStore((s) => s.practiceTab);
  const activeGeneratorId = useMathStore((s) => s.activeGeneratorId);
  const manifest = useMathStore((s) => s.manifest);
  const lessonsById = useMathStore((s) => s.lessonsById);
  const mistakesMap = useMathStore((s) => s.mistakesMap);
  const examPapersMap = useMathStore((s) => s.examPapersMap);
  const navigate = useMathStore((s) => s.navigate);
  const openLesson = useMathStore((s) => s.openLesson);
  const ensureAllCoursesLoaded = useMathStore((s) => s.ensureAllCoursesLoaded);
  const setRightPaneMode = useMathStore((s) => s.setRightPaneMode);
  const recordExerciseAttempt = useMathStore((s) => s.recordExerciseAttempt);
  const recordGeneratedProblemSolved = useMathStore((s) => s.recordGeneratedProblemSolved);
  const saveExamPaper = useMathStore((s) => s.saveExamPaper);
  const deleteExamPaper = useMathStore((s) => s.deleteExamPaper);
  const showToast = useMathStore((s) => s.showToast);

  useEffect(() => {
    void ensureAllCoursesLoaded();
  }, [ensureAllCoursesLoaded]);

  // All loaded lesson exercises
  const allExercises = useMemo<IndexedExercise[]>(() => {
    const out: IndexedExercise[] = [];
    if (!manifest) return out;
    for (const ch of manifest.chapters) {
      for (const lMeta of ch.lessons) {
        const les = lessonsById[lMeta.id];
        if (!les) continue;
        for (const ex of les.exercises) {
          out.push({
            lessonId: les.id,
            lessonTitle: `${ch.order}.${lMeta.order} ${les.title}`,
            chapterId: ch.id,
            chapterTitle: `第 ${ch.order} 章 · ${ch.title}`,
            subject: ch.subject,
            exercise: ex,
          });
        }
      }
    }
    return out;
  }, [manifest, lessonsById]);

  // Tab 1: Tiered Chapter Quiz
  const [selectedChapterId, setSelectedChapterId] = useState<string>('ch-01');
  const [tierFilter, setTierFilter] = useState<'all' | 'basic' | 'reinforce' | 'exam'>('all');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, { choice?: string; revealed: boolean; correct?: boolean }>>({});

  const chapterExercises = useMemo(
    () =>
      allExercises.filter(
        (x) =>
          x.chapterId === selectedChapterId &&
          (tierFilter === 'all' || x.exercise.tier === tierFilter),
      ),
    [allExercises, selectedChapterId, tierFilter],
  );

  // Tab 2: Infinite Calculation Gym (12 generators)
  const [genId, setGenId] = useState<GeneratorId>(activeGeneratorId ?? 'limit-taylor');
  const [genProblem, setGenProblem] = useState(() => generateProblem(activeGeneratorId ?? 'limit-taylor'));
  const [genInput, setGenInput] = useState('');
  const [genStatus, setGenStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [genShowSteps, setGenShowSteps] = useState(false);

  const regenProblem = (nextId: GeneratorId = genId): void => {
    setGenId(nextId);
    setGenProblem(generateProblem(nextId));
    setGenInput('');
    setGenStatus('idle');
    setGenShowSteps(false);
  };

  // Tab 3: Blind Interleaved 综测 (Rohrer Interleaving — mixes 高数/线代/概率 without repeating chapters)
  const [blindSeed, setBlindSeed] = useState(1);
  const blindQuiz = useMemo(() => {
    if (allExercises.length === 0) return [];
    const pickFrom = (subj: MathSubject, count: number): IndexedExercise[] => {
      const pool = allExercises
        .filter((x) => x.subject === subj)
        .sort((a, b) => {
          const wa = mistakesMap[a.exercise.id] && !mistakesMap[a.exercise.id].resolved ? -10 : 0;
          const wb = mistakesMap[b.exercise.id] && !mistakesMap[b.exercise.id].resolved ? -10 : 0;
          const ha = ((a.exercise.id.length * 13 + blindSeed * 7 + a.chapterId.charCodeAt(4)) % 17);
          const hb = ((b.exercise.id.length * 13 + blindSeed * 7 + b.chapterId.charCodeAt(4)) % 17);
          return wa + ha - (wb + hb);
        });
      const picked: IndexedExercise[] = [];
      const usedCh = new Set<string>();
      for (const item of pool) {
        if (picked.length >= count) break;
        if (!usedCh.has(item.chapterId)) {
          usedCh.add(item.chapterId);
          picked.push(item);
        }
      }
      return picked;
    };
    const calc = pickFrom('calculus', 4);
    const lin = pickFrom('linear', 2);
    const prob = pickFrom('probability', 2);
    // Interleave subjects strictly
    const out: IndexedExercise[] = [];
    for (let i = 0; i < 4; i += 1) {
      if (calc[i]) out.push(calc[i]);
      if (lin[i]) out.push(lin[i]);
      if (prob[i]) out.push(prob[i]);
    }
    return out;
  }, [allExercises, mistakesMap, blindSeed]);

  // Tab 4: Universal 301 Past-Paper Score Tracker
  const [paperTitle, setPaperTitle] = useState('');
  const [paperYear, setPaperYear] = useState(2025);
  const [paperScore, setPaperScore] = useState(118);
  const [paperMinutes, setPaperMinutes] = useState(180);
  const [paperNote, setPaperNote] = useState('');

  const papers = useMemo(
    () => Object.values(examPapersMap).sort((a, b) => b.year - a.year || b.updatedAt - a.updatedAt),
    [examPapersMap],
  );

  const handleSavePaper = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const record: ExamPaperRecord = {
      paperId: `math1-${paperYear}-${Date.now()}`,
      year: paperYear,
      title: paperTitle.trim() || `${paperYear} 年考研数学一（301）真题`,
      completed: true,
      score: Math.max(0, Math.min(150, paperScore)),
      durationMinutes: Math.max(30, Math.min(300, paperMinutes)),
      reflection: paperNote.trim() || undefined,
      completedAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveExamPaper(record);
    setPaperTitle('');
    setPaperNote('');
    showToast('已记录模考/真题成绩', 'success');
  };

  const renderExerciseItem = (item: IndexedExercise, idx: number): React.ReactElement => {
    const state = quizAnswers[item.exercise.id] ?? { revealed: false };
    const ex = item.exercise;
    return (
      <Card key={`${item.lessonId}-${ex.id}`} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-tech text-xs font-bold text-ink-secondary">#{idx + 1}</span>
            <SubjectBadge subject={item.subject} />
            <TierBadge tier={ex.tier} />
            <Badge tone="neutral">{item.chapterTitle}</Badge>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRightPaneMode('scratchpad')}
              className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2 py-1 text-[11px] font-medium text-accent hover:border-accent"
            >
              <NotebookPen className="h-3 w-3" />
              草稿纸
            </button>
            <button
              type="button"
              onClick={() => void openLesson(item.lessonId)}
              className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2 py-1 text-[11px] text-ink-secondary hover:border-accent"
            >
              回精讲
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-edge-subtle bg-formula p-4 text-sm leading-relaxed text-ink">
          <RichMathText text={ex.stem} />
        </div>

        {ex.type === 'choice' && ex.options && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ex.options.map((opt) => {
              const isPicked = state.choice === opt.key;
              const isRight = opt.key === ex.answer.trim().toUpperCase();
              let bg = 'var(--bg-surface)';
              let border = 'var(--border-subtle)';
              if (state.revealed) {
                if (isRight) {
                  bg = 'var(--accent-emerald-soft)';
                  border = 'var(--accent-emerald)';
                } else if (isPicked && !isRight) {
                  bg = 'var(--accent-crimson-soft)';
                  border = 'var(--accent-crimson)';
                }
              }
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    const ok = opt.key === ex.answer.trim().toUpperCase();
                    setQuizAnswers((p) => ({
                      ...p,
                      [ex.id]: { choice: opt.key, revealed: true, correct: ok },
                    }));
                    void recordExerciseAttempt({ lessonId: item.lessonId, exercise: ex, isCorrect: ok });
                  }}
                  className="flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs text-ink transition-colors hover:border-accent"
                  style={{ backgroundColor: bg, borderColor: border }}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-subtle font-mono-tech text-[10px] font-bold">
                    {opt.key}
                  </span>
                  <span className="min-w-0 flex-1">
                    <RichMathText text={opt.text} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setQuizAnswers((p) => ({
                ...p,
                [ex.id]: { ...p[ex.id], revealed: !state.revealed },
              }))
            }
            className="rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-accent"
          >
            {state.revealed ? '收起解析' : '查看不跳步解析'}
          </button>
          {ex.type !== 'choice' && state.revealed && (
            <>
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers((p) => ({ ...p, [ex.id]: { revealed: true, correct: true } }));
                  void recordExerciseAttempt({ lessonId: item.lessonId, exercise: ex, isCorrect: true });
                }}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-emerald-ink"
                style={{ backgroundColor: 'var(--accent-emerald-soft)' }}
              >
                做对了 ✓
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuizAnswers((p) => ({ ...p, [ex.id]: { revealed: true, correct: false } }));
                  void recordExerciseAttempt({ lessonId: item.lessonId, exercise: ex, isCorrect: false, errorCause: 'strategy' });
                }}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-crimson"
                style={{ backgroundColor: 'var(--accent-crimson-soft)' }}
              >
                记入错题本
              </button>
            </>
          )}
        </div>

        {state.revealed && (
          <div className="space-y-2 border-t border-edge-subtle pt-3 text-xs animate-fade-up">
            <div className="flex items-center gap-2 rounded-xl bg-formula px-3 py-2">
              <strong className="text-ink">标准答案：</strong>
              <MathTex tex={ex.answerLatex} />
            </div>
            <p className="text-ink-secondary">
              <strong className="text-accent">策略分析：</strong>
              <RichMathText text={ex.strategyAnalysis} />
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-ink-secondary">
              {ex.solutionSteps.map((s, sIdx) => (
                <li key={sIdx}>
                  <RichMathText text={s} />
                </li>
              ))}
            </ol>
          </div>
        )}
      </Card>
    );
  };

  const timePlan = manifest?.examTimePlan?.length ? manifest.examTimePlan : DEFAULT_EXAM_TIME_PLAN;

  const tabs: readonly { id: PracticeModeTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'tiered', label: '按章节组卷练', Icon: Layers },
    { id: 'infinite', label: '12 类计算无限练', Icon: RefreshCw },
    { id: 'blind', label: '跨章节混刷综测', Icon: Shuffle },
    { id: 'papers', label: '真题模考与配速', Icon: FileSpreadsheet },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      {/* Mode Tabs */}
      <Card padding="sm" className="flex flex-wrap gap-1.5">
        {tabs.map(({ id, label, Icon }) => {
          const active = practiceTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate('practice', { practiceTab: id })}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
              style={
                active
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
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </Card>

      {/* Tab 1: Chapter Tiered Quiz */}
      {practiceTab === 'tiered' && (
        <div className="space-y-4">
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2.5">
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="min-w-[220px] rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink outline-none focus:border-accent"
            >
              {(manifest?.chapters ?? []).map((ch) => (
                <option key={ch.id} value={ch.id}>
                  第 {ch.order} 章 · {ch.title}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1">
              {([
                ['all', '全部难度'],
                ['basic', '基础夯实'],
                ['reinforce', '强化变式'],
                ['exam', '真题综合'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTierFilter(id)}
                  className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                  style={
                    tierFilter === id
                      ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', color: 'var(--text-inverse)' }
                      : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </Card>

          {chapterExercises.length === 0 ? (
            <Card className="py-10 text-center text-sm text-ink-muted">
              正在加载本章题库或当前难度暂无习题…
            </Card>
          ) : (
            <div className="space-y-4">
              {chapterExercises.map((item, idx) => renderExerciseItem(item, idx))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 12-Type Infinite Calculation Gym */}
      {practiceTab === 'infinite' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {GENERATOR_CATALOG.map((gen) => {
              const active = gen.id === genId;
              return (
                <button
                  key={gen.id}
                  type="button"
                  onClick={() => regenProblem(gen.id)}
                  className="flex flex-col gap-1 rounded-2xl border p-3 text-left transition-colors"
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-primary-soft)', borderColor: 'var(--accent-primary-border)' }
                      : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }
                  }
                >
                  <div className="flex items-center justify-between gap-1">
                    <SubjectBadge subject={gen.subject} />
                    {gen.math1Exclusive && <ExclusiveBadge />}
                  </div>
                  <div className="text-xs font-bold text-ink">{gen.title}</div>
                </button>
              );
            })}
          </div>

          <Card elevated className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="primary">{genProblem.category}</Badge>
                {genProblem.math1Exclusive && <ExclusiveBadge />}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRightPaneMode('scratchpad')}
                  className="inline-flex items-center gap-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-accent hover:border-accent"
                >
                  <NotebookPen className="h-3.5 w-3.5" />
                  右侧演算
                </button>
                <button
                  type="button"
                  onClick={() => regenProblem(genId)}
                  className="inline-flex items-center gap-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-edge-strong"
                >
                  <Dices className="h-3.5 w-3.5" />
                  再生成一题
                </button>
              </div>
            </div>

            <div className="ky-formula-box text-base leading-relaxed text-ink">
              <RichMathText text={genProblem.stem} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={genInput}
                onChange={(e) => setGenInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && genInput.trim()) {
                    const ok = checkGeneratedAnswer(genProblem, genInput);
                    setGenStatus(ok ? 'correct' : 'wrong');
                    setGenShowSteps(true);
                    void recordGeneratedProblemSolved(genProblem.generatorId, genProblem.subject, ok);
                  }
                }}
                placeholder="输入精确结果（如 1/6、pi/4、e^2、-3）…"
                className="min-w-[200px] flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => {
                  if (!genInput.trim()) return;
                  const ok = checkGeneratedAnswer(genProblem, genInput);
                  setGenStatus(ok ? 'correct' : 'wrong');
                  setGenShowSteps(true);
                  void recordGeneratedProblemSolved(genProblem.generatorId, genProblem.subject, ok);
                }}
                className="rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-inverse hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                提交验算
              </button>
              <button
                type="button"
                onClick={() => setGenShowSteps((v) => !v)}
                className="rounded-xl border border-edge bg-surface px-3 py-2.5 text-xs font-medium text-ink-secondary"
              >
                {genShowSteps ? '隐藏步骤' : '查看提示/步骤'}
              </button>
            </div>

            {genStatus !== 'idle' && (
              <div
                className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                style={
                  genStatus === 'correct'
                    ? { backgroundColor: 'var(--accent-emerald-soft)', borderColor: 'var(--accent-emerald-border)', color: 'var(--accent-emerald)' }
                    : { backgroundColor: 'var(--accent-crimson-soft)', borderColor: 'var(--accent-crimson-border)', color: 'var(--accent-crimson)' }
                }
              >
                <span>{genStatus === 'correct' ? '计算完全正确！基本功稳稳扎实。' : '与精确值不一致，核对下方推导步骤。'}</span>
                <button type="button" onClick={() => regenProblem(genId)} className="underline">
                  下一题 →
                </button>
              </div>
            )}

            {genShowSteps && (
              <div className="space-y-2 rounded-2xl border border-edge-subtle bg-subtle p-4 text-xs leading-relaxed">
                <div className="flex items-center gap-2">
                  <strong className="text-ink">精确答案：</strong>
                  <MathTex tex={genProblem.answerLatex} />
                </div>
                <p className="text-ink-secondary">
                  <strong className="text-accent">提示：</strong>
                  <RichMathText text={genProblem.hint} />
                </p>
                <ol className="list-decimal space-y-1.5 pl-5 text-ink-secondary">
                  {genProblem.steps.map((s, idx) => (
                    <li key={idx}>
                      <RichMathText text={s} />
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 3: Blind Interleaved Quiz (Rohrer Interleaving) */}
      {practiceTab === 'blind' && (
        <div className="space-y-4">
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">跨章节盲刷综测（高数 4 + 线代 2 + 概率 2）</h3>
              <p className="text-xs text-ink-muted">打破章节提示，训练真实考场「先识别题型、再调用定理」的条件反射</p>
            </div>
            <button
              type="button"
              onClick={() => setBlindSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              <Shuffle className="h-3.5 w-3.5 text-accent" />
              重新随机混组
            </button>
          </Card>

          {blindQuiz.length === 0 ? (
            <Card className="py-10 text-center text-sm text-ink-muted">正在加载全书题库以生成混刷试卷…</Card>
          ) : (
            <div className="space-y-4">
              {blindQuiz.map((item, idx) => renderExerciseItem(item, idx))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Universal 301 Past-Paper Score Tracker & 180-min Pacing */}
      {practiceTab === 'papers' && (
        <div className="space-y-5">
          {/* Standard 180-min / 150-pt Pacing Guide */}
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-accent" />
                <div>
                  <h3 className="font-editorial text-base font-bold text-ink">
                    考研数学一（301）标准 180 分钟考场配速指南
                  </h3>
                  <p className="text-xs text-ink-muted">
                    满分 150 分 · 10 选择（50 分）+ 6 填空（30 分）+ 6 解答（70 分）
                  </p>
                </div>
              </div>
              <Badge tone="primary" className="font-mono-tech">180 min / 150 pts</Badge>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {timePlan.map((item) => (
                <div key={item.section} className="space-y-1 rounded-2xl border border-edge-subtle bg-subtle p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{item.section}</span>
                    <Badge tone="amber" className="font-mono-tech">{item.minutes} 分钟</Badge>
                  </div>
                  <div className="text-[11px] font-medium text-ink-secondary">
                    {item.questions} {item.points > 0 ? `· ${item.points} 分` : ''}
                  </div>
                  <p className="text-[11px] leading-relaxed text-ink-muted">{item.tactic}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Add Paper Record */}
          <Card>
            <form onSubmit={(e) => void handleSavePaper(e)} className="space-y-3">
              <h3 className="font-editorial text-base font-bold text-ink">登记真题 / 模考卷成绩</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <input
                  type="number"
                  min={2000}
                  max={2035}
                  value={paperYear}
                  onChange={(e) => setPaperYear(Number(e.target.value))}
                  className="rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink"
                  placeholder="年份"
                />
                <input
                  type="text"
                  value={paperTitle}
                  onChange={(e) => setPaperTitle(e.target.value)}
                  className="col-span-2 rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink sm:col-span-1"
                  placeholder="套卷名（选填）"
                />
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={paperScore}
                  onChange={(e) => setPaperScore(Number(e.target.value))}
                  className="rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink"
                  placeholder="得分/150"
                />
                <input
                  type="number"
                  min={30}
                  max={300}
                  value={paperMinutes}
                  onChange={(e) => setPaperMinutes(Number(e.target.value))}
                  className="rounded-xl border border-edge bg-surface px-3 py-2 font-mono-tech text-xs text-ink"
                  placeholder="用时(分钟)"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={paperNote}
                  onChange={(e) => setPaperNote(e.target.value)}
                  placeholder="复盘总结（选填，例如：选填超时 10 分钟，线代大题满分）"
                  className="flex-1 rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  记录成绩
                </button>
              </div>
            </form>
          </Card>

          {/* History */}
          {papers.length === 0 ? (
            <Card className="py-8 text-center text-xs text-ink-muted">
              还没有登记真题/模考成绩；开始刷近 15 年数一真题后可在此跟踪分数走势。
            </Card>
          ) : (
            <div className="space-y-2.5">
              {papers.map((p) => (
                <Card key={p.paperId} padding="sm" className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-ink" />
                      <span className="text-sm font-bold text-ink">{p.title}</span>
                      <Badge tone="primary" className="font-mono-tech font-bold">
                        {p.score ?? '--'} / 150 分
                      </Badge>
                      {p.durationMinutes && (
                        <Badge tone="neutral" className="font-mono-tech">{p.durationMinutes} min</Badge>
                      )}
                    </div>
                    {p.reflection && <p className="text-xs text-ink-muted">{p.reflection}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteExamPaper(p.paperId)}
                    aria-label="删除记录"
                    className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-crimson"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
