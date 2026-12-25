import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookOpenCheck, Check, Sparkles, Target, Video } from 'lucide-react';
import { useMathStore } from '@/stores/useMathStore';
import type {
  CalculusTeacherId,
  LinearTeacherId,
  ProbabilityTeacherId,
} from '@/types';

const SCORE_CHOICES = [
  { score: 105, tag: '基础稳过线', desc: '夯实常规概念与基本计算，选择填空稳拿 65+' },
  { score: 120, tag: '高分稳妥档', desc: '高数线代概率均衡推进，数一专属不丢核心分' },
  { score: 135, tag: '顶尖冲刺档', desc: '打通中值证明、三大公式与统计压轴综合题' },
] as const;

const CALC_TEACHERS: readonly { id: CalculusTeacherId; name: string; tag: string }[] = [
  { id: 'wuzhongxiang', name: '武忠祥', tag: '稳健题型' },
  { id: 'zhangyu', name: '张宇', tag: '直观拔高' },
  { id: 'tangjiafeng', name: '汤家凤', tag: '地毯基础' },
  { id: 'songhao', name: '宋浩', tag: '教材精讲' },
];

const LIN_TEACHERS: readonly { id: LinearTeacherId; name: string; tag: string }[] = [
  { id: 'liyongle', name: '李永乐', tag: '权威首选' },
  { id: 'fanghao', name: '方浩', tag: '几何整体' },
  { id: 'songhao', name: '宋浩', tag: '零基板书' },
];

const PROB_TEACHERS: readonly { id: ProbabilityTeacherId; name: string; tag: string }[] = [
  { id: 'yubingsen', name: '余丙森', tag: '体系透彻' },
  { id: 'fanghao', name: '方浩', tag: '直观建模' },
  { id: 'songhao', name: '宋浩', tag: '零基板书' },
];

/**
 * Universal Kaoyan Math I (301) Day-1 onboarding modal.
 * Zero hardcoded university branding — focuses on the student's textbook spine & teacher companion.
 */
export function OnboardingModal(): React.ReactElement | null {
  const onboardingDone = useMathStore((s) => s.settings.onboardingDone);
  const settings = useMathStore((s) => s.settings);
  const completeOnboarding = useMathStore((s) => s.completeOnboarding);
  const openLesson = useMathStore((s) => s.openLesson);

  const [selectedScore, setSelectedScore] = useState<number>(settings.targetScore || 120);
  const [examDate, setExamDate] = useState<string>(settings.examDate || '2026-12-20');
  const [calcTeacher, setCalcTeacher] = useState<CalculusTeacherId>(
    settings.preferredTeachers?.calculus ?? 'wuzhongxiang',
  );
  const [linTeacher, setLinTeacher] = useState<LinearTeacherId>(
    settings.preferredTeachers?.linear ?? 'liyongle',
  );
  const [probTeacher, setProbTeacher] = useState<ProbabilityTeacherId>(
    settings.preferredTeachers?.probability ?? 'yubingsen',
  );
  const [submitting, setSubmitting] = useState(false);

  if (onboardingDone || typeof document === 'undefined') return null;

  const handleStart = async (startFirstLesson: boolean): Promise<void> => {
    setSubmitting(true);
    try {
      await completeOnboarding({
        targetScore: selectedScore,
        examDate,
        preferredTeachers: {
          calculus: calcTeacher,
          linear: linTeacher,
          probability: probTeacher,
        },
        splitPaneDefault: true,
      });
      if (startFirstLesson) {
        await openLesson('les-01-01');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="欢迎使用研数破晓"
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8 ky-card-elevated animate-pop-in"
      >
        <div className="flex items-start gap-4">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt="研数破晓"
            className="h-12 w-12 shrink-0 rounded-2xl shadow-sm"
          />
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-edge-subtle bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
              <Sparkles className="h-3 w-3" style={{ color: 'var(--accent-vermilion)' }} />
              考研数学一（301）系统精讲课程平台
            </div>
            <h2 className="mt-2 font-editorial text-2xl font-bold tracking-tight text-ink">
              从第 1 节开始，一步步吃透数一
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              25 章 · 70 节完整课程路径：每节含 B 站配套网课、人话直觉引入、可展开完整推导、交互可视化实验、分步例题与不跳步解析。所有进度离线保存在本地。
            </p>
          </div>
        </div>

        {/* Step 1: Target Score */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-secondary uppercase">
            <Target className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            1. 设定你的数学一目标分（满分 150）
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {SCORE_CHOICES.map((item) => {
              const active = selectedScore === item.score;
              return (
                <button
                  key={item.score}
                  type="button"
                  onClick={() => setSelectedScore(item.score)}
                  className="relative rounded-2xl border p-3.5 text-left transition-all"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-primary-soft)',
                          borderColor: 'var(--accent-primary-border)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                        }
                  }
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono-tech text-2xl font-bold text-ink">
                      {item.score}
                      <span className="ml-0.5 font-ui text-xs font-normal text-ink-muted">分</span>
                    </span>
                    {active && <Check className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-ink-secondary">{item.tag}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Preferred Bilibili Teachers */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-secondary uppercase">
            <Video className="h-3.5 w-3.5" style={{ color: 'var(--accent-emerald)' }} />
            2. 选择你常看的配套网课老师（随时可换，也支持粘贴个人 BV 号）
          </div>

          <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-edge-subtle bg-subtle p-3.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-ink-muted">高等数学</div>
              <div className="flex flex-wrap gap-1.5">
                {CALC_TEACHERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCalcTeacher(t.id)}
                    className="rounded-lg border px-2 py-1 text-xs font-medium transition-colors"
                    style={
                      calcTeacher === t.id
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
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-ink-muted">线性代数</div>
              <div className="flex flex-wrap gap-1.5">
                {LIN_TEACHERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLinTeacher(t.id)}
                    className="rounded-lg border px-2 py-1 text-xs font-medium transition-colors"
                    style={
                      linTeacher === t.id
                        ? {
                            backgroundColor: 'var(--accent-emerald)',
                            borderColor: 'var(--accent-emerald)',
                            color: 'var(--text-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-ink-muted">概率统计</div>
              <div className="flex flex-wrap gap-1.5">
                {PROB_TEACHERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProbTeacher(t.id)}
                    className="rounded-lg border px-2 py-1 text-xs font-medium transition-colors"
                    style={
                      probTeacher === t.id
                        ? {
                            backgroundColor: 'var(--accent-amber)',
                            borderColor: 'var(--accent-amber)',
                            color: 'var(--text-inverse)',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Step 3: Exam Date */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge-subtle bg-subtle px-4 py-3">
          <div>
            <div className="text-xs font-semibold text-ink-secondary">目标初试日期</div>
            <div className="text-[11px] text-ink-muted">用于动态计算距初试天数</div>
          </div>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="rounded-xl border border-edge bg-surface px-3 py-1.5 font-mono-tech text-xs text-ink outline-none focus:border-accent"
          />
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col-reverse items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleStart(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <BookOpenCheck className="h-4 w-4" />
            先看 25 章课程大纲
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleStart(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <span>进入第 1 节 · 函数特性与极限</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
