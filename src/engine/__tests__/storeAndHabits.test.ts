import { readFileSync } from 'node:fs';
import path from 'node:path';
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playEffect, soundEngine } from '@/audio/soundEngine';
import { clearAllUserData, createEmptyDailyStats, db, getLocalDateKey } from '@/db/database';
import { clearCache } from '@/engine/corpusLoader';
import { useMathStore } from '@/stores/useMathStore';
import {
  DEFAULT_USER_SETTINGS,
  type CourseModuleData,
  type CourseSubject,
  type CurriculumManifest,
  type LessonExercise,
  type LessonSpec,
} from '@/types';

const REAL_MANIFEST: CurriculumManifest = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'public/data/curriculum_manifest.json'), 'utf8'),
) as CurriculumManifest;

function makeExercises(lessonId: string): LessonExercise[] {
  return [
    {
      id: `q-${lessonId}-1`,
      tier: 'basic',
      type: 'choice',
      stem: `基础题：${lessonId}`,
      options: [
        { key: 'A', text: '1' },
        { key: 'B', text: '2' },
        { key: 'C', text: '3' },
        { key: 'D', text: '4' },
      ],
      answer: 'A',
      answerLatex: '1',
      hint: '先化简',
      strategyAnalysis: '直接代入标准极限',
      solutionSteps: ['步骤 1', '步骤 2', '步骤 3'],
      commonMistakes: ['符号漏写'],
      optionAnalyses: { A: '正确', B: '错', C: '错', D: '错' },
      relatedConceptIds: [`con-${lessonId}-1`],
    },
    {
      id: `q-${lessonId}-2`,
      tier: 'reinforce',
      type: 'blank',
      stem: `强化题：${lessonId}`,
      answer: '2',
      answerLatex: '2',
      hint: '使用泰勒展开',
      strategyAnalysis: '展开至三阶',
      solutionSteps: ['步骤 1', '步骤 2', '步骤 3'],
      commonMistakes: ['展开阶数不足'],
    },
    {
      id: `q-${lessonId}-3`,
      tier: 'exam',
      type: 'solution',
      stem: `真题综合：${lessonId}`,
      answer: '3',
      answerLatex: '3',
      hint: '构造辅助函数',
      strategyAnalysis: '中值定理与积分联用',
      solutionSteps: ['步骤 1', '步骤 2', '步骤 3'],
      commonMistakes: ['遗漏闭区间连续前提'],
    },
  ];
}

function makeCourseModule(courseSubject: CourseSubject): CourseModuleData {
  const chapters = REAL_MANIFEST.chapters.filter((c) => c.courseSubject === courseSubject);
  const subject = chapters[0].subject;
  const lessons: LessonSpec[] = chapters.flatMap((ch) =>
    ch.lessons.map((entry) => ({
      id: entry.id,
      chapterId: ch.id,
      courseSubject,
      subject,
      order: entry.order,
      title: entry.title,
      subtitle: entry.subtitle,
      syllabusRequirement: entry.syllabusRequirement,
      examFreq: entry.examFreq,
      math1Exclusive: entry.math1Exclusive,
      estimatedMinutes: entry.estimatedMinutes,
      prerequisites: entry.prerequisites,
      learningObjectives: ['理解核心定义', '掌握高频考法'],
      intuition: `通过直觉引入掌握${entry.title}的核心脉络。`,
      visualLabIds: entry.visualLabIds,
      generatorIds: entry.generatorIds,
      concepts: [
        {
          id: `con-${entry.id}-1`,
          title: `${entry.title}核心公式`,
          kind: 'theorem',
          intuition: '几何意义直观清晰',
          definitionLatex: 'f(x) = x^2',
          conditions: ['闭区间连续'],
          derivationSteps: ['第一步：定义展开', '第二步：整理化简'],
          examFreq: entry.examFreq,
          math1Exclusive: entry.math1Exclusive,
        },
      ],
      pitfalls: [
        {
          id: `pit-${entry.id}-1`,
          title: '概念辨析',
          statement: '偏导存在必连续。',
          isTrue: false,
          myth: '类比一元可导必连续',
          truth: '多元函数需可微才必连续',
          examTip: '牢记偏导存在推不出连续',
        },
      ],
      workedExamples: [
        {
          id: `ex-${entry.id}-1`,
          title: '母题精讲',
          stem: '计算极限',
          triggerSignals: ['0/0 型'],
          thinkingPrompt: '首步策略',
          thinkingOptions: ['泰勒展开', '直接代入', '忽略高阶项'],
          thinkingCorrectIndex: 0,
          thinkingExplanation: '加减抵消优先泰勒',
          steps: [
            { label: '定阶', content: '分母三阶' },
            { label: '展开', content: '分子展到三阶' },
            { label: '约分', content: '得结果' },
          ],
          answerLatex: '1',
          takeaway: '加减抵消用泰勒',
        },
      ],
      exercises: makeExercises(entry.id),
      summaryPoints: ['掌握概念前提', '熟练解题通法'],
      knowledgeNodeId: entry.knowledgeNodeId,
    })),
  );
  return { version: '3.0', courseSubject, subject, lessons };
}

function stubFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('data/curriculum_manifest.json')) {
      return new Response(JSON.stringify(REAL_MANIFEST), { status: 200 });
    }
    for (const cs of [
      'calculus_upper',
      'calculus_lower',
      'linear_algebra',
      'probability_stats',
    ] as const) {
      if (url.endsWith(`data/courses/${cs}.json`)) {
        return new Response(JSON.stringify(makeCourseModule(cs)), { status: 200 });
      }
    }
    return new Response('Not Found', { status: 404 });
  });
}

describe('useMathStore — v3.0 Course-First Store, FIRe, Mistake FSRS & Habit Systems', () => {
  beforeEach(async () => {
    await db.open();
    await clearAllUserData();
    clearCache();
    localStorage.clear();
    useMathStore.setState({
      initialized: false,
      isLoading: false,
      loadError: null,
      route: 'curriculum',
      activeCourseSubject: 'calculus_upper',
      activeLessonId: null,
      focusedConceptId: null,
      focusedSection: null,
      practiceTab: 'tiered',
      reviewTab: 'mistakes',
      activeGeneratorId: null,
      rightPaneMode: 'closed',
      manifest: null,
      loadedCourses: {},
      lessonsById: {},
      loadingCourseSubjects: {},
      lessonProgressMap: {},
      videoBindingsMap: {},
      mistakesMap: {},
      weakTheoremsMap: {},
      examPapersMap: {},
      dailyStatsMap: {},
      recentLogs: [],
      notesMap: {},
      settings: { ...DEFAULT_USER_SETTINGS },
      toastMessage: null,
    });
    vi.stubGlobal('fetch', stubFetch());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('initializes manifest, lazy-loads course modules via openLesson, and persists lastLessonId', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    expect(st.initialized).toBe(true);
    expect(st.route).toBe('curriculum');
    expect(st.manifest?.chapters).toHaveLength(25);
    expect(Object.keys(st.loadedCourses)).toHaveLength(0); // lazy-loaded!
    expect(document.documentElement.dataset.theme).toBe('paper');
    expect(st.getNextRecommendedLessonId()).toBe('les-01-01');

    // Opening a lesson automatically lazy-loads its course module and records lastLessonId
    await st.openLesson('les-01-02', { section: 'concepts', conceptId: 'con-les-01-02-1' });
    const afterOpen = useMathStore.getState();
    expect(afterOpen.route).toBe('lesson');
    expect(afterOpen.activeLessonId).toBe('les-01-02');
    expect(afterOpen.focusedSection).toBe('concepts');
    expect(afterOpen.lessonsById['les-01-02']).toBeDefined();
    expect(afterOpen.loadedCourses.calculus_upper).toBeDefined();
    expect(afterOpen.loadedCourses.linear_algebra).toBeUndefined();
    expect(localStorage.getItem('kaoyanmath_last_lesson_id')).toBe('les-01-02');

    // Theme & split pane controls
    await afterOpen.updateSettings({ theme: 'midnight', targetScore: 132 });
    expect(document.documentElement.dataset.theme).toBe('midnight');
    afterOpen.setRightPaneMode('scratchpad');
    expect(useMathStore.getState().rightPaneMode).toBe('scratchpad');
  });

  it('tracks full lesson progression, auto-creates FSRS mistakes on wrong attempts, and propagates FIRe credit on exam solves', async () => {
    await useMathStore.getState().initializeApp();
    await useMathStore.getState().openLesson('les-01-02');
    const lesson = useMathStore.getState().lessonsById['les-01-02'];

    // Video + Reading + Example
    const p1 = await useMathStore.getState().toggleLessonVideoWatched('les-01-02');
    expect(p1.videoWatched).toBe(true);
    expect(p1.masteryStatus).toBe('learning');

    const p2 = await useMathStore.getState().toggleLessonReadingDone('les-01-02');
    expect(p2.readingDone).toBe(true);

    const p3 = await useMathStore.getState().markExampleCompleted('les-01-02', lesson.workedExamples[0].id);
    expect(p3.examplesCompleted).toContain(lesson.workedExamples[0].id);

    // Wrong exercise with 'sure' confidence -> logs MistakeRecord with illusionFlag + FSRS schedule
    await useMathStore.getState().recordExerciseAttempt({
      lessonId: 'les-01-02',
      exercise: lesson.exercises[0],
      isCorrect: false,
      confidence: 'sure',
      errorCause: 'concept',
      note: '忘写高阶无穷小',
      elapsedMs: 12_000,
    });

    const mistake = useMathStore.getState().mistakesMap[lesson.exercises[0].id];
    expect(mistake).toBeDefined();
    expect(mistake.illusionFlag).toBe(true);
    expect(mistake.errorCause).toBe('concept');
    expect(useMathStore.getState().getTodayStats().sureWrongCount).toBe(1);
    expect(useMathStore.getState().getDueMistakes().map((m) => m.id)).toContain(lesson.exercises[0].id);

    // Solve all 3 exercises (including exam tier) -> reaches 'mastered' AND propagates FIRe credit to prerequisite les-01-01!
    for (const ex of lesson.exercises) {
      await useMathStore.getState().recordExerciseAttempt({
        lessonId: 'les-01-02',
        exercise: ex,
        isCorrect: true,
        confidence: 'sure',
      });
    }

    expect(useMathStore.getState().lessonProgressMap['les-01-02'].masteryStatus).toBe('mastered');
    // Prerequisite les-01-01 automatically received FIRe implicitCredit!
    expect(useMathStore.getState().lessonProgressMap['les-01-01'].implicitCredit).toBeGreaterThan(0);

    // Pitfall failure also enters FSRS mistakes
    await useMathStore.getState().recordPitfallResult('les-01-02', lesson.pitfalls[0].id, false, 'concept');
    expect(useMathStore.getState().mistakesMap[lesson.pitfalls[0].id]?.source).toBe('pitfall');
  });

  it('supports custom BV video bindings, personal notes, manual paper mistakes, weak theorems, exam papers & FSRS review', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    // Custom BV binding from full Bilibili URL
    await st.saveVideoBinding(
      'les-01-01',
      'https://www.bilibili.com/video/BV1Eb411u7Fw?p=4',
      undefined,
      '宋浩第4讲',
      '宋浩',
    );
    expect(useMathStore.getState().videoBindingsMap['les-01-01'].bvid).toBe('BV1Eb411u7Fw');
    expect(useMathStore.getState().videoBindingsMap['les-01-01'].page).toBe(4);
    await useMathStore.getState().removeVideoBinding('les-01-01');
    expect(useMathStore.getState().videoBindingsMap['les-01-01']).toBeUndefined();

    // Personal lesson notes
    await st.saveNote('les-01-01', '去心邻域不关心 x0 处函数值', 'les-01-01');
    expect(useMathStore.getState().notesMap['les-01-01']).toBe('去心邻域不关心 x0 处函数值');

    // Manual paper-book mistake + FSRS review
    const paperMistake = await st.logManualPaperMistake({
      subject: 'calculus',
      chapterTitle: '函数、极限与连续',
      lessonId: 'les-01-02',
      stemSummary: '660 第 42 题：泰勒求极限',
      errorCause: 'calculation',
      note: '分母系数漏乘 2',
      customSolution: '展开到 x^3 项后再约分',
    });
    expect(paperMistake.source).toBe('manual_paper');
    expect(useMathStore.getState().getReviewQueueSummary().dueMistakesCount).toBe(1);

    const reviewedMistake = await useMathStore.getState().reviewMistake(paperMistake.id, 3, 25_000);
    expect(reviewedMistake?.fsrs.reps).toBe(1);
    expect(useMathStore.getState().getTodayStats().mistakesReviewedCount).toBe(1);

    await useMathStore.getState().updateMistake(paperMistake.id, { resolved: true });
    expect(useMathStore.getState().mistakesMap[paperMistake.id].resolved).toBe(true);
    expect(useMathStore.getState().getTodayStats().mistakesResolvedCount).toBe(1);

    // Weak theorem bookmark -> FSRS review -> mark mastered -> toggle off
    const added = await st.toggleWeakTheorem({
      conceptId: 'con-les-01-02-1',
      lessonId: 'les-01-02',
      chapterId: 'ch-01',
      subject: 'calculus',
      title: '泰勒展开定阶法',
      reasonNote: '容易忘 tan x 系数',
    });
    expect(added).toBe(true);
    expect(useMathStore.getState().getDueWeakTheorems()).toHaveLength(1);

    const reviewedWt = await useMathStore.getState().reviewWeakTheorem('con-les-01-02-1', 4, 5000);
    expect(reviewedWt?.fsrs.state).toBe(2);
    expect(useMathStore.getState().getTodayStats().weakTheoremsReviewedCount).toBe(1);

    await useMathStore.getState().markWeakTheoremMastered('con-les-01-02-1', true);
    expect(useMathStore.getState().weakTheoremsMap['con-les-01-02-1'].mastered).toBe(true);

    // Universal 301 Exam paper record
    await st.saveExamPaper({
      paperId: 'math1-2025',
      year: 2025,
      title: '2025 数学一真题',
      completed: true,
      score: 129,
      durationMinutes: 170,
      calculusScore: 71,
      linearScore: 29,
      probabilityScore: 29,
      updatedAt: Date.now(),
    });
    expect(useMathStore.getState().examPapersMap['math1-2025'].score).toBe(129);

    // Round-trip export/import backup & Anki export
    await useMathStore.getState().ensureAllCoursesLoaded();
    const backup = await useMathStore.getState().exportUserData();
    expect(backup.version).toBe(3);
    expect(useMathStore.getState().getHandbookFormulas()).toHaveLength(70);
    expect(useMathStore.getState().exportAnkiDeck('math1-exclusive')).toContain('math1-exclusive');

    await useMathStore.getState().resetAllProgress();
    expect(Object.keys(useMathStore.getState().examPapersMap)).toHaveLength(0);
    await useMathStore.getState().importUserData(backup, 'replace');
    expect(useMathStore.getState().examPapersMap['math1-2025'].score).toBe(129);
  });

  it('protects streaks with Streak Freeze shields and rewards a bonus shield at 7-day milestones', async () => {
    await useMathStore.getState().initializeApp();

    const now = new Date();
    const keyOffset = (delta: number) =>
      getLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta));

    const twoDaysAgo = keyOffset(-2);
    const threeDaysAgo = keyOffset(-3);
    useMathStore.setState((s) => ({
      dailyStatsMap: {
        [threeDaysAgo]: { ...createEmptyDailyStats(threeDaysAgo), exercisesAttemptedCount: 4, streakActive: true },
        [twoDaysAgo]: { ...createEmptyDailyStats(twoDaysAgo), exercisesAttemptedCount: 4, streakActive: true },
      },
      settings: { ...s.settings, streakFreezes: 1, dailyGoalItems: 3 },
    }));

    const beforeCheckin = useMathStore.getState().getEffectiveStreakInfo();
    expect(beforeCheckin.frozeYesterday).toBe(true);
    expect(beforeCheckin.streakDays).toBe(2);

    // Doing 1 generated problem today consumes the shield for yesterday and extends streak to 3
    await useMathStore.getState().recordGeneratedProblemSolved('limit-taylor', 'calculus', true);
    const afterCheckin = useMathStore.getState().getEffectiveStreakInfo();
    expect(afterCheckin.streakDays).toBe(3);
    expect(afterCheckin.freezesAvailable).toBe(0);
    expect(useMathStore.getState().settings.lastFreezeUsedDate).toBe(keyOffset(-1));

    // Seed 6 consecutive past days to verify 7-day bonus shield award
    const pastStats: Record<string, ReturnType<typeof createEmptyDailyStats>> = {};
    for (let d = -6; d <= -1; d++) {
      const k = keyOffset(d);
      pastStats[k] = { ...createEmptyDailyStats(k), exercisesAttemptedCount: 3, streakActive: true };
    }
    useMathStore.setState((s) => ({
      dailyStatsMap: pastStats,
      settings: { ...s.settings, streakFreezes: 1, lastFreezeEarnedStreak: 0, lastFreezeUsedDate: null },
    }));

    await useMathStore.getState().recordGeneratedProblemSolved('matrix-det-adj', 'linear', true);
    expect(useMathStore.getState().settings.streakFreezes).toBe(2);
    expect(useMathStore.getState().settings.lastFreezeEarnedStreak).toBe(7);
    expect(useMathStore.getState().getEffectiveStreakInfo().streakDays).toBe(7);
  });

  it('computes course summaries, subject mastery, knowledge graph status, retryInitialize, and safe audio', async () => {
    // Transient fetch failure -> retry succeeds
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Error', { status: 500 })));
    await useMathStore.getState().initializeApp();
    expect(useMathStore.getState().initialized).toBe(false);
    expect(useMathStore.getState().loadError).toBeTruthy();

    vi.stubGlobal('fetch', stubFetch());
    await useMathStore.getState().retryInitialize();
    expect(useMathStore.getState().initialized).toBe(true);

    const summaries = useMathStore.getState().getCourseSummaries();
    expect(summaries).toHaveLength(4);
    expect(summaries.reduce((acc, s) => acc + s.totalLessons, 0)).toBe(70);

    const subjMastery = useMathStore.getState().getSubjectMastery();
    expect(subjMastery.calculus.totalLessons).toBe(39);
    expect(subjMastery.linear.totalLessons).toBe(15);
    expect(subjMastery.probability.totalLessons).toBe(16);

    const graphStatus = useMathStore.getState().getKnowledgeGraphStatus();
    expect(graphStatus).toHaveLength(24);

    await useMathStore.getState().recordPomodoroComplete(25 * 60_000);
    await useMathStore.getState().recordStudyTime(60_000, 'les-01-01');
    expect(useMathStore.getState().getTodayStats().pomodoroCount).toBe(1);
    expect(useMathStore.getState().lessonProgressMap['les-01-01'].timeSpentMs).toBe(60_000);

    expect(() => {
      playEffect('correct', true);
      soundEngine.playEffect('pomodoro', true);
      soundEngine.playEffect('wrong', false);
    }).not.toThrow();
  });
});
