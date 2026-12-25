import { create } from 'zustand';
import { soundEngine } from '@/audio/soundEngine';
import {
  createEmptyDailyStats,
  createEmptyLessonProgress,
  dbService,
  getLocalDateKey,
  sanitizeSettings,
} from '@/db/database';
import {
  corpusLoader,
  COURSE_SUBJECT_ORDER,
  parseBilibiliInput,
} from '@/engine/corpusLoader';
import { fsrsEngine } from '@/engine/fsrsEngine';
import {
  computeKnowledgeGraphStatus,
  computeLessonMasteryStatus,
  propagateLessonFireCredit,
} from '@/engine/knowledgeGraph';
import {
  DEFAULT_USER_SETTINGS,
  type AnkiExportScope,
  type AppRoute,
  type BackupImportMode,
  type BackupPayload,
  type CourseProgressSummary,
  type CourseSubject,
  type CurriculumManifest,
  type DailyStats,
  type EffectiveStreakInfo,
  type ErrorCause,
  type ExamPaperRecord,
  type ForecastDay,
  type GeneratorId,
  type HandbookFormula,
  type KnowledgeNodeStatus,
  type LessonNote,
  type LessonProgress,
  type LessonVideoBinding,
  type MathStore,
  type MathSubject,
  type MistakeRecord,
  type NavigationOptions,
  type ReviewLogEntry,
  type ReviewQueueSummary,
  type ReviewRating,
  type RightPaneMode,
  type SubjectMasterySummary,
  type UserSettings,
  type WeakTheoremRecord,
} from '@/types';

const MAX_SINGLE_ITEM_MS = 180_000;
const MAX_FREEZE_SHIELDS = 3;
const LAST_LESSON_STORAGE_KEY = 'kaoyanmath_last_lesson_id';

let initInFlight: Promise<void> | null = null;
let eventSeq = 1;

function nextEventId(): number {
  eventSeq += 1;
  return Date.now() * 1000 + (eventSeq % 1000);
}

function applyThemeToDom(theme: UserSettings['theme']): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.theme = theme;
  }
}

function readLastLessonId(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const val = localStorage.getItem(LAST_LESSON_STORAGE_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

function writeLastLessonId(lessonId: string | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (lessonId) {
      localStorage.setItem(LAST_LESSON_STORAGE_KEY, lessonId);
    } else {
      localStorage.removeItem(LAST_LESSON_STORAGE_KEY);
    }
  } catch {
    // Ignore restricted storage
  }
}

function getDailyActionsCount(stats?: DailyStats): number {
  if (!stats) return 0;
  return (
    stats.lessonsTouchedCount +
    stats.exercisesAttemptedCount +
    stats.mistakesReviewedCount +
    stats.weakTheoremsReviewedCount +
    stats.pitfallsCompletedCount +
    stats.generatedSolvedCount
  );
}

function isDayActive(stats?: DailyStats): boolean {
  if (!stats) return false;
  return stats.streakActive || getDailyActionsCount(stats) > 0;
}

function getDateKeyOffset(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays);
  return getLocalDateKey(d);
}

function computeStreakMetrics(
  dailyStatsMap: Record<string, DailyStats>,
  settings: UserSettings,
  now: Date = new Date(),
): EffectiveStreakInfo {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getDateKeyOffset(now, -1);
  const todayStats = dailyStatsMap[todayKey];
  const todayActionsDone = getDailyActionsCount(todayStats);
  const dailyGoal = Math.max(1, settings.dailyGoalItems);
  const todayGoalDone = todayActionsDone >= dailyGoal;
  const todayActive = isDayActive(todayStats);

  let streakDays = 0;
  let frozeYesterday = false;
  let freezeBudget = settings.streakFreezes;
  let offset = todayActive ? 0 : -1;

  for (let step = 0; step < 3650; step++) {
    const key = getDateKeyOffset(now, offset);
    const row = dailyStatsMap[key];

    if (isDayActive(row)) {
      streakDays += 1;
      offset -= 1;
      continue;
    }

    if (settings.lastFreezeUsedDate === key) {
      const prevKey = getDateKeyOffset(now, offset - 1);
      if (isDayActive(dailyStatsMap[prevKey])) {
        if (key === yesterdayKey) frozeYesterday = true;
        offset -= 1;
        continue;
      }
      break;
    }

    if (key === yesterdayKey && freezeBudget > 0) {
      const twoDaysAgoKey = getDateKeyOffset(now, offset - 1);
      if (isDayActive(dailyStatsMap[twoDaysAgoKey])) {
        frozeYesterday = true;
        freezeBudget -= 1;
        offset -= 1;
        continue;
      }
    }

    break;
  }

  const nextShieldInDays = 7 - (streakDays % 7);

  return {
    streakDays,
    freezesAvailable: settings.streakFreezes,
    frozeYesterday,
    todayGoalDone,
    todayActionsDone,
    dailyGoal,
    nextShieldInDays,
  };
}

function findLessonMetaInManifest(
  manifest: CurriculumManifest | null,
  lessonId: string,
): {
  courseSubject: CourseSubject;
  subject: MathSubject;
  chapterId: string;
  chapterTitle: string;
  lessonTitle: string;
} | null {
  if (!manifest) return null;
  for (const ch of manifest.chapters) {
    const entry = ch.lessons.find((l) => l.id === lessonId);
    if (entry) {
      return {
        courseSubject: ch.courseSubject,
        subject: ch.subject,
        chapterId: ch.id,
        chapterTitle: ch.title,
        lessonTitle: entry.title,
      };
    }
  }
  return null;
}

function hydrateDbMaps(
  lessonProgressArr: LessonProgress[],
  videoBindingsArr: LessonVideoBinding[],
  mistakesArr: MistakeRecord[],
  weakTheoremsArr: WeakTheoremRecord[],
  examPapersArr: ExamPaperRecord[],
  dailyStatsArr: DailyStats[],
  notesArr: LessonNote[],
) {
  const lessonProgressMap: Record<string, LessonProgress> = {};
  for (const p of lessonProgressArr) lessonProgressMap[p.lessonId] = p;

  const videoBindingsMap: Record<string, LessonVideoBinding> = {};
  for (const v of videoBindingsArr) videoBindingsMap[v.lessonId] = v;

  const mistakesMap: Record<string, MistakeRecord> = {};
  for (const m of mistakesArr) mistakesMap[m.id] = m;

  const weakTheoremsMap: Record<string, WeakTheoremRecord> = {};
  for (const wt of weakTheoremsArr) weakTheoremsMap[wt.conceptId] = wt;

  const examPapersMap: Record<string, ExamPaperRecord> = {};
  for (const ep of examPapersArr) examPapersMap[ep.paperId] = ep;

  const dailyStatsMap: Record<string, DailyStats> = {};
  for (const d of dailyStatsArr) dailyStatsMap[d.date] = d;

  const notesMap: Record<string, string> = {};
  for (const n of notesArr) notesMap[n.itemId] = n.content;

  return {
    lessonProgressMap,
    videoBindingsMap,
    mistakesMap,
    weakTheoremsMap,
    examPapersMap,
    dailyStatsMap,
    notesMap,
  };
}

export { createEmptyDailyStats, createEmptyLessonProgress };

export const useMathStore = create<MathStore>((set, get) => {
  const maybeUpdateStreakShields = async (
    updatedDailyStatsMap: Record<string, DailyStats>,
    prevTodayActions: number,
    nextTodayActions: number,
  ): Promise<void> => {
    const state = get();
    const now = new Date();
    const yesterdayKey = getDateKeyOffset(now, -1);
    const twoDaysAgoKey = getDateKeyOffset(now, -2);
    let nextSettings = state.settings;
    let settingsChanged = false;

    // 1. Activate freeze shield automatically when bridging a single missed yesterday
    if (
      prevTodayActions === 0 &&
      nextTodayActions > 0 &&
      !isDayActive(updatedDailyStatsMap[yesterdayKey]) &&
      isDayActive(updatedDailyStatsMap[twoDaysAgoKey]) &&
      nextSettings.lastFreezeUsedDate !== yesterdayKey &&
      nextSettings.streakFreezes > 0
    ) {
      nextSettings = sanitizeSettings({
        ...nextSettings,
        streakFreezes: nextSettings.streakFreezes - 1,
        lastFreezeUsedDate: yesterdayKey,
      });
      settingsChanged = true;
      get().showToast('连击守护盾已自动激活，昨日断点已成功守护', 'info');
    }

    // 2. Daily goal completion chime
    const goal = Math.max(1, nextSettings.dailyGoalItems);
    if (prevTodayActions < goal && nextTodayActions >= goal) {
      soundEngine.playEffect('complete', nextSettings.soundEffects);
    }

    // 3. Award a bonus shield every 7 consecutive study days
    const streakInfo = computeStreakMetrics(updatedDailyStatsMap, nextSettings, now);
    const milestone = Math.floor(streakInfo.streakDays / 7) * 7;
    if (milestone >= 7 && milestone > nextSettings.lastFreezeEarnedStreak) {
      const nextShields = Math.min(MAX_FREEZE_SHIELDS, nextSettings.streakFreezes + 1);
      nextSettings = sanitizeSettings({
        ...nextSettings,
        streakFreezes: nextShields,
        lastFreezeEarnedStreak: milestone,
      });
      settingsChanged = true;
      get().showToast(`连续备考 ${milestone} 天！获赠 1 枚连击守护盾`, 'success');
    }

    if (settingsChanged) {
      set({ settings: nextSettings });
      await dbService.saveSettings(nextSettings);
    }
  };

  return {
    // Lifecycle flags
    initialized: false,
    isLoading: false,
    loadError: null,

    // Navigation & workspace focus
    route: 'curriculum',
    activeCourseSubject: 'calculus_upper',
    activeLessonId: null,
    focusedConceptId: null,
    focusedSection: null,
    practiceTab: 'tiered',
    reviewTab: 'mistakes',
    activeGeneratorId: null,
    rightPaneMode: 'closed',

    // Loaded curriculum spine & lazy-loaded course modules
    manifest: null,
    loadedCourses: {},
    lessonsById: {},
    loadingCourseSubjects: {},

    // Persisted user learning state
    lessonProgressMap: {},
    videoBindingsMap: {},
    mistakesMap: {},
    weakTheoremsMap: {},
    examPapersMap: {},
    dailyStatsMap: {},
    recentLogs: [],
    notesMap: {},
    settings: { ...DEFAULT_USER_SETTINGS },

    // Toast notification
    toastMessage: null,

    initializeApp: async () => {
      if (get().initialized) return;
      if (initInFlight) return initInFlight;

      set({ isLoading: true, loadError: null });
      initInFlight = (async () => {
        try {
          const [
            manifest,
            settings,
            lessonProgressArr,
            videoBindingsArr,
            mistakesArr,
            weakTheoremsArr,
            examPapersArr,
            dailyStatsArr,
            recentLogs,
            notesArr,
          ] = await Promise.all([
            corpusLoader.loadManifest(),
            dbService.getSettings(),
            dbService.getAllLessonProgress(),
            dbService.getAllVideoBindings(),
            dbService.getAllMistakes(),
            dbService.getAllWeakTheorems(),
            dbService.getAllExamPapers(),
            dbService.getAllDailyStats(),
            dbService.getRecentReviewLogs(120),
            dbService.getAllNotes(),
          ]);

          const safeSettings = sanitizeSettings(settings);
          applyThemeToDom(safeSettings.theme);

          const hydrated = hydrateDbMaps(
            lessonProgressArr,
            videoBindingsArr,
            mistakesArr,
            weakTheoremsArr,
            examPapersArr,
            dailyStatsArr,
            notesArr,
          );

          const savedLastLesson = readLastLessonId();
          const validSavedLesson =
            savedLastLesson && findLessonMetaInManifest(manifest, savedLastLesson)
              ? savedLastLesson
              : null;
          const activeCourseSubject = validSavedLesson
            ? (findLessonMetaInManifest(manifest, validSavedLesson)?.courseSubject ??
              'calculus_upper')
            : 'calculus_upper';

          set({
            initialized: true,
            isLoading: false,
            loadError: null,
            manifest,
            activeLessonId: validSavedLesson,
            activeCourseSubject,
            settings: safeSettings,
            recentLogs,
            ...hydrated,
          });
        } catch (err) {
          set({
            isLoading: false,
            loadError: err instanceof Error ? err.message : '加载数学一课程大纲与本地数据失败',
          });
        } finally {
          initInFlight = null;
        }
      })();

      return initInFlight;
    },

    retryInitialize: async () => {
      corpusLoader.clearCache();
      set({ initialized: false, loadError: null });
      await get().initializeApp();
    },

    ensureCourseLoaded: async (courseSubject: CourseSubject) => {
      const existing = get().loadedCourses[courseSubject];
      if (existing) return existing;

      set((s) => ({
        loadingCourseSubjects: { ...s.loadingCourseSubjects, [courseSubject]: true },
      }));

      try {
        const mod = await corpusLoader.loadCourseModule(courseSubject);
        set((s) => {
          const nextLessonsById = { ...s.lessonsById };
          for (const lesson of mod.lessons) {
            nextLessonsById[lesson.id] = lesson;
          }
          return {
            loadedCourses: { ...s.loadedCourses, [courseSubject]: mod },
            lessonsById: nextLessonsById,
            loadingCourseSubjects: { ...s.loadingCourseSubjects, [courseSubject]: false },
          };
        });
        return mod;
      } catch (err) {
        set((s) => ({
          loadingCourseSubjects: { ...s.loadingCourseSubjects, [courseSubject]: false },
        }));
        get().showToast(
          err instanceof Error ? err.message : `加载课程模块失败（${courseSubject}）`,
          'error',
        );
        return null;
      }
    },

    ensureAllCoursesLoaded: async () => {
      await Promise.allSettled(
        COURSE_SUBJECT_ORDER.map((cs) => get().ensureCourseLoaded(cs)),
      );
    },

    openLesson: async (
      lessonId: string,
      options?: Pick<NavigationOptions, 'conceptId' | 'section'>,
    ) => {
      const state = get();
      const meta = findLessonMetaInManifest(state.manifest, lessonId);
      const targetCourse = meta?.courseSubject ?? state.activeCourseSubject;

      writeLastLessonId(lessonId);
      set({
        route: 'lesson',
        activeLessonId: lessonId,
        activeCourseSubject: targetCourse,
        focusedConceptId: options?.conceptId ?? null,
        focusedSection: options?.section ?? null,
      });

      if (!get().lessonsById[lessonId]) {
        await get().ensureCourseLoaded(targetCourse);
      }
    },

    navigate: (route: AppRoute, options?: NavigationOptions) => {
      const state = get();

      if (route === 'lesson') {
        const targetLessonId =
          options?.lessonId ??
          state.activeLessonId ??
          state.getNextRecommendedLessonId() ??
          'les-01-01';
        void get().openLesson(targetLessonId, {
          conceptId: options?.conceptId,
          section: options?.section,
        });
        return;
      }

      const updates: Partial<MathStore> = { route };
      if (options?.courseSubject) updates.activeCourseSubject = options.courseSubject;
      if (options?.lessonId) {
        updates.activeLessonId = options.lessonId;
        writeLastLessonId(options.lessonId);
      }
      if (options?.conceptId !== undefined) updates.focusedConceptId = options.conceptId;
      if (options?.section !== undefined) updates.focusedSection = options.section;
      if (options?.practiceTab) updates.practiceTab = options.practiceTab;
      if (options?.reviewTab) updates.reviewTab = options.reviewTab;
      if (options?.generatorId !== undefined) updates.activeGeneratorId = options.generatorId;

      set(updates);
    },

    setRightPaneMode: (mode: RightPaneMode) => set({ rightPaneMode: mode }),

    showToast: (text, tone = 'info') =>
      set({
        toastMessage: { id: nextEventId(), text, tone },
      }),

    dismissToast: () => set({ toastMessage: null }),

    updateSettings: async (patch) => {
      const next = sanitizeSettings({
        ...get().settings,
        ...patch,
      });
      applyThemeToDom(next.theme);
      set({ settings: next });
      await dbService.saveSettings(next);
    },

    completeOnboarding: async (patch?: Partial<UserSettings>) => {
      await get().updateSettings({
        ...patch,
        onboardingDone: true,
      });
    },

    /* =========================================================================
     * Lesson Learning Actions (Video / Reading / Examples / Pitfalls / Exercises)
     * ======================================================================= */

    toggleLessonVideoWatched: async (lessonId: string) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prev = state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
      const lessonSpec = state.lessonsById[lessonId];

      const draft: LessonProgress = {
        ...prev,
        videoWatched: !prev.videoWatched,
        lastStudiedAt: now,
        updatedAt: now,
      };
      draft.masteryStatus = computeLessonMasteryStatus(draft, lessonSpec);

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const touchedDelta = !prev.videoWatched && draft.videoWatched ? 1 : 0;
      const masteredDelta =
        prev.masteryStatus !== 'mastered' && draft.masteryStatus === 'mastered' ? 1 : 0;

      const nextDaily: DailyStats = {
        ...prevDaily,
        lessonsTouchedCount: prevDaily.lessonsTouchedCount + touchedDelta,
        lessonsMasteredCount: prevDaily.lessonsMasteredCount + masteredDelta,
        streakActive: prevDaily.streakActive || touchedDelta > 0,
      };

      const fireUpdates =
        masteredDelta > 0
          ? propagateLessonFireCredit(lessonId, 24, state.manifest, state.lessonProgressMap, now)
          : [];

      await Promise.all([
        dbService.bulkSaveLessonProgress([draft, ...fireUpdates]),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextProgressMap = { ...state.lessonProgressMap, [lessonId]: draft };
      for (const fp of fireUpdates) nextProgressMap[fp.lessonId] = fp;
      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };

      set({
        lessonProgressMap: nextProgressMap,
        dailyStatsMap: nextDailyStatsMap,
      });

      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
      return draft;
    },

    toggleLessonReadingDone: async (lessonId: string) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prev = state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
      const lessonSpec = state.lessonsById[lessonId];

      const draft: LessonProgress = {
        ...prev,
        readingDone: !prev.readingDone,
        lastStudiedAt: now,
        updatedAt: now,
      };
      draft.masteryStatus = computeLessonMasteryStatus(draft, lessonSpec);

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const touchedDelta = !prev.readingDone && draft.readingDone ? 1 : 0;
      const masteredDelta =
        prev.masteryStatus !== 'mastered' && draft.masteryStatus === 'mastered' ? 1 : 0;

      const nextDaily: DailyStats = {
        ...prevDaily,
        lessonsTouchedCount: prevDaily.lessonsTouchedCount + touchedDelta,
        lessonsMasteredCount: prevDaily.lessonsMasteredCount + masteredDelta,
        streakActive: prevDaily.streakActive || touchedDelta > 0,
      };

      const fireUpdates =
        masteredDelta > 0
          ? propagateLessonFireCredit(lessonId, 24, state.manifest, state.lessonProgressMap, now)
          : [];

      await Promise.all([
        dbService.bulkSaveLessonProgress([draft, ...fireUpdates]),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextProgressMap = { ...state.lessonProgressMap, [lessonId]: draft };
      for (const fp of fireUpdates) nextProgressMap[fp.lessonId] = fp;
      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };

      set({
        lessonProgressMap: nextProgressMap,
        dailyStatsMap: nextDailyStatsMap,
      });

      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
      return draft;
    },

    markExampleCompleted: async (lessonId: string, exampleId: string) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prev = state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
      const lessonSpec = state.lessonsById[lessonId];

      const alreadyDone = prev.examplesCompleted.includes(exampleId);
      const examplesCompleted = alreadyDone
        ? prev.examplesCompleted
        : [...prev.examplesCompleted, exampleId];

      const draft: LessonProgress = {
        ...prev,
        examplesCompleted,
        lastStudiedAt: now,
        updatedAt: now,
      };
      draft.masteryStatus = computeLessonMasteryStatus(draft, lessonSpec);

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const touchedDelta = !alreadyDone ? 1 : 0;
      const masteredDelta =
        prev.masteryStatus !== 'mastered' && draft.masteryStatus === 'mastered' ? 1 : 0;

      const nextDaily: DailyStats = {
        ...prevDaily,
        lessonsTouchedCount: prevDaily.lessonsTouchedCount + touchedDelta,
        lessonsMasteredCount: prevDaily.lessonsMasteredCount + masteredDelta,
        streakActive: prevDaily.streakActive || touchedDelta > 0,
      };

      const fireUpdates =
        masteredDelta > 0
          ? propagateLessonFireCredit(lessonId, 24, state.manifest, state.lessonProgressMap, now)
          : [];

      await Promise.all([
        dbService.bulkSaveLessonProgress([draft, ...fireUpdates]),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextProgressMap = { ...state.lessonProgressMap, [lessonId]: draft };
      for (const fp of fireUpdates) nextProgressMap[fp.lessonId] = fp;
      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };

      set({
        lessonProgressMap: nextProgressMap,
        dailyStatsMap: nextDailyStatsMap,
      });

      if (!alreadyDone) {
        soundEngine.playEffect('correct', state.settings.soundEffects);
      }

      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
      return draft;
    },

    recordPitfallResult: async (
      lessonId: string,
      pitfallId: string,
      isCorrect: boolean,
      errorCause: ErrorCause = 'concept',
    ) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prev = state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
      const lessonSpec = state.lessonsById[lessonId];
      const meta = findLessonMetaInManifest(state.manifest, lessonId);

      const pitfallsCleared =
        isCorrect && !prev.pitfallsCleared.includes(pitfallId)
          ? [...prev.pitfallsCleared, pitfallId]
          : prev.pitfallsCleared;

      const draft: LessonProgress = {
        ...prev,
        pitfallsCleared,
        lastStudiedAt: now,
        updatedAt: now,
      };
      draft.masteryStatus = computeLessonMasteryStatus(draft, lessonSpec);

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        pitfallsCompletedCount: prevDaily.pitfallsCompletedCount + 1,
        streakActive: true,
      };

      const logEntry: ReviewLogEntry = {
        itemId: pitfallId,
        kind: 'pitfall',
        lessonId,
        reviewedAt: now,
        elapsedMs: 0,
        isCorrect,
        errorCause: isCorrect ? undefined : errorCause,
      };

      let mistakeToSave: MistakeRecord | null = null;
      if (!isCorrect) {
        const pitfallObj = lessonSpec?.pitfalls.find((p) => p.id === pitfallId);
        const existingMistake = state.mistakesMap[pitfallId];
        mistakeToSave = {
          id: pitfallId,
          source: 'pitfall',
          subject: lessonSpec?.subject ?? meta?.subject ?? 'calculus',
          lessonId,
          chapterId: lessonSpec?.chapterId ?? meta?.chapterId,
          chapterTitle: meta?.chapterTitle ?? '概念辨析',
          stemSummary: pitfallObj
            ? `${pitfallObj.title}：${pitfallObj.statement}`
            : existingMistake?.stemSummary ?? pitfallId,
          errorCause,
          wrongCount: (existingMistake?.wrongCount ?? 0) + 1,
          resolved: false,
          note: existingMistake?.note ?? '',
          fsrs: existingMistake
            ? { ...existingMistake.fsrs, due: now }
            : fsrsEngine.createInitialSchedule(now),
          firstWrongAt: existingMistake?.firstWrongAt ?? now,
          lastWrongAt: now,
          updatedAt: now,
        };
      }

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.saveLessonProgress(draft),
        dbService.upsertDailyStats(nextDaily),
        mistakeToSave ? dbService.saveMistake(mistakeToSave) : Promise.resolve(),
      ]);

      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };
      set((s) => ({
        lessonProgressMap: { ...s.lessonProgressMap, [lessonId]: draft },
        mistakesMap: mistakeToSave
          ? { ...s.mistakesMap, [mistakeToSave.id]: mistakeToSave }
          : s.mistakesMap,
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...s.recentLogs].slice(0, 120),
      }));

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);
      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
    },

    recordExerciseAttempt: async ({
      lessonId,
      exercise,
      isCorrect,
      confidence,
      errorCause,
      note,
      elapsedMs = 0,
    }) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const prev = state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
      const lessonSpec = state.lessonsById[lessonId];
      const meta = findLessonMetaInManifest(state.manifest, lessonId);

      const exercisesAttempted = prev.exercisesAttempted.includes(exercise.id)
        ? prev.exercisesAttempted
        : [...prev.exercisesAttempted, exercise.id];
      const exercisesSolved =
        isCorrect && !prev.exercisesSolved.includes(exercise.id)
          ? [...prev.exercisesSolved, exercise.id]
          : prev.exercisesSolved;

      const draft: LessonProgress = {
        ...prev,
        exercisesAttempted,
        exercisesSolved,
        timeSpentMs: prev.timeSpentMs + clampedElapsed,
        lastStudiedAt: now,
        updatedAt: now,
      };
      draft.masteryStatus = computeLessonMasteryStatus(draft, lessonSpec);

      const newlyMastered = prev.masteryStatus !== 'mastered' && draft.masteryStatus === 'mastered';
      const illusionFlag = confidence === 'sure' && !isCorrect;

      // Math Academy FIRe: propagate fractional implicit credit when mastering a lesson or solving exam-tier exercise
      const fireDelta = newlyMastered ? 24 : isCorrect && exercise.tier === 'exam' ? 16 : 0;
      const fireUpdates =
        fireDelta > 0
          ? propagateLessonFireCredit(lessonId, fireDelta, state.manifest, state.lessonProgressMap, now)
          : [];

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        lessonsMasteredCount: prevDaily.lessonsMasteredCount + (newlyMastered ? 1 : 0),
        exercisesAttemptedCount: prevDaily.exercisesAttemptedCount + 1,
        exercisesCorrectCount: prevDaily.exercisesCorrectCount + (isCorrect ? 1 : 0),
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
        sureCorrectCount: prevDaily.sureCorrectCount + (confidence === 'sure' && isCorrect ? 1 : 0),
        sureWrongCount: prevDaily.sureWrongCount + (illusionFlag ? 1 : 0),
      };

      let mistakeToSave: MistakeRecord | null = null;
      if (!isCorrect) {
        const existingMistake = state.mistakesMap[exercise.id];
        const stemSummary =
          exercise.stem.length > 140 ? `${exercise.stem.slice(0, 140)}…` : exercise.stem;
        mistakeToSave = {
          id: exercise.id,
          source: 'lesson_exercise',
          subject: lessonSpec?.subject ?? meta?.subject ?? 'calculus',
          lessonId,
          chapterId: lessonSpec?.chapterId ?? meta?.chapterId,
          chapterTitle: meta?.chapterTitle ?? '课后练习',
          stemSummary,
          errorCause: errorCause ?? existingMistake?.errorCause ?? 'concept',
          relatedConceptIds: exercise.relatedConceptIds,
          wrongCount: (existingMistake?.wrongCount ?? 0) + 1,
          resolved: false,
          note: note !== undefined ? note : existingMistake?.note ?? '',
          confidence: confidence ?? existingMistake?.confidence,
          illusionFlag: Boolean(existingMistake?.illusionFlag || illusionFlag),
          fsrs: existingMistake
            ? { ...existingMistake.fsrs, due: now }
            : fsrsEngine.createInitialSchedule(now),
          firstWrongAt: existingMistake?.firstWrongAt ?? now,
          lastWrongAt: now,
          updatedAt: now,
        };
      }

      const logEntry: ReviewLogEntry = {
        itemId: exercise.id,
        kind: 'exercise',
        lessonId,
        reviewedAt: now,
        elapsedMs: clampedElapsed,
        isCorrect,
        confidence,
        illusionFlag: illusionFlag || undefined,
        errorCause: isCorrect ? undefined : (errorCause ?? 'concept'),
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.bulkSaveLessonProgress([draft, ...fireUpdates]),
        dbService.upsertDailyStats(nextDaily),
        mistakeToSave ? dbService.saveMistake(mistakeToSave) : Promise.resolve(),
      ]);

      const nextProgressMap = { ...state.lessonProgressMap, [lessonId]: draft };
      for (const fp of fireUpdates) nextProgressMap[fp.lessonId] = fp;
      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };

      set((s) => ({
        lessonProgressMap: nextProgressMap,
        mistakesMap: mistakeToSave
          ? { ...s.mistakesMap, [mistakeToSave.id]: mistakeToSave }
          : s.mistakesMap,
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...s.recentLogs].slice(0, 120),
      }));

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);
      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
    },

    recordGeneratedProblemSolved: async (
      generatorId: GeneratorId,
      _subject: MathSubject,
      isCorrect: boolean,
    ) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);

      const nextDaily: DailyStats = {
        ...prevDaily,
        generatedSolvedCount: prevDaily.generatedSolvedCount + (isCorrect ? 1 : 0),
        streakActive: true,
      };

      const logEntry: ReviewLogEntry = {
        itemId: generatorId,
        kind: 'generated',
        reviewedAt: now,
        elapsedMs: 0,
        isCorrect,
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };
      set((s) => ({
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...s.recentLogs].slice(0, 120),
      }));

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);
      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
    },

    /* =========================================================================
     * Custom Bilibili BV Bindings & Personal Notes
     * ======================================================================= */

    saveVideoBinding: async (
      lessonId: string,
      bvidOrUrl: string,
      page?: number,
      customTitle?: string,
      teacherName?: string,
    ) => {
      const parsed = parseBilibiliInput(bvidOrUrl);
      const normalizedBvid = parsed ? parsed.bvid : bvidOrUrl.trim();
      const resolvedPage = page ?? parsed?.page;
      const binding: LessonVideoBinding = {
        lessonId,
        bvid: normalizedBvid,
        page: resolvedPage && resolvedPage >= 1 ? Math.trunc(resolvedPage) : undefined,
        customTitle: customTitle?.trim() || undefined,
        teacherName: teacherName?.trim() || undefined,
        updatedAt: Date.now(),
      };
      await dbService.saveVideoBinding(binding);
      set((s) => ({
        videoBindingsMap: { ...s.videoBindingsMap, [lessonId]: binding },
      }));
    },

    removeVideoBinding: async (lessonId: string) => {
      await dbService.deleteVideoBinding(lessonId);
      set((s) => {
        const next = { ...s.videoBindingsMap };
        delete next[lessonId];
        return { videoBindingsMap: next };
      });
    },

    saveNote: async (itemId: string, content: string, lessonId?: string) => {
      const trimmed = content.trim();
      await dbService.saveNote(itemId, trimmed, lessonId);
      set((s) => {
        const next = { ...s.notesMap };
        if (!trimmed) delete next[itemId];
        else next[itemId] = trimmed;
        return { notesMap: next };
      });
    },

    /* =========================================================================
     * Mistake Re-solving & Weak-Theorem FSRS Actions
     * ======================================================================= */

    logManualPaperMistake: async ({
      subject,
      chapterTitle,
      lessonId,
      stemSummary,
      errorCause,
      note,
      customSolution,
    }) => {
      const now = Date.now();
      const id = `paper-${now}-${nextEventId() % 1000}`;
      const meta = lessonId ? findLessonMetaInManifest(get().manifest, lessonId) : null;

      const record: MistakeRecord = {
        id,
        source: 'manual_paper',
        subject,
        lessonId,
        chapterId: meta?.chapterId,
        chapterTitle: chapterTitle.trim() || meta?.chapterTitle || '纸质习题集',
        stemSummary: stemSummary.trim(),
        customSolution: customSolution?.trim() || undefined,
        errorCause,
        wrongCount: 1,
        resolved: false,
        note: note.trim(),
        fsrs: fsrsEngine.createInitialSchedule(now),
        firstWrongAt: now,
        lastWrongAt: now,
        updatedAt: now,
      };

      await dbService.saveMistake(record);
      set((s) => ({
        mistakesMap: { ...s.mistakesMap, [record.id]: record },
      }));
      return record;
    },

    reviewMistake: async (
      mistakeId: string,
      rating: ReviewRating,
      elapsedMs: number = 0,
    ) => {
      const state = get();
      const existing = state.mistakesMap[mistakeId];
      if (!existing) return null;

      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const { nextFsrs, prevState, prevDue } = fsrsEngine.applyReview(
        existing.fsrs,
        rating,
        state.settings.requestRetention,
        now,
      );

      const isCorrect = rating >= 2;
      const updated: MistakeRecord = {
        ...existing,
        fsrs: nextFsrs,
        resolved: rating === 1 ? false : existing.resolved,
        wrongCount: existing.wrongCount + (rating === 1 ? 1 : 0),
        lastWrongAt: rating === 1 ? now : existing.lastWrongAt,
        updatedAt: now,
      };

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        mistakesReviewedCount: prevDaily.mistakesReviewedCount + 1,
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
      };

      const logEntry: ReviewLogEntry = {
        itemId: mistakeId,
        kind: 'mistake',
        lessonId: existing.lessonId,
        rating,
        reviewedAt: now,
        elapsedMs: clampedElapsed,
        isCorrect,
        errorCause: existing.errorCause,
        prevState,
        nextState: nextFsrs.state,
        prevDue,
        nextDue: nextFsrs.due,
        scheduledDays: nextFsrs.scheduledDays,
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.saveMistake(updated),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };
      set((s) => ({
        mistakesMap: { ...s.mistakesMap, [mistakeId]: updated },
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...s.recentLogs].slice(0, 120),
      }));

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);
      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
      return updated;
    },

    updateMistake: async (mistakeId, patch) => {
      const state = get();
      const existing = state.mistakesMap[mistakeId];
      if (!existing) return;

      const now = Date.now();
      const updated: MistakeRecord = {
        ...existing,
        ...patch,
        updatedAt: now,
      };

      const newlyResolved = !existing.resolved && Boolean(patch.resolved);
      const dateKey = getLocalDateKey(now);
      let nextDailyStatsMap = state.dailyStatsMap;

      if (newlyResolved) {
        const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
        const nextDaily: DailyStats = {
          ...prevDaily,
          mistakesResolvedCount: prevDaily.mistakesResolvedCount + 1,
          streakActive: true,
        };
        nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };
        await Promise.all([dbService.saveMistake(updated), dbService.upsertDailyStats(nextDaily)]);
      } else {
        await dbService.saveMistake(updated);
      }

      set((s) => ({
        mistakesMap: { ...s.mistakesMap, [mistakeId]: updated },
        dailyStatsMap: nextDailyStatsMap,
      }));
    },

    deleteMistake: async (mistakeId: string) => {
      await dbService.deleteMistake(mistakeId);
      set((s) => {
        const next = { ...s.mistakesMap };
        delete next[mistakeId];
        return { mistakesMap: next };
      });
    },

    toggleWeakTheorem: async ({
      conceptId,
      lessonId,
      chapterId,
      subject,
      title,
      reasonNote = '',
    }) => {
      const existing = get().weakTheoremsMap[conceptId];
      if (existing) {
        await dbService.deleteWeakTheorem(conceptId);
        set((s) => {
          const next = { ...s.weakTheoremsMap };
          delete next[conceptId];
          return { weakTheoremsMap: next };
        });
        return false;
      }

      const now = Date.now();
      const record: WeakTheoremRecord = {
        conceptId,
        lessonId,
        chapterId,
        subject,
        title,
        reasonNote: reasonNote.trim(),
        mastered: false,
        fsrs: fsrsEngine.createInitialSchedule(now),
        createdAt: now,
        updatedAt: now,
      };

      await dbService.saveWeakTheorem(record);
      set((s) => ({
        weakTheoremsMap: { ...s.weakTheoremsMap, [conceptId]: record },
      }));
      return true;
    },

    reviewWeakTheorem: async (
      conceptId: string,
      rating: ReviewRating,
      elapsedMs: number = 0,
    ) => {
      const state = get();
      const existing = state.weakTheoremsMap[conceptId];
      if (!existing) return null;

      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const { nextFsrs, prevState, prevDue } = fsrsEngine.applyReview(
        existing.fsrs,
        rating,
        state.settings.requestRetention,
        now,
      );

      const isCorrect = rating >= 2;
      const updated: WeakTheoremRecord = {
        ...existing,
        fsrs: nextFsrs,
        mastered: rating === 1 ? false : existing.mastered,
        updatedAt: now,
      };

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevActions = getDailyActionsCount(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        weakTheoremsReviewedCount: prevDaily.weakTheoremsReviewedCount + 1,
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
      };

      const logEntry: ReviewLogEntry = {
        itemId: conceptId,
        kind: 'weak_theorem',
        lessonId: existing.lessonId,
        rating,
        reviewedAt: now,
        elapsedMs: clampedElapsed,
        isCorrect,
        prevState,
        nextState: nextFsrs.state,
        prevDue,
        nextDue: nextFsrs.due,
        scheduledDays: nextFsrs.scheduledDays,
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.saveWeakTheorem(updated),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextDailyStatsMap = { ...state.dailyStatsMap, [dateKey]: nextDaily };
      set((s) => ({
        weakTheoremsMap: { ...s.weakTheoremsMap, [conceptId]: updated },
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...s.recentLogs].slice(0, 120),
      }));

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);
      await maybeUpdateStreakShields(nextDailyStatsMap, prevActions, getDailyActionsCount(nextDaily));
      return updated;
    },

    markWeakTheoremMastered: async (conceptId: string, mastered: boolean) => {
      const existing = get().weakTheoremsMap[conceptId];
      if (!existing) return;
      const updated: WeakTheoremRecord = {
        ...existing,
        mastered,
        updatedAt: Date.now(),
      };
      await dbService.saveWeakTheorem(updated);
      set((s) => ({
        weakTheoremsMap: { ...s.weakTheoremsMap, [conceptId]: updated },
      }));
    },

    /* =========================================================================
     * Real Exam Papers, Focus Timer & Backup/Export
     * ======================================================================= */

    saveExamPaper: async (record: ExamPaperRecord) => {
      const normalized: ExamPaperRecord = {
        ...record,
        updatedAt: record.updatedAt || Date.now(),
      };
      await dbService.saveExamPaper(normalized);
      set((s) => ({
        examPapersMap: { ...s.examPapersMap, [normalized.paperId]: normalized },
      }));
    },

    deleteExamPaper: async (paperId: string) => {
      await dbService.deleteExamPaper(paperId);
      set((s) => {
        const next = { ...s.examPapersMap };
        delete next[paperId];
        return { examPapersMap: next };
      });
    },

    recordPomodoroComplete: async (durationMs: number) => {
      const state = get();
      const dateKey = getLocalDateKey();
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const safeDuration = Math.max(0, Math.round(durationMs));
      const nextDaily: DailyStats = {
        ...prevDaily,
        pomodoroCount: prevDaily.pomodoroCount + 1,
        studyDurationMs: prevDaily.studyDurationMs + safeDuration,
        streakActive: true,
      };
      await dbService.upsertDailyStats(nextDaily);
      set((s) => ({
        dailyStatsMap: { ...s.dailyStatsMap, [dateKey]: nextDaily },
      }));
    },

    recordStudyTime: async (durationMs: number, lessonId?: string) => {
      const safeDuration = Math.max(0, Math.min(3_600_000, Math.round(durationMs)));
      if (safeDuration === 0) return;

      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const nextDaily: DailyStats = {
        ...prevDaily,
        studyDurationMs: prevDaily.studyDurationMs + safeDuration,
      };

      if (lessonId) {
        const prevLesson =
          state.lessonProgressMap[lessonId] ?? createEmptyLessonProgress(lessonId, now);
        const nextLesson: LessonProgress = {
          ...prevLesson,
          timeSpentMs: prevLesson.timeSpentMs + safeDuration,
          lastStudiedAt: now,
          updatedAt: now,
        };
        await Promise.all([
          dbService.upsertDailyStats(nextDaily),
          dbService.saveLessonProgress(nextLesson),
        ]);
        set((s) => ({
          dailyStatsMap: { ...s.dailyStatsMap, [dateKey]: nextDaily },
          lessonProgressMap: { ...s.lessonProgressMap, [lessonId]: nextLesson },
        }));
      } else {
        await dbService.upsertDailyStats(nextDaily);
        set((s) => ({
          dailyStatsMap: { ...s.dailyStatsMap, [dateKey]: nextDaily },
        }));
      }
    },

    exportUserData: async (): Promise<BackupPayload> => {
      return dbService.exportBackup();
    },

    importUserData: async (payload: BackupPayload, mode: BackupImportMode = 'replace') => {
      await dbService.importBackup(payload, mode);
      const [
        settings,
        lessonProgressArr,
        videoBindingsArr,
        mistakesArr,
        weakTheoremsArr,
        examPapersArr,
        dailyStatsArr,
        recentLogs,
        notesArr,
      ] = await Promise.all([
        dbService.getSettings(),
        dbService.getAllLessonProgress(),
        dbService.getAllVideoBindings(),
        dbService.getAllMistakes(),
        dbService.getAllWeakTheorems(),
        dbService.getAllExamPapers(),
        dbService.getAllDailyStats(),
        dbService.getRecentReviewLogs(120),
        dbService.getAllNotes(),
      ]);

      const safeSettings = sanitizeSettings(settings);
      applyThemeToDom(safeSettings.theme);
      const hydrated = hydrateDbMaps(
        lessonProgressArr,
        videoBindingsArr,
        mistakesArr,
        weakTheoremsArr,
        examPapersArr,
        dailyStatsArr,
        notesArr,
      );

      set({
        settings: safeSettings,
        recentLogs,
        ...hydrated,
      });
    },

    exportAnkiDeck: (scope: AnkiExportScope) => {
      const state = get();
      const formulas = state.getHandbookFormulas();
      return dbService.exportAnkiTsv(
        formulas,
        Object.values(state.mistakesMap),
        Object.values(state.weakTheoremsMap),
        scope,
        state.notesMap,
      );
    },

    resetAllProgress: async () => {
      await dbService.clearAllUserData();
      const freshSettings = { ...DEFAULT_USER_SETTINGS };
      applyThemeToDom(freshSettings.theme);
      writeLastLessonId(null);
      set({
        activeLessonId: null,
        lessonProgressMap: {},
        videoBindingsMap: {},
        mistakesMap: {},
        weakTheoremsMap: {},
        examPapersMap: {},
        dailyStatsMap: {},
        recentLogs: [],
        notesMap: {},
        settings: freshSettings,
      });
    },

    /* =========================================================================
     * Derived Selectors
     * ======================================================================= */

    getNextRecommendedLessonId: () => {
      const { manifest, lessonProgressMap, activeLessonId } = get();
      if (!manifest) return activeLessonId;

      const allLessons = manifest.chapters.flatMap((c) => c.lessons);
      if (allLessons.length === 0) return null;

      // 1. Continue an already-started in-progress lesson first (most recently studied)
      const inProgress = allLessons
        .filter((l) => {
          const st = lessonProgressMap[l.id]?.masteryStatus;
          return st === 'learning' || st === 'practiced';
        })
        .sort(
          (a, b) =>
            (lessonProgressMap[b.id]?.lastStudiedAt ?? 0) -
            (lessonProgressMap[a.id]?.lastStudiedAt ?? 0),
        );
      if (inProgress.length > 0) return inProgress[0].id;

      // 2. Otherwise pick the first not-started lesson whose prerequisites are started/mastered
      const unlocked = allLessons.find((l) => {
        const st = lessonProgressMap[l.id]?.masteryStatus ?? 'not_started';
        if (st === 'mastered') return false;
        return l.prerequisites.every((pid) => {
          const pst = lessonProgressMap[pid]?.masteryStatus;
          return pst === 'practiced' || pst === 'mastered';
        });
      });
      if (unlocked) return unlocked.id;

      // 3. Fallback to first non-mastered lesson, or first lesson overall
      const firstUnmastered = allLessons.find(
        (l) => lessonProgressMap[l.id]?.masteryStatus !== 'mastered',
      );
      return firstUnmastered?.id ?? allLessons[0].id;
    },

    getCourseSummaries: (): CourseProgressSummary[] => {
      const { manifest, lessonProgressMap } = get();
      return COURSE_SUBJECT_ORDER.map((courseSubject) => {
        const lessons =
          manifest?.chapters
            .filter((c) => c.courseSubject === courseSubject)
            .flatMap((c) => c.lessons) ?? [];

        let startedLessons = 0;
        let practicedLessons = 0;
        let masteredLessons = 0;

        for (const l of lessons) {
          const st = lessonProgressMap[l.id]?.masteryStatus ?? 'not_started';
          if (st !== 'not_started') startedLessons += 1;
          if (st === 'practiced' || st === 'mastered') practicedLessons += 1;
          if (st === 'mastered') masteredLessons += 1;
        }

        const totalLessons = lessons.length;
        const completionPercent =
          totalLessons > 0
            ? Math.round(((masteredLessons + (practicedLessons - masteredLessons) * 0.5) / totalLessons) * 100)
            : 0;

        return {
          courseSubject,
          totalLessons,
          startedLessons,
          practicedLessons,
          masteredLessons,
          completionPercent,
        };
      });
    },

    getSubjectMastery: (): Record<MathSubject, SubjectMasterySummary> => {
      const { manifest, lessonsById, lessonProgressMap, mistakesMap, weakTheoremsMap } = get();
      const result: Record<MathSubject, SubjectMasterySummary> = {
        calculus: {
          subject: 'calculus',
          totalLessons: 0,
          masteredLessons: 0,
          exercisesSolved: 0,
          totalExercises: 0,
          unresolvedMistakes: 0,
          weakTheorems: 0,
        },
        linear: {
          subject: 'linear',
          totalLessons: 0,
          masteredLessons: 0,
          exercisesSolved: 0,
          totalExercises: 0,
          unresolvedMistakes: 0,
          weakTheorems: 0,
        },
        probability: {
          subject: 'probability',
          totalLessons: 0,
          masteredLessons: 0,
          exercisesSolved: 0,
          totalExercises: 0,
          unresolvedMistakes: 0,
          weakTheorems: 0,
        },
      };

      if (manifest) {
        for (const ch of manifest.chapters) {
          const bucket = result[ch.subject];
          for (const l of ch.lessons) {
            bucket.totalLessons += 1;
            const prog = lessonProgressMap[l.id];
            if (prog?.masteryStatus === 'mastered') bucket.masteredLessons += 1;
            if (prog) bucket.exercisesSolved += prog.exercisesSolved.length;
            const loaded = lessonsById[l.id];
            if (loaded) bucket.totalExercises += loaded.exercises.length;
          }
        }
      }

      for (const m of Object.values(mistakesMap)) {
        if (!m.resolved && result[m.subject]) {
          result[m.subject].unresolvedMistakes += 1;
        }
      }

      for (const wt of Object.values(weakTheoremsMap)) {
        if (!wt.mastered && result[wt.subject]) {
          result[wt.subject].weakTheorems += 1;
        }
      }

      return result;
    },

    getReviewQueueSummary: (): ReviewQueueSummary => {
      const state = get();
      const now = Date.now();
      const todayStats = state.getTodayStats();

      const allMistakes = Object.values(state.mistakesMap);
      const unresolved = allMistakes.filter((m) => !m.resolved);
      const dueMistakesCount = unresolved.filter((m) => fsrsEngine.isDue(m.fsrs, now)).length;

      const allWeak = Object.values(state.weakTheoremsMap);
      const activeWeak = allWeak.filter((wt) => !wt.mastered);
      const dueWeakTheoremsCount = activeWeak.filter((wt) => fsrsEngine.isDue(wt.fsrs, now)).length;

      return {
        dueMistakesCount,
        unresolvedMistakesCount: unresolved.length,
        dueWeakTheoremsCount,
        activeWeakTheoremsCount: activeWeak.length,
        totalDueToday: dueMistakesCount + dueWeakTheoremsCount,
        todayReviewedCount:
          todayStats.mistakesReviewedCount + todayStats.weakTheoremsReviewedCount,
      };
    },

    getDueMistakes: (): MistakeRecord[] => {
      const now = Date.now();
      const limit = Math.max(1, get().settings.dailyReviewLimit);
      return Object.values(get().mistakesMap)
        .filter((m) => !m.resolved && fsrsEngine.isDue(m.fsrs, now))
        .sort((a, b) => {
          const illDiff = Number(Boolean(b.illusionFlag)) - Number(Boolean(a.illusionFlag));
          if (illDiff !== 0) return illDiff;
          return a.fsrs.due - b.fsrs.due;
        })
        .slice(0, limit);
    },

    getDueWeakTheorems: (): WeakTheoremRecord[] => {
      const now = Date.now();
      const limit = Math.max(1, get().settings.dailyReviewLimit);
      return Object.values(get().weakTheoremsMap)
        .filter((wt) => !wt.mastered && fsrsEngine.isDue(wt.fsrs, now))
        .sort((a, b) => a.fsrs.due - b.fsrs.due)
        .slice(0, limit);
    },

    getReviewForecast: (days = 14): ForecastDay[] => {
      const { mistakesMap, weakTheoremsMap } = get();
      const schedules = [
        ...Object.values(mistakesMap)
          .filter((m) => !m.resolved)
          .map((m) => m.fsrs),
        ...Object.values(weakTheoremsMap)
          .filter((wt) => !wt.mastered)
          .map((wt) => wt.fsrs),
      ];
      return fsrsEngine.getReviewForecast(schedules, days);
    },

    getHandbookFormulas: (): HandbookFormula[] => {
      const { manifest, loadedCourses } = get();
      if (!manifest) return [];
      return corpusLoader.extractHandbookFormulas(manifest, loadedCourses);
    },

    getKnowledgeGraphStatus: (): KnowledgeNodeStatus[] => {
      const { manifest, lessonProgressMap, mistakesMap, weakTheoremsMap } = get();
      return computeKnowledgeGraphStatus(manifest, lessonProgressMap, mistakesMap, weakTheoremsMap);
    },

    getTodayStats: (): DailyStats => {
      const key = getLocalDateKey();
      return get().dailyStatsMap[key] ?? createEmptyDailyStats(key);
    },

    getEffectiveStreakInfo: (): EffectiveStreakInfo => {
      const { dailyStatsMap, settings } = get();
      return computeStreakMetrics(dailyStatsMap, settings);
    },
  };
});
