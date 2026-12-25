import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  GraduationCap,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Badge,
  Card,
  computeDaysUntilExam,
  ExclusiveBadge,
  FreqBadge,
  MasteryPill,
  SubjectBadge,
  SyllabusBadge,
} from '@/components/ui/primitives';
import { useMathStore } from '@/stores/useMathStore';
import type { CourseSubject, LessonManifestEntry, LessonProgress } from '@/types';

const MODULE_ORDER: readonly CourseSubject[] = [
  'calculus_upper',
  'calculus_lower',
  'linear_algebra',
  'probability_stats',
];

function computeLessonStagePercent(progress?: LessonProgress): number {
  if (!progress) return 0;
  if (progress.masteryStatus === 'mastered') return 100;
  let pts = 0;
  if (progress.videoWatched) pts += 25;
  if (progress.readingDone) pts += 25;
  if (progress.examplesCompleted.length > 0) pts += 25;
  if (progress.exercisesSolved.length > 0) pts += 25;
  return pts;
}

/**
 * Default v3.0 Landing Page — Khan Academy style 25-chapter / 70-lesson linear mastery spine.
 * Zero scary radar charts, zero vocab-card clutter, crystal-clear Day-1 starting point.
 */
export function CurriculumHome(): React.ReactElement {
  const manifest = useMathStore((s) => s.manifest);
  const lessonProgressMap = useMathStore((s) => s.lessonProgressMap);
  const activeCourseSubject = useMathStore((s) => s.activeCourseSubject);
  const settings = useMathStore((s) => s.settings);
  const openLesson = useMathStore((s) => s.openLesson);
  const navigate = useMathStore((s) => s.navigate);
  const getCourseSummaries = useMathStore((s) => s.getCourseSummaries);
  const getReviewQueueSummary = useMathStore((s) => s.getReviewQueueSummary);
  const getNextRecommendedLessonId = useMathStore((s) => s.getNextRecommendedLessonId);
  const getTodayStats = useMathStore((s) => s.getTodayStats);

  const [selectedCourse, setSelectedCourse] = useState<CourseSubject>(activeCourseSubject);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  const courseSummaries = useMemo(
    () => getCourseSummaries(),
    [getCourseSummaries, manifest, lessonProgressMap],
  );

  const reviewSummary = useMemo(
    () => getReviewQueueSummary(),
    [getReviewQueueSummary, lessonProgressMap],
  );

  const todayStats = useMemo(() => getTodayStats(), [getTodayStats, lessonProgressMap]);

  const lessonMetaById = useMemo(() => {
    const map: Record<string, { lesson: LessonManifestEntry; chapterTitle: string; chapterOrder: number }> = {};
    if (!manifest) return map;
    for (const ch of manifest.chapters) {
      for (const l of ch.lessons) {
        map[l.id] = { lesson: l, chapterTitle: ch.title, chapterOrder: ch.order };
      }
    }
    return map;
  }, [manifest]);

  const totals = useMemo(() => {
    const totalLessons = courseSummaries.reduce((acc, c) => acc + c.totalLessons, 0) || 70;
    const masteredLessons = courseSummaries.reduce((acc, c) => acc + c.masteredLessons, 0);
    const totalSolvedExercises = Object.values(lessonProgressMap).reduce(
      (acc, p) => acc + (p.exercisesSolved?.length ?? 0),
      0,
    );
    return { totalLessons, masteredLessons, totalSolvedExercises };
  }, [courseSummaries, lessonProgressMap]);

  const recommendedLessonId = getNextRecommendedLessonId() ?? 'les-01-01';
  const heroInfo = lessonMetaById[recommendedLessonId];
  const heroProgress = lessonProgressMap[recommendedLessonId];
  const heroPercent = computeLessonStagePercent(heroProgress);
  const daysUntilExam = useMemo(
    () => computeDaysUntilExam(settings.examDate),
    [settings.examDate],
  );

  const visibleChapters = useMemo(
    () => (manifest?.chapters ?? []).filter((ch) => ch.courseSubject === selectedCourse),
    [manifest, selectedCourse],
  );

  const toggleChapter = (chapterId: string, defaultOpen: boolean): void => {
    setExpandedChapters((prev) => {
      const current = prev[chapterId] ?? defaultOpen;
      return { ...prev, [chapterId]: !current };
    });
  };

  if (!manifest) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-3xl ky-skeleton" />
        <div className="h-24 rounded-2xl ky-skeleton" />
        <div className="h-64 rounded-2xl ky-skeleton" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Hero: Continue Learning Card */}
      <Card elevated padding="lg" className="relative overflow-hidden">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  borderColor: 'var(--accent-primary-border)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                {heroProgress ? '继续上次学习' : '第 1 天 · 从这里开始'}
              </span>
              {heroInfo && (
                <>
                  <SubjectBadge subject={manifest.chapters.find((c) => c.id === heroInfo.lesson.chapterId)?.subject ?? 'calculus'} />
                  <span className="text-xs text-ink-muted">
                    第 {heroInfo.chapterOrder} 章 · {heroInfo.chapterTitle}
                  </span>
                </>
              )}
              {heroInfo?.lesson.math1Exclusive && <ExclusiveBadge />}
            </div>

            <h2 className="font-editorial text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {heroInfo
                ? `${heroInfo.chapterOrder}.${heroInfo.lesson.order} ${heroInfo.lesson.title}`
                : '考研数学一（301）系统精讲课程'}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
              {heroInfo?.lesson.subtitle ??
                '按高数上 → 高数下 → 线代 → 概率顺序，每节完整包含网课、直觉精讲、完整推导、交互实验与不跳步解析。'}
            </p>

            {/* 4-Stage Lesson Progress Bar */}
            <div className="max-w-md space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>本节 4 步学习进度（网课 · 精讲 · 例题 · 习题）</span>
                <span className="font-mono-tech font-semibold text-ink">{heroPercent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${heroPercent}%`,
                    backgroundColor:
                      heroPercent === 100 ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <button
              type="button"
              onClick={() => void openLesson(recommendedLessonId)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-ink-inverse shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <PlayCircle className="h-4 w-4" />
              <span>进入精讲教室</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {heroInfo && (
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                <Clock className="h-3.5 w-3.5" />
                预计约 {heroInfo.lesson.estimatedMinutes} 分钟 · 可随时分屏草稿演算
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Clean 4-Metric Overall Stats Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card padding="sm" className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <GraduationCap className="h-3.5 w-3.5 text-accent" />
            <span>已掌握节数</span>
          </div>
          <div className="font-mono-tech text-2xl font-bold text-ink">
            {totals.masteredLessons}
            <span className="ml-1 text-xs font-normal text-ink-muted">/ {totals.totalLessons} 节</span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-ink" />
            <span>已刷习题数</span>
          </div>
          <div className="font-mono-tech text-2xl font-bold text-ink">
            {totals.totalSolvedExercises}
            <span className="ml-1 text-xs font-normal text-ink-muted">
              题（今日 +{todayStats.exercisesAttemptedCount}）
            </span>
          </div>
        </Card>

        <button
          type="button"
          onClick={() => navigate('review')}
          className="rounded-2xl p-4 text-left transition-colors ky-card hover:border-edge-strong"
        >
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <RotateCcw className="h-3.5 w-3.5 text-vermilion" />
            <span>待复盘错题</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-tech text-2xl font-bold text-ink">
              {reviewSummary.totalDueToday}
              <span className="ml-1 text-xs font-normal text-ink-muted">项</span>
            </span>
            {reviewSummary.totalDueToday > 0 && (
              <span className="text-[11px] font-semibold text-vermilion">去复盘 →</span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('settings')}
          className="rounded-2xl p-4 text-left transition-colors ky-card hover:border-edge-strong"
        >
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <CalendarClock className="h-3.5 w-3.5 text-amber-ink" />
            <span>距初试天数</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono-tech text-2xl font-bold text-ink">
              {daysUntilExam}
              <span className="ml-1 text-xs font-normal text-ink-muted">天</span>
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono-tech text-[11px] font-semibold text-accent">
              <Target className="h-3 w-3" />
              {settings.targetScore}分
            </span>
          </div>
        </button>
      </div>

      {/* Sequential 4-Module Course Tabs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent" />
            <h3 className="font-editorial text-lg font-bold text-ink">25 章系统学习路线</h3>
          </div>
          <span className="text-xs text-ink-muted">推荐顺序：高数上 → 高数下 → 线代 → 概率统计</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {MODULE_ORDER.map((courseId, idx) => {
            const mod = manifest.courses.find((c) => c.id === courseId);
            const sum = courseSummaries.find((c) => c.courseSubject === courseId);
            if (!mod) return null;
            const active = selectedCourse === courseId;
            const pct = sum?.completionPercent ?? 0;

            return (
              <button
                key={courseId}
                type="button"
                onClick={() => setSelectedCourse(courseId)}
                className="flex flex-col justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary-border)',
                        boxShadow: 'var(--shadow-sm)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-md px-1.5 py-0.5 font-mono-tech text-[10px] font-bold"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                      color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                    }}
                  >
                    阶段 {idx + 1}
                  </span>
                  <span className="font-mono-tech text-[11px] font-semibold text-ink-muted">
                    {mod.chapterIds.length} 章
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-ink">{mod.title}</div>
                  <div className="mt-0.5 text-[11px] text-ink-muted">
                    已掌握 {sum?.masteredLessons ?? 0} / {sum?.totalLessons ?? 0} 节
                  </div>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct === 100 ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Chapter Accordion */}
        <div className="space-y-3">
          {visibleChapters.map((chapter, chIdx) => {
            const chapterMastered = chapter.lessons.filter(
              (l) => lessonProgressMap[l.id]?.masteryStatus === 'mastered',
            ).length;
            const defaultOpen =
              chIdx === 0 ||
              chapter.lessons.some((l) => l.id === recommendedLessonId);
            const isOpen = expandedChapters[chapter.id] ?? defaultOpen;

            return (
              <Card key={chapter.id} padding="none" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id, defaultOpen)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-subtle/60"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-xs font-bold text-accent">
                        第 {chapter.order} 章
                      </span>
                      <h4 className="font-editorial text-base font-bold text-ink sm:text-lg">
                        {chapter.title}
                      </h4>
                      {chapter.math1Exclusive && <ExclusiveBadge />}
                    </div>
                    <p className="text-xs text-ink-muted">
                      {chapter.subtitle} · <span className="text-ink-secondary">{chapter.examWeightNote}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <Badge tone={chapterMastered === chapter.lessons.length ? 'emerald' : 'neutral'} className="font-mono-tech">
                      {chapterMastered} / {chapter.lessons.length}
                    </Badge>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-ink-muted" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-ink-muted" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="divide-y divide-edge-subtle border-t border-edge-subtle bg-elevated/40">
                    {chapter.lessons.map((lesson) => {
                      const prog = lessonProgressMap[lesson.id];
                      const status = prog?.masteryStatus ?? 'not_started';
                      const missingPrereqs = lesson.prerequisites.filter(
                        (pid) => !lessonProgressMap[pid] || lessonProgressMap[pid].masteryStatus === 'not_started',
                      );
                      const isRecommended = lesson.id === recommendedLessonId;

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => void openLesson(lesson.id)}
                          className="flex w-full flex-col gap-2.5 px-5 py-3.5 text-left transition-colors hover:bg-subtle/70 sm:flex-row sm:items-center sm:justify-between"
                          style={
                            isRecommended
                              ? { backgroundColor: 'var(--accent-primary-soft)' }
                              : undefined
                          }
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono-tech text-xs font-bold text-ink-secondary">
                                {chapter.order}.{lesson.order}
                              </span>
                              <span className="text-sm font-semibold text-ink">{lesson.title}</span>
                              {lesson.math1Exclusive && <ExclusiveBadge />}
                              {isRecommended && <Badge tone="primary">下一步推荐</Badge>}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                              <SyllabusBadge level={lesson.syllabusRequirement} />
                              <FreqBadge tier={lesson.examFreq} compact />
                              <span className="inline-flex items-center gap-0.5 px-1">
                                <Clock className="h-3 w-3" />
                                {lesson.estimatedMinutes}m
                              </span>

                              {/* Micro-dots: Video / Reading / Exercises */}
                              <span className="ml-1 inline-flex items-center gap-2 border-l border-edge pl-2">
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor: prog?.videoWatched
                                        ? 'var(--accent-emerald)'
                                        : 'var(--border-strong)',
                                    }}
                                  />
                                  课
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor: prog?.readingDone
                                        ? 'var(--accent-emerald)'
                                        : 'var(--border-strong)',
                                    }}
                                  />
                                  读
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        (prog?.exercisesSolved.length ?? 0) > 0
                                          ? 'var(--accent-emerald)'
                                          : 'var(--border-strong)',
                                    }}
                                  />
                                  练
                                </span>
                              </span>

                              {missingPrereqs.length > 0 && status === 'not_started' && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                                  style={{
                                    backgroundColor: 'var(--accent-amber-soft)',
                                    color: 'var(--accent-amber)',
                                  }}
                                  title={`建议先学：${missingPrereqs.map((id) => lessonMetaById[id]?.lesson.title ?? id).join('、')}`}
                                >
                                  <AlertCircle className="h-3 w-3" />
                                  有前置未学（{missingPrereqs.length}）
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <MasteryPill status={status} />
                            <ArrowRight className="h-4 w-4 text-ink-muted" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
