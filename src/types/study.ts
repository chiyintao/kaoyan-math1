/**
 * Frozen FSRS-6 scheduling, study progress, mistake notebook, statistics, settings,
 * and portable backup contracts for 研数破晓 · KaoYanMath I.
 *
 * Timestamps (`due`, `lastReviewedAt`, `reviewedAt`, `updatedAt`) are stored as Unix epoch
 * milliseconds (`number`) so IndexedDB range queries (`due <= now`) and JSON export/import
 * remain 100% deterministic across timezones and restarts.
 */

import type { DeckId } from './app';
import type { MathSubject } from './math';

/** Numeric FSRS card state code matching `ts-fsrs` `State` enum (0=New, 1=Learning, 2=Review, 3=Relearning). */
export type FSRSStateCode = 0 | 1 | 2 | 3;

/** User-facing FSRS rating grade matching `ts-fsrs` `Rating` (1=Again, 2=Hard, 3=Good, 4=Easy). */
export type ReviewRating = 1 | 2 | 3 | 4;

/** High-level mastery status derived from FSRS state + explicit user mastery override. */
export type FormulaStatus = 'new' | 'learning' | 'review' | 'relearning' | 'mastered';

/** Learning mode that generated a review log entry. */
export type StudyMode = 'formula' | 'drill' | 'pitfall' | 'method' | 'visual';

/** Three handcrafted math-notebook editorial themes. */
export type AppTheme = 'paper' | 'midnight' | 'forest';

/** Study workload pace preset applied by onboarding or settings quick-switch. */
export type PacePreset = 'gentle' | 'steady' | 'sprint';

/** v2.0 Pre-reveal metacognitive confidence tag for anti-illusion calibration. */
export type ConfidenceLevel = 'sure' | 'guess' | 'blank';

/** Diagnostic root-cause category for mistakes in DrillArena & PitfallLab. */
export type MistakeReason =
  | 'concept'
  | 'formula'
  | 'calculation'
  | 'condition'
  | 'careless'
  | 'method';

export interface MistakeReasonMeta {
  id: MistakeReason;
  label: string;
  description: string;
}

export const MISTAKE_REASON_META: Record<MistakeReason, MistakeReasonMeta> = {
  concept: {
    id: 'concept',
    label: '概念混淆',
    description: '定义、定理前提或等价命题理解存在偏差',
  },
  formula: {
    id: 'formula',
    label: '公式记错',
    description: '核心公式、展开式系数、正负号或二级结论记忆有误',
  },
  calculation: {
    id: 'calculation',
    label: '计算失误',
    description: '思路正确但积分、求导、矩阵化简或代数运算算错',
  },
  condition: {
    id: 'condition',
    label: '漏看条件',
    description: '忽略了定义域、连续/可导性、奇偶对称性或积分边界定向等隐含条件',
  },
  careless: {
    id: 'careless',
    label: '审题粗心',
    description: '看错题干要求、选项反转或抄写失误',
  },
  method: {
    id: 'method',
    label: '思路卡壳',
    description: '未能识别题型触发信号或未想到对应的核心母题方法',
  },
};

/**
 * Persisted per-formula learning & FSRS-6 scheduling state stored in Dexie `formulaProgress` table.
 * Primary key: `formulaId`.
 */
export interface FormulaProgress {
  formulaId: string;
  /** Next scheduled review timestamp in Unix ms (indexed for due queue queries). */
  due: number;
  /** FSRS memory stability (in days). */
  stability: number;
  /** FSRS item difficulty (1–10 scale). */
  difficulty: number;
  /** Last scheduled interval in days. */
  scheduledDays: number;
  /** Current intra-day (re)learning step index (`ts-fsrs` `learning_steps`). */
  learningSteps: number;
  /** Total FSRS repetitions completed. */
  reps: number;
  /** Raw FSRS state code (0=New, 1=Learning, 2=Review, 3=Relearning). */
  state: FSRSStateCode;
  /** Derived status shown in UI badges & filters. */
  status: FormulaStatus;
  /** User bookmark / 重点收藏 flag. */
  starred: boolean;
  /** Explicit "已彻底掌握 / 斩公式" flag (excluded from future due reviews unless unmastered). */
  mastered: boolean;
  /** Number of times this formula lapsed from Review back to Relearning. */
  lapses: number;
  /** Marked true when `lapses >= leechThreshold` (顽固公式). */
  leech: boolean;
  /** Timestamp (Unix ms) of the most recent review, or `null` if never reviewed. */
  lastReviewedAt: number | null;
  /** Cumulative incorrect / Again count across all study modes. */
  wrongCount: number;
  /** Cumulative successful recall count across all study modes. */
  correctCount: number;
  /** Last mutation timestamp (Unix ms). */
  updatedAt: number;
}

export type MistakeItemType = 'drill' | 'pitfall' | 'formula';

/**
 * Structured mistake notebook entry stored in Dexie `mistakes` table.
 * Primary key: `itemId` (`DrillQuestion.id`, `PitfallTrap.id`, or `FormulaCard.id`).
 */
export interface MistakeRecord {
  itemId: string;
  itemType: MistakeItemType;
  subject: MathSubject;
  chapter: string;
  reason: MistakeReason;
  wrongCount: number;
  resolved: boolean;
  note: string;
  /** v2.0 Optional pre-answer confidence rating for calibration & illusion-of-competence tracking. */
  confidence?: ConfidenceLevel;
  /** v2.0 True when learner marked `'sure'` yet answered incorrectly (高自信错题/能力错觉警报). */
  illusionFlag?: boolean;
  firstWrongAt: number;
  lastWrongAt: number;
  updatedAt: number;
}

/**
 * Append-only review event log stored in Dexie `reviewLogs` table.
 * Primary key: auto-increment `id`.
 */
export interface ReviewLogEntry {
  id?: number;
  itemId: string;
  rating: ReviewRating;
  mode: StudyMode;
  reviewedAt: number;
  /** Response latency in milliseconds. */
  elapsedMs: number;
  prevState: FSRSStateCode;
  nextState: FSRSStateCode;
  prevDue: number;
  nextDue: number;
  prevStability: number;
  nextStability: number;
  prevDifficulty: number;
  nextDifficulty: number;
  scheduledDays: number;
  learningSteps: number;
  isCorrect: boolean;
  /** v2.0 Optional pre-answer confidence rating for metacognitive calibration. */
  confidence?: ConfidenceLevel;
  /** v2.0 True when high-confidence recall failed (illusion of competence). */
  illusionFlag?: boolean;
}

/**
 * Aggregated per-day study telemetry stored in Dexie `dailyStats` table.
 * Primary key: `date` (`YYYY-MM-DD` in local timezone).
 */
export interface DailyStats {
  /** Local calendar date key in `YYYY-MM-DD` format. */
  date: string;
  newFormulasCount: number;
  reviewedFormulasCount: number;
  drillsCompletedCount: number;
  drillsCorrectCount: number;
  pitfallsCompletedCount: number;
  pitfallsCorrectCount: number;
  methodsStudiedCount: number;
  correctCount: number;
  wrongCount: number;
  studyDurationMs: number;
  pomodoroCount: number;
  streakActive: boolean;
  /** v2.0 High-confidence (`'sure'`) correct count for calibration accuracy. */
  sureCorrectCount?: number;
  /** v2.0 High-confidence (`'sure'`) wrong count (illusion-of-competence indicator). */
  sureWrongCount?: number;
  /** v2.0 Number of procedurally generated calculation problems solved today. */
  generatedSolvedCount?: number;
}

/**
 * Persisted user preferences stored in Dexie `settings` table under singleton key `'default'`.
 */
export interface UserSettings {
  id?: string;
  theme: AppTheme;
  /** Target graduate school (default `'深圳大学'`). */
  targetSchool: string;
  /** Optional target college / major label inside SZU. */
  targetMajor?: string;
  /** Target Math I score out of 150 (default `125`). */
  targetScore: number;
  /** Target Kaoyan exam date in `YYYY-MM-DD` format (default `'2027-12-18'`). */
  examDate: string;
  /** Max new formulas introduced per day (default `15`). */
  dailyNewLimit: number;
  /** Max due formula review cards per day (default `80`). */
  dailyReviewLimit: number;
  /** FSRS desired retention probability (0.80–0.97, default `0.90`). */
  requestRetention: number;
  /** Card visual density ('zen' focused derivation vs 'deep' full conclusions & intuition). */
  cardDensity: 'zen' | 'deep';
  /** Enable micro-capsule formula sessions with calm breathing feedback. */
  microLoopEnabled: boolean;
  /** Number of items per micro-capsule loop (default `7`). */
  microCapsuleSize: number;
  /** Minimum daily completed math items needed for low-friction micro check-in (default `5`). */
  microGoalItems: number;
  /** Enable milestone celebration overlay & subtle sound feedback. */
  celebrationEffects: boolean;
  /** Available streak-freeze shields protecting against accidental 1-day breaks. */
  streakFreezes: number;
  /** Local `YYYY-MM-DD` date when a freeze shield was most recently consumed. */
  lastFreezeUsedDate: string | null;
  /** Streak milestone count at which the last bonus freeze shield was awarded. */
  lastFreezeEarnedStreak: number;
  /** Whether the first-time editorial onboarding modal has been completed. */
  onboardingDone: boolean;
  /** Currently selected formula deck for FormulaSession & Dashboard summary. */
  activeDeck: DeckId;
  /** Enable subtle Web Audio feedback cues on answer / mastery / timer complete. */
  soundEffects: boolean;
  /** Lapses threshold to flag a formula as a stubborn leech (default `5`). */
  leechThreshold: number;
  /** Pomodoro focus duration in minutes (default `25`). */
  pomodoroMinutes: number;
  /** Pomodoro short break duration in minutes (default `5`). */
  breakMinutes: number;
}

/** Single button preview for one of the four FSRS rating options. */
export interface SchedulingOptionPreview {
  rating: ReviewRating;
  label: string;
  shortcut: '1' | '2' | '3' | '4';
  intervalLabel: string;
  nextDue: number;
  scheduledDays: number;
  nextProgress: FormulaProgress;
}

/** Map of all four FSRS rating previews for the active formula card. */
export type SchedulingPreviewMap = Record<ReviewRating, SchedulingOptionPreview>;

/** Snapshot stored in memory so the user can immediately undo the last formula review (`Z` / Ctrl+Z). */
export interface UndoReviewSnapshot {
  formulaId: string;
  previousProgress: FormulaProgress | null;
  reviewLogId?: number;
  wasNewToday: boolean;
  wasCorrect: boolean;
  mode: StudyMode;
  dateKey: string;
}

/** Personal user study note attached to any formula, method, drill, or pitfall (Dexie `customNotes` table). */
export interface ItemNote {
  itemId: string;
  content: string;
  updatedAt: number;
}

export type BookmarkItemType = 'formula' | 'method' | 'drill' | 'pitfall';

/** Saved bookmark for a playbook, drill, pitfall, or formula (Dexie `bookmarks` table). */
export interface BookmarkEntry {
  itemId: string;
  itemType: BookmarkItemType;
  createdAt: number;
}

/** Single day entry in the 14-day FSRS upcoming formula review load forecast. */
export interface ForecastDay {
  /** Local date key (`YYYY-MM-DD`). */
  date: string;
  /** Short Chinese display label (e.g. "今天", "明天", "12/26"). */
  label: string;
  dueCount: number;
  cumulativeCount: number;
}

/** Point on the natural forgetting curve vs FSRS-scheduled retention comparison chart. */
export interface ForgettingCurvePoint {
  day: number;
  label: string;
  naturalRetention: number;
  fsrsRetention: number;
}

/** Exam-countdown adaptive daily formula quota recommendation. */
export interface ExamQuotaRecommendation {
  daysLeft: number;
  unlearnedCount: number;
  recommendedDailyNew: number;
  projectedCompletionDate: string;
  status: 'relaxed' | 'on-track' | 'tight' | 'urgent';
}

export type AnkiExportScope = 'starred' | 'leech' | 'math1-exclusive' | 'studied' | 'mistakes';

export type BackupImportMode = 'replace' | 'merge';

/** Full portable backup payload for JSON export, import, GitHub Gist, and LAN sync. */
export interface BackupPayload {
  version: 1;
  appName: 'KaoYanMath';
  exportedAt: string;
  settings: UserSettings;
  formulaProgress: FormulaProgress[];
  mistakes: MistakeRecord[];
  reviewLogs: ReviewLogEntry[];
  dailyStats: DailyStats[];
  customNotes?: ItemNote[];
  bookmarks?: BookmarkEntry[];
}

/** Default user settings constant shared across store, DB initialization, and reset flow. */
export const DEFAULT_USER_SETTINGS: UserSettings = {
  id: 'default',
  theme: 'paper',
  targetSchool: '深圳大学',
  targetMajor: '电子与信息工程学院 / 计算机与软件学院',
  targetScore: 125,
  examDate: '2027-12-18',
  dailyNewLimit: 15,
  dailyReviewLimit: 80,
  requestRetention: 0.9,
  cardDensity: 'zen',
  microLoopEnabled: true,
  microCapsuleSize: 7,
  microGoalItems: 5,
  celebrationEffects: true,
  streakFreezes: 1,
  lastFreezeUsedDate: null,
  lastFreezeEarnedStreak: 0,
  onboardingDone: false,
  activeDeck: 'all',
  soundEffects: true,
  leechThreshold: 5,
  pomodoroMinutes: 25,
  breakMinutes: 5,
};
