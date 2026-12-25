/**
 * Frozen v3.0 Application Routes, Navigation, Workspace UI States, Service Interfaces,
 * and Root Zustand Store Contracts for 研数破晓 · KaoYanMath I (考研数学一 · 301).
 */

import type {
  CourseModuleData,
  CourseSubject,
  CurriculumManifest,
  ExamFreqTier,
  ExamPaperRecord,
  GeneratorId,
  HandbookFormula,
  KnowledgeNodeStatus,
  LessonExercise,
  LessonSpec,
  MathSubject,
} from './math';
import type {
  AnkiExportScope,
  BackupImportMode,
  BackupPayload,
  ConfidenceLevel,
  DailyStats,
  ErrorCause,
  ForecastDay,
  FsrsScheduleState,
  LessonNote,
  LessonProgress,
  LessonVideoBinding,
  MistakeRecord,
  ReviewLogEntry,
  ReviewRating,
  SchedulingPreviewMap,
  UserSettings,
  WeakTheoremRecord,
} from './study';

/**
 * Clean 5-destination top-level navigation (`curriculum`, `practice`, `review`, `handbook`, `settings`)
 * plus the focused interactive `lesson` classroom view entered from any chapter/lesson link.
 */
export type AppRoute =
  | 'curriculum'
  | 'lesson'
  | 'practice'
  | 'review'
  | 'handbook'
  | 'settings';

/** Sub-tabs inside the Practice Arena (`practice` route). */
export type PracticeModeTab = 'tiered' | 'blind' | 'infinite' | 'papers';

/** Sub-tabs inside the Mistake & Weak-Theorem Review Hub (`review` route). */
export type ReviewModeTab = 'mistakes' | 'theorems';

/** Right-side split workspace mode inside Lesson & Practice views (desktop/iPad `lg+`). */
export type RightPaneMode = 'closed' | 'scratchpad' | 'notes';

/** Section anchors inside a single LessonSpec classroom page. */
export type LessonSectionAnchor =
  | 'intuition'
  | 'video'
  | 'concepts'
  | 'pitfalls'
  | 'examples'
  | 'exercises';

export interface NavigationOptions {
  lessonId?: string;
  chapterId?: string;
  courseSubject?: CourseSubject;
  conceptId?: string;
  exerciseId?: string;
  section?: LessonSectionAnchor;
  practiceTab?: PracticeModeTab;
  reviewTab?: ReviewModeTab;
  generatorId?: GeneratorId;
}

export interface HandbookFilterState {
  query: string;
  subject: MathSubject | 'all';
  examFreq: ExamFreqTier | 'all';
  math1Only: boolean;
  weakOnly: boolean;
}

export interface CourseProgressSummary {
  courseSubject: CourseSubject;
  totalLessons: number;
  startedLessons: number;
  practicedLessons: number;
  masteredLessons: number;
  completionPercent: number;
}

export interface SubjectMasterySummary {
  subject: MathSubject;
  totalLessons: number;
  masteredLessons: number;
  exercisesSolved: number;
  totalExercises: number;
  unresolvedMistakes: number;
  weakTheorems: number;
}

export interface ReviewQueueSummary {
  dueMistakesCount: number;
  unresolvedMistakesCount: number;
  dueWeakTheoremsCount: number;
  activeWeakTheoremsCount: number;
  totalDueToday: number;
  todayReviewedCount: number;
}

export interface EffectiveStreakInfo {
  streakDays: number;
  freezesAvailable: number;
  frozeYesterday: boolean;
  todayGoalDone: boolean;
  todayActionsDone: number;
  dailyGoal: number;
  nextShieldInDays: number;
}

/** FSRS-6 scheduling engine contract strictly for Mistake Re-solving & Weak-Theorem Review. */
export interface IMathFsrsEngine {
  createInitialSchedule(now?: number): FsrsScheduleState;
  previewRatings(
    schedule: FsrsScheduleState | null,
    requestRetention: number,
    now?: number,
  ): SchedulingPreviewMap;
  applyReview(
    schedule: FsrsScheduleState | null,
    rating: ReviewRating,
    requestRetention: number,
    now?: number,
  ): {
    nextFsrs: FsrsScheduleState;
    prevState: FsrsScheduleState['state'];
    prevDue: number;
  };
  getRetrievability(schedule: FsrsScheduleState, now?: number): number;
  isDue(schedule: FsrsScheduleState, now?: number): boolean;
  formatInterval(nextDue: number, now?: number): string;
  getReviewForecast(
    schedules: FsrsScheduleState[],
    days?: number,
    now?: number,
  ): ForecastDay[];
}

/** Modular v3.0 curriculum & course JSON loader contract (`src/engine/corpusLoader.ts`). */
export interface ICurriculumLoader {
  loadManifest(): Promise<CurriculumManifest>;
  loadCourseModule(courseSubject: CourseSubject): Promise<CourseModuleData>;
  loadAllCourses(): Promise<Record<CourseSubject, CourseModuleData>>;
  loadLesson(lessonId: string): Promise<LessonSpec | null>;
  extractHandbookFormulas(
    manifest: CurriculumManifest,
    courses: Partial<Record<CourseSubject, CourseModuleData>>,
  ): HandbookFormula[];
  clearCache(): void;
}

/** Subtle Web Audio feedback cue contract (`src/audio/soundEngine.ts`). */
export type SoundEffectType = 'correct' | 'wrong' | 'flip' | 'complete' | 'tick' | 'pomodoro';

export interface ISoundEngine {
  playEffect(type: SoundEffectType, enabled?: boolean): void;
}

/** Persistence layer contract (`src/db/database.ts`, Dexie v3 schema). */
export interface IMathDatabaseService {
  getAllLessonProgress(): Promise<LessonProgress[]>;
  getLessonProgress(lessonId: string): Promise<LessonProgress | undefined>;
  saveLessonProgress(progress: LessonProgress): Promise<void>;
  bulkSaveLessonProgress(items: LessonProgress[]): Promise<void>;

  getAllVideoBindings(): Promise<LessonVideoBinding[]>;
  saveVideoBinding(binding: LessonVideoBinding): Promise<void>;
  deleteVideoBinding(lessonId: string): Promise<void>;

  getAllMistakes(): Promise<MistakeRecord[]>;
  getMistake(id: string): Promise<MistakeRecord | undefined>;
  saveMistake(record: MistakeRecord): Promise<void>;
  deleteMistake(id: string): Promise<void>;

  getAllWeakTheorems(): Promise<WeakTheoremRecord[]>;
  getWeakTheorem(conceptId: string): Promise<WeakTheoremRecord | undefined>;
  saveWeakTheorem(record: WeakTheoremRecord): Promise<void>;
  deleteWeakTheorem(conceptId: string): Promise<void>;

  getAllExamPapers(): Promise<ExamPaperRecord[]>;
  saveExamPaper(record: ExamPaperRecord): Promise<void>;
  deleteExamPaper(paperId: string): Promise<void>;

  addReviewLog(entry: ReviewLogEntry): Promise<number>;
  getRecentReviewLogs(limit?: number): Promise<ReviewLogEntry[]>;

  getAllDailyStats(): Promise<DailyStats[]>;
  getDailyStats(date: string): Promise<DailyStats | undefined>;
  upsertDailyStats(stats: DailyStats): Promise<void>;

  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;

  getAllNotes(): Promise<LessonNote[]>;
  saveNote(itemId: string, content: string, lessonId?: string): Promise<void>;
  deleteNote(itemId: string): Promise<void>;

  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: BackupPayload, mode?: BackupImportMode): Promise<void>;
  exportAnkiTsv(
    formulas: HandbookFormula[],
    mistakes: MistakeRecord[],
    weakTheorems: WeakTheoremRecord[],
    scope: AnkiExportScope,
    notesMap?: Record<string, string>,
  ): string;
  clearAllUserData(): Promise<void>;
}

/** Pomodoro widget props contract (`src/components/ui/PomodoroWidget.tsx`). */
export interface PomodoroWidgetProps {
  compact?: boolean;
  className?: string;
}

/** Root Zustand application store state (`src/stores/useMathStore.ts`). */
export interface MathStoreState {
  initialized: boolean;
  isLoading: boolean;
  loadError: string | null;

  /** Navigation & workspace focus */
  route: AppRoute;
  activeCourseSubject: CourseSubject;
  activeLessonId: string | null;
  focusedConceptId: string | null;
  focusedSection: LessonSectionAnchor | null;
  practiceTab: PracticeModeTab;
  reviewTab: ReviewModeTab;
  activeGeneratorId: GeneratorId | null;
  rightPaneMode: RightPaneMode;

  /** Loaded v3.0 curriculum spine & lazy-loaded course modules */
  manifest: CurriculumManifest | null;
  loadedCourses: Partial<Record<CourseSubject, CourseModuleData>>;
  lessonsById: Record<string, LessonSpec>;
  loadingCourseSubjects: Partial<Record<CourseSubject, boolean>>;

  /** Persisted user learning state */
  lessonProgressMap: Record<string, LessonProgress>;
  videoBindingsMap: Record<string, LessonVideoBinding>;
  mistakesMap: Record<string, MistakeRecord>;
  weakTheoremsMap: Record<string, WeakTheoremRecord>;
  examPapersMap: Record<string, ExamPaperRecord>;
  dailyStatsMap: Record<string, DailyStats>;
  recentLogs: ReviewLogEntry[];
  notesMap: Record<string, string>;
  settings: UserSettings;

  /** Toast notification slot */
  toastMessage: { id: number; text: string; tone: 'info' | 'success' | 'warning' | 'error' } | null;
}

/** Root Zustand application store actions (`src/stores/useMathStore.ts`). */
export interface MathStoreActions {
  initializeApp: () => Promise<void>;
  retryInitialize: () => Promise<void>;
  ensureCourseLoaded: (courseSubject: CourseSubject) => Promise<CourseModuleData | null>;
  ensureAllCoursesLoaded: () => Promise<void>;
  openLesson: (lessonId: string, options?: Pick<NavigationOptions, 'conceptId' | 'section'>) => Promise<void>;

  /** Navigation & UI helpers */
  navigate: (route: AppRoute, options?: NavigationOptions) => void;
  setRightPaneMode: (mode: RightPaneMode) => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  dismissToast: () => void;

  /** Settings */
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  completeOnboarding: (patch?: Partial<UserSettings>) => Promise<void>;

  /** Lesson learning actions */
  toggleLessonVideoWatched: (lessonId: string) => Promise<LessonProgress>;
  toggleLessonReadingDone: (lessonId: string) => Promise<LessonProgress>;
  markExampleCompleted: (lessonId: string, exampleId: string) => Promise<LessonProgress>;
  recordPitfallResult: (
    lessonId: string,
    pitfallId: string,
    isCorrect: boolean,
    errorCause?: ErrorCause,
  ) => Promise<void>;
  recordExerciseAttempt: (params: {
    lessonId: string;
    exercise: LessonExercise;
    isCorrect: boolean;
    confidence?: ConfidenceLevel;
    errorCause?: ErrorCause;
    note?: string;
    elapsedMs?: number;
  }) => Promise<void>;
  recordGeneratedProblemSolved: (
    generatorId: GeneratorId,
    subject: MathSubject,
    isCorrect: boolean,
  ) => Promise<void>;

  /** Custom Bilibili BV bindings & notes */
  saveVideoBinding: (
    lessonId: string,
    bvid: string,
    page?: number,
    customTitle?: string,
    teacherName?: string,
  ) => Promise<void>;
  removeVideoBinding: (lessonId: string) => Promise<void>;
  saveNote: (itemId: string, content: string, lessonId?: string) => Promise<void>;

  /** Mistake Re-solving & Weak-Theorem FSRS actions */
  logManualPaperMistake: (params: {
    subject: MathSubject;
    chapterTitle: string;
    lessonId?: string;
    stemSummary: string;
    errorCause: ErrorCause;
    note: string;
    customSolution?: string;
  }) => Promise<MistakeRecord>;
  reviewMistake: (
    mistakeId: string,
    rating: ReviewRating,
    elapsedMs?: number,
  ) => Promise<MistakeRecord | null>;
  updateMistake: (
    mistakeId: string,
    patch: Partial<Pick<MistakeRecord, 'errorCause' | 'note' | 'resolved' | 'customSolution'>>,
  ) => Promise<void>;
  deleteMistake: (mistakeId: string) => Promise<void>;

  toggleWeakTheorem: (params: {
    conceptId: string;
    lessonId: string;
    chapterId: string;
    subject: MathSubject;
    title: string;
    reasonNote?: string;
  }) => Promise<boolean>;
  reviewWeakTheorem: (
    conceptId: string,
    rating: ReviewRating,
    elapsedMs?: number,
  ) => Promise<WeakTheoremRecord | null>;
  markWeakTheoremMastered: (conceptId: string, mastered: boolean) => Promise<void>;

  /** Real exam paper tracking (universal 301) */
  saveExamPaper: (record: ExamPaperRecord) => Promise<void>;
  deleteExamPaper: (paperId: string) => Promise<void>;

  /** Focus & backup */
  recordPomodoroComplete: (durationMs: number) => Promise<void>;
  recordStudyTime: (durationMs: number, lessonId?: string) => Promise<void>;
  exportUserData: () => Promise<BackupPayload>;
  importUserData: (payload: BackupPayload, mode?: BackupImportMode) => Promise<void>;
  exportAnkiDeck: (scope: AnkiExportScope) => string;
  resetAllProgress: () => Promise<void>;

  /** Derived selectors */
  getNextRecommendedLessonId: () => string | null;
  getCourseSummaries: () => CourseProgressSummary[];
  getSubjectMastery: () => Record<MathSubject, SubjectMasterySummary>;
  getReviewQueueSummary: () => ReviewQueueSummary;
  getDueMistakes: () => MistakeRecord[];
  getDueWeakTheorems: () => WeakTheoremRecord[];
  getReviewForecast: (days?: number) => ForecastDay[];
  getHandbookFormulas: () => HandbookFormula[];
  getKnowledgeGraphStatus: () => KnowledgeNodeStatus[];
  getTodayStats: () => DailyStats;
  getEffectiveStreakInfo: () => EffectiveStreakInfo;
}

export type MathStore = MathStoreState & MathStoreActions;
