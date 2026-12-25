/**
 * Frozen v3.0 Study Progress, Companion Video Bindings, Notes, Mistake & Weak-Theorem
 * FSRS Scheduling, Telemetry, Settings, and Portable Backup Contracts
 * for 研数破晓 · KaoYanMath I (考研数学一 · 301).
 *
 * Timestamps (`due`, `lastReviewedAt`, `reviewedAt`, `updatedAt`, etc.) are stored as Unix
 * epoch milliseconds (`number`) so IndexedDB range queries and JSON sync remain deterministic.
 */

import type {
  CalculusTeacherId,
  ExamPaperRecord,
  LinearTeacherId,
  MathSubject,
  ProbabilityTeacherId,
} from './math';

/** Numeric FSRS card state code matching `ts-fsrs` `State` enum (0=New, 1=Learning, 2=Review, 3=Relearning). */
export type FSRSStateCode = 0 | 1 | 2 | 3;

/** User-facing FSRS rating grade matching `ts-fsrs` `Rating` (1=Again, 2=Hard, 3=Good, 4=Easy). */
export type ReviewRating = 1 | 2 | 3 | 4;

/** Three handcrafted math-notebook editorial themes. */
export type AppTheme = 'paper' | 'midnight' | 'forest';

/** Four-stage linear lesson mastery pill shown on the curriculum spine. */
export type LessonMasteryStatus = 'not_started' | 'learning' | 'practiced' | 'mastered';

/** Pre-reveal metacognitive confidence tag for anti-illusion calibration on exercises. */
export type ConfidenceLevel = 'sure' | 'guess' | 'blank';

/**
 * 4-category root-cause mistake taxonomy used across Lesson Exercises, Practice Arena,
 * and Mistake Re-solving Review.
 */
export type ErrorCause = 'concept' | 'strategy' | 'calculation' | 'misread';

export interface ErrorCauseMeta {
  id: ErrorCause;
  label: string;
  shortLabel: string;
  description: string;
  remediationHint: string;
}

export const ERROR_CAUSE_META: Record<ErrorCause, ErrorCauseMeta> = {
  concept: {
    id: 'concept',
    label: '概念/定理不清',
    shortLabel: '概念不清',
    description: '定义、定理前提条件、公式记错或易错命题辨析有偏差',
    remediationHint: '回看对应概念块的推导过程与适用条件，并加入薄弱定理复习',
  },
  strategy: {
    id: 'strategy',
    label: '思路/方法卡壳',
    shortLabel: '思路卡壳',
    description: '未能识别题干触发信号，或面对综合变形不知道从哪一步切入',
    remediationHint: '复盘本节例题的「识别信号」与思路检查点，总结题型突破口',
  },
  calculation: {
    id: 'calculation',
    label: '演算/计算失误',
    shortLabel: '计算失误',
    description: '思路正确但在求导、积分、行列式化简或代数运算中算错符号/系数',
    remediationHint: '打开右侧草稿纸规范书写中间步骤，并去无限计算营做 5 题专项冲刺',
  },
  misread: {
    id: 'misread',
    label: '审题/漏看条件',
    shortLabel: '审题漏条件',
    description: '忽略了定义域、连续可导前提、奇偶对称、积分定向或看反选肢要求',
    remediationHint: '下笔前先圈出限定条件（如开/闭区间、正负侧、独立/不相关）',
  },
};

/**
 * Embedded FSRS-6 scheduling state strictly used for Mistake Re-solving & Weak-Theorem Review.
 */
export interface FsrsScheduleState {
  /** Next scheduled review timestamp in Unix ms. */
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
  /** Number of lapses back to relearning. */
  lapses: number;
  /** Raw FSRS state code (0=New, 1=Learning, 2=Review, 3=Relearning). */
  state: FSRSStateCode;
  /** Timestamp (Unix ms) of the most recent review, or `null` if never reviewed. */
  lastReviewedAt: number | null;
}

/**
 * Per-lesson study progress stored in Dexie `lessonProgress` table (primary key: `lessonId`).
 */
export interface LessonProgress {
  lessonId: string;
  /** Whether user marked the companion lecture video as watched. */
  videoWatched: boolean;
  /** Whether user finished reading the lesson concepts & derivation blocks. */
  readingDone: boolean;
  /** Worked example IDs whose active thinking checkpoints were completed. */
  examplesCompleted: string[];
  /** Lesson exercise IDs solved correctly at least once. */
  exercisesSolved: string[];
  /** Lesson exercise IDs attempted (regardless of correctness). */
  exercisesAttempted: string[];
  /** Lesson pitfall IDs answered correctly. */
  pitfallsCleared: string[];
  /** Derived 4-stage mastery status (`not_started` | `learning` | `practiced` | `mastered`). */
  masteryStatus: LessonMasteryStatus;
  /** FIRe fractional implicit review credit (0–100) propagated from mastered downstream lessons. */
  implicitCredit: number;
  /** Cumulative study time spent inside this lesson (ms). */
  timeSpentMs: number;
  lastStudiedAt: number | null;
  updatedAt: number;
}

/**
 * User-pinned custom Bilibili BV lecture binding per lesson (Dexie `videoBindings` table).
 * Lets learners bind their own 2026/2027 course recordings (`BV` + optional `?p=N`).
 */
export interface LessonVideoBinding {
  lessonId: string;
  /** Valid Bilibili BV ID (e.g. `BV1Eb411u7Fw`). */
  bvid: string;
  /** Optional episode page number (`?p=N`). */
  page?: number;
  customTitle?: string;
  teacherName?: string;
  updatedAt: number;
}

/**
 * Personal Markdown + KaTeX study note attached to a lesson or concept (Dexie `notes` table).
 */
export interface LessonNote {
  /** Primary key: typically `lessonId` (or `conceptId` / `exerciseId`). */
  itemId: string;
  lessonId?: string;
  content: string;
  updatedAt: number;
}

export type MistakeSource = 'lesson_exercise' | 'pitfall' | 'generated' | 'manual_paper';

/**
 * Mistake record with root-cause taxonomy AND FSRS-6 re-solving schedule (Dexie `mistakes` table).
 * Primary key: `id` (equals `exerciseId` / `pitfallId`, or `paper-<timestamp>` for paper-book errors).
 */
export interface MistakeRecord {
  id: string;
  source: MistakeSource;
  subject: MathSubject;
  lessonId?: string;
  chapterId?: string;
  chapterTitle: string;
  /** Concise stem preview or paper-book question title (e.g. "660 第 42 题：泰勒极限"). */
  stemSummary: string;
  /** Optional full custom solution / takeaway for manual paper-book mistakes. */
  customSolution?: string;
  errorCause: ErrorCause;
  /** Related concept IDs inside the lesson for 1-click root-cause jump-back. */
  relatedConceptIds?: string[];
  wrongCount: number;
  resolved: boolean;
  note: string;
  /** Pre-answer confidence level when the mistake occurred. */
  confidence?: ConfidenceLevel;
  /** True when learner chose `'sure'` yet answered wrong (高自信错题/能力错觉警报). */
  illusionFlag?: boolean;
  /** FSRS-6 schedule governing when this mistake surfaces for re-solving. */
  fsrs: FsrsScheduleState;
  firstWrongAt: number;
  lastWrongAt: number;
  updatedAt: number;
}

/**
 * Explicitly bookmarked weak theorem / formula scheduled by FSRS-6 (Dexie `weakTheorems` table).
 * Primary key: `conceptId`. Only theorems the student explicitly flags enter FSRS!
 */
export interface WeakTheoremRecord {
  conceptId: string;
  lessonId: string;
  chapterId: string;
  subject: MathSubject;
  title: string;
  /** Why the learner flagged this theorem (e.g. "总忘极坐标雅可比因子 r"). */
  reasonNote: string;
  /** True once the learner marks this weak theorem fully conquered. */
  mastered: boolean;
  fsrs: FsrsScheduleState;
  createdAt: number;
  updatedAt: number;
}

export type ReviewLogKind = 'mistake' | 'weak_theorem' | 'exercise' | 'pitfall' | 'generated';

/**
 * Append-only learning & review telemetry log stored in Dexie `reviewLogs` table.
 */
export interface ReviewLogEntry {
  id?: number;
  itemId: string;
  kind: ReviewLogKind;
  lessonId?: string;
  rating?: ReviewRating;
  reviewedAt: number;
  elapsedMs: number;
  isCorrect: boolean;
  confidence?: ConfidenceLevel;
  illusionFlag?: boolean;
  errorCause?: ErrorCause;
  prevState?: FSRSStateCode;
  nextState?: FSRSStateCode;
  prevDue?: number;
  nextDue?: number;
  scheduledDays?: number;
}

/**
 * Aggregated per-day study telemetry stored in Dexie `dailyStats` table.
 * Primary key: `date` (`YYYY-MM-DD` in local timezone).
 */
export interface DailyStats {
  date: string;
  lessonsTouchedCount: number;
  lessonsMasteredCount: number;
  exercisesAttemptedCount: number;
  exercisesCorrectCount: number;
  mistakesReviewedCount: number;
  mistakesResolvedCount: number;
  weakTheoremsReviewedCount: number;
  pitfallsCompletedCount: number;
  generatedSolvedCount: number;
  studyDurationMs: number;
  pomodoroCount: number;
  streakActive: boolean;
  sureCorrectCount: number;
  sureWrongCount: number;
}

/** Preferred mainstream Bilibili teachers per subject (zero hardcoded university). */
export interface PreferredTeachers {
  calculus: CalculusTeacherId;
  linear: LinearTeacherId;
  probability: ProbabilityTeacherId;
}

/**
 * Persisted universal user settings stored in Dexie `settings` table under singleton key `'default'`.
 */
export interface UserSettings {
  id?: string;
  theme: AppTheme;
  /** Target Kaoyan Math I score out of 150 (editable, default `120`). */
  targetScore: number;
  /** Target Kaoyan exam date in `YYYY-MM-DD` format (editable, default `'2026-12-20'`). */
  examDate: string;
  /** Optional personal goal memo set freely by the learner (empty by default). */
  personalGoalNote?: string;
  /** Preferred teachers for companion Bilibili search links in every lesson. */
  preferredTeachers: PreferredTeachers;
  /** FSRS desired retention for Mistake Re-solving & Weak-Theorem Review (0.80–0.97, default `0.90`). */
  requestRetention: number;
  /** Daily cap on due mistake/theorem reviews (default `30`). */
  dailyReviewLimit: number;
  /** Open side-by-side scratchpad/notes split pane by default on desktop/iPad (`lg+`). */
  splitPaneDefault: boolean;
  /** Minimum daily meaningful learning actions (lesson/exercise/review) for streak check-in. */
  dailyGoalItems: number;
  /** Streak-freeze shields protecting against accidental 1-day breaks. */
  streakFreezes: number;
  lastFreezeUsedDate: string | null;
  lastFreezeEarnedStreak: number;
  /** Whether initial welcome/setup sheet has been dismissed. */
  onboardingDone: boolean;
  /** Subtle Web Audio feedback cues. */
  soundEffects: boolean;
  /** Pomodoro focus duration in minutes (default `25`). */
  pomodoroMinutes: number;
  /** Pomodoro short break duration in minutes (default `5`). */
  breakMinutes: number;
}

/** Preview of one of the 4 FSRS rating choices for mistake / weak-theorem review. */
export interface SchedulingOptionPreview {
  rating: ReviewRating;
  label: string;
  shortcut: '1' | '2' | '3' | '4';
  intervalLabel: string;
  nextDue: number;
  scheduledDays: number;
  nextFsrs: FsrsScheduleState;
}

export type SchedulingPreviewMap = Record<ReviewRating, SchedulingOptionPreview>;

/** Single day entry in the 14-day FSRS mistake/theorem review forecast. */
export interface ForecastDay {
  date: string;
  label: string;
  dueCount: number;
  cumulativeCount: number;
}

export type AnkiExportScope = 'mistakes' | 'weak-theorems' | 'math1-exclusive';

export type BackupImportMode = 'replace' | 'merge';

/** Full portable v3.0 backup payload for JSON export/import, GitHub Gist, and LAN sync. */
export interface BackupPayload {
  version: 3;
  appName: 'KaoYanMath';
  exportedAt: string;
  settings: UserSettings;
  lessonProgress: LessonProgress[];
  videoBindings: LessonVideoBinding[];
  mistakes: MistakeRecord[];
  weakTheorems: WeakTheoremRecord[];
  examPapers: ExamPaperRecord[];
  reviewLogs: ReviewLogEntry[];
  dailyStats: DailyStats[];
  notes: LessonNote[];
}

/** Universal default user settings (ZERO hardcoded university/major branding). */
export const DEFAULT_USER_SETTINGS: UserSettings = {
  id: 'default',
  theme: 'paper',
  targetScore: 120,
  examDate: '2026-12-20',
  personalGoalNote: '',
  preferredTeachers: {
    calculus: 'wuzhongxiang',
    linear: 'liyongle',
    probability: 'yubingsen',
  },
  requestRetention: 0.9,
  dailyReviewLimit: 30,
  splitPaneDefault: true,
  dailyGoalItems: 3,
  streakFreezes: 1,
  lastFreezeUsedDate: null,
  lastFreezeEarnedStreak: 0,
  onboardingDone: false,
  soundEffects: true,
  pomodoroMinutes: 25,
  breakMinutes: 5,
};
