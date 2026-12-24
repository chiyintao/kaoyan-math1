import { create } from 'zustand';
import { soundEngine } from '@/audio/soundEngine';
import { dbService, getLocalDateKey, sanitizeSettings } from '@/db/database';
import { corpusLoader } from '@/engine/corpusLoader';
import { filterFormulasByDeck, fsrsEngine } from '@/engine/fsrsEngine';
import {
  DEFAULT_USER_SETTINGS,
  type AchievementBadge,
  type AnkiExportScope,
  type AppRoute,
  type BackupImportMode,
  type BackupPayload,
  type BookmarkEntry,
  type BookmarkItemType,
  type CelebrationEvent,
  type ConfidenceLevel,
  type DailyStats,
  type DeckId,
  type DrillQuestion,
  type EffectiveStreakInfo,
  type ExamQuotaRecommendation,
  type ForecastDay,
  type ForgettingCurvePoint,
  type FormulaCard,
  type FormulaProgress,
  type MathStore,
  type MathSubject,
  type MethodPlaybook,
  type MistakeItemType,
  type MistakeReason,
  type MistakeRecord,
  type NavigationOptions,
  type PacePreset,
  type PendingSessionConfig,
  type PitfallTrap,
  type ReviewLogEntry,
  type ReviewRating,
  type StudyMode,
  type StudyQueueSummary,
  type SubjectMasterySummary,
  type UndoReviewSnapshot,
  type UserSettings,
} from '@/types';

const MAX_UNDO_STACK = 20;
const MAX_SINGLE_ITEM_MS = 180_000;
const MAX_FREEZE_SHIELDS = 3;
const MS_PER_DAY = 86_400_000;

const PACE_PRESETS: Record<PacePreset, Partial<UserSettings>> = {
  gentle: {
    dailyNewLimit: 8,
    dailyReviewLimit: 40,
    microGoalItems: 3,
  },
  steady: {
    dailyNewLimit: 15,
    dailyReviewLimit: 80,
    microGoalItems: 5,
  },
  sprint: {
    dailyNewLimit: 25,
    dailyReviewLimit: 120,
    microGoalItems: 8,
  },
};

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

export function createEmptyDailyStats(date: string): DailyStats {
  return {
    date,
    newFormulasCount: 0,
    reviewedFormulasCount: 0,
    drillsCompletedCount: 0,
    drillsCorrectCount: 0,
    pitfallsCompletedCount: 0,
    pitfallsCorrectCount: 0,
    methodsStudiedCount: 0,
    correctCount: 0,
    wrongCount: 0,
    studyDurationMs: 0,
    pomodoroCount: 0,
    streakActive: false,
    sureCorrectCount: 0,
    sureWrongCount: 0,
    generatedSolvedCount: 0,
  };
}

function getDailyTotalItems(stats?: DailyStats): number {
  if (!stats) return 0;
  return (
    stats.newFormulasCount +
    stats.reviewedFormulasCount +
    stats.drillsCompletedCount +
    stats.pitfallsCompletedCount +
    stats.methodsStudiedCount +
    (stats.generatedSolvedCount ?? 0)
  );
}

function isDayActive(stats?: DailyStats): boolean {
  if (!stats) return false;
  return stats.streakActive || getDailyTotalItems(stats) > 0;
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
  const todayItemsDone = getDailyTotalItems(todayStats);
  const microGoal = Math.max(1, settings.microGoalItems);
  const todayMicroDone = todayItemsDone >= microGoal;
  const todayActive = isDayActive(todayStats);

  let streakDays = 0;
  let frozeYesterday = false;
  let freezeBudget = settings.streakFreezes;

  // Walk backwards starting from today (if active) or yesterday (if today hasn't started yet)
  let offset = todayActive ? 0 : -1;

  for (let step = 0; step < 3650; step++) {
    const key = getDateKeyOffset(now, offset);
    const row = dailyStatsMap[key];

    if (isDayActive(row)) {
      streakDays += 1;
      offset -= 1;
      continue;
    }

    // Already consumed a freeze shield for this exact gap date
    if (settings.lastFreezeUsedDate === key) {
      const prevKey = getDateKeyOffset(now, offset - 1);
      if (isDayActive(dailyStatsMap[prevKey])) {
        if (key === yesterdayKey) frozeYesterday = true;
        offset -= 1;
        continue;
      }
      break;
    }

    // Soft-bridge a single missed yesterday if a freeze shield is available and day before was active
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
    todayMicroDone,
    todayItemsDone,
    microGoal,
    nextShieldInDays,
  };
}

function buildRecordById<T extends { id: string }>(items: T[]): Record<string, T> {
  const map: Record<string, T> = {};
  for (const item of items) {
    map[item.id] = item;
  }
  return map;
}

function hydrateMapsFromDb(
  progressArr: FormulaProgress[],
  mistakesArr: MistakeRecord[],
  dailyStatsArr: DailyStats[],
  notesArr: { itemId: string; content: string }[],
  bookmarksArr: BookmarkEntry[],
) {
  const progressMap: Record<string, FormulaProgress> = {};
  for (const p of progressArr) progressMap[p.formulaId] = p;

  const mistakesMap: Record<string, MistakeRecord> = {};
  for (const m of mistakesArr) mistakesMap[m.itemId] = m;

  const dailyStatsMap: Record<string, DailyStats> = {};
  for (const d of dailyStatsArr) dailyStatsMap[d.date] = d;

  const notesMap: Record<string, string> = {};
  for (const n of notesArr) notesMap[n.itemId] = n.content;

  const bookmarksMap: Record<string, BookmarkEntry> = {};
  for (const b of bookmarksArr) bookmarksMap[b.itemId] = b;

  return { progressMap, mistakesMap, dailyStatsMap, notesMap, bookmarksMap };
}

export const useMathStore = create<MathStore>((set, get) => {
  const maybeConsumeAndRewardStreakShields = async (
    updatedDailyStatsMap: Record<string, DailyStats>,
    prevTodayItems: number,
    nextTodayItems: number,
  ): Promise<void> => {
    const state = get();
    const now = new Date();
    const yesterdayKey = getDateKeyOffset(now, -1);
    const twoDaysAgoKey = getDateKeyOffset(now, -2);
    let nextSettings = state.settings;
    let settingsChanged = false;

    // 1. If user just completed first item today after missing ONLY yesterday, lock in the freeze shield
    if (
      prevTodayItems === 0 &&
      nextTodayItems > 0 &&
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
      get().showToast('🛡️ 连击守护盾已自动激活，昨日断点已成功守护！', 'info');
    }

    // 2. Check micro-goal celebration crossing
    const microGoal = Math.max(1, nextSettings.microGoalItems);
    if (prevTodayItems < microGoal && nextTodayItems >= microGoal) {
      if (nextSettings.celebrationEffects) {
        get().triggerCelebration(
          '今日微习惯打卡达成！',
          `已完成 ${nextTodayItems} 项数一核心训练，保持手感比盲目熬夜更有效。`,
          'daily',
        );
      }
      soundEngine.playEffect('complete', nextSettings.soundEffects);
    }

    // 3. Award a bonus freeze shield for every 7-day streak milestone (capped at MAX_FREEZE_SHIELDS)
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
      if (nextSettings.celebrationEffects) {
        get().triggerCelebration(
          `连续备考 ${milestone} 天！`,
          `获赠 1 枚连击守护盾（当前持有 ${nextShields} 枚），稳步向深圳大学进发！`,
          'streak',
        );
      }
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

    // Navigation
    route: 'dashboard',
    focusedItemId: null,
    activeSubjectFilter: 'all',

    // Loaded static corpus
    formulas: [],
    formulaById: {},
    methods: [],
    methodById: {},
    drills: [],
    drillById: {},
    pitfalls: [],
    pitfallById: {},
    szuRoadmap: null,

    // Persisted user learning state
    progressMap: {},
    mistakesMap: {},
    dailyStatsMap: {},
    recentLogs: [],
    notesMap: {},
    bookmarksMap: {},
    settings: { ...DEFAULT_USER_SETTINGS },

    // Session undo stack
    undoStack: [],

    // One-shot launch & celebration
    pendingSessionConfig: null,
    celebrationEvent: null,

    // Toast notification
    toastMessage: null,

    initializeApp: async () => {
      if (get().initialized) return;
      if (initInFlight) return initInFlight;

      set({ isLoading: true, loadError: null });
      initInFlight = (async () => {
        try {
          const [
            corpus,
            settings,
            progressArr,
            mistakesArr,
            dailyStatsArr,
            recentLogs,
            notesArr,
            bookmarksArr,
          ] = await Promise.all([
            corpusLoader.loadAllCorpus(),
            dbService.getSettings(),
            dbService.getAllProgress(),
            dbService.getAllMistakes(),
            dbService.getAllDailyStats(),
            dbService.getRecentReviewLogs(120),
            dbService.getAllNotes(),
            dbService.getAllBookmarks(),
          ]);

          const safeSettings = sanitizeSettings(settings);
          applyThemeToDom(safeSettings.theme);

          const hydrated = hydrateMapsFromDb(
            progressArr,
            mistakesArr,
            dailyStatsArr,
            notesArr,
            bookmarksArr,
          );

          set({
            initialized: true,
            isLoading: false,
            loadError: null,
            formulas: corpus.formulas,
            formulaById: buildRecordById<FormulaCard>(corpus.formulas),
            methods: corpus.methods,
            methodById: buildRecordById<MethodPlaybook>(corpus.methods),
            drills: corpus.drills,
            drillById: buildRecordById<DrillQuestion>(corpus.drills),
            pitfalls: corpus.pitfalls,
            pitfallById: buildRecordById<PitfallTrap>(corpus.pitfalls),
            szuRoadmap: corpus.szuRoadmap,
            settings: safeSettings,
            recentLogs,
            ...hydrated,
          });
        } catch (err) {
          set({
            isLoading: false,
            loadError: err instanceof Error ? err.message : '加载数学一语料与本地数据失败',
          });
        } finally {
          initInFlight = null;
        }
      })();

      return initInFlight;
    },

    retryInitialize: async () => {
      corpusLoader.clearCorpusCache();
      set({ initialized: false, loadError: null });
      await get().initializeApp();
    },

    navigate: (route: AppRoute, options?: NavigationOptions) => {
      const updates: Partial<MathStore> = { route };

      if (options?.subject !== undefined) {
        updates.activeSubjectFilter = options.subject;
      }
      if (options?.focusItemId !== undefined) {
        updates.focusedItemId = options.focusItemId;
      }
      if (
        options?.sessionLimit !== undefined ||
        options?.rescueMode !== undefined ||
        options?.subject !== undefined
      ) {
        if (options.sessionLimit !== undefined || options.rescueMode !== undefined) {
          const pending: PendingSessionConfig = {
            limit: options.sessionLimit,
            rescueMode: options.rescueMode,
            subject: options.subject,
            label: options.rescueMode
              ? '复习债救援模式'
              : options.sessionLimit
                ? `破冰微练 · ${options.sessionLimit} 题`
                : undefined,
            nonce: nextEventId(),
          };
          updates.pendingSessionConfig = pending;
        }
      }

      set(updates);

      if (options?.deck) {
        void get().setActiveDeck(options.deck);
      }
    },

    setFocusedItemId: (itemId) => set({ focusedItemId: itemId }),

    setActiveSubjectFilter: (subject) => set({ activeSubjectFilter: subject }),

    showToast: (text, tone = 'info') =>
      set({
        toastMessage: { id: nextEventId(), text, tone },
      }),

    dismissToast: () => set({ toastMessage: null }),

    consumePendingSessionConfig: () => {
      const current = get().pendingSessionConfig;
      if (current) {
        set({ pendingSessionConfig: null });
      }
      return current;
    },

    triggerCelebration: (title, subtitle, kind = 'capsule') => {
      const event: CelebrationEvent = {
        id: nextEventId(),
        title,
        subtitle,
        kind,
      };
      set({ celebrationEvent: event });
    },

    dismissCelebration: () => set({ celebrationEvent: null }),

    updateSettings: async (patch) => {
      const next = sanitizeSettings({
        ...get().settings,
        ...patch,
      });
      applyThemeToDom(next.theme);
      set({ settings: next });
      await dbService.saveSettings(next);
    },

    setActiveDeck: async (deck: DeckId) => {
      await get().updateSettings({ activeDeck: deck });
    },

    applyPacePreset: async (preset: PacePreset) => {
      await get().updateSettings(PACE_PRESETS[preset]);
    },

    completeOnboarding: async (patch?: Partial<UserSettings>) => {
      await get().updateSettings({
        ...patch,
        onboardingDone: true,
      });
    },

    recordFormulaReview: async (
      formulaId: string,
      rating: ReviewRating,
      mode: StudyMode = 'formula',
      elapsedMs: number = 0,
    ) => {
      const state = get();
      const prevProgress = state.progressMap[formulaId] ?? null;
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const wasNewToday =
        !prevProgress ||
        (prevProgress.state === 0 && prevProgress.status === 'new' && prevProgress.reps === 0);

      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const { nextProgress, reviewLog } = fsrsEngine.applyReview(
        prevProgress,
        formulaId,
        rating,
        mode,
        clampedElapsed,
        state.settings.requestRetention,
        state.settings.leechThreshold,
        now,
      );

      const isCorrect = rating >= 2;
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevItems = getDailyTotalItems(prevDaily);

      const nextDaily: DailyStats = {
        ...prevDaily,
        newFormulasCount: prevDaily.newFormulasCount + (wasNewToday ? 1 : 0),
        reviewedFormulasCount: prevDaily.reviewedFormulasCount + (wasNewToday ? 0 : 1),
        correctCount: prevDaily.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prevDaily.wrongCount + (isCorrect ? 0 : 1),
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
      };
      const nextItems = getDailyTotalItems(nextDaily);

      const [reviewLogId] = await Promise.all([
        dbService.addReviewLog(reviewLog),
        dbService.saveProgress(nextProgress),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const storedLog: ReviewLogEntry = { ...reviewLog, id: reviewLogId };
      const undoEntry: UndoReviewSnapshot = {
        formulaId,
        previousProgress: prevProgress ? { ...prevProgress } : null,
        reviewLogId,
        wasNewToday,
        wasCorrect: isCorrect,
        mode,
        dateKey,
      };

      const nextDailyStatsMap = {
        ...state.dailyStatsMap,
        [dateKey]: nextDaily,
      };

      set({
        progressMap: {
          ...state.progressMap,
          [formulaId]: nextProgress,
        },
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [storedLog, ...state.recentLogs].slice(0, 120),
        undoStack: [...state.undoStack.slice(-(MAX_UNDO_STACK - 1)), undoEntry],
      });

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);

      if (!prevProgress?.leech && nextProgress.leech) {
        get().showToast(
          '已自动标记为「顽固公式」，可在顽固公式攻坚本中集中突破',
          'warning',
        );
      }

      await maybeConsumeAndRewardStreakShields(nextDailyStatsMap, prevItems, nextItems);
      return nextProgress;
    },

    undoLastReview: async () => {
      const state = get();
      if (state.undoStack.length === 0) return false;

      const snapshot = state.undoStack[state.undoStack.length - 1];
      const nextUndoStack = state.undoStack.slice(0, -1);

      const nextProgressMap = { ...state.progressMap };
      if (snapshot.previousProgress) {
        nextProgressMap[snapshot.formulaId] = snapshot.previousProgress;
        await dbService.saveProgress(snapshot.previousProgress);
      } else {
        delete nextProgressMap[snapshot.formulaId];
        await dbService.deleteProgress(snapshot.formulaId);
      }

      if (snapshot.reviewLogId !== undefined) {
        await dbService.deleteReviewLog(snapshot.reviewLogId);
      }

      const existingDaily = state.dailyStatsMap[snapshot.dateKey];
      const nextDailyStatsMap = { ...state.dailyStatsMap };
      if (existingDaily) {
        const updatedDaily: DailyStats = {
          ...existingDaily,
          newFormulasCount: Math.max(
            0,
            existingDaily.newFormulasCount - (snapshot.wasNewToday ? 1 : 0),
          ),
          reviewedFormulasCount: Math.max(
            0,
            existingDaily.reviewedFormulasCount - (snapshot.wasNewToday ? 0 : 1),
          ),
          correctCount: Math.max(0, existingDaily.correctCount - (snapshot.wasCorrect ? 1 : 0)),
          wrongCount: Math.max(0, existingDaily.wrongCount - (snapshot.wasCorrect ? 0 : 1)),
        };
        updatedDaily.streakActive = getDailyTotalItems(updatedDaily) > 0;
        nextDailyStatsMap[snapshot.dateKey] = updatedDaily;
        await dbService.upsertDailyStats(updatedDaily);
      }

      const nextRecentLogs =
        snapshot.reviewLogId !== undefined
          ? state.recentLogs.filter((l) => l.id !== snapshot.reviewLogId)
          : state.recentLogs;

      set({
        progressMap: nextProgressMap,
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: nextRecentLogs,
        undoStack: nextUndoStack,
      });

      return true;
    },

    toggleStarred: async (formulaId: string) => {
      const state = get();
      const base = state.progressMap[formulaId] ?? fsrsEngine.createInitialProgress(formulaId);
      const nextStarred = !base.starred;
      const updated: FormulaProgress = {
        ...base,
        starred: nextStarred,
        updatedAt: Date.now(),
      };
      await dbService.saveProgress(updated);
      set({
        progressMap: {
          ...state.progressMap,
          [formulaId]: updated,
        },
      });
      return nextStarred;
    },

    toggleMastered: async (formulaId: string) => {
      const state = get();
      const base = state.progressMap[formulaId] ?? fsrsEngine.createInitialProgress(formulaId);
      const nextMastered = !base.mastered;
      const restoredStatus: FormulaProgress['status'] =
        base.state === 0
          ? 'new'
          : base.state === 1
            ? 'learning'
            : base.state === 2
              ? 'review'
              : 'relearning';
      const updated: FormulaProgress = {
        ...base,
        mastered: nextMastered,
        status: nextMastered ? 'mastered' : restoredStatus,
        updatedAt: Date.now(),
      };
      await dbService.saveProgress(updated);
      set({
        progressMap: {
          ...state.progressMap,
          [formulaId]: updated,
        },
      });
      return nextMastered;
    },

    pushFormulaToStudy: async (formulaId: string) => {
      const state = get();
      const now = Date.now();
      const base = state.progressMap[formulaId] ?? fsrsEngine.createInitialProgress(formulaId, now);
      const nextState = base.state === 0 ? 1 : base.state;
      const nextStatus: FormulaProgress['status'] =
        nextState === 1 ? 'learning' : nextState === 2 ? 'review' : 'relearning';

      const updated: FormulaProgress = {
        ...base,
        due: now,
        mastered: false,
        state: nextState,
        status: nextStatus,
        updatedAt: now,
      };
      await dbService.saveProgress(updated);
      set({
        progressMap: {
          ...state.progressMap,
          [formulaId]: updated,
        },
      });
      return updated;
    },

    resetFormulaProgress: async (formulaId: string) => {
      await dbService.deleteProgress(formulaId);
      const nextMap = { ...get().progressMap };
      delete nextMap[formulaId];
      set({ progressMap: nextMap });
    },

    recordDrillAttempt: async (
      drillId: string,
      isCorrect: boolean,
      reason: MistakeReason = 'concept',
      elapsedMs: number = 0,
    ) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevItems = getDailyTotalItems(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        drillsCompletedCount: prevDaily.drillsCompletedCount + 1,
        drillsCorrectCount: prevDaily.drillsCorrectCount + (isCorrect ? 1 : 0),
        correctCount: prevDaily.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prevDaily.wrongCount + (isCorrect ? 0 : 1),
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
      };
      const nextItems = getDailyTotalItems(nextDaily);

      const logEntry = {
        itemId: drillId,
        rating: (isCorrect ? 3 : 1) as ReviewRating,
        mode: 'drill' as const,
        reviewedAt: now,
        elapsedMs: clampedElapsed,
        prevState: 0 as const,
        nextState: (isCorrect ? 2 : 1) as 1 | 2,
        prevDue: now,
        nextDue: now,
        prevStability: 0,
        nextStability: 0,
        prevDifficulty: 0,
        nextDifficulty: 0,
        scheduledDays: 0,
        learningSteps: 0,
        isCorrect,
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextDailyStatsMap = {
        ...state.dailyStatsMap,
        [dateKey]: nextDaily,
      };

      set({
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...state.recentLogs].slice(0, 120),
      });

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);

      if (!isCorrect) {
        const drill = state.drillById[drillId];
        await get().logMistake(
          drillId,
          'drill',
          drill?.subject ?? 'calculus',
          drill?.chapter ?? '综合',
          reason,
        );
      }

      await maybeConsumeAndRewardStreakShields(nextDailyStatsMap, prevItems, nextItems);
    },

    recordPitfallAttempt: async (
      pitfallId: string,
      isCorrect: boolean,
      reason: MistakeReason = 'concept',
      elapsedMs: number = 0,
    ) => {
      const state = get();
      const now = Date.now();
      const dateKey = getLocalDateKey(now);
      const clampedElapsed = Math.max(0, Math.min(MAX_SINGLE_ITEM_MS, Math.round(elapsedMs)));

      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevItems = getDailyTotalItems(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        pitfallsCompletedCount: prevDaily.pitfallsCompletedCount + 1,
        pitfallsCorrectCount: prevDaily.pitfallsCorrectCount + (isCorrect ? 1 : 0),
        correctCount: prevDaily.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prevDaily.wrongCount + (isCorrect ? 0 : 1),
        studyDurationMs: prevDaily.studyDurationMs + clampedElapsed,
        streakActive: true,
      };
      const nextItems = getDailyTotalItems(nextDaily);

      const logEntry = {
        itemId: pitfallId,
        rating: (isCorrect ? 3 : 1) as ReviewRating,
        mode: 'pitfall' as const,
        reviewedAt: now,
        elapsedMs: clampedElapsed,
        prevState: 0 as const,
        nextState: (isCorrect ? 2 : 1) as 1 | 2,
        prevDue: now,
        nextDue: now,
        prevStability: 0,
        nextStability: 0,
        prevDifficulty: 0,
        nextDifficulty: 0,
        scheduledDays: 0,
        learningSteps: 0,
        isCorrect,
      };

      const [logId] = await Promise.all([
        dbService.addReviewLog(logEntry),
        dbService.upsertDailyStats(nextDaily),
      ]);

      const nextDailyStatsMap = {
        ...state.dailyStatsMap,
        [dateKey]: nextDaily,
      };

      set({
        dailyStatsMap: nextDailyStatsMap,
        recentLogs: [{ ...logEntry, id: logId }, ...state.recentLogs].slice(0, 120),
      });

      soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);

      if (!isCorrect) {
        const pitfall = state.pitfallById[pitfallId];
        await get().logMistake(
          pitfallId,
          'pitfall',
          pitfall?.subject ?? 'calculus',
          pitfall?.chapter ?? '概念辨析',
          reason,
        );
      }

      await maybeConsumeAndRewardStreakShields(nextDailyStatsMap, prevItems, nextItems);
    },

    recordMethodStudied: async (_methodId: string) => {
      const state = get();
      const dateKey = getLocalDateKey();
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const prevItems = getDailyTotalItems(prevDaily);
      const nextDaily: DailyStats = {
        ...prevDaily,
        methodsStudiedCount: prevDaily.methodsStudiedCount + 1,
        streakActive: true,
      };
      const nextItems = getDailyTotalItems(nextDaily);
      await dbService.upsertDailyStats(nextDaily);
      const nextDailyStatsMap = {
        ...state.dailyStatsMap,
        [dateKey]: nextDaily,
      };
      set({ dailyStatsMap: nextDailyStatsMap });
      await maybeConsumeAndRewardStreakShields(nextDailyStatsMap, prevItems, nextItems);
    },

    logMistake: async (
      itemId: string,
      itemType: MistakeItemType,
      subject: MathSubject,
      chapter: string,
      reason: MistakeReason,
      note?: string,
    ) => {
      const state = get();
      const existing = state.mistakesMap[itemId];
      const now = Date.now();
      const record: MistakeRecord = {
        itemId,
        itemType,
        subject,
        chapter,
        reason,
        wrongCount: (existing?.wrongCount ?? 0) + 1,
        resolved: false,
        note: note !== undefined ? note : existing?.note ?? '',
        firstWrongAt: existing?.firstWrongAt ?? now,
        lastWrongAt: now,
        updatedAt: now,
      };

      await dbService.saveMistake(record);
      set({
        mistakesMap: {
          ...state.mistakesMap,
          [itemId]: record,
        },
      });
      return record;
    },

    updateMistakeReason: async (itemId: string, reason: MistakeReason, note?: string) => {
      const state = get();
      const existing = state.mistakesMap[itemId];
      if (!existing) return;
      const updated: MistakeRecord = {
        ...existing,
        reason,
        note: note !== undefined ? note : existing.note,
        updatedAt: Date.now(),
      };
      await dbService.saveMistake(updated);
      set({
        mistakesMap: {
          ...state.mistakesMap,
          [itemId]: updated,
        },
      });
    },

    toggleMistakeResolved: async (itemId: string) => {
      const state = get();
      const existing = state.mistakesMap[itemId];
      if (!existing) return false;
      const nextResolved = !existing.resolved;
      const updated: MistakeRecord = {
        ...existing,
        resolved: nextResolved,
        updatedAt: Date.now(),
      };
      await dbService.saveMistake(updated);
      set({
        mistakesMap: {
          ...state.mistakesMap,
          [itemId]: updated,
        },
      });
      return nextResolved;
    },

    removeMistake: async (itemId: string) => {
      await dbService.deleteMistake(itemId);
      const next = { ...get().mistakesMap };
      delete next[itemId];
      set({ mistakesMap: next });
    },

    saveItemNote: async (itemId: string, content: string) => {
      const trimmed = content.trim();
      await dbService.saveNote(itemId, trimmed);
      const nextNotes = { ...get().notesMap };
      if (!trimmed) {
        delete nextNotes[itemId];
      } else {
        nextNotes[itemId] = trimmed;
      }
      set({ notesMap: nextNotes });
    },

    toggleBookmark: async (itemId: string, itemType: BookmarkItemType) => {
      const isNowBookmarked = await dbService.toggleBookmark(itemId, itemType);
      const nextBookmarks = { ...get().bookmarksMap };
      if (isNowBookmarked) {
        nextBookmarks[itemId] = {
          itemId,
          itemType,
          createdAt: Date.now(),
        };
      } else {
        delete nextBookmarks[itemId];
      }
      set({ bookmarksMap: nextBookmarks });
      return isNowBookmarked;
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
      set({
        dailyStatsMap: {
          ...state.dailyStatsMap,
          [dateKey]: nextDaily,
        },
      });
    },

    recordStudyTime: async (durationMs: number) => {
      const safeDuration = Math.max(0, Math.min(3_600_000, Math.round(durationMs)));
      if (safeDuration === 0) return;
      const state = get();
      const dateKey = getLocalDateKey();
      const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
      const nextDaily: DailyStats = {
        ...prevDaily,
        studyDurationMs: prevDaily.studyDurationMs + safeDuration,
      };
      await dbService.upsertDailyStats(nextDaily);
      set({
        dailyStatsMap: {
          ...state.dailyStatsMap,
          [dateKey]: nextDaily,
        },
      });
    },

    exportUserData: async (): Promise<BackupPayload> => {
      return dbService.exportBackup();
    },

    importUserData: async (payload: BackupPayload, mode: BackupImportMode = 'replace') => {
      await dbService.importBackup(payload, mode);
      const [settings, progressArr, mistakesArr, dailyStatsArr, recentLogs, notesArr, bookmarksArr] =
        await Promise.all([
          dbService.getSettings(),
          dbService.getAllProgress(),
          dbService.getAllMistakes(),
          dbService.getAllDailyStats(),
          dbService.getRecentReviewLogs(120),
          dbService.getAllNotes(),
          dbService.getAllBookmarks(),
        ]);

      const safeSettings = sanitizeSettings(settings);
      applyThemeToDom(safeSettings.theme);
      const hydrated = hydrateMapsFromDb(
        progressArr,
        mistakesArr,
        dailyStatsArr,
        notesArr,
        bookmarksArr,
      );

      set({
        settings: safeSettings,
        recentLogs,
        undoStack: [],
        ...hydrated,
      });
    },

    exportAnkiDeck: (scope: AnkiExportScope) => {
      const state = get();
      return dbService.exportAnkiTsv(
        state.formulas,
        state.progressMap,
        scope,
        state.mistakesMap,
        state.notesMap,
      );
    },

    resetAllProgress: async () => {
      await dbService.clearAllUserData();
      const freshSettings = { ...DEFAULT_USER_SETTINGS };
      applyThemeToDom(freshSettings.theme);
      set({
        progressMap: {},
        mistakesMap: {},
        dailyStatsMap: {},
        recentLogs: [],
        notesMap: {},
        bookmarksMap: {},
        settings: freshSettings,
        undoStack: [],
        pendingSessionConfig: null,
        celebrationEvent: null,
      });
    },

    // =========================================================================
    // Derived Selectors
    // =========================================================================

    getDeckFormulas: (deck?: DeckId) => {
      const state = get();
      return filterFormulasByDeck(
        state.formulas,
        state.progressMap,
        deck ?? state.settings.activeDeck,
      );
    },

    getTodayQueue: (deck?: DeckId) => {
      const state = get();
      const todayStats = state.getTodayStats();
      return fsrsEngine.buildFormulaQueue(
        state.formulas,
        state.progressMap,
        deck ?? state.settings.activeDeck,
        state.settings.dailyNewLimit,
        state.settings.dailyReviewLimit,
        todayStats.newFormulasCount,
        todayStats.reviewedFormulasCount,
      );
    },

    getQueueSummary: (deck?: DeckId): StudyQueueSummary => {
      const state = get();
      const activeDeck = deck ?? state.settings.activeDeck;
      const deckFormulas = state.getDeckFormulas(activeDeck);
      const todayStats = state.getTodayStats();
      const queue = state.getTodayQueue(activeDeck);

      let learningCount = 0;
      let masteredCount = 0;
      for (const card of deckFormulas) {
        const prog = state.progressMap[card.id];
        if (!prog) continue;
        if (prog.mastered || prog.status === 'mastered') {
          masteredCount += 1;
        } else if (prog.status === 'learning' || prog.status === 'relearning') {
          learningCount += 1;
        }
      }

      const unresolvedMistakesCount = Object.values(state.mistakesMap).filter(
        (m) => !m.resolved,
      ).length;

      return {
        dueCount: queue.dueIds.length,
        newRemainingCount: queue.newIds.length,
        learningCount,
        masteredCount,
        totalDeckFormulas: deckFormulas.length,
        todayReviewedCount: todayStats.reviewedFormulasCount,
        todayNewCount: todayStats.newFormulasCount,
        streakDays: state.getStreakDays(),
        unresolvedMistakesCount,
      };
    },

    getSubjectMastery: (): Record<MathSubject, SubjectMasterySummary> => {
      const state = get();
      const now = Date.now();
      const result: Record<MathSubject, SubjectMasterySummary> = {
        calculus: { subject: 'calculus', total: 0, studied: 0, mastered: 0, due: 0, mistakes: 0 },
        linear: { subject: 'linear', total: 0, studied: 0, mastered: 0, due: 0, mistakes: 0 },
        probability: {
          subject: 'probability',
          total: 0,
          studied: 0,
          mastered: 0,
          due: 0,
          mistakes: 0,
        },
      };

      for (const card of state.formulas) {
        const bucket = result[card.subject];
        bucket.total += 1;
        const prog = state.progressMap[card.id];
        if (!prog) continue;
        if (prog.reps > 0 || prog.mastered || prog.state !== 0) {
          bucket.studied += 1;
        }
        if (prog.mastered || prog.status === 'mastered' || (prog.state === 2 && prog.stability >= 14)) {
          bucket.mastered += 1;
        }
        if (fsrsEngine.isDue(prog, now)) {
          bucket.due += 1;
        }
      }

      for (const mistake of Object.values(state.mistakesMap)) {
        if (!mistake.resolved && result[mistake.subject]) {
          result[mistake.subject].mistakes += 1;
        }
      }

      return result;
    },

    getReviewForecast: (days = 14): ForecastDay[] => {
      return fsrsEngine.getReviewForecast(get().progressMap, days);
    },

    getForgettingCurve: (days = 30): ForgettingCurvePoint[] => {
      return fsrsEngine.getForgettingCurveData(get().settings.requestRetention, days);
    },

    getExamQuotaPlan: (): ExamQuotaRecommendation => {
      const state = get();
      return fsrsEngine.getExamQuotaPlan(
        state.formulas.length,
        state.progressMap,
        state.settings.examDate,
        state.settings.dailyNewLimit,
      );
    },

    getTodayStats: (): DailyStats => {
      const key = getLocalDateKey();
      return get().dailyStatsMap[key] ?? createEmptyDailyStats(key);
    },

    getStreakDays: (): number => {
      const state = get();
      return computeStreakMetrics(state.dailyStatsMap, state.settings).streakDays;
    },

    getEffectiveStreakInfo: (): EffectiveStreakInfo => {
      const state = get();
      return computeStreakMetrics(state.dailyStatsMap, state.settings);
    },

    getAchievements: (): AchievementBadge[] => {
      const state = get();
      const progressEntries = Object.values(state.progressMap);
      const dailyEntries = Object.values(state.dailyStatsMap);
      const streakInfo = state.getEffectiveStreakInfo();

      const studiedFormulas = progressEntries.filter(
        (p) => p.reps > 0 || p.mastered || p.state !== 0,
      ).length;

      const math1Studied = progressEntries.filter((p) => {
        const card = state.formulaById[p.formulaId];
        return Boolean(card?.math1Exclusive && (p.reps > 0 || p.mastered || p.state !== 0));
      }).length;

      const totalCorrect = dailyEntries.reduce((acc, d) => acc + d.correctCount, 0);
      const totalDrills = dailyEntries.reduce((acc, d) => acc + d.drillsCompletedCount, 0);
      const totalPitfalls = dailyEntries.reduce((acc, d) => acc + d.pitfallsCompletedCount, 0);
      const maxSingleDayItems = dailyEntries.reduce(
        (max, d) => Math.max(max, getDailyTotalItems(d)),
        0,
      );
      const microTarget = Math.max(1, state.settings.microGoalItems);

      return [
        {
          id: 'first-formula',
          title: '初见破晓',
          description: '完成第 1 条数学一核心公式的 FSRS-6 记忆调度',
          unlocked: studiedFormulas >= 1,
          progress: Math.min(1, studiedFormulas),
          target: 1,
          accent: 'primary',
        },
        {
          id: 'micro-checkin',
          title: '轻装打卡',
          description: `单日完成 ${microTarget} 项微习惯训练（抗拖延启动成功）`,
          unlocked: maxSingleDayItems >= microTarget,
          progress: Math.min(microTarget, maxSingleDayItems),
          target: microTarget,
          accent: 'emerald',
        },
        {
          id: 'combo-10',
          title: '演算如流',
          description: '在公式、刷题或排雷中累计答对 10 次',
          unlocked: totalCorrect >= 10,
          progress: Math.min(10, totalCorrect),
          target: 10,
          accent: 'amber',
        },
        {
          id: 'master-30',
          title: '公式基石',
          description: '累计精背或斩除 30 条高频公式与二级结论',
          unlocked: studiedFormulas >= 30,
          progress: Math.min(30, studiedFormulas),
          target: 30,
          accent: 'primary',
        },
        {
          id: 'pitfall-hunter',
          title: '排雷专家',
          description: '累计完成 15 道数学一经典真假命题辨析',
          unlocked: totalPitfalls >= 15,
          progress: Math.min(15, totalPitfalls),
          target: 15,
          accent: 'crimson',
        },
        {
          id: 'drill-ace',
          title: '选填尖兵',
          description: '累计完成 20 道数一实战选填与引导解答题',
          unlocked: totalDrills >= 20,
          progress: Math.min(20, totalDrills),
          target: 20,
          accent: 'sky',
        },
        {
          id: 'math1-specialist',
          title: '数一独孤',
          description: '精背 15 条数学一专属重难点公式（场论/三重积分/假设检验等）',
          unlocked: math1Studied >= 15,
          progress: Math.min(15, math1Studied),
          target: 15,
          accent: 'amber',
        },
        {
          id: 'streak-7',
          title: '七日连胜',
          description: '连续有效备考打卡满 7 天（支持守护盾保护）',
          unlocked: streakInfo.streakDays >= 7 || state.settings.lastFreezeEarnedStreak >= 7,
          progress: Math.min(7, streakInfo.streakDays),
          target: 7,
          accent: 'emerald',
        },
      ];
    },
  };
});

export { MS_PER_DAY };

/**
 * v2.0 Persisted helper: records metacognitive confidence calibration (高自信「稳拿」命中/错觉).
 * Keeps `MathStore` v1.0 contract 100% frozen while syncing seamlessly with Dexie & Zustand state.
 */
export async function recordCalibrationStat(
  isSure: boolean,
  isCorrect: boolean,
): Promise<DailyStats> {
  const dateKey = getLocalDateKey();
  const state = useMathStore.getState();
  const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);

  const nextDaily: DailyStats = {
    ...prevDaily,
    sureCorrectCount: (prevDaily.sureCorrectCount ?? 0) + (isSure && isCorrect ? 1 : 0),
    sureWrongCount: (prevDaily.sureWrongCount ?? 0) + (isSure && !isCorrect ? 1 : 0),
    streakActive: prevDaily.streakActive || getDailyTotalItems(prevDaily) > 0,
  };

  await dbService.upsertDailyStats(nextDaily);
  useMathStore.setState((s) => ({
    dailyStatsMap: {
      ...s.dailyStatsMap,
      [dateKey]: nextDaily,
    },
  }));

  return nextDaily;
}

/**
 * v2.0 Persisted helper: records an infinite calculation generator attempt & updates DailyStats.
 */
export async function recordGeneratedSolveStat(isCorrect: boolean): Promise<DailyStats> {
  const dateKey = getLocalDateKey();
  const state = useMathStore.getState();
  const prevDaily = state.dailyStatsMap[dateKey] ?? createEmptyDailyStats(dateKey);
  const prevItems = getDailyTotalItems(prevDaily);

  const nextDaily: DailyStats = {
    ...prevDaily,
    generatedSolvedCount: (prevDaily.generatedSolvedCount ?? 0) + (isCorrect ? 1 : 0),
    correctCount: prevDaily.correctCount + (isCorrect ? 1 : 0),
    wrongCount: prevDaily.wrongCount + (isCorrect ? 0 : 1),
    streakActive: true,
  };
  const nextItems = getDailyTotalItems(nextDaily);

  await dbService.upsertDailyStats(nextDaily);
  useMathStore.setState((s) => ({
    dailyStatsMap: {
      ...s.dailyStatsMap,
      [dateKey]: nextDaily,
    },
  }));

  soundEngine.playEffect(isCorrect ? 'correct' : 'wrong', state.settings.soundEffects);

  const microGoal = Math.max(1, state.settings.microGoalItems);
  if (prevItems < microGoal && nextItems >= microGoal && state.settings.celebrationEffects) {
    useMathStore
      .getState()
      .triggerCelebration(
        '今日微习惯打卡达成！',
        `已完成 ${nextItems} 项数一核心训练，计算手感已完全热身。`,
        'daily',
      );
    soundEngine.playEffect('complete', state.settings.soundEffects);
  }

  return nextDaily;
}

/**
 * v2.0 Optional helper to annotate a logged mistake with confidence level & illusionFlag.
 */
export async function markMistakeCalibration(
  itemId: string,
  confidence: ConfidenceLevel,
  isCorrect: boolean,
): Promise<void> {
  const state = useMathStore.getState();
  const existing = state.mistakesMap[itemId];
  if (!existing) return;

  const updated: MistakeRecord = {
    ...existing,
    confidence,
    illusionFlag: existing.illusionFlag || (confidence === 'sure' && !isCorrect),
    updatedAt: Date.now(),
  };

  await dbService.saveMistake(updated);
  useMathStore.setState((s) => ({
    mistakesMap: {
      ...s.mistakesMap,
      [itemId]: updated,
    },
  }));
}
