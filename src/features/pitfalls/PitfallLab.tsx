import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { MathTex, RichMathText } from '@/components/math/MathTex';
import {
  Badge,
  Card,
  ExclusiveBadge,
  FreqBadge,
  SubjectBadge,
} from '@/components/ui/primitives';
import { soundEngine } from '@/audio/soundEngine';
import { useMathStore } from '@/stores/useMathStore';
import type { MathSubject, PitfallTrap } from '@/types';

export function PitfallLab(): React.ReactElement {
  const pitfalls = useMathStore((s) => s.pitfalls);
  const settings = useMathStore((s) => s.settings);
  const recordPitfallAttempt = useMathStore((s) => s.recordPitfallAttempt);

  const [subject, setSubject] = useState<MathSubject | 'all'>('all');
  const [exclusiveOnly, setExclusiveOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [userGuess, setUserGuess] = useState<boolean | null>(null);
  const [combo, setCombo] = useState(0);
  const [stats, setStats] = useState({ done: 0, correct: 0 });
  const shownAtRef = useRef<number>(Date.now());

  const pool = useMemo<PitfallTrap[]>(() => {
    return pitfalls.filter((p) => {
      if (subject !== 'all' && p.subject !== subject) return false;
      if (exclusiveOnly && !p.math1Exclusive) return false;
      return true;
    });
  }, [pitfalls, subject, exclusiveOnly]);

  const current = pool[index % Math.max(1, pool.length)];

  const handleJudge = async (guess: boolean): Promise<void> => {
    if (!current || userGuess !== null) return;
    const correct = guess === current.isTrue;
    const elapsedMs = Math.max(0, Date.now() - shownAtRef.current);
    setUserGuess(guess);
    setStats((s) => ({ done: s.done + 1, correct: s.correct + (correct ? 1 : 0) }));
    if (correct) {
      setCombo((c) => c + 1);
      soundEngine.playEffect('correct', settings.soundEffects);
    } else {
      setCombo(0);
      soundEngine.playEffect('wrong', settings.soundEffects);
    }
    await recordPitfallAttempt(current.id, correct, correct ? undefined : 'concept', elapsedMs);
  };

  const handleNext = (): void => {
    setIndex((i) => (pool.length > 0 ? (i + 1) % pool.length : 0));
    setUserGuess(null);
    shownAtRef.current = Date.now();
  };

  const handleFilterChange = (nextSubj: MathSubject | 'all'): void => {
    setSubject(nextSubj);
    setIndex(0);
    setUserGuess(null);
    shownAtRef.current = Date.now();
  };

  const accuracy = stats.done > 0 ? Math.round((stats.correct / stats.done) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      {/* Filter & Streak Strip */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
                onClick={() => handleFilterChange(val)}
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
              onClick={() => {
                setExclusiveOnly((v) => !v);
                setIndex(0);
                setUserGuess(null);
              }}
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
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-xs">
            {combo >= 2 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold animate-combo-pop"
                style={{
                  backgroundColor: 'var(--accent-vermilion-soft)',
                  color: 'var(--accent-vermilion)',
                }}
              >
                <Flame className="h-3 w-3" />
                ×{combo}
              </span>
            )}
            <span className="text-ink-muted">
              {stats.done > 0 ? `正确率 ${accuracy}%` : `共 ${pool.length} 条陷阱`}
            </span>
          </div>
        </div>
      </Card>

      {!current ? (
        <Card elevated padding="lg" className="text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-ink-muted" />
          <p className="mt-3 text-sm text-ink-muted">当前筛选下暂无概念陷阱题目。</p>
          <button
            type="button"
            onClick={() => {
              setSubject('all');
              setExclusiveOnly(false);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置筛选
          </button>
        </Card>
      ) : (
        <Card elevated padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <SubjectBadge subject={current.subject} />
              <Badge tone="neutral">{current.chapter}</Badge>
              <FreqBadge tier={current.examFreq} compact />
              {current.math1Exclusive && <ExclusiveBadge />}
            </div>
            <span className="font-mono-tech text-xs text-ink-muted">
              {(index % pool.length) + 1} / {pool.length}
            </span>
          </div>

          <div>
            <h2 className="font-editorial text-lg font-bold text-ink sm:text-xl">
              <RichMathText text={current.title} />
            </h2>
            <div className="mt-4 rounded-2xl border border-edge-subtle bg-formula p-6 text-center text-base leading-relaxed text-ink">
              <RichMathText text={current.statement} />
            </div>
          </div>

          {/* True / False Fast Judgment Buttons */}
          {userGuess === null ? (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => void handleJudge(true)}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 py-4 text-base font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  backgroundColor: 'var(--accent-emerald-soft)',
                  borderColor: 'var(--accent-emerald-border)',
                  color: 'var(--accent-emerald)',
                }}
              >
                <CheckCircle2 className="h-5 w-5" />
                命题为真
              </button>
              <button
                type="button"
                onClick={() => void handleJudge(false)}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 py-4 text-base font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  backgroundColor: 'var(--accent-crimson-soft)',
                  borderColor: 'var(--accent-crimson-border)',
                  color: 'var(--accent-crimson)',
                }}
              >
                <XCircle className="h-5 w-5" />
                命题为假（有反例）
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-t border-edge-subtle pt-4 animate-fade-up">
              <div className="flex flex-wrap items-center gap-2">
                {userGuess === current.isTrue ? (
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    判断正确！
                  </Badge>
                ) : (
                  <Badge tone="crimson">
                    <XCircle className="h-3.5 w-3.5" />
                    踩坑了！已记入错题本
                  </Badge>
                )}
                <Badge tone={current.isTrue ? 'emerald' : 'vermilion'}>
                  真相：{current.isTrue ? '真命题' : '假命题'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-edge-subtle bg-subtle p-4 text-xs leading-relaxed">
                  <div className="mb-1.5 font-bold text-ink-secondary">常见直觉错觉</div>
                  <p className="text-ink-secondary">
                    <RichMathText text={current.myth} />
                  </p>
                </div>

                <div
                  className="rounded-2xl border p-4 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--accent-emerald-soft)',
                    borderColor: 'var(--accent-emerald-border)',
                  }}
                >
                  <div className="mb-1.5 font-bold" style={{ color: 'var(--accent-emerald)' }}>
                    严谨结论
                  </div>
                  <p className="text-ink">
                    <RichMathText text={current.truth} />
                  </p>
                </div>
              </div>

              {current.counterexampleLatex && (
                <div
                  className="rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--accent-vermilion-soft)',
                    borderColor: 'var(--accent-vermilion-border)',
                  }}
                >
                  <div className="mb-2 text-xs font-bold" style={{ color: 'var(--accent-vermilion)' }}>
                    经典反例 / 致命判据
                  </div>
                  <div className="overflow-x-auto rounded-xl bg-surface p-3">
                    <MathTex tex={current.counterexampleLatex} display />
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-edge-subtle bg-subtle/70 px-4 py-3 text-xs text-ink-secondary">
                <strong className="text-ink">考场避坑口诀：</strong>
                <RichMathText text={current.examTip} />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-sm font-semibold text-ink-inverse hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  下一条陷阱
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
