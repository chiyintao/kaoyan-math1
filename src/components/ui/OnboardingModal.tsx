import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Flame, Gauge, Leaf, Sparkles, Target } from 'lucide-react';
import { useMathStore } from '@/stores/useMathStore';
import type { PacePreset } from '@/types';

const SCORE_CHOICES = [
  { score: 105, tag: '保底稳过线', desc: '抓牢基础与中档题，选择填空拿稳 65+' },
  { score: 120, tag: '深大稳妥档', desc: '三科均衡发力，数一专属模块不丢核心分' },
  { score: 135, tag: '高分冲刺档', desc: '攻坚中值定理、场论与压轴计算，冲刺奖学金' },
] as const;

const PACE_CHOICES: Array<{
  id: PacePreset;
  name: string;
  stats: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'gentle',
    name: '佛系护航',
    stats: '新 8 / 复 40 / 微目标 3',
    desc: '兼顾课业与英语政治，零心理负担保持手感',
    icon: Leaf,
  },
  {
    id: 'steady',
    name: '稳扎稳打',
    stats: '新 15 / 复 80 / 微目标 5',
    desc: '绝大多数深大数一上岸考生的黄金推荐节奏',
    icon: Gauge,
  },
  {
    id: 'sprint',
    name: '硬核冲刺',
    stats: '新 25 / 复 120 / 微目标 8',
    desc: '强化真题期高密度推进，快速扫清数一公式盲区',
    icon: Flame,
  },
];

/**
 * 20-second Shenzhen University Math-I onboarding modal (portaled to document.body).
 */
export function OnboardingModal(): React.ReactElement | null {
  const onboardingDone = useMathStore((s) => s.settings.onboardingDone);
  const settings = useMathStore((s) => s.settings);
  const completeOnboarding = useMathStore((s) => s.completeOnboarding);
  const applyPacePreset = useMathStore((s) => s.applyPacePreset);
  const navigate = useMathStore((s) => s.navigate);

  const [selectedScore, setSelectedScore] = useState<number>(settings.targetScore || 120);
  const [selectedPace, setSelectedPace] = useState<PacePreset>('steady');
  const [examDate, setExamDate] = useState<string>(settings.examDate || '2027-12-18');
  const [submitting, setSubmitting] = useState(false);

  if (onboardingDone || typeof document === 'undefined') return null;

  const handleStart = async (icebreak: boolean): Promise<void> => {
    setSubmitting(true);
    try {
      await applyPacePreset(selectedPace);
      await completeOnboarding({
        targetSchool: '深圳大学',
        targetScore: selectedScore,
        examDate,
      });
      if (icebreak) {
        navigate('formulas', { deck: 'tier-s', sessionLimit: 5 });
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
              深圳大学 · 考研数学一专属工作台
            </div>
            <h2 className="mt-2 font-editorial text-2xl font-bold tracking-tight text-ink">
              20 秒定制你的数一上岸节奏
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              全量 KaTeX 精排公式、FSRS-6 记忆曲线调度、高频母题套路与交互式可视化实验，全部离线本地保存。
            </p>
          </div>
        </div>

        {/* Step 1: SZU Target Score */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-secondary uppercase">
            <Target className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
            1. 选择你的深圳大学数一目标分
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

        {/* Step 2: Study Pace */}
        <div className="mt-6">
          <div className="mb-2.5 text-xs font-semibold tracking-wider text-ink-secondary uppercase">
            2. 选择每日备考节奏（后续随时可调）
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {PACE_CHOICES.map((pace) => {
              const Icon = pace.icon;
              const active = selectedPace === pace.id;
              return (
                <button
                  key={pace.id}
                  type="button"
                  onClick={() => setSelectedPace(pace.id)}
                  className="rounded-2xl border p-3.5 text-left transition-all"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-emerald-soft)',
                          borderColor: 'var(--accent-emerald-border)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-subtle)',
                        }
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <Icon className="h-4 w-4" />
                      {pace.name}
                    </span>
                    {active && <Check className="h-4 w-4" style={{ color: 'var(--accent-emerald)' }} />}
                  </div>
                  <div className="mt-1 font-mono-tech text-[11px] text-ink-secondary">
                    {pace.stats}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{pace.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Exam Date */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge-subtle bg-subtle px-4 py-3">
          <div>
            <div className="text-xs font-semibold text-ink-secondary">目标初试日期</div>
            <div className="text-[11px] text-ink-muted">用于动态计算倒计时与每日新公式推荐配额</div>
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
            className="rounded-xl px-4 py-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            先进入控制台逛逛
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleStart(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <span>立刻破冰 · 先背 5 条核心公式</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
