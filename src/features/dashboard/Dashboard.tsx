import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Flame,
  GraduationCap,
  LineChart,
  PenTool,
  Shield,
  ShieldAlert,
  Sigma,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  Badge,
  Card,
  formatStudyDuration,
} from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import { MATH_SUBJECT_META, type MathSubject } from '@/types';

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h < 5) return '夜深了，注意护眼';
  if (h < 11) return '早安，开启今日推导';
  if (h < 14) return '午间小憩，保持节奏';
  if (h < 18) return '下午好，攻坚核心题型';
  return '晚上好，复盘巩固记忆';
}

function computeDaysUntilExam(examDateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDateStr);
  if (!match) return 0;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.ceil((target.getTime() - todayStart.getTime()) / 86_400_000));
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function Dashboard(): React.ReactElement {
  const settings = useMathStore((s) => s.settings);
  const progressMap = useMathStore((s) => s.progressMap);
  const mistakesMap = useMathStore((s) => s.mistakesMap);
  const dailyStatsMap = useMathStore((s) => s.dailyStatsMap);
  const navigate = useMathStore((s) => s.navigate);
  const getQueueSummary = useMathStore((s) => s.getQueueSummary);
  const getSubjectMastery = useMathStore((s) => s.getSubjectMastery);
  const getReviewForecast = useMathStore((s) => s.getReviewForecast);
  const getForgettingCurve = useMathStore((s) => s.getForgettingCurve);
  const getExamQuotaPlan = useMathStore((s) => s.getExamQuotaPlan);
  const getTodayStats = useMathStore((s) => s.getTodayStats);
  const getAchievements = useMathStore((s) => s.getAchievements);
  const getEffectiveStreakInfo = useMathStore((s) => s.getEffectiveStreakInfo);

  const summary = useMemo(
    () => getQueueSummary(),
    [getQueueSummary, progressMap, mistakesMap, dailyStatsMap, settings.activeDeck, settings.dailyNewLimit, settings.dailyReviewLimit],
  );
  const mastery = useMemo(
    () => getSubjectMastery(),
    [getSubjectMastery, progressMap, mistakesMap],
  );
  const forecast = useMemo(
    () => getReviewForecast(14),
    [getReviewForecast, progressMap],
  );
  const forgettingCurve = useMemo(
    () => getForgettingCurve(30),
    [getForgettingCurve, settings.requestRetention],
  );
  const examPlan = useMemo(
    () => getExamQuotaPlan(),
    [getExamQuotaPlan, progressMap, settings.examDate, settings.dailyNewLimit],
  );
  const todayStats = useMemo(
    () => getTodayStats(),
    [getTodayStats, dailyStatsMap],
  );
  const achievements = useMemo(
    () => getAchievements(),
    [getAchievements, progressMap, mistakesMap, dailyStatsMap],
  );
  const streakInfo = useMemo(
    () => getEffectiveStreakInfo(),
    [getEffectiveStreakInfo, dailyStatsMap, settings.microGoalItems, settings.streakFreezes],
  );

  const daysUntilExam = useMemo(() => computeDaysUntilExam(settings.examDate), [settings.examDate]);
  const overdueCount = summary.dueCount;
  const maxForecast = Math.max(1, ...forecast.map((d) => d.dueCount));
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // 18-week local study heatmap
  const heatmapWeeks = useMemo(() => {
    const weeks = 18;
    const totalDays = weeks * 7;
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOffset = totalDays - 1;
    const grid: Array<Array<{ key: string; count: number; isToday: boolean }>> = [];

    for (let w = 0; w < weeks; w += 1) {
      const col: Array<{ key: string; count: number; isToday: boolean }> = [];
      for (let d = 0; d < 7; d += 1) {
        const dayIndex = w * 7 + d;
        const dt = new Date(todayStart);
        dt.setDate(todayStart.getDate() - (startOffset - dayIndex));
        const key = toLocalDateKey(dt);
        const stat = dailyStatsMap[key];
        const count = stat
          ? stat.reviewedFormulasCount +
            stat.newFormulasCount +
            stat.drillsCompletedCount +
            stat.pitfallsCompletedCount +
            stat.methodsStudiedCount
          : 0;
        col.push({ key, count, isToday: dayIndex === startOffset });
      }
      grid.push(col);
    }
    return grid;
  }, [dailyStatsMap]);

  // Build SVG path strings for FSRS-6 dual forgetting curve
  const curveSvg = useMemo(() => {
    const width = 460;
    const height = 160;
    const padL = 34;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const pts = forgettingCurve.length > 0 ? forgettingCurve : [];
    const maxDay = Math.max(1, pts[pts.length - 1]?.day ?? 30);

    const xOf = (day: number): number => padL + (day / maxDay) * innerW;
    const yOf = (val: number): number => {
      const norm = val > 1.2 ? val / 100 : val;
      return padT + (1 - Math.max(0, Math.min(1, norm))) * innerH;
    };

    const naturalPath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.naturalRetention).toFixed(1)}`)
      .join(' ');
    const fsrsPath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.fsrsRetention).toFixed(1)}`)
      .join(' ');
    const areaPath =
      pts.length > 0
        ? `${fsrsPath} L ${xOf(pts[pts.length - 1].day).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xOf(pts[0].day).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
        : '';

    return { width, height, padL, padR, padT, padB, innerW, innerH, naturalPath, fsrsPath, areaPath, maxDay, yOf, xOf };
  }, [forgettingCurve]);

  const subjectOrder: readonly MathSubject[] = ['calculus', 'linear', 'probability'];
  const microPct =
    streakInfo.microGoal > 0
      ? Math.min(100, Math.round((streakInfo.todayItemsDone / streakInfo.microGoal) * 100))
      : 0;

  // Metacognitive calibration & infinite calculation stats across all recorded days
  const v2Stats = useMemo(() => {
    let sureOk = 0;
    let sureWrong = 0;
    let genSolved = 0;
    for (const day of Object.values(dailyStatsMap)) {
      sureOk += day.sureCorrectCount ?? 0;
      sureWrong += day.sureWrongCount ?? 0;
      genSolved += day.generatedSolvedCount ?? 0;
    }
    const sureTotal = sureOk + sureWrong;
    return {
      sureTotal,
      sureOk,
      sureWrong,
      sureRate: sureTotal > 0 ? Math.round((sureOk / sureTotal) * 100) : null,
      genSolved,
    };
  }, [dailyStatsMap]);

  const openDrillMode = (drillMode: 'zongce' | 'generated'): void => {
    try {
      sessionStorage.setItem('kaoyanmath_drill_mode', drillMode);
    } catch {
      // ignore storage errors
    }
    navigate('drill');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Editorial Greeting & Primary Actions */}
      <Card elevated padding="lg" className="relative overflow-hidden">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">
                <GraduationCap className="h-3 w-3" />
                {settings.targetSchool || '深圳大学'} · 数学一
              </Badge>
              <Badge tone="vermilion" className="font-mono-tech">
                <Target className="h-3 w-3" />
                目标 {settings.targetScore} 分
              </Badge>
              <Badge tone="neutral" className="font-mono-tech">
                距初试 {daysUntilExam} 天
              </Badge>
              {streakInfo.streakDays > 0 && (
                <Badge tone="amber" className="font-mono-tech">
                  <Flame className="h-3 w-3" />
                  连击 {streakInfo.streakDays} 天
                </Badge>
              )}
            </div>

            <h2 className="mt-3 font-editorial text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {getTimeGreeting()}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              今日已专注 <strong className="font-mono-tech text-ink">{formatStudyDuration(todayStats.studyDurationMs)}</strong>，
              待复习公式 <strong className="font-mono-tech text-ink">{summary.dueCount}</strong> 条、
              剩余新公式 <strong className="font-mono-tech text-ink">{summary.newRemainingCount}</strong> 条、
              未攻克错题 <strong className="font-mono-tech text-ink">{summary.unresolvedMistakesCount}</strong> 道。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <button
              type="button"
              onClick={() => navigate('formulas', { deck: 'tier-s', sessionLimit: 5 })}
              className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-vermilion-soft)',
                borderColor: 'var(--accent-vermilion-border)',
                color: 'var(--accent-vermilion)',
              }}
            >
              <Sparkles className="h-4 w-4" />
              3 分钟破冰 · 5 公式
            </button>
            <button
              type="button"
              onClick={() => navigate('formulas', { deck: settings.activeDeck })}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Sigma className="h-4 w-4" />
              开始 FSRS 精背
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Launch Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-edge-subtle pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <button
            type="button"
            onClick={() => openDrillMode('zongce')}
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-vermilion-soft)',
              borderColor: 'var(--accent-vermilion-border)',
              color: 'var(--accent-vermilion)',
            }}
          >
            <Flame className="h-4 w-4 shrink-0" />
            <span>盲盒综测</span>
          </button>
          <button
            type="button"
            onClick={() => openDrillMode('generated')}
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary-soft)',
              borderColor: 'var(--accent-primary-border)',
              color: 'var(--accent-primary)',
            }}
          >
            <Zap className="h-4 w-4 shrink-0" />
            <span>无限计算</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('drill')}
            className="flex items-center gap-2 rounded-xl border border-edge-subtle bg-subtle px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-edge-strong"
          >
            <PenTool className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <span>选填实战</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('pitfalls')}
            className="flex items-center gap-2 rounded-xl border border-edge-subtle bg-subtle px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-edge-strong"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-amber)' }} />
            <span>概念排雷</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('methods')}
            className="flex items-center gap-2 rounded-xl border border-edge-subtle bg-subtle px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-edge-strong"
          >
            <Compass className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
            <span>母题套路</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('visuals')}
            className="flex items-center gap-2 rounded-xl border border-edge-subtle bg-subtle px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-edge-strong"
          >
            <LineChart className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-sky)' }} />
            <span>可视化</span>
          </button>
        </div>

        {/* Metacognitive Calibration & Calculation Mastery Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge-subtle bg-subtle/60 px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-ink-secondary">
              元认知稳拿命中率：
              <strong
                className="ml-1 font-mono-tech"
                style={{
                  color:
                    v2Stats.sureRate === null
                      ? 'var(--text-muted)'
                      : v2Stats.sureRate >= 80
                        ? 'var(--accent-emerald)'
                        : 'var(--accent-vermilion)',
                }}
              >
                {v2Stats.sureRate === null ? '待盲测' : `${v2Stats.sureRate}%`}
              </strong>
              {v2Stats.sureTotal > 0 && (
                <span className="ml-1 font-mono-tech text-[11px] text-ink-muted">
                  ({v2Stats.sureOk}/{v2Stats.sureTotal})
                </span>
              )}
            </span>
            <span className="text-ink-secondary">
              无限计算已过关：
              <strong className="ml-1 font-mono-tech text-ink">{v2Stats.genSolved}</strong>
              <span className="ml-0.5 text-ink-muted">题</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('explorer')}
            className="font-medium text-accent hover:underline"
          >
            打开 24 节点知识图谱 →
          </button>
        </div>
      </Card>

      {/* Overdue >30 Avalanche Rescue Banner */}
      {overdueCount > 30 && (
        <div
          className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between animate-fade-up"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            borderColor: 'var(--accent-amber-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent-amber)' }} />
            <div>
              <div className="text-sm font-bold text-ink">
                检测到 {overdueCount} 条待复习公式积压 · 推荐开启温和救援
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                先暂停新公式，用 15 条精选到期复习快速恢复手感，避免雪崩劝退。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('formulas', { deck: 'due', rescueMode: true, sessionLimit: 15 })}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-ink-inverse transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-amber)' }}
          >
            <Zap className="h-3.5 w-3.5" />
            温和救援 · 先清 15 条
          </button>
        </div>
      )}

      {/* Row 2: 3-Subject Mastery + Micro Check-in & Streak Freeze */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 3-Subject Mastery (高数 56% / 线代 22% / 概率 22%) */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-base font-bold text-ink">三科掌握进度</h3>
              <p className="text-xs text-ink-muted">
                按考研数一官方分值权重拆解（满分 150 分）
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('szu')}
              className="text-xs font-medium text-accent hover:underline"
            >
              深大分档拆解 →
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {subjectOrder.map((subj) => {
              const meta = MATH_SUBJECT_META[subj];
              const m = mastery[subj];
              const pct = m.total > 0 ? Math.round((m.studied / m.total) * 100) : 0;
              const masterPct = m.total > 0 ? Math.round((m.mastered / m.total) * 100) : 0;
              const barColor =
                subj === 'calculus'
                  ? 'var(--accent-primary)'
                  : subj === 'linear'
                    ? 'var(--accent-emerald)'
                    : 'var(--accent-amber)';

              return (
                <div key={subj} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{meta.name}</span>
                      <span className="font-mono-tech text-[11px] text-ink-muted">
                        {meta.examWeightPercent}% · {meta.pointsOutOf150}分
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-tech text-[11px] text-ink-secondary">
                      <span>已学 {m.studied}/{m.total}</span>
                      <span className="text-ink-muted">已斩 {m.mastered}</span>
                      {m.mistakes > 0 && (
                        <span style={{ color: 'var(--accent-vermilion)' }}>错题 {m.mistakes}</span>
                      )}
                    </div>
                  </div>
                  <div className="relative h-2.5 overflow-hidden rounded-full bg-subtle">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full opacity-35 transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
                      style={{ width: `${masterPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-edge-subtle pt-3 text-xs text-ink-muted">
            <span>
              倒计时自适应配额：建议每日新学 <strong className="font-mono-tech text-ink">{examPlan.recommendedDailyNew}</strong> 条
            </span>
            <span className="font-mono-tech">预计完成 {examPlan.projectedCompletionDate}</span>
          </div>
        </Card>

        {/* Micro-Checkin & Streak Freeze Shield */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-base font-bold text-ink">今日微打卡</h3>
              {streakInfo.todayMicroDone ? (
                <Badge tone="emerald">
                  <CheckCircle2 className="h-3 w-3" />
                  已点亮
                </Badge>
              ) : (
                <Badge tone="neutral">进行中</Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              每天完成 {streakInfo.microGoal} 条公式或题目即可续签，零心理负担。
            </p>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-mono-tech text-3xl font-bold text-ink">
                {streakInfo.todayItemsDone}
                <span className="ml-1 font-ui text-sm font-normal text-ink-muted">
                  / {streakInfo.microGoal}
                </span>
              </span>
              <span className="font-mono-tech text-xs font-semibold" style={{ color: 'var(--accent-emerald)' }}>
                {microPct}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${microPct}%`,
                  backgroundColor: streakInfo.todayMicroDone
                    ? 'var(--accent-emerald)'
                    : 'var(--accent-primary)',
                }}
              />
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-edge-subtle bg-subtle p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Shield className="h-4 w-4" style={{ color: 'var(--accent-sky)' }} />
                连签守护盾 × {streakInfo.freezesAvailable}
              </span>
              <span className="font-mono-tech text-[11px] text-ink-muted">
                再连 {streakInfo.nextShieldInDays} 天获新盾
              </span>
            </div>
            {streakInfo.frozeYesterday && (
              <p className="mt-1 text-[11px]" style={{ color: 'var(--accent-sky)' }}>
                昨日已自动消耗 1 面守护盾，连击得以延续。
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Row 3: FSRS-6 Dual Forgetting Curve + 14-Day Load Forecast */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Dual Forgetting Curve */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-base font-bold text-ink">
                FSRS-6 双遗忘曲线对比
              </h3>
              <p className="text-xs text-ink-muted">
                目标留存率 {Math.round(settings.requestRetention * 100)}% vs 自然艾宾浩斯遗忘
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-primary)' }} />
                FSRS 调度
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-ink-muted opacity-50" />
                自然遗忘
              </span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${curveSvg.width} ${curveSvg.height}`}
              className="h-44 w-full min-w-[300px]"
              role="img"
              aria-label="FSRS-6 记忆留存曲线对比图"
            >
              {[0.25, 0.5, 0.75, 1].map((tick) => {
                const y = curveSvg.yOf(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={curveSvg.padL}
                      x2={curveSvg.width - curveSvg.padR}
                      y1={y}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={curveSvg.padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="var(--text-muted)"
                      fontSize="10"
                      className="font-mono-tech"
                    >
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                );
              })}

              {curveSvg.areaPath && (
                <path d={curveSvg.areaPath} fill="var(--accent-primary-soft)" opacity="0.65" />
              )}
              {curveSvg.naturalPath && (
                <path
                  d={curveSvg.naturalPath}
                  fill="none"
                  stroke="var(--text-muted)"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
              )}
              {curveSvg.fsrsPath && (
                <path
                  d={curveSvg.fsrsPath}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {[0, 7, 14, 21, 30].map((d) => {
                const x = curveSvg.xOf(Math.min(d, curveSvg.maxDay));
                return (
                  <text
                    key={d}
                    x={x}
                    y={curveSvg.height - 6}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="10"
                    className="font-mono-tech"
                  >
                    D{d}
                  </text>
                );
              })}
            </svg>
          </div>
        </Card>

        {/* 14-Day Forecast */}
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-base font-bold text-ink">未来 14 天复习负荷预测</h3>
              <p className="text-xs text-ink-muted">提前预判波峰，合理分配高数 / 线代 / 概率时间</p>
            </div>
            <span className="font-mono-tech text-xs text-ink-secondary">
              峰值 {maxForecast === 1 && forecast.every((d) => d.dueCount === 0) ? 0 : maxForecast} 条
            </span>
          </div>

          <div className="mt-5 flex h-40 items-end justify-between gap-1.5">
            {forecast.map((day, idx) => {
              const hPct = day.dueCount > 0 ? Math.max(10, Math.round((day.dueCount / maxForecast) * 100)) : 4;
              const isToday = idx === 0;
              return (
                <div
                  key={day.date}
                  className="group flex flex-1 flex-col items-center gap-1"
                  title={`${day.label}：${day.dueCount} 条待复习`}
                >
                  <span className="font-mono-tech text-[10px] text-ink-muted opacity-0 transition-opacity group-hover:opacity-100">
                    {day.dueCount}
                  </span>
                  <div className="flex h-28 w-full items-end">
                    <div
                      className="w-full rounded-t-md transition-all duration-300"
                      style={{
                        height: `${hPct}%`,
                        backgroundColor:
                          day.dueCount === 0
                            ? 'var(--bg-subtle)'
                            : isToday
                              ? 'var(--accent-vermilion)'
                              : 'var(--accent-primary)',
                        opacity: day.dueCount === 0 ? 1 : isToday ? 1 : 0.78,
                      }}
                    />
                  </div>
                  <span className="font-mono-tech text-[9px] text-ink-muted">
                    {idx === 0 ? '今' : idx === 1 ? '明' : idx % 3 === 0 ? day.label.slice(-2) : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Row 4: 18-Week Study Heatmap */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-base font-bold text-ink">近 18 周演算热力图</h3>
            <p className="text-xs text-ink-muted">汇总每日公式复习、刷题、排雷与母题研读总量</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span>少</span>
            {[0, 1, 2, 3, 4].map((lv) => (
              <span
                key={lv}
                className="h-3 w-3 rounded-[3px]"
                style={{
                  backgroundColor:
                    lv === 0
                      ? 'var(--bg-subtle)'
                      : lv === 1
                        ? 'var(--accent-emerald-soft)'
                        : lv === 2
                          ? 'rgba(15, 118, 110, 0.35)'
                          : lv === 3
                            ? 'rgba(15, 118, 110, 0.65)'
                            : 'var(--accent-emerald)',
                }}
              />
            ))}
            <span>多</span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="inline-flex gap-1">
            {heatmapWeeks.map((col, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {col.map((cell) => {
                  const bg =
                    cell.count === 0
                      ? 'var(--bg-subtle)'
                      : cell.count < 5
                        ? 'var(--accent-emerald-soft)'
                        : cell.count < 12
                          ? 'rgba(15, 118, 110, 0.38)'
                          : cell.count < 24
                            ? 'rgba(15, 118, 110, 0.68)'
                            : 'var(--accent-emerald)';
                  return (
                    <div
                      key={cell.key}
                      title={`${cell.key}：完成 ${cell.count} 项`}
                      className="h-3.5 w-3.5 rounded-[4px] transition-transform hover:scale-125"
                      style={{
                        backgroundColor: bg,
                        boxShadow: cell.isToday ? '0 0 0 1.5px var(--accent-primary)' : undefined,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Row 5: 8 SZU Math-I Achievements */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5" style={{ color: 'var(--accent-amber)' }} />
            <h3 className="font-editorial text-base font-bold text-ink">深大数一成就勋章</h3>
          </div>
          <span className="font-mono-tech text-xs text-ink-muted">
            已解锁 {unlockedCount} / {achievements.length}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {achievements.map((ach) => {
            const pct = ach.target > 0 ? Math.min(100, Math.round((ach.progress / ach.target) * 100)) : 0;
            const accentVar =
              ach.accent === 'emerald'
                ? 'var(--accent-emerald)'
                : ach.accent === 'amber'
                  ? 'var(--accent-amber)'
                  : ach.accent === 'crimson'
                    ? 'var(--accent-crimson)'
                    : ach.accent === 'sky'
                      ? 'var(--accent-sky)'
                      : 'var(--accent-primary)';
            const softVar =
              ach.accent === 'emerald'
                ? 'var(--accent-emerald-soft)'
                : ach.accent === 'amber'
                  ? 'var(--accent-amber-soft)'
                  : ach.accent === 'crimson'
                    ? 'var(--accent-crimson-soft)'
                    : ach.accent === 'sky'
                      ? 'var(--accent-sky-soft)'
                      : 'var(--accent-primary-soft)';

            return (
              <div
                key={ach.id}
                className="rounded-2xl border p-3.5 transition-all"
                style={{
                  backgroundColor: ach.unlocked ? softVar : 'var(--bg-subtle)',
                  borderColor: ach.unlocked ? accentVar : 'var(--border-subtle)',
                  opacity: ach.unlocked ? 1 : 0.85,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">{ach.title}</span>
                  {ach.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: accentVar }} />
                  ) : (
                    <span className="font-mono-tech text-[10px] text-ink-muted">
                      {ach.progress}/{ach.target}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-ink-secondary">
                  {ach.description}
                </p>
                {!ach.unlocked && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: accentVar }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
