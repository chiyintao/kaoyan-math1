import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  Dices,
  FileText,
  HelpCircle,
  Lightbulb,
  List,
  NotebookPen,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { BilibiliVideoPanel } from '@/components/lesson/BilibiliVideoPanel';
import { InlineVisualLab } from '@/components/lesson/InlineVisualLab';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  MasteryPill,
  SubjectBadge,
  SyllabusBadge,
  TierBadge,
} from '@/components/ui/primitives';
import { checkGeneratedAnswer, generateProblem, GENERATOR_CATALOG } from '@/engine/problemGenerator';
import { useMathStore } from '@/stores/useMathStore';
import {
  ERROR_CAUSE_META,
  type ConceptBlock,
  type ConfidenceLevel,
  type ErrorCause,
  type ExerciseTier,
  type GeneratedMathProblem,
  type GeneratorId,
  type LessonExercise,
  type LessonSectionAnchor,
  type WorkedExample,
} from '@/types';

const ANCHOR_ITEMS: readonly { id: LessonSectionAnchor; label: string }[] = [
  { id: 'video', label: '① 网课' },
  { id: 'intuition', label: '② 精讲' },
  { id: 'pitfalls', label: '③ 排雷' },
  { id: 'examples', label: '④ 例题' },
  { id: 'exercises', label: '⑤ 习题' },
];

const ERROR_CAUSES: readonly ErrorCause[] = ['concept', 'strategy', 'calculation', 'misread'];

/* ============================================================================
 * Sub-Component: ConceptBlock Card (Intuition + Definition + Conditions + Expandable Proof + Inline Lab)
 * ========================================================================== */
function ConceptCard({
  concept,
  lessonId,
  chapterId,
  subject,
  isBookmarked,
  isHighlighted,
  onToggleBookmark,
}: {
  concept: ConceptBlock;
  lessonId: string;
  chapterId: string;
  subject: 'calculus' | 'linear' | 'probability';
  isBookmarked: boolean;
  isHighlighted: boolean;
  onToggleBookmark: () => void;
}): React.ReactElement {
  const [proofOpen, setProofOpen] = useState(isHighlighted);

  useEffect(() => {
    if (isHighlighted) setProofOpen(true);
  }, [isHighlighted]);

  return (
    <article
      id={`concept-${concept.id}`}
      className="space-y-4 rounded-2xl border p-5 transition-all"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: isHighlighted ? 'var(--accent-primary)' : 'var(--border-subtle)',
        boxShadow: isHighlighted ? '0 0 0 2px var(--accent-primary-soft)' : 'var(--shadow-sm)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="font-editorial text-base font-bold text-ink sm:text-lg">
              <RichMathText text={concept.title} />
            </h4>
            {concept.math1Exclusive && <ExclusiveBadge />}
            {concept.examFreq && <FreqBadge tier={concept.examFreq} compact />}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            <span className="mr-1.5 font-semibold text-accent">人话直觉：</span>
            <RichMathText text={concept.intuition} />
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleBookmark}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
          style={
            isBookmarked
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
          title={`加入 ${subject === 'calculus' ? '高数' : subject === 'linear' ? '线代' : '概率'} 薄弱定理复查`}
          data-lesson={lessonId}
          data-chapter={chapterId}
        >
          {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
          <span>{isBookmarked ? '已标薄弱' : '标记薄弱定理'}</span>
        </button>
      </div>

      {/* Core Framed KaTeX Formula / Definition */}
      <div className="ky-formula-box math-display-lg">
        <MathTex tex={concept.definitionLatex} display />
      </div>

      {/* Amber Mandatory Validity Conditions */}
      {concept.conditions.length > 0 && (
        <div
          className="space-y-1.5 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            borderColor: 'var(--accent-amber-border)',
          }}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--accent-amber)' }}>
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>适用条件（缺一不可）</span>
          </div>
          <ul className="space-y-1 pl-4 text-xs leading-relaxed text-ink">
            {concept.conditions.map((cond, idx) => (
              <li key={idx} className="list-disc">
                <RichMathText text={cond} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Expandable Step-by-Step Derivation / Proof */}
      {concept.derivationSteps.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-edge-subtle bg-subtle/45">
          <button
            type="button"
            onClick={() => setProofOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-ink hover:bg-subtle"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              {proofOpen ? '收起完整推导 / 证明' : `展开完整推导 / 证明（共 ${concept.derivationSteps.length} 步）`}
            </span>
            {proofOpen ? <ChevronUp className="h-4 w-4 text-ink-muted" /> : <ChevronDown className="h-4 w-4 text-ink-muted" />}
          </button>
          {proofOpen && (
            <ol className="space-y-2 border-t border-edge-subtle px-4 py-3 text-xs leading-relaxed text-ink-secondary">
              {concept.derivationSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface font-mono-tech text-[10px] font-bold text-accent">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <RichMathText text={step} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {/* Secondary Exam Conclusions */}
      {concept.secondaryConclusions && concept.secondaryConclusions.length > 0 && (
        <div className="space-y-2 rounded-xl border border-edge-subtle bg-elevated p-3.5">
          <div className="text-[11px] font-bold text-emerald-ink">高频二级结论（考场省时利器）</div>
          <div className="space-y-2">
            {concept.secondaryConclusions.map((sc, idx) => (
              <div key={idx} className="rounded-xl bg-formula px-3 py-2">
                <div className="text-xs font-semibold text-ink">
                  <RichMathText text={sc.label} />
                </div>
                <div className="my-1 overflow-x-auto">
                  <MathTex tex={sc.latex} />
                </div>
                {sc.note && (
                  <p className="text-[11px] text-ink-muted">
                    <RichMathText text={sc.note} />
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {concept.mnemonic && (
        <p className="rounded-xl bg-subtle px-3 py-2 text-xs text-ink-secondary">
          <strong className="text-ink">记忆口诀：</strong>
          <RichMathText text={concept.mnemonic} />
        </p>
      )}

      {/* Inline Interactive Visual Lab */}
      {concept.visualLabId && <InlineVisualLab labId={concept.visualLabId} />}
    </article>
  );
}

/* ============================================================================
 * Sub-Component: Active-Checkpoint Worked Example
 * ========================================================================== */
function WorkedExampleCard({
  example,
  index,
  completed,
  onMarkCompleted,
}: {
  example: WorkedExample;
  index: number;
  completed: boolean;
  onMarkCompleted: () => void;
}): React.ReactElement {
  const [selectedThinkIdx, setSelectedThinkIdx] = useState<number | null>(null);
  const [solutionRevealed, setSolutionRevealed] = useState(completed);

  const handleChooseThink = (idx: number): void => {
    setSelectedThinkIdx(idx);
    setSolutionRevealed(true);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary" className="font-mono-tech font-bold">
              例题 {index + 1}
            </Badge>
            <h4 className="font-editorial text-base font-bold text-ink">
              <RichMathText text={example.title} />
            </h4>
            {example.sourceTag && <Badge tone="neutral">{example.sourceTag}</Badge>}
          </div>
        </div>
        {completed && (
          <Badge tone="emerald">
            <CheckCircle2 className="h-3 w-3" />
            已看懂
          </Badge>
        )}
      </div>

      {/* Trigger Signals */}
      {example.triggerSignals.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-vermilion">审题信号：</span>
          {example.triggerSignals.map((sig, idx) => (
            <span
              key={idx}
              className="rounded-lg border px-2 py-0.5 text-ink"
              style={{
                backgroundColor: 'var(--accent-vermilion-soft)',
                borderColor: 'var(--accent-vermilion-border)',
              }}
            >
              <RichMathText text={sig} />
            </span>
          ))}
        </div>
      )}

      {/* Problem Stem */}
      <div className="rounded-2xl border border-edge-subtle bg-formula p-4 text-sm leading-relaxed text-ink">
        <RichMathText text={example.stem} />
      </div>

      {/* Active Thinking Checkpoint BEFORE Execution */}
      <div
        className="space-y-2.5 rounded-2xl border p-4"
        style={{
          backgroundColor: 'var(--accent-sky-soft)',
          borderColor: 'var(--accent-sky-border)',
        }}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent-sky)' }}>
          <Lightbulb className="h-4 w-4" />
          <span>动笔前先想一步：关键切入点怎么选？</span>
        </div>
        <p className="text-xs leading-relaxed text-ink">
          <RichMathText text={example.thinkingPrompt} />
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {example.thinkingOptions.map((opt, idx) => {
            const chosen = selectedThinkIdx === idx;
            const isCorrect = idx === example.thinkingCorrectIndex;
            let borderCol = 'var(--border-default)';
            let bgCol = 'var(--bg-surface)';
            if (selectedThinkIdx !== null) {
              if (isCorrect) {
                borderCol = 'var(--accent-emerald)';
                bgCol = 'var(--accent-emerald-soft)';
              } else if (chosen && !isCorrect) {
                borderCol = 'var(--accent-crimson)';
                bgCol = 'var(--accent-crimson-soft)';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleChooseThink(idx)}
                className="rounded-xl border px-3 py-2 text-left text-xs leading-relaxed text-ink transition-colors hover:border-accent"
                style={{ backgroundColor: bgCol, borderColor: borderCol }}
              >
                <RichMathText text={opt} />
              </button>
            );
          })}
        </div>

        {selectedThinkIdx !== null && (
          <div className="rounded-xl bg-surface/85 p-3 text-xs leading-relaxed text-ink-secondary animate-fade-up">
            <strong className={selectedThinkIdx === example.thinkingCorrectIndex ? 'text-emerald-ink' : 'text-vermilion'}>
              {selectedThinkIdx === example.thinkingCorrectIndex ? '思路精准！' : '差一点点，看看为什么选另一个方向：'}
            </strong>
            <RichMathText text={example.thinkingExplanation} />
          </div>
        )}
      </div>

      {/* Reveal / Non-skipping Step-by-Step Solution */}
      {!solutionRevealed ? (
        <button
          type="button"
          onClick={() => setSolutionRevealed(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:border-edge-strong hover:text-ink"
        >
          <ChevronDown className="h-3.5 w-3.5" />
          直接展开完整板书步骤
        </button>
      ) : (
        <div className="space-y-3 border-t border-edge-subtle pt-3 animate-fade-up">
          <div className="space-y-2.5">
            {example.steps.map((step, sIdx) => (
              <div key={sIdx} className="rounded-xl border border-edge-subtle bg-elevated p-3.5">
                <div className="mb-1 flex items-center gap-2 text-xs font-bold text-accent">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-subtle font-mono-tech text-[10px]">
                    {sIdx + 1}
                  </span>
                  <span>
                    <RichMathText text={step.label} />
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  <RichMathText text={step.content} />
                </p>
                {step.latex && (
                  <div className="mt-2 ky-formula-box py-2">
                    <MathTex tex={step.latex} display />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge-subtle bg-formula px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-ink">最终结果：</span>
              <MathTex tex={example.answerLatex} />
            </div>
            <button
              type="button"
              onClick={onMarkCompleted}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={
                completed
                  ? {
                      backgroundColor: 'var(--accent-emerald-soft)',
                      color: 'var(--accent-emerald)',
                    }
                  : {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-inverse)',
                    }
              }
            >
              <Check className="h-3.5 w-3.5" />
              {completed ? '已标记看懂' : '这道例题看懂了'}
            </button>
          </div>

          <p className="rounded-xl bg-subtle px-3.5 py-2.5 text-xs text-ink-secondary">
            <strong className="text-ink">母题迁移总结：</strong>
            <RichMathText text={example.takeaway} />
          </p>
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
 * Sub-Component: Graded Lesson Exercise Card (Hint + Split Scratchpad + Detailed Solution + Distractor Autopsy)
 * ========================================================================== */
function ExerciseCard({
  exercise,
  index,
  lessonId,
  solved,
  conceptTitleMap,
  prerequisiteLessons,
  onOpenConcept,
  onOpenLesson,
  onOpenScratchpad,
  onAttempt,
  onUpdateErrorCause,
}: {
  exercise: LessonExercise;
  index: number;
  lessonId: string;
  solved: boolean;
  conceptTitleMap: Record<string, string>;
  prerequisiteLessons: Array<{ id: string; title: string }>;
  onOpenConcept: (conceptId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenScratchpad: () => void;
  onAttempt: (params: {
    exercise: LessonExercise;
    isCorrect: boolean;
    confidence?: ConfidenceLevel;
    errorCause?: ErrorCause;
  }) => void;
  onUpdateErrorCause: (cause: ErrorCause) => void;
}): React.ReactElement {
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [blankInput, setBlankInput] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel | undefined>(undefined);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [result, setResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [pickedCause, setPickedCause] = useState<ErrorCause | null>(null);

  const normalizeSimple = (s: string): string =>
    s
      .trim()
      .toLowerCase()
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
      .replace(/\\left|\\right|\\,|\\;|\s+/g, '')
      .replace(/\\pi|π/g, 'pi')
      .replace(/\{|\}/g, '')
      .replace(/[，。；]/g, '');

  const handleSubmitChoice = (key: string): void => {
    setSelectedOpt(key);
    const isCorrect = key.toUpperCase() === exercise.answer.trim().toUpperCase();
    setResult(isCorrect ? 'correct' : 'wrong');
    setShowSolution(true);
    onAttempt({ exercise, isCorrect, confidence });
  };

  const handleSubmitBlank = (): void => {
    if (!blankInput.trim()) return;
    const isCorrect =
      normalizeSimple(blankInput) === normalizeSimple(exercise.answer) ||
      normalizeSimple(blankInput) === normalizeSimple(exercise.answerLatex);
    setResult(isCorrect ? 'correct' : 'wrong');
    setShowSolution(true);
    onAttempt({ exercise, isCorrect, confidence });
  };

  const handleSelfCheck = (isCorrect: boolean): void => {
    setResult(isCorrect ? 'correct' : 'wrong');
    setShowSolution(true);
    onAttempt({ exercise, isCorrect, confidence });
  };

  const handlePickCause = (cause: ErrorCause): void => {
    setPickedCause(cause);
    onUpdateErrorCause(cause);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tech text-xs font-bold text-ink-secondary">
            #{index + 1}
          </span>
          <TierBadge tier={exercise.tier} />
          <Badge tone="neutral">
            {exercise.type === 'choice' ? '选择题' : exercise.type === 'blank' ? '填空题' : '解答/证明'}
          </Badge>
          {solved && (
            <Badge tone="emerald">
              <CheckCircle2 className="h-3 w-3" />
              已做对
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-edge-strong"
          >
            <HelpCircle className="h-3 w-3" />
            思路提示
          </button>
          <button
            type="button"
            onClick={onOpenScratchpad}
            className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-subtle px-2.5 py-1 text-[11px] font-medium text-accent hover:border-accent"
          >
            <NotebookPen className="h-3 w-3" />
            草稿纸演算
          </button>
        </div>
      </div>

      {/* Stem */}
      <div className="rounded-2xl border border-edge-subtle bg-formula p-4 text-sm leading-relaxed text-ink">
        <RichMathText text={exercise.stem} />
      </div>

      {/* Hint Drawer */}
      {showHint && (
        <div
          className="rounded-xl border p-3 text-xs leading-relaxed text-ink animate-fade-up"
          style={{
            backgroundColor: 'var(--accent-sky-soft)',
            borderColor: 'var(--accent-sky-border)',
          }}
        >
          <strong style={{ color: 'var(--accent-sky)' }}>思路提示（不剧透）：</strong>
          <RichMathText text={exercise.hint} />
        </div>
      )}

      {/* Optional Pre-Answer Confidence */}
      {result === 'idle' && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
          <span>作答把握度（可选）：</span>
          {([
            ['sure', '稳拿'],
            ['guess', '半猜'],
            ['blank', '没思路'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setConfidence(confidence === id ? undefined : id)}
              className="rounded-full border px-2.5 py-0.5 font-medium transition-colors"
              style={
                confidence === id
                  ? {
                      backgroundColor: 'var(--accent-primary-soft)',
                      borderColor: 'var(--accent-primary-border)',
                      color: 'var(--accent-primary)',
                    }
                  : {
                      backgroundColor: 'transparent',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }
              }
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Interactive Inputs */}
      {exercise.type === 'choice' && exercise.options && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {exercise.options.map((opt) => {
            const isSelected = selectedOpt === opt.key;
            const isRightAns = opt.key === exercise.answer.trim().toUpperCase();
            let bg = 'var(--bg-surface)';
            let border = 'var(--border-subtle)';
            if (result !== 'idle') {
              if (isRightAns) {
                bg = 'var(--accent-emerald-soft)';
                border = 'var(--accent-emerald)';
              } else if (isSelected && !isRightAns) {
                bg = 'var(--accent-crimson-soft)';
                border = 'var(--accent-crimson)';
              }
            }
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSubmitChoice(opt.key)}
                className="flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs leading-relaxed text-ink transition-colors hover:border-accent"
                style={{ backgroundColor: bg, borderColor: border }}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-subtle font-mono-tech text-[11px] font-bold">
                  {opt.key}
                </span>
                <div className="min-w-0 flex-1">
                  <RichMathText text={opt.text} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {exercise.type === 'blank' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={blankInput}
            onChange={(e) => setBlankInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmitBlank()}
            placeholder="输入你的最终答案（如 1/2、pi/4、e^2）…"
            className="min-w-[200px] flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={handleSubmitBlank}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            核对答案
          </button>
          <button
            type="button"
            onClick={() => setShowSolution((v) => !v)}
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink-secondary hover:border-edge-strong"
          >
            {showSolution ? '收起解析' : '直接看解析'}
          </button>
        </div>
      )}

      {exercise.type === 'solution' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSolution((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {showSolution ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {showSolution ? '收起超详细分步解析' : '在草稿纸做完后，查看超详细分步解析'}
          </button>
          {showSolution && (
            <>
              <button
                type="button"
                onClick={() => handleSelfCheck(true)}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-emerald-soft)',
                  borderColor: 'var(--accent-emerald-border)',
                  color: 'var(--accent-emerald)',
                }}
              >
                完全做对 ✓
              </button>
              <button
                type="button"
                onClick={() => handleSelfCheck(false)}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-crimson-soft)',
                  borderColor: 'var(--accent-crimson-border)',
                  color: 'var(--accent-crimson)',
                }}
              >
                没做出 / 记入错题
              </button>
            </>
          )}
        </div>
      )}

      {/* Result Banner + 4-Button Error-Cause Selector */}
      {result === 'correct' && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--accent-emerald-soft)',
            borderColor: 'var(--accent-emerald-border)',
            color: 'var(--accent-emerald)',
          }}
        >
          <span>回答正确！建议再瞄一眼「常见易错点」巩固。</span>
          <button
            type="button"
            onClick={() => handleSelfCheck(false)}
            className="text-[11px] underline opacity-85 hover:opacity-100"
          >
            其实我是猜对的，记入错题
          </button>
        </div>
      )}

      {result === 'wrong' && (
        <div
          className="space-y-2.5 rounded-xl border p-3.5 animate-fade-up"
          style={{
            backgroundColor: 'var(--accent-crimson-soft)',
            borderColor: 'var(--accent-crimson-border)',
          }}
        >
          <div className="text-xs font-bold" style={{ color: 'var(--accent-crimson)' }}>
            已自动加入「错题复盘」！请选择这次卡住的真实原因，方便 FSRS 精准安排重做：
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ERROR_CAUSES.map((cause) => {
              const meta = ERROR_CAUSE_META[cause];
              const active = pickedCause === cause;
              return (
                <button
                  key={cause}
                  type="button"
                  onClick={() => handlePickCause(cause)}
                  className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-crimson)',
                          borderColor: 'var(--accent-crimson)',
                          color: 'var(--text-inverse)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--accent-crimson-border)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
          {pickedCause === 'concept' && prerequisiteLessons.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink">
              <span className="font-semibold text-vermilion">建议回补前置课：</span>
              {prerequisiteLessons.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onOpenLesson(pl.id)}
                  className="rounded-lg border border-edge bg-surface px-2 py-0.5 font-medium text-accent hover:border-accent"
                >
                  {pl.title} →
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detailed Non-Skipping Solution Accordion */}
      {(showSolution || result !== 'idle') && (
        <div className="space-y-3 border-t border-edge-subtle pt-4 animate-fade-up">
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-formula px-3.5 py-2.5 text-xs">
            <span className="font-bold text-ink">标准答案：</span>
            <MathTex tex={exercise.answerLatex} />
          </div>

          <div className="rounded-xl border border-edge-subtle bg-elevated p-3.5 text-xs leading-relaxed text-ink-secondary">
            <strong className="text-accent">解题策略分析：</strong>
            <RichMathText text={exercise.strategyAnalysis} />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-ink">逐行不跳步解析：</div>
            <ol className="space-y-2 text-xs leading-relaxed text-ink-secondary">
              {exercise.solutionSteps.map((step, idx) => (
                <li key={idx} className="flex gap-2.5 rounded-xl bg-subtle/50 px-3 py-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface font-mono-tech text-[10px] font-bold text-accent">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <RichMathText text={step} />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* MCQ Option Autopsy */}
          {exercise.type === 'choice' && exercise.optionAnalyses && (
            <div className="space-y-1.5 rounded-xl border border-edge-subtle bg-surface p-3.5">
              <div className="text-xs font-bold text-ink">选项逐项剖析（为什么错项不能选）：</div>
              <div className="space-y-1.5 text-xs text-ink-secondary">
                {(['A', 'B', 'C', 'D'] as const).map((k) => {
                  const text = exercise.optionAnalyses?.[k];
                  if (!text) return null;
                  const isCorrect = k === exercise.answer.trim().toUpperCase();
                  return (
                    <div key={k} className="flex gap-2 leading-relaxed">
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono-tech text-[10px] font-bold"
                        style={
                          isCorrect
                            ? { backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }
                            : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
                        }
                      >
                        {k}
                      </span>
                      <div className="min-w-0 flex-1">
                        <RichMathText text={text} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {exercise.commonMistakes.length > 0 && (
            <div
              className="space-y-1 rounded-xl border p-3 text-xs leading-relaxed text-ink"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                borderColor: 'var(--accent-amber-border)',
              }}
            >
              <div className="font-bold" style={{ color: 'var(--accent-amber)' }}>考场常见失误提醒</div>
              <ul className="list-disc space-y-1 pl-4">
                {exercise.commonMistakes.map((m, idx) => (
                  <li key={idx}>
                    <RichMathText text={m} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {exercise.relatedConceptIds && exercise.relatedConceptIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted" data-lesson={lessonId}>
              <span>对应知识点回看：</span>
              {exercise.relatedConceptIds.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onOpenConcept(cid)}
                  className="rounded-lg border border-edge-subtle bg-subtle px-2 py-0.5 font-medium text-accent hover:border-accent"
                >
                  <RichMathText text={conceptTitleMap[cid] ?? cid} /> ↑
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
 * Sub-Component: Inline Infinite Calculation Drill Panel inside LessonClassroom
 * ========================================================================== */
function InlineGeneratorPanel({
  generatorIds,
  onSolved,
}: {
  generatorIds: GeneratorId[];
  onSolved: (genId: GeneratorId, subject: 'calculus' | 'linear' | 'probability', ok: boolean) => void;
}): React.ReactElement {
  const [selectedId, setSelectedId] = useState<GeneratorId>(generatorIds[0]);
  const [problem, setProblem] = useState<GeneratedMathProblem>(() => generateProblem(generatorIds[0]));
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showSteps, setShowSteps] = useState(false);

  const regen = (id: GeneratorId = selectedId): void => {
    setSelectedId(id);
    setProblem(generateProblem(id));
    setInput('');
    setChecked('idle');
    setShowSteps(false);
  };

  const handleCheck = (): void => {
    if (!input.trim()) return;
    const ok = checkGeneratedAnswer(problem, input);
    setChecked(ok ? 'correct' : 'wrong');
    setShowSteps(true);
    onSolved(problem.generatorId, problem.subject, ok);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {generatorIds.map((gid) => {
            const meta = GENERATOR_CATALOG.find((g) => g.id === gid);
            return (
              <button
                key={gid}
                type="button"
                onClick={() => regen(gid)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={
                  selectedId === gid
                    ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', color: 'var(--text-inverse)' }
                    : { backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                }
              >
                {meta?.title ?? gid}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => regen(selectedId)}
          className="inline-flex items-center gap-1 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
        >
          <Dices className="h-3.5 w-3.5" />
          换一道新题
        </button>
      </div>

      <div className="ky-formula-box text-sm leading-relaxed text-ink">
        <RichMathText text={problem.stem} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
          placeholder="输入精确值（如 1/6、pi/4、e^2、-3）"
          className="min-w-[200px] flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-accent"
        />
        <button
          type="button"
          onClick={handleCheck}
          className="rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse hover:opacity-90"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          验算
        </button>
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink-secondary"
        >
          {showSteps ? '收起步骤' : '看步骤'}
        </button>
      </div>

      {checked !== 'idle' && (
        <div
          className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
          style={
            checked === 'correct'
              ? { backgroundColor: 'var(--accent-emerald-soft)', borderColor: 'var(--accent-emerald-border)', color: 'var(--accent-emerald)' }
              : { backgroundColor: 'var(--accent-crimson-soft)', borderColor: 'var(--accent-crimson-border)', color: 'var(--accent-crimson)' }
          }
        >
          {checked === 'correct' ? '计算精准！点击「换一道新题」继续练手感。' : '计算结果不一致，展开步骤核对符号与系数。'}
        </div>
      )}

      {showSteps && (
        <div className="space-y-2 rounded-xl border border-edge-subtle bg-subtle/50 p-3.5 text-xs">
          <div className="flex items-center gap-2">
            <strong className="text-ink">答案：</strong>
            <MathTex tex={problem.answerLatex} />
          </div>
          <ol className="list-decimal space-y-1.5 pl-4 text-ink-secondary">
            {problem.steps.map((s, idx) => (
              <li key={idx}>
                <RichMathText text={s} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}

/* ============================================================================
 * Main Route: LessonClassroom (The Crown Jewel 6-Step Single-Page Class)
 * ========================================================================== */
export function LessonClassroom(): React.ReactElement {
  const manifest = useMathStore((s) => s.manifest);
  const activeLessonId = useMathStore((s) => s.activeLessonId);
  const lessonsById = useMathStore((s) => s.lessonsById);
  const lessonProgressMap = useMathStore((s) => s.lessonProgressMap);
  const videoBindingsMap = useMathStore((s) => s.videoBindingsMap);
  const weakTheoremsMap = useMathStore((s) => s.weakTheoremsMap);
  const focusedConceptId = useMathStore((s) => s.focusedConceptId);
  const rightPaneMode = useMathStore((s) => s.rightPaneMode);

  const openLesson = useMathStore((s) => s.openLesson);
  const navigate = useMathStore((s) => s.navigate);
  const setRightPaneMode = useMathStore((s) => s.setRightPaneMode);
  const toggleLessonVideoWatched = useMathStore((s) => s.toggleLessonVideoWatched);
  const toggleLessonReadingDone = useMathStore((s) => s.toggleLessonReadingDone);
  const markExampleCompleted = useMathStore((s) => s.markExampleCompleted);
  const recordPitfallResult = useMathStore((s) => s.recordPitfallResult);
  const recordExerciseAttempt = useMathStore((s) => s.recordExerciseAttempt);
  const updateMistake = useMathStore((s) => s.updateMistake);
  const recordGeneratedProblemSolved = useMathStore((s) => s.recordGeneratedProblemSolved);
  const toggleWeakTheorem = useMathStore((s) => s.toggleWeakTheorem);
  const showToast = useMathStore((s) => s.showToast);

  const [outlineOpen, setOutlineOpen] = useState(false);
  const [exerciseTab, setExerciseTab] = useState<'all' | ExerciseTier | 'infinite'>('all');
  const [pitfallAnswers, setPitfallAnswers] = useState<Record<string, boolean>>({});

  const targetLessonId = activeLessonId ?? 'les-01-01';
  const lesson = lessonsById[targetLessonId];

  // Auto-load lesson module if opened directly via sidebar nav
  useEffect(() => {
    if (!lesson && manifest) {
      void openLesson(targetLessonId);
    }
  }, [lesson, manifest, targetLessonId, openLesson]);

  // Reset local interactive state when switching lessons
  useEffect(() => {
    setExerciseTab('all');
    setPitfallAnswers({});
  }, [targetLessonId]);

  // Scroll smoothly to focused concept block if coming from Handbook or Ctrl+K
  useEffect(() => {
    if (!focusedConceptId || !lesson) return;
    const t = window.setTimeout(() => {
      document.getElementById(`concept-${focusedConceptId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
    return () => window.clearTimeout(t);
  }, [focusedConceptId, lesson]);

  const flatLessons = useMemo(() => {
    if (!manifest) return [];
    const list: Array<{ id: string; title: string; chapterId: string; chapterTitle: string; chapterOrder: number; order: number; courseTitle: string }> = [];
    for (const ch of manifest.chapters) {
      const course = manifest.courses.find((c) => c.id === ch.courseSubject);
      for (const l of ch.lessons) {
        list.push({
          id: l.id,
          title: l.title,
          chapterId: ch.id,
          chapterTitle: ch.title,
          chapterOrder: ch.order,
          order: l.order,
          courseTitle: course?.shortTitle ?? '',
        });
      }
    }
    return list;
  }, [manifest]);

  const currentIdx = flatLessons.findIndex((x) => x.id === targetLessonId);
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null;
  const currentMeta = currentIdx >= 0 ? flatLessons[currentIdx] : null;

  const progress = lessonProgressMap[targetLessonId];
  const videoBinding = videoBindingsMap[targetLessonId];

  const conceptTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of lesson?.concepts ?? []) map[c.id] = c.title;
    return map;
  }, [lesson]);

  const extraVisualLabs = useMemo(() => {
    if (!lesson) return [];
    const usedInConcepts = new Set(lesson.concepts.map((c) => c.visualLabId).filter(Boolean));
    return lesson.visualLabIds.filter((labId) => !usedInConcepts.has(labId));
  }, [lesson]);

  const prerequisiteLessons = useMemo(() => {
    if (!lesson) return [];
    return lesson.prerequisites.map((pid) => {
      const found = flatLessons.find((x) => x.id === pid);
      return { id: pid, title: found ? `${found.chapterOrder}.${found.order} ${found.title}` : pid };
    });
  }, [lesson, flatLessons]);

  const filteredExercises = useMemo(() => {
    if (!lesson) return [];
    if (exerciseTab === 'all' || exerciseTab === 'infinite') return lesson.exercises;
    return lesson.exercises.filter((e) => e.tier === exerciseTab);
  }, [lesson, exerciseTab]);

  const scrollToSection = (id: LessonSectionAnchor): void => {
    document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!manifest || !lesson) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-32 rounded-3xl ky-skeleton" />
        <div className="h-44 rounded-2xl ky-skeleton" />
        <div className="h-64 rounded-2xl ky-skeleton" />
      </div>
    );
  }

  const stageStatus = progress?.masteryStatus ?? 'not_started';

  return (
    <div className="relative mx-auto max-w-4xl space-y-6 pb-16">
      {/* Collapsible 25-Chapter Outline Drawer */}
      {outlineOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/35 backdrop-blur-[1px]"
          onClick={() => setOutlineOpen(false)}
        >
          <aside
            className="flex h-full w-80 max-w-[86vw] flex-col border-r border-edge bg-elevated shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-edge-subtle px-4 py-3.5">
              <div className="flex items-center gap-2 font-editorial text-sm font-bold text-ink">
                <BookOpen className="h-4 w-4 text-accent" />
                <span>25 章课程目录</span>
              </div>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                aria-label="关闭目录"
                className="rounded-lg p-1 text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              {manifest.chapters.map((ch) => (
                <div key={ch.id} className="space-y-1">
                  <div className="px-2 text-[11px] font-bold text-ink-muted">
                    第 {ch.order} 章 · {ch.title}
                  </div>
                  {ch.lessons.map((l) => {
                    const active = l.id === lesson.id;
                    const done = lessonProgressMap[l.id]?.masteryStatus === 'mastered';
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          void openLesson(l.id);
                          setOutlineOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-primary-soft)',
                                color: 'var(--accent-primary)',
                                fontWeight: 600,
                              }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        <span className="truncate">
                          {ch.order}.{l.order} {l.title}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-ink" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Sticky Section Anchor & Quick Controls Bar */}
      <div
        className="sticky top-15 z-10 -mx-1 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-edge-subtle px-3 py-2 backdrop-blur-md"
        style={{ backgroundColor: 'var(--bg-glass)' }}
      >
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setOutlineOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-edge-subtle bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:border-accent"
          >
            <List className="h-3.5 w-3.5 text-accent" />
            <span>目录</span>
          </button>
          <span className="mx-1 hidden h-4 w-px bg-edge-default sm:block" />
          {ANCHOR_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="rounded-lg px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRightPaneMode(rightPaneMode === 'scratchpad' ? 'closed' : 'scratchpad')}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
            style={
              rightPaneMode === 'scratchpad'
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    borderColor: 'var(--accent-primary)',
                    color: 'var(--text-inverse)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }
            }
          >
            <NotebookPen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">边看边算</span>
          </button>
          <button
            type="button"
            onClick={() => setRightPaneMode(rightPaneMode === 'notes' ? 'closed' : 'notes')}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
            style={
              rightPaneMode === 'notes'
                ? {
                    backgroundColor: 'var(--accent-emerald)',
                    borderColor: 'var(--accent-emerald)',
                    color: 'var(--text-inverse)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">笔记</span>
          </button>
        </div>
      </div>

      {/* Step 0: Breadcrumb & Lesson Header */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <button
            type="button"
            onClick={() => navigate('curriculum')}
            className="hover:text-accent"
          >
            {currentMeta?.courseTitle || '课程大纲'}
          </button>
          <ChevronRight className="h-3 w-3" />
          <span>
            第 {currentMeta?.chapterOrder} 章 · {currentMeta?.chapterTitle}
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-editorial text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {currentMeta ? `${currentMeta.chapterOrder}.${currentMeta.order} ` : ''}
              {lesson.title}
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">{lesson.subtitle}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <SubjectBadge subject={lesson.subject} />
              <SyllabusBadge level={lesson.syllabusRequirement} />
              <FreqBadge tier={lesson.examFreq} />
              {lesson.math1Exclusive && <ExclusiveBadge />}
              <MasteryPill status={stageStatus} />
              <Badge tone="neutral">
                <Clock className="h-3 w-3" />
                约 {lesson.estimatedMinutes} 分钟
              </Badge>
            </div>
          </div>
        </div>

        {/* Clickable Prerequisites */}
        {prerequisiteLessons.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            <span>前置依赖：</span>
            {prerequisiteLessons.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => void openLesson(p.id)}
                className="rounded-lg border border-edge-subtle bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent"
              >
                {p.title}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Step 1: Companion Bilibili Video Panel */}
      <section id="sec-video" className="scroll-mt-32">
        <BilibiliVideoPanel
          key={lesson.id}
          lesson={lesson}
          chapterTitle={currentMeta?.chapterTitle ?? lesson.title}
          videoWatched={Boolean(progress?.videoWatched)}
          binding={videoBinding}
          onToggleWatched={() => void toggleLessonVideoWatched(lesson.id)}
        />
      </section>

      {/* Step 2: Intuition Callout + Core Concept Blocks & Proofs + Inline Visual Labs */}
      <section id="sec-intuition" className="scroll-mt-32 space-y-4">
        <div
          className="space-y-3 rounded-3xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-formula)',
            borderColor: 'var(--accent-primary-border)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-bold text-accent">
            <Sparkles className="h-4 w-4" />
            <span>② 人话直觉引入 & 学习目标</span>
          </div>
          <p className="text-sm leading-relaxed text-ink">
            <RichMathText text={lesson.intuition} />
          </p>
          <div className="grid grid-cols-1 gap-1.5 border-t border-edge-subtle pt-3 sm:grid-cols-2">
            {lesson.learningObjectives.map((obj, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-ink-secondary">
                <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-ink" />
                <span>
                  <RichMathText text={obj} />
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Concept Cards */}
        <div className="space-y-4">
          {lesson.concepts.map((concept) => (
            <ConceptCard
              key={concept.id}
              concept={concept}
              lessonId={lesson.id}
              chapterId={lesson.chapterId}
              subject={lesson.subject}
              isBookmarked={Boolean(weakTheoremsMap[concept.id])}
              isHighlighted={focusedConceptId === concept.id}
              onToggleBookmark={() => {
                void toggleWeakTheorem({
                  conceptId: concept.id,
                  lessonId: lesson.id,
                  chapterId: lesson.chapterId,
                  subject: lesson.subject,
                  title: concept.title,
                }).then((added) =>
                  showToast(
                    added ? '已加入「薄弱定理复查」' : '已从薄弱定理移出',
                    added ? 'success' : 'info',
                  ),
                );
              }}
            />
          ))}
        </div>

        {/* Any additional lesson-level visual labs not bound to a specific concept */}
        {extraVisualLabs.map((labId) => (
          <InlineVisualLab key={labId} labId={labId} />
        ))}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void toggleLessonReadingDone(lesson.id)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors"
            style={
              progress?.readingDone
                ? {
                    backgroundColor: 'var(--accent-emerald-soft)',
                    borderColor: 'var(--accent-emerald-border)',
                    color: 'var(--accent-emerald)',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-primary)',
                  }
            }
          >
            {progress?.readingDone ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
            <span>{progress?.readingDone ? '已完成核心概念与推导阅读' : '标记本节精讲已读完'}</span>
          </button>
        </div>
      </section>

      {/* Step 3: Instant Conceptual Pitfalls (随堂概念排雷) */}
      <section id="sec-pitfalls" className="scroll-mt-32 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-amber-ink" />
          <h2 className="font-editorial text-xl font-bold text-ink">③ 随堂概念排雷（判断真假）</h2>
        </div>

        <div className="space-y-3">
          {lesson.pitfalls.map((pit) => {
            const picked = pitfallAnswers[pit.id];
            const answered = picked !== undefined;
            const correct = answered && picked === pit.isTrue;
            return (
              <Card key={pit.id} className="space-y-3">
                <div className="text-xs font-bold text-ink-muted">
                  <RichMathText text={pit.title} />
                </div>
                <p className="text-sm font-medium leading-relaxed text-ink">
                  命题：<RichMathText text={pit.statement} />
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPitfallAnswers((p) => ({ ...p, [pit.id]: true }));
                      void recordPitfallResult(lesson.id, pit.id, true === pit.isTrue, 'concept');
                    }}
                    className="rounded-xl border px-4 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      answered && picked === true
                        ? {
                            backgroundColor: pit.isTrue ? 'var(--accent-emerald)' : 'var(--accent-crimson)',
                            borderColor: pit.isTrue ? 'var(--accent-emerald)' : 'var(--accent-crimson)',
                            color: 'var(--text-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-default)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    正确 ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPitfallAnswers((p) => ({ ...p, [pit.id]: false }));
                      void recordPitfallResult(lesson.id, pit.id, false === pit.isTrue, 'concept');
                    }}
                    className="rounded-xl border px-4 py-1.5 text-xs font-semibold transition-colors"
                    style={
                      answered && picked === false
                        ? {
                            backgroundColor: !pit.isTrue ? 'var(--accent-emerald)' : 'var(--accent-crimson)',
                            borderColor: !pit.isTrue ? 'var(--accent-emerald)' : 'var(--accent-crimson)',
                            color: 'var(--text-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-default)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    错误 ✗
                  </button>
                </div>

                {answered && (
                  <div className="space-y-2 rounded-2xl border border-edge-subtle bg-formula p-3.5 text-xs leading-relaxed animate-fade-up">
                    <div className={`font-bold ${correct ? 'text-emerald-ink' : 'text-crimson'}`}>
                      {correct ? '判断准确！' : '踩坑啦！'}该命题为「{pit.isTrue ? '正确' : '错误'}」。
                    </div>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">常见误区：</strong>
                      <RichMathText text={pit.myth} />
                    </p>
                    <p className="text-ink">
                      <strong>严格剖析：</strong>
                      <RichMathText text={pit.truth} />
                    </p>
                    {pit.counterexampleLatex && (
                      <div className="ky-formula-box py-2">
                        <MathTex tex={pit.counterexampleLatex} display />
                      </div>
                    )}
                    <p className="text-vermilion">
                      <strong>考场口诀：</strong>
                      <RichMathText text={pit.examTip} />
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Step 4: Worked Examples (典型例题逐行精讲) */}
      <section id="sec-examples" className="scroll-mt-32 space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-accent" />
          <h2 className="font-editorial text-xl font-bold text-ink">④ 典型例题逐行精讲</h2>
        </div>

        <div className="space-y-4">
          {lesson.workedExamples.map((ex, idx) => (
            <WorkedExampleCard
              key={ex.id}
              example={ex}
              index={idx}
              completed={Boolean(progress?.examplesCompleted.includes(ex.id))}
              onMarkCompleted={() => void markExampleCompleted(lesson.id, ex.id)}
            />
          ))}
        </div>
      </section>

      {/* Step 5: Graded Lesson Exercises + Optional Inline Infinite Generator */}
      <section id="sec-exercises" className="scroll-mt-32 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-vermilion" />
            <h2 className="font-editorial text-xl font-bold text-ink">⑤ 分层随堂习题</h2>
          </div>

          <div className="flex flex-wrap gap-1">
            {([
              ['all', `全部 (${lesson.exercises.length})`],
              ['basic', '基础夯实'],
              ['reinforce', '强化变式'],
              ['exam', '真题综合'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setExerciseTab(id)}
                className="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                style={
                  exerciseTab === id
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        borderColor: 'var(--accent-primary)',
                        color: 'var(--text-inverse)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                {label}
              </button>
            ))}
            {lesson.generatorIds.length > 0 && (
              <button
                type="button"
                onClick={() => setExerciseTab('infinite')}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                style={
                  exerciseTab === 'infinite'
                    ? {
                        backgroundColor: 'var(--accent-emerald)',
                        borderColor: 'var(--accent-emerald)',
                        color: 'var(--text-inverse)',
                      }
                    : {
                        backgroundColor: 'var(--accent-emerald-soft)',
                        borderColor: 'var(--accent-emerald-border)',
                        color: 'var(--accent-emerald)',
                      }
                }
              >
                <RefreshCw className="h-3 w-3" />
                无限计算练
              </button>
            )}
          </div>
        </div>

        {exerciseTab === 'infinite' && lesson.generatorIds.length > 0 ? (
          <InlineGeneratorPanel
            key={lesson.id}
            generatorIds={lesson.generatorIds}
            onSolved={(genId, subject, ok) =>
              void recordGeneratedProblemSolved(genId, subject, ok)
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredExercises.map((ex, idx) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                index={idx}
                lessonId={lesson.id}
                solved={Boolean(progress?.exercisesSolved.includes(ex.id))}
                conceptTitleMap={conceptTitleMap}
                prerequisiteLessons={prerequisiteLessons}
                onOpenConcept={(cid) => {
                  document.getElementById(`concept-${cid}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                }}
                onOpenLesson={(lid) => void openLesson(lid)}
                onOpenScratchpad={() => setRightPaneMode('scratchpad')}
                onAttempt={(params) =>
                  void recordExerciseAttempt({
                    lessonId: lesson.id,
                    ...params,
                  })
                }
                onUpdateErrorCause={(cause) =>
                  void updateMistake(ex.id, { errorCause: cause })
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Step 6: Summary & Prev/Next Lesson Footer */}
      <Card elevated className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-lg font-bold text-ink">⑥ 本节小结与自检清单</h2>
          <MasteryPill status={stageStatus} />
        </div>
        <ul className="space-y-1.5 text-sm leading-relaxed text-ink-secondary">
          {lesson.summaryPoints.map((pt, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-ink" />
              <span>
                <RichMathText text={pt} />
              </span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2.5 border-t border-edge-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => void openLesson(prevLesson.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-edge bg-surface px-4 py-2.5 text-left text-xs font-medium text-ink-secondary transition-colors hover:border-edge-strong hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="truncate">
                上一节：{prevLesson.chapterOrder}.{prevLesson.order} {prevLesson.title}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('curriculum')}
              className="inline-flex items-center gap-2 rounded-xl border border-edge bg-surface px-4 py-2.5 text-xs font-medium text-ink-secondary hover:border-edge-strong"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回课程大纲</span>
            </button>
          )}

          {nextLesson ? (
            <button
              type="button"
              onClick={() => void openLesson(nextLesson.id)}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <span className="truncate">
                下一节：{nextLesson.chapterOrder}.{nextLesson.order} {nextLesson.title}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('practice', { practiceTab: 'papers' })}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-ink-inverse"
              style={{ backgroundColor: 'var(--accent-emerald)' }}
            >
              <span>恭喜学完全部 70 节！前往真题模考</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
