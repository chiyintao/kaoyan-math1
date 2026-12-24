/**
 * Frozen application routes, decks, filter states, UI widget props, and service/store contracts
 * for 研数破晓 · KaoYanMath I (深圳大学考研数学一).
 */

import type {
  DrillQuestion,
  ExamFreqTier,
  FormulaCard,
  MathCorpusBundle,
  MathSubject,
  MethodPlaybook,
  PitfallTrap,
  SzuRoadmapData,
} from './math';
import type {
  AnkiExportScope,
  BackupImportMode,
  BackupPayload,
  BookmarkEntry,
  BookmarkItemType,
  DailyStats,
  ExamQuotaRecommendation,
  ForecastDay,
  ForgettingCurvePoint,
  FormulaProgress,
  FormulaStatus,
  ItemNote,
  MistakeItemType,
  MistakeReason,
  MistakeRecord,
  PacePreset,
  ReviewLogEntry,
  ReviewRating,
  SchedulingPreviewMap,
  StudyMode,
  UndoReviewSnapshot,
  UserSettings,
} from './study';

/** Top-level navigation views corresponding 1:1 with the 9 feature modules. */
export type AppRoute =
  | 'dashboard'
  | 'formulas'
  | 'methods'
  | 'drill'
  | 'pitfalls'
  | 'visuals'
  | 'szu'
  | 'explorer'
  | 'settings';

/** Formula deck presets available across Dashboard, FormulaSession, and KnowledgeExplorer. */
export type DeckId =
  | 'all'
  | 'calculus'
  | 'linear'
  | 'probability'
  | 'math1-exclusive'
  | 'tier-s'
  | 'starred'
  | 'leech'
  | 'due';

export interface DeckMeta {
  id: DeckId;
  name: string;
  shortName: string;
  description: string;
  badge?: string;
}

export const DECK_CATALOG: readonly DeckMeta[] = [
  {
    id: 'all',
    name: '数一全量核心公式定理库',
    shortName: '全部公式',
    description: '完整覆盖高数、线代、概率统计全部大纲公式与二级结论，按考频智能推进',
    badge: '全量',
  },
  {
    id: 'calculus',
    name: '高等数学公式定理（56%）',
    shortName: '高等数学',
    description: '极限、泰勒、中值定理、微积分、微分方程、场论积分与无穷级数',
    badge: '高数',
  },
  {
    id: 'linear',
    name: '线性代数公式结论（22%）',
    shortName: '线性代数',
    description: '行列式、伴随与逆矩阵、秩、线性方程组、相似对角化与二次型',
    badge: '线代',
  },
  {
    id: 'probability',
    name: '概率论与数理统计（22%）',
    shortName: '概率统计',
    description: '贝叶斯、常见分布与数字特征、大数定律、三大抽样分布、MLE 与假设检验',
    badge: '概率',
  },
  {
    id: 'math1-exclusive',
    name: '数学一专属重难点模块',
    shortName: '数一专属',
    description: '空间解析几何、三重积分、曲线曲面积分、格林高斯斯托克斯、傅里叶与假设检验',
    badge: '数一独有',
  },
  {
    id: 'tier-s',
    name: 'S 级真题超高频必背结论',
    shortName: 'S 级必背',
    description: '近 15 年数一真题反复命中的核心公式与提速二级结论，提分性价比最高',
    badge: 'S',
  },
  {
    id: 'starred',
    name: '我的星标公式本',
    shortName: '星标收藏',
    description: '手动星标收藏的重点定理、高频二级结论与个人薄弱公式',
  },
  {
    id: 'leech',
    name: '顽固遗忘公式攻坚本',
    shortName: '顽固公式',
    description: '多次遗忘或反复记混的高危公式，集中强化彻底清剿',
    badge: '重点',
  },
  {
    id: 'due',
    name: '今日 FSRS 到期复习队列',
    shortName: '今日待复习',
    description: 'FSRS-6 算法精准计算的今日最优遗忘临界复习公式',
  },
] as const;

export type FormulaStatusFilter = 'all' | FormulaStatus | 'starred' | 'leech' | 'math1-exclusive';

export interface MathFilterState {
  query: string;
  subject: MathSubject | 'all';
  examFreq: ExamFreqTier | 'all';
  status: FormulaStatusFilter;
  math1Only: boolean;
  sortBy: 'default' | 'chapter' | 'due' | 'lapses';
}

export interface NavigationOptions {
  deck?: DeckId;
  subject?: MathSubject | 'all';
  focusItemId?: string;
  sessionLimit?: number;
  rescueMode?: boolean;
}

/** Built-in Kaoyan Math I study achievement identifiers. */
export type AchievementId =
  | 'first-formula'
  | 'micro-checkin'
  | 'combo-10'
  | 'master-30'
  | 'pitfall-hunter'
  | 'drill-ace'
  | 'math1-specialist'
  | 'streak-7';

/** Evaluable achievement badge shown in Dashboard / celebration milestones. */
export interface AchievementBadge {
  id: AchievementId;
  title: string;
  description: string;
  unlocked: boolean;
  progress: number;
  target: number;
  accent: 'primary' | 'emerald' | 'amber' | 'crimson' | 'sky';
}

/** Streak & low-friction micro-goal telemetry including streak-freeze shield status. */
export interface EffectiveStreakInfo {
  streakDays: number;
  freezesAvailable: number;
  frozeYesterday: boolean;
  todayMicroDone: boolean;
  todayItemsDone: number;
  microGoal: number;
  nextShieldInDays: number;
}

/** One-shot launch payload consumed by FormulaSession / DrillArena when opened via CTA. */
export interface PendingSessionConfig {
  limit?: number;
  rescueMode?: boolean;
  label?: string;
  subject?: MathSubject | 'all';
  nonce: number;
}

/** Transient celebratory milestone overlay event. */
export interface CelebrationEvent {
  id: number;
  title: string;
  subtitle: string;
  kind: 'capsule' | 'daily' | 'achievement' | 'streak';
}

export interface StudyQueueSummary {
  dueCount: number;
  newRemainingCount: number;
  learningCount: number;
  masteredCount: number;
  totalDeckFormulas: number;
  todayReviewedCount: number;
  todayNewCount: number;
  streakDays: number;
  unresolvedMistakesCount: number;
}

export interface SubjectMasterySummary {
  subject: MathSubject;
  total: number;
  studied: number;
  mastered: number;
  due: number;
  mistakes: number;
}

/** FSRS-6 scheduling engine contract (`src/engine/fsrsEngine.ts`). */
export interface IMathFsrsEngine {
  createInitialProgress(formulaId: string, now?: number): FormulaProgress;
  previewRatings(
    progress: FormulaProgress | null,
    formulaId: string,
    requestRetention: number,
    leechThreshold?: number,
    now?: number,
  ): SchedulingPreviewMap;
  applyReview(
    progress: FormulaProgress | null,
    formulaId: string,
    rating: ReviewRating,
    mode: StudyMode,
    elapsedMs: number,
    requestRetention: number,
    leechThreshold?: number,
    now?: number,
  ): {
    nextProgress: FormulaProgress;
    reviewLog: ReviewLogEntry;
  };
  getRetrievability(progress: FormulaProgress, now?: number): number;
  isDue(progress: FormulaProgress, now?: number): boolean;
  formatInterval(nextDue: number, now?: number): string;
  buildFormulaQueue(
    formulas: FormulaCard[],
    progressMap: Record<string, FormulaProgress>,
    deck: DeckId,
    dailyNewLimit: number,
    dailyReviewLimit: number,
    todayNewDone: number,
    todayReviewDone: number,
    now?: number,
  ): {
    dueIds: string[];
    newIds: string[];
    queueIds: string[];
  };
  getReviewForecast(
    progressMap: Record<string, FormulaProgress>,
    days?: number,
    now?: number,
  ): ForecastDay[];
  getForgettingCurveData(requestRetention?: number, days?: number): ForgettingCurvePoint[];
  getExamQuotaPlan(
    totalFormulas: number,
    progressMap: Record<string, FormulaProgress>,
    examDate: string,
    dailyNewLimit: number,
    now?: number,
  ): ExamQuotaRecommendation;
}

/** Static math corpus loader contract (`src/engine/corpusLoader.ts`). */
export interface IMathCorpusLoader {
  loadAllCorpus(): Promise<MathCorpusBundle>;
  loadFormulas(): Promise<FormulaCard[]>;
  loadMethods(): Promise<MethodPlaybook[]>;
  loadDrills(): Promise<DrillQuestion[]>;
  loadPitfalls(): Promise<PitfallTrap[]>;
  loadSzuRoadmap(): Promise<SzuRoadmapData>;
  searchFormulas(
    formulas: FormulaCard[],
    filter: Partial<MathFilterState>,
    progressMap?: Record<string, FormulaProgress>,
  ): FormulaCard[];
  clearCorpusCache(): void;
}

/** Subtle Web Audio feedback cue contract (`src/audio/soundEngine.ts`). */
export type SoundEffectType = 'correct' | 'wrong' | 'flip' | 'complete' | 'tick' | 'pomodoro';

export interface ISoundEngine {
  playEffect(type: SoundEffectType, enabled?: boolean): void;
}

/** Persistence layer contract (`src/db/database.ts`). */
export interface IMathDatabaseService {
  getAllProgress(): Promise<FormulaProgress[]>;
  getProgress(formulaId: string): Promise<FormulaProgress | undefined>;
  saveProgress(progress: FormulaProgress): Promise<void>;
  bulkSaveProgress(items: FormulaProgress[]): Promise<void>;
  deleteProgress(formulaId: string): Promise<void>;
  getAllMistakes(): Promise<MistakeRecord[]>;
  getMistake(itemId: string): Promise<MistakeRecord | undefined>;
  saveMistake(record: MistakeRecord): Promise<void>;
  deleteMistake(itemId: string): Promise<void>;
  addReviewLog(entry: ReviewLogEntry): Promise<number>;
  deleteReviewLog(id: number): Promise<void>;
  getRecentReviewLogs(limit?: number): Promise<ReviewLogEntry[]>;
  getAllDailyStats(): Promise<DailyStats[]>;
  getDailyStats(date: string): Promise<DailyStats | undefined>;
  upsertDailyStats(stats: DailyStats): Promise<void>;
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  getAllNotes(): Promise<ItemNote[]>;
  saveNote(itemId: string, content: string): Promise<void>;
  deleteNote(itemId: string): Promise<void>;
  getAllBookmarks(): Promise<BookmarkEntry[]>;
  toggleBookmark(itemId: string, itemType: BookmarkItemType): Promise<boolean>;
  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: BackupPayload, mode?: BackupImportMode): Promise<void>;
  exportAnkiTsv(
    formulas: FormulaCard[],
    progressMap: Record<string, FormulaProgress>,
    scope: AnkiExportScope,
    mistakesMap?: Record<string, MistakeRecord>,
    notesMap?: Record<string, string>,
  ): string;
  clearAllUserData(): Promise<void>;
}

/** Pomodoro widget props contract (`src/components/ui/PomodoroWidget.tsx`). */
export interface PomodoroWidgetProps {
  /** Compact mode renders as a sleek header pill; expanded renders full card controls. */
  compact?: boolean;
  className?: string;
}

/** Root Zustand application store state (`src/stores/useMathStore.ts`). */
export interface MathStoreState {
  /** Lifecycle flags */
  initialized: boolean;
  isLoading: boolean;
  loadError: string | null;

  /** Navigation */
  route: AppRoute;
  focusedItemId: string | null;
  activeSubjectFilter: MathSubject | 'all';

  /** Loaded static Kaoyan Math I corpus */
  formulas: FormulaCard[];
  formulaById: Record<string, FormulaCard>;
  methods: MethodPlaybook[];
  methodById: Record<string, MethodPlaybook>;
  drills: DrillQuestion[];
  drillById: Record<string, DrillQuestion>;
  pitfalls: PitfallTrap[];
  pitfallById: Record<string, PitfallTrap>;
  szuRoadmap: SzuRoadmapData | null;

  /** Persisted user learning state */
  progressMap: Record<string, FormulaProgress>;
  mistakesMap: Record<string, MistakeRecord>;
  dailyStatsMap: Record<string, DailyStats>;
  recentLogs: ReviewLogEntry[];
  notesMap: Record<string, string>;
  bookmarksMap: Record<string, BookmarkEntry>;
  settings: UserSettings;

  /** Session undo stack (last 20 formula reviews) */
  undoStack: UndoReviewSnapshot[];

  /** One-shot session launch config & milestone celebration overlay */
  pendingSessionConfig: PendingSessionConfig | null;
  celebrationEvent: CelebrationEvent | null;

  /** Toast notification slot */
  toastMessage: { id: number; text: string; tone: 'info' | 'success' | 'warning' | 'error' } | null;
}

/** Root Zustand application store actions (`src/stores/useMathStore.ts`). */
export interface MathStoreActions {
  /** Hydrate corpus JSON + Dexie user progress, mistakes, stats, and settings. Idempotent. */
  initializeApp: () => Promise<void>;
  /** Force retry loading after an initialization error. */
  retryInitialize: () => Promise<void>;

  /** Navigation & UI helpers */
  navigate: (route: AppRoute, options?: NavigationOptions) => void;
  setFocusedItemId: (itemId: string | null) => void;
  setActiveSubjectFilter: (subject: MathSubject | 'all') => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  dismissToast: () => void;
  consumePendingSessionConfig: () => PendingSessionConfig | null;
  triggerCelebration: (title: string, subtitle: string, kind?: CelebrationEvent['kind']) => void;
  dismissCelebration: () => void;

  /** Settings & deck mutations (persisted to Dexie + updates document theme) */
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  setActiveDeck: (deck: DeckId) => Promise<void>;
  applyPacePreset: (preset: PacePreset) => Promise<void>;
  completeOnboarding: (patch?: Partial<UserSettings>) => Promise<void>;

  /** Formula FSRS actions (persisted to Dexie) */
  recordFormulaReview: (
    formulaId: string,
    rating: ReviewRating,
    mode?: StudyMode,
    elapsedMs?: number,
  ) => Promise<FormulaProgress>;
  undoLastReview: () => Promise<boolean>;
  toggleStarred: (formulaId: string) => Promise<boolean>;
  toggleMastered: (formulaId: string) => Promise<boolean>;
  pushFormulaToStudy: (formulaId: string) => Promise<FormulaProgress>;
  resetFormulaProgress: (formulaId: string) => Promise<void>;

  /** Drill, Pitfall, Method & Mistake Notebook actions */
  recordDrillAttempt: (
    drillId: string,
    isCorrect: boolean,
    reason?: MistakeReason,
    elapsedMs?: number,
  ) => Promise<void>;
  recordPitfallAttempt: (
    pitfallId: string,
    isCorrect: boolean,
    reason?: MistakeReason,
    elapsedMs?: number,
  ) => Promise<void>;
  recordMethodStudied: (methodId: string) => Promise<void>;
  logMistake: (
    itemId: string,
    itemType: MistakeItemType,
    subject: MathSubject,
    chapter: string,
    reason: MistakeReason,
    note?: string,
  ) => Promise<MistakeRecord>;
  updateMistakeReason: (itemId: string, reason: MistakeReason, note?: string) => Promise<void>;
  toggleMistakeResolved: (itemId: string) => Promise<boolean>;
  removeMistake: (itemId: string) => Promise<void>;

  /** Notes, bookmarks, and focus telemetry */
  saveItemNote: (itemId: string, content: string) => Promise<void>;
  toggleBookmark: (itemId: string, itemType: BookmarkItemType) => Promise<boolean>;
  recordPomodoroComplete: (durationMs: number) => Promise<void>;
  recordStudyTime: (durationMs: number) => Promise<void>;

  /** Data backup / restore / Anki export / reset */
  exportUserData: () => Promise<BackupPayload>;
  importUserData: (payload: BackupPayload, mode?: BackupImportMode) => Promise<void>;
  exportAnkiDeck: (scope: AnkiExportScope) => string;
  resetAllProgress: () => Promise<void>;

  /** Derived selectors */
  getDeckFormulas: (deck?: DeckId) => FormulaCard[];
  getTodayQueue: (deck?: DeckId) => { dueIds: string[]; newIds: string[]; queueIds: string[] };
  getQueueSummary: (deck?: DeckId) => StudyQueueSummary;
  getSubjectMastery: () => Record<MathSubject, SubjectMasterySummary>;
  getReviewForecast: (days?: number) => ForecastDay[];
  getForgettingCurve: (days?: number) => ForgettingCurvePoint[];
  getExamQuotaPlan: () => ExamQuotaRecommendation;
  getTodayStats: () => DailyStats;
  getStreakDays: () => number;
  getAchievements: () => AchievementBadge[];
  getEffectiveStreakInfo: () => EffectiveStreakInfo;
}

export type MathStore = MathStoreState & MathStoreActions;
