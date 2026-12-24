import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  Pause,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SzuRoadmap(): React.ReactElement {
  const roadmap = useMathStore((s) => s.szuRoadmap);
  const settings = useMathStore((s) => s.settings);
  const updateSettings = useMathStore((s) => s.updateSettings);
  const showToast = useMathStore((s) => s.showToast);

  const [selectedTierScore, setSelectedTierScore] = useState<number>(settings.targetScore || 120);
  const [checkedMilestones, setCheckedMilestones] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('kaoyanmath_szu_milestones');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  // 180-minute simulated exam countdown timer
  const [examSecondsLeft, setExamSecondsLeft] = useState(180 * 60);
  const [examRunning, setExamRunning] = useState(false);

  // 085401 4-subject total score simulator
  const [simPolitics, setSimPolitics] = useState(68);
  const [simEnglish, setSimEnglish] = useState(62);
  const [simMath, setSimMath] = useState(105);
  const [simMajor802, setSimMajor802] = useState(105);
  const simTotal = simPolitics + simEnglish + simMath + simMajor802;

  // 2010–2026 Math I real exam papers checklist (localStorage-persisted)
  const [donePapers, setDonePapers] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem('kaoyanmath_past_papers_2010_2026');
      return raw ? (JSON.parse(raw) as Record<number, boolean>) : {};
    } catch {
      return {};
    }
  });

  const togglePaper = (year: number): void => {
    setDonePapers((prev) => {
      const next = { ...prev, [year]: !prev[year] };
      try {
        localStorage.setItem('kaoyanmath_past_papers_2010_2026', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const pastYears = Array.from({ length: 17 }, (_, i) => 2010 + i);
  const donePaperCount = pastYears.filter((y) => donePapers[y]).length;

  useEffect(() => {
    if (!examRunning) return;
    const t = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          setExamRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [examRunning]);

  const toggleMilestone = (key: string): void => {
    setCheckedMilestones((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('kaoyanmath_szu_milestones', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const activeTier = useMemo(() => {
    if (!roadmap?.scoreTiers.length) return null;
    return (
      roadmap.scoreTiers.find((t) => t.targetScore === selectedTierScore) ??
      roadmap.scoreTiers.reduce((best, cur) =>
        Math.abs(cur.targetScore - selectedTierScore) <
        Math.abs(best.targetScore - selectedTierScore)
          ? cur
          : best,
      )
    );
  }, [roadmap, selectedTierScore]);

  if (!roadmap) {
    return (
      <Card className="py-12 text-center text-sm text-ink-muted">
        正在载入深圳大学数一备考路线数据…
      </Card>
    );
  }

  const handleApplyTargetScore = async (score: number): Promise<void> => {
    setSelectedTierScore(score);
    await updateSettings({ targetScore: score });
    showToast(`已将深大数一目标分设为 ${score} 分`, 'success');
  };

  const totalExamPoints = roadmap.examTimePlan.reduce((sum, item) => sum + item.points, 0);
  const totalExamMinutes = roadmap.examTimePlan.reduce((sum, item) => sum + item.minutes, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <Card elevated padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="primary">
              <GraduationCap className="h-3.5 w-3.5" />
              {roadmap.university} · 考研数学一专属攻略
            </Badge>
            <h2 className="mt-2 font-editorial text-2xl font-bold text-ink">
              深大数一上岸路线图与 180 分钟配速器
            </h2>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                以下学院与参考目标分仅作备考规划参考，请务必以中国研招网及深圳大学研究生招生网（yz.szu.edu.cn）最新年度招生简章与复试分数线为准。
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-edge-subtle bg-subtle px-4 py-2.5 text-right">
            <div className="text-[11px] text-ink-muted">当前设定目标</div>
            <div className="font-mono-tech text-2xl font-bold text-accent">
              {settings.targetScore}
              <span className="ml-0.5 font-ui text-xs font-normal text-ink-muted">分</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Pinned Hero Card: SZU 085401 新一代电子信息技术 */}
      <Card
        elevated
        padding="lg"
        className="space-y-4"
        style={{ borderColor: 'var(--accent-vermilion-border)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="vermilion">置顶重点目标</Badge>
              <Badge tone="primary">104 电子与信息工程学院</Badge>
            </div>
            <h3 className="font-editorial text-xl font-bold text-ink">
              085401 新一代电子信息技术（含量子技术等）
            </h3>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
              <Badge tone="neutral">[101] 政治</Badge>
              <Badge tone="neutral">[201] 英语一</Badge>
              <Badge tone="vermilion">[301] 数学一</Badge>
              <Badge tone="sky">[802] 电子信息与通信系统综合（信号与系统 + 通信原理）</Badge>
            </div>
          </div>

          <div className="rounded-2xl border border-edge-subtle bg-subtle px-4 py-2.5 text-right">
            <div className="text-[11px] text-ink-muted">近三年复试线参考</div>
            <div className="mt-0.5 font-mono-tech text-xs font-semibold text-ink">
              2024=273 · 2025=292 · <span style={{ color: 'var(--accent-vermilion)' }}>2026=295</span>
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-ink font-semibold">
              稳妥上岸目标 320–340+
            </div>
          </div>
        </div>

        {/* 4-Subject Total Score Reverse Simulator */}
        <div className="rounded-2xl border border-edge-subtle bg-subtle/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-ink">085401 四科总分倒推模拟器</h4>
              <p className="text-[11px] text-ink-muted">拖动滑块分配四科目标，实时对比近年院线 295 与稳妥上岸线 330</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-2xl font-bold text-ink">{simTotal} 分</span>
              <Badge
                tone={
                  simTotal >= 330 ? 'emerald' : simTotal >= 295 ? 'amber' : 'crimson'
                }
              >
                {simTotal >= 330
                  ? `超稳妥线 +${simTotal - 330}`
                  : simTotal >= 295
                    ? `过院线 +${simTotal - 295}`
                    : `距院线差 ${295 - simTotal}`}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ['[101] 政治', simPolitics, 50, 85, setSimPolitics],
              ['[201] 英语一', simEnglish, 40, 85, setSimEnglish],
              ['[301] 数学一', simMath, 60, 145, setSimMath],
              ['[802] 专业课', simMajor802, 60, 140, setSimMajor802],
            ] as const).map(([label, val, min, max, setter]) => (
              <label key={label} className="space-y-1 rounded-xl bg-surface p-3 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-ink-secondary">{label}</span>
                  <span className="font-mono-tech font-bold text-ink">{val}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={1}
                  value={val}
                  onChange={(e) => setter(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            ))}
          </div>

          {/* Visual Threshold Bar */}
          <div className="space-y-1">
            <div className="relative h-2.5 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round(((simTotal - 200) / 220) * 100))}%`,
                  backgroundColor:
                    simTotal >= 330
                      ? 'var(--accent-emerald)'
                      : simTotal >= 295
                        ? 'var(--accent-amber)'
                        : 'var(--accent-crimson)',
                }}
              />
              <span
                className="absolute inset-y-0 w-0.5 bg-vermilion"
                style={{ left: `${Math.round(((295 - 200) / 220) * 100)}%` }}
                title="2026 院线 295"
              />
              <span
                className="absolute inset-y-0 w-0.5 bg-emerald-ink"
                style={{ left: `${Math.round(((330 - 200) / 220) * 100)}%` }}
                title="稳妥上岸线 330"
              />
            </div>
            <div className="flex justify-between font-mono-tech text-[10px] text-ink-muted">
              <span>200</span>
              <span>295 院线</span>
              <span>330 稳妥</span>
              <span>420</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive Target Score Splitter */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">
              目标分档智能拆解（点击一键设为目标）
            </h3>
            <p className="text-xs text-ink-muted">按选填/解答与高数/线代/概率精确分配得分预算</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {roadmap.scoreTiers.map((tier) => {
            const active = activeTier?.targetScore === tier.targetScore;
            return (
              <button
                key={tier.targetScore}
                type="button"
                onClick={() => void handleApplyTargetScore(tier.targetScore)}
                className="rounded-2xl border p-4 text-left transition-all"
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
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-2xl font-bold text-ink">
                    {tier.targetScore} 分
                  </span>
                  <Badge tone={active ? 'primary' : 'neutral'}>{tier.label}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-ink-secondary">
                  <div className="rounded-lg bg-surface px-2.5 py-1.5">
                    选填目标：<strong className="font-mono-tech text-ink">{tier.choiceBlankGoal}</strong>
                  </div>
                  <div className="rounded-lg bg-surface px-2.5 py-1.5">
                    解答目标：<strong className="font-mono-tech text-ink">{tier.bigQuestionGoal}</strong>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between font-mono-tech text-[11px] text-ink-muted">
                  <span>高数 {tier.calculusGoal}</span>
                  <span>线代 {tier.linearGoal}</span>
                  <span>概率 {tier.probabilityGoal}</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                  {tier.strategy}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 180-Minute Exam Pacing Table + Countdown Timer */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">
              180 分钟考场时间配速器（{totalExamPoints} 分 / {totalExamMinutes} 分钟）
            </h3>
            <p className="text-xs text-ink-muted">平时模考严格卡表，防止解答题前面纠缠导致后题没时间</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-edge-subtle bg-subtle px-3 py-2">
            <Clock className="h-4 w-4 text-accent" />
            <span className="font-mono-tech text-base font-bold tabular-nums text-ink">
              {formatTimer(examSecondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setExamRunning((v) => !v)}
              aria-label={examRunning ? '暂停模考计时' : '开始模考计时'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-ink-inverse"
            >
              {examRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setExamRunning(false);
                setExamSecondsLeft(180 * 60);
              }}
              aria-label="重置模考计时"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-edge bg-surface text-ink-secondary"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-edge-subtle text-ink-muted">
                <th className="py-2.5 pr-3 font-semibold">题型模块</th>
                <th className="py-2.5 pr-3 font-semibold">题量</th>
                <th className="py-2.5 pr-3 font-semibold">分值</th>
                <th className="py-2.5 pr-3 font-semibold">建议用时</th>
                <th className="py-2.5 font-semibold">考场策略</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge-subtle">
              {roadmap.examTimePlan.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-3 font-semibold text-ink">{item.section}</td>
                  <td className="py-3 pr-3 font-mono-tech text-ink-secondary">{item.questions}</td>
                  <td className="py-3 pr-3 font-mono-tech text-ink">{item.points} 分</td>
                  <td className="py-3 pr-3 font-mono-tech text-accent">{item.minutes} min</td>
                  <td className="py-3 text-ink-secondary">{item.tactic}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Popular SZU Colleges Grid */}
      <Card>
        <h3 className="font-editorial text-base font-bold text-ink">深大热门考数一学院参考</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {roadmap.colleges.map((col, idx) => (
            <div key={idx} className="rounded-2xl border border-edge-subtle bg-subtle p-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-bold text-ink">{col.name}</h4>
                <Badge tone="vermilion" className="font-mono-tech">
                  <Target className="h-3 w-3" />
                  参考 {col.typicalMathTarget}+
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {col.majors.map((maj, mIdx) => (
                  <span
                    key={mIdx}
                    className="rounded-md bg-surface px-2 py-0.5 text-[11px] text-ink-secondary"
                  >
                    {maj}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">{col.recentLineNote}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Zero-Base Study Pairing & 2010–2026 Real Paper Tracker */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">
              零基础三件套伴学 & 2010–2026 真题套卷打卡板
            </h3>
            <p className="text-xs text-ink-muted">
              免费主课搭骨架 + 本站公式/排雷/盲盒抓记忆 + 纸质题集练手算，闭环提分最稳
            </p>
          </div>
          <Badge tone="emerald" className="font-mono-tech">
            已刷真题 {donePaperCount} / {pastYears.length} 套
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-edge-subtle bg-subtle p-3">
            <div className="font-bold text-ink">高等数学（56%）</div>
            <p className="mt-1 text-ink-secondary">武忠祥 / 汤家凤基础强化 + 660 选填 + 880 强化综合</p>
          </div>
          <div className="rounded-xl border border-edge-subtle bg-subtle p-3">
            <div className="font-bold text-ink">线性代数（22%）</div>
            <p className="mt-1 text-ink-secondary">李永乐《线代辅导讲义》+ 重点吃透秩、方程组与二次型</p>
          </div>
          <div className="rounded-xl border border-edge-subtle bg-subtle p-3">
            <div className="font-bold text-ink">概率论与数理统计（22%）</div>
            <p className="mt-1 text-ink-secondary">余丙森基础强化 + 重点抓二维分布、数字特征、MLE 与假设检验</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-9">
          {pastYears.map((year) => {
            const done = Boolean(donePapers[year]);
            return (
              <button
                key={year}
                type="button"
                onClick={() => togglePaper(year)}
                className="flex flex-col items-center justify-center rounded-xl border px-2 py-2 font-mono-tech text-xs font-semibold transition-all"
                style={
                  done
                    ? {
                        backgroundColor: 'var(--accent-emerald-soft)',
                        borderColor: 'var(--accent-emerald)',
                        color: 'var(--accent-emerald)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <span>{year}</span>
                <span className="mt-0.5 font-ui text-[10px] font-normal">
                  {done ? '已完成' : '待打卡'}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 4-Phase Preparation Checklist */}
      <Card>
        <h3 className="font-editorial text-base font-bold text-ink">四阶段备考里程碑清单</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {roadmap.phases.map((phase) => (
            <div key={phase.id} className="rounded-2xl border border-edge-subtle bg-subtle p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-ink">{phase.name}</h4>
                <Badge tone="neutral" className="font-mono-tech">{phase.months}</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{phase.focus}</p>
              <div className="mt-3 space-y-1.5">
                {phase.milestones.map((ms, mIdx) => {
                  const key = `${phase.id}-${mIdx}`;
                  const done = Boolean(checkedMilestones[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleMilestone(key)}
                      className="flex w-full items-start gap-2 rounded-xl bg-surface px-3 py-2 text-left text-xs transition-colors hover:bg-elevated"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{
                          color: done ? 'var(--accent-emerald)' : 'var(--border-strong)',
                        }}
                      />
                      <span className={done ? 'text-ink-muted line-through' : 'text-ink-secondary'}>
                        {ms}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
