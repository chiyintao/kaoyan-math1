import Dexie, { type Table } from 'dexie';
import { createInitialSchedule } from '@/engine/fsrsEngine';
import {
  DEFAULT_USER_SETTINGS,
  ERROR_CAUSE_META,
  MATH_SUBJECT_META,
  type AnkiExportScope,
  type AppTheme,
  type BackupImportMode,
  type BackupPayload,
  type CalculusTeacherId,
  type DailyStats,
  type ErrorCause,
  type ExamPaperRecord,
  type FsrsScheduleState,
  type HandbookFormula,
  type IMathDatabaseService,
  type LessonMasteryStatus,
  type LessonNote,
  type LessonProgress,
  type LessonVideoBinding,
  type LinearTeacherId,
  type MathSubject,
  type MistakeRecord,
  type MistakeSource,
  type ProbabilityTeacherId,
  type ReviewLogEntry,
  type ReviewLogKind,
  type UserSettings,
  type WeakTheoremRecord,
} from '@/types';

const VALID_THEMES = new Set<AppTheme>(['paper', 'midnight', 'forest']);
const VALID_CALC_TEACHERS = new Set<CalculusTeacherId>([
  'wuzhongxiang',
  'zhangyu',
  'tangjiafeng',
  'songhao',
]);
const VALID_LINEAR_TEACHERS = new Set<LinearTeacherId>(['liyongle', 'fanghao', 'songhao']);
const VALID_PROB_TEACHERS = new Set<ProbabilityTeacherId>(['yubingsen', 'fanghao', 'songhao']);
const VALID_SUBJECTS = new Set<MathSubject>(['calculus', 'linear', 'probability']);
const VALID_ERROR_CAUSES = new Set<ErrorCause>(['concept', 'strategy', 'calculation', 'misread']);
const VALID_MISTAKE_SOURCES = new Set<MistakeSource>([
  'lesson_exercise',
  'pitfall',
  'generated',
  'manual_paper',
]);
const VALID_MASTERY_STATUSES = new Set<LessonMasteryStatus>([
  'not_started',
  'learning',
  'practiced',
  'mastered',
]);
const VALID_LOG_KINDS = new Set<ReviewLogKind>([
  'mistake',
  'weak_theorem',
  'exercise',
  'pitfall',
  'generated',
]);

const MASTERY_RANK: Record<LessonMasteryStatus, number> = {
  not_started: 0,
  learning: 1,
  practiced: 2,
  mastered: 3,
};

/**
 * Returns local calendar date string `YYYY-MM-DD` to avoid UTC midnight streak breaks.
 */
export function getLocalDateKey(date: Date | number = new Date()): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyLessonProgress(
  lessonId: string,
  now: number = Date.now(),
): LessonProgress {
  return {
    lessonId,
    videoWatched: false,
    readingDone: false,
    examplesCompleted: [],
    exercisesSolved: [],
    exercisesAttempted: [],
    pitfallsCleared: [],
    masteryStatus: 'not_started',
    implicitCredit: 0,
    timeSpentMs: 0,
    lastStudiedAt: null,
    updatedAt: now,
  };
}

export function createEmptyDailyStats(date: string): DailyStats {
  return {
    date,
    lessonsTouchedCount: 0,
    lessonsMasteredCount: 0,
    exercisesAttemptedCount: 0,
    exercisesCorrectCount: 0,
    mistakesReviewedCount: 0,
    mistakesResolvedCount: 0,
    weakTheoremsReviewedCount: 0,
    pitfallsCompletedCount: 0,
    generatedSolvedCount: 0,
    studyDurationMs: 0,
    pomodoroCount: 0,
    streakActive: false,
    sureCorrectCount: 0,
    sureWrongCount: 0,
  };
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function uniqueStrings(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const set = new Set<string>();
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) set.add(v.trim());
  }
  return Array.from(set);
}

function sanitizeFsrsSchedule(raw: unknown, fallbackNow: number = Date.now()): FsrsScheduleState {
  const fallback = createInitialSchedule(fallbackNow);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  const stateRaw = typeof obj.state === 'number' ? obj.state : 0;
  const state: FsrsScheduleState['state'] =
    stateRaw === 0 || stateRaw === 1 || stateRaw === 2 || stateRaw === 3 ? stateRaw : 0;

  return {
    due: typeof obj.due === 'number' && Number.isFinite(obj.due) ? obj.due : fallback.due,
    stability:
      typeof obj.stability === 'number' && Number.isFinite(obj.stability) && obj.stability >= 0
        ? obj.stability
        : fallback.stability,
    difficulty:
      typeof obj.difficulty === 'number' && Number.isFinite(obj.difficulty) && obj.difficulty >= 0
        ? obj.difficulty
        : fallback.difficulty,
    scheduledDays:
      typeof obj.scheduledDays === 'number' &&
      Number.isFinite(obj.scheduledDays) &&
      obj.scheduledDays >= 0
        ? obj.scheduledDays
        : 0,
    learningSteps:
      typeof obj.learningSteps === 'number' &&
      Number.isFinite(obj.learningSteps) &&
      obj.learningSteps >= 0
        ? Math.trunc(obj.learningSteps)
        : 0,
    reps:
      typeof obj.reps === 'number' && Number.isFinite(obj.reps) && obj.reps >= 0
        ? Math.trunc(obj.reps)
        : 0,
    lapses:
      typeof obj.lapses === 'number' && Number.isFinite(obj.lapses) && obj.lapses >= 0
        ? Math.trunc(obj.lapses)
        : 0,
    state,
    lastReviewedAt:
      typeof obj.lastReviewedAt === 'number' && Number.isFinite(obj.lastReviewedAt)
        ? obj.lastReviewedAt
        : null,
  };
}

/**
 * Safely merges partial/legacy settings with universal `DEFAULT_USER_SETTINGS` (ZERO school branding).
 */
export function sanitizeSettings(raw?: Partial<UserSettings> | null): UserSettings {
  const input = raw && typeof raw === 'object' ? raw : {};

  const theme: AppTheme =
    typeof input.theme === 'string' && VALID_THEMES.has(input.theme as AppTheme)
      ? (input.theme as AppTheme)
      : DEFAULT_USER_SETTINGS.theme;

  const examDate =
    typeof input.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.examDate)
      ? input.examDate
      : DEFAULT_USER_SETTINGS.examDate;

  const lastFreezeUsedDate =
    typeof input.lastFreezeUsedDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.lastFreezeUsedDate)
      ? input.lastFreezeUsedDate
      : null;

  const rawTeachers =
    input.preferredTeachers && typeof input.preferredTeachers === 'object'
      ? input.preferredTeachers
      : ({} as Partial<UserSettings['preferredTeachers']>);

  const calculusTeacher: CalculusTeacherId =
    typeof rawTeachers.calculus === 'string' &&
    VALID_CALC_TEACHERS.has(rawTeachers.calculus as CalculusTeacherId)
      ? (rawTeachers.calculus as CalculusTeacherId)
      : DEFAULT_USER_SETTINGS.preferredTeachers.calculus;

  const linearTeacher: LinearTeacherId =
    typeof rawTeachers.linear === 'string' &&
    VALID_LINEAR_TEACHERS.has(rawTeachers.linear as LinearTeacherId)
      ? (rawTeachers.linear as LinearTeacherId)
      : DEFAULT_USER_SETTINGS.preferredTeachers.linear;

  const probabilityTeacher: ProbabilityTeacherId =
    typeof rawTeachers.probability === 'string' &&
    VALID_PROB_TEACHERS.has(rawTeachers.probability as ProbabilityTeacherId)
      ? (rawTeachers.probability as ProbabilityTeacherId)
      : DEFAULT_USER_SETTINGS.preferredTeachers.probability;

  return {
    id: 'default',
    theme,
    targetScore: Math.round(
      clampNumber(input.targetScore, DEFAULT_USER_SETTINGS.targetScore, 60, 150),
    ),
    examDate,
    personalGoalNote:
      typeof input.personalGoalNote === 'string' ? input.personalGoalNote.trim().slice(0, 120) : '',
    preferredTeachers: {
      calculus: calculusTeacher,
      linear: linearTeacher,
      probability: probabilityTeacher,
    },
    requestRetention: Number(
      clampNumber(input.requestRetention, DEFAULT_USER_SETTINGS.requestRetention, 0.8, 0.97).toFixed(
        2,
      ),
    ),
    dailyReviewLimit: Math.round(
      clampNumber(input.dailyReviewLimit, DEFAULT_USER_SETTINGS.dailyReviewLimit, 5, 300),
    ),
    splitPaneDefault:
      typeof input.splitPaneDefault === 'boolean'
        ? input.splitPaneDefault
        : DEFAULT_USER_SETTINGS.splitPaneDefault,
    dailyGoalItems: Math.round(
      clampNumber(input.dailyGoalItems, DEFAULT_USER_SETTINGS.dailyGoalItems, 1, 30),
    ),
    streakFreezes: Math.round(
      clampNumber(input.streakFreezes, DEFAULT_USER_SETTINGS.streakFreezes, 0, 5),
    ),
    lastFreezeUsedDate,
    lastFreezeEarnedStreak: Math.round(
      clampNumber(
        input.lastFreezeEarnedStreak,
        DEFAULT_USER_SETTINGS.lastFreezeEarnedStreak,
        0,
        10000,
      ),
    ),
    onboardingDone:
      typeof input.onboardingDone === 'boolean'
        ? input.onboardingDone
        : DEFAULT_USER_SETTINGS.onboardingDone,
    soundEffects:
      typeof input.soundEffects === 'boolean'
        ? input.soundEffects
        : DEFAULT_USER_SETTINGS.soundEffects,
    pomodoroMinutes: Math.round(
      clampNumber(input.pomodoroMinutes, DEFAULT_USER_SETTINGS.pomodoroMinutes, 5, 90),
    ),
    breakMinutes: Math.round(
      clampNumber(input.breakMinutes, DEFAULT_USER_SETTINGS.breakMinutes, 1, 30),
    ),
  };
}

function mapLegacyErrorCause(reason: unknown): ErrorCause {
  if (typeof reason === 'string' && VALID_ERROR_CAUSES.has(reason as ErrorCause)) {
    return reason as ErrorCause;
  }
  switch (reason) {
    case 'formula':
    case 'condition':
      return 'concept';
    case 'careless':
      return 'misread';
    case 'time':
      return 'strategy';
    default:
      return 'concept';
  }
}

function sanitizeDailyStatsRow(raw: Record<string, unknown>): DailyStats | null {
  if (typeof raw.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) return null;
  const num = (k: string, fallback = 0): number =>
    typeof raw[k] === 'number' && Number.isFinite(raw[k] as number) && (raw[k] as number) >= 0
      ? Math.round(raw[k] as number)
      : fallback;

  return {
    date: raw.date,
    lessonsTouchedCount: num('lessonsTouchedCount', num('methodsStudiedCount')),
    lessonsMasteredCount: num('lessonsMasteredCount'),
    exercisesAttemptedCount: num('exercisesAttemptedCount', num('drillsCompletedCount')),
    exercisesCorrectCount: num('exercisesCorrectCount', num('drillsCorrectCount')),
    mistakesReviewedCount: num('mistakesReviewedCount', num('reviewedFormulasCount')),
    mistakesResolvedCount: num('mistakesResolvedCount'),
    weakTheoremsReviewedCount: num('weakTheoremsReviewedCount'),
    pitfallsCompletedCount: num('pitfallsCompletedCount'),
    generatedSolvedCount: num('generatedSolvedCount'),
    studyDurationMs: num('studyDurationMs'),
    pomodoroCount: num('pomodoroCount'),
    streakActive: Boolean(raw.streakActive),
    sureCorrectCount: num('sureCorrectCount'),
    sureWrongCount: num('sureWrongCount'),
  };
}

function sanitizeLessonProgressRow(raw: unknown): LessonProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.lessonId !== 'string' || !obj.lessonId.trim()) return null;

  const masteryStatus: LessonMasteryStatus =
    typeof obj.masteryStatus === 'string' &&
    VALID_MASTERY_STATUSES.has(obj.masteryStatus as LessonMasteryStatus)
      ? (obj.masteryStatus as LessonMasteryStatus)
      : 'not_started';

  return {
    lessonId: obj.lessonId.trim(),
    videoWatched: Boolean(obj.videoWatched),
    readingDone: Boolean(obj.readingDone),
    examplesCompleted: uniqueStrings(obj.examplesCompleted),
    exercisesSolved: uniqueStrings(obj.exercisesSolved),
    exercisesAttempted: uniqueStrings(obj.exercisesAttempted),
    pitfallsCleared: uniqueStrings(obj.pitfallsCleared),
    masteryStatus,
    implicitCredit: Math.round(clampNumber(obj.implicitCredit, 0, 0, 100)),
    timeSpentMs: Math.round(clampNumber(obj.timeSpentMs, 0, 0, Number.MAX_SAFE_INTEGER)),
    lastStudiedAt:
      typeof obj.lastStudiedAt === 'number' && Number.isFinite(obj.lastStudiedAt)
        ? obj.lastStudiedAt
        : null,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

function sanitizeMistakeRow(raw: unknown): MistakeRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : typeof obj.itemId === 'string' && obj.itemId.trim()
        ? obj.itemId.trim()
        : '';
  if (!id) return null;

  const subject: MathSubject =
    typeof obj.subject === 'string' && VALID_SUBJECTS.has(obj.subject as MathSubject)
      ? (obj.subject as MathSubject)
      : 'calculus';

  let source: MistakeSource = 'lesson_exercise';
  if (typeof obj.source === 'string' && VALID_MISTAKE_SOURCES.has(obj.source as MistakeSource)) {
    source = obj.source as MistakeSource;
  } else if (obj.itemType === 'pitfall') {
    source = 'pitfall';
  }

  const now = Date.now();
  const firstWrongAt =
    typeof obj.firstWrongAt === 'number' && Number.isFinite(obj.firstWrongAt)
      ? obj.firstWrongAt
      : now;
  const lastWrongAt =
    typeof obj.lastWrongAt === 'number' && Number.isFinite(obj.lastWrongAt)
      ? obj.lastWrongAt
      : firstWrongAt;
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : lastWrongAt;

  return {
    id,
    source,
    subject,
    lessonId: typeof obj.lessonId === 'string' && obj.lessonId.trim() ? obj.lessonId.trim() : undefined,
    chapterId:
      typeof obj.chapterId === 'string' && obj.chapterId.trim() ? obj.chapterId.trim() : undefined,
    chapterTitle:
      typeof obj.chapterTitle === 'string' && obj.chapterTitle.trim()
        ? obj.chapterTitle.trim()
        : typeof obj.chapter === 'string' && obj.chapter.trim()
          ? obj.chapter.trim()
          : '综合章节',
    stemSummary:
      typeof obj.stemSummary === 'string' && obj.stemSummary.trim()
        ? obj.stemSummary.trim()
        : id,
    customSolution:
      typeof obj.customSolution === 'string' && obj.customSolution.trim()
        ? obj.customSolution.trim()
        : undefined,
    errorCause: mapLegacyErrorCause(obj.errorCause ?? obj.reason),
    relatedConceptIds: Array.isArray(obj.relatedConceptIds)
      ? uniqueStrings(obj.relatedConceptIds)
      : undefined,
    wrongCount: Math.max(1, Math.round(clampNumber(obj.wrongCount, 1, 1, 10000))),
    resolved: Boolean(obj.resolved),
    note: typeof obj.note === 'string' ? obj.note : '',
    confidence:
      obj.confidence === 'sure' || obj.confidence === 'guess' || obj.confidence === 'blank'
        ? obj.confidence
        : undefined,
    illusionFlag: typeof obj.illusionFlag === 'boolean' ? obj.illusionFlag : undefined,
    fsrs: sanitizeFsrsSchedule(obj.fsrs, lastWrongAt),
    firstWrongAt,
    lastWrongAt,
    updatedAt,
  };
}

/**
 * Strictly validates an imported or synced v3.0 `BackupPayload` (`version: 3, appName: 'KaoYanMath'`),
 * while also safely migrating legacy `version: 1` backups into v3.0 format.
 */
export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件格式无效：内容不是合法的 JSON 对象');
  }

  const obj = raw as Record<string, unknown>;
  if (obj.appName !== 'KaoYanMath') {
    throw new Error(`备份来源不匹配：期望 KaoYanMath，实际为 ${String(obj.appName)}`);
  }

  if (obj.version !== 3 && obj.version !== 1) {
    throw new Error(`不支持的备份版本号：${String(obj.version)}（仅支持 v3 或可迁移的 v1 备份）`);
  }

  const isLegacyV1 = obj.version === 1;

  if (!isLegacyV1) {
    if (!Array.isArray(obj.lessonProgress)) {
      throw new Error('备份文件缺少 lessonProgress 数组');
    }
    if (!Array.isArray(obj.mistakes)) {
      throw new Error('备份文件缺少 mistakes 数组');
    }
    if (!Array.isArray(obj.weakTheorems)) {
      throw new Error('备份文件缺少 weakTheorems 数组');
    }
    if (!Array.isArray(obj.dailyStats)) {
      throw new Error('备份文件缺少 dailyStats 数组');
    }
  } else {
    if (!Array.isArray(obj.mistakes) || !Array.isArray(obj.dailyStats)) {
      throw new Error('v1 备份缺少必要的 mistakes 或 dailyStats 数组');
    }
  }

  const lessonProgress: LessonProgress[] = Array.isArray(obj.lessonProgress)
    ? obj.lessonProgress
        .map(sanitizeLessonProgressRow)
        .filter((item): item is LessonProgress => item !== null)
    : [];

  const videoBindings: LessonVideoBinding[] = Array.isArray(obj.videoBindings)
    ? obj.videoBindings.filter(
        (item): item is LessonVideoBinding =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as LessonVideoBinding).lessonId === 'string' &&
              typeof (item as LessonVideoBinding).bvid === 'string' &&
              (item as LessonVideoBinding).bvid.trim().length > 0,
          ),
      )
    : [];

  const mistakes: MistakeRecord[] = Array.isArray(obj.mistakes)
    ? obj.mistakes
        .map(sanitizeMistakeRow)
        .filter((item): item is MistakeRecord => item !== null)
    : [];

  const weakTheorems: WeakTheoremRecord[] = Array.isArray(obj.weakTheorems)
    ? obj.weakTheorems
        .filter(
          (item): item is WeakTheoremRecord =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as WeakTheoremRecord).conceptId === 'string' &&
                typeof (item as WeakTheoremRecord).lessonId === 'string',
            ),
        )
        .map((item) => ({
          ...item,
          subject: VALID_SUBJECTS.has(item.subject) ? item.subject : 'calculus',
          reasonNote: typeof item.reasonNote === 'string' ? item.reasonNote : '',
          mastered: Boolean(item.mastered),
          fsrs: sanitizeFsrsSchedule(item.fsrs, item.createdAt || Date.now()),
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        }))
    : [];

  const examPapers: ExamPaperRecord[] = Array.isArray(obj.examPapers)
    ? obj.examPapers.filter(
        (item): item is ExamPaperRecord =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as ExamPaperRecord).paperId === 'string' &&
              typeof (item as ExamPaperRecord).year === 'number',
          ),
      )
    : [];

  const reviewLogs: ReviewLogEntry[] = Array.isArray(obj.reviewLogs)
    ? obj.reviewLogs
        .filter(
          (item): item is ReviewLogEntry =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as ReviewLogEntry).itemId === 'string' &&
                typeof (item as ReviewLogEntry).reviewedAt === 'number',
            ),
        )
        .map((item) => {
          const rawItem = item as unknown as Record<string, unknown>;
          const kind: ReviewLogKind =
            typeof rawItem.kind === 'string' && VALID_LOG_KINDS.has(rawItem.kind as ReviewLogKind)
              ? (rawItem.kind as ReviewLogKind)
              : rawItem.mode === 'pitfall'
                ? 'pitfall'
                : 'exercise';
          return {
            itemId: item.itemId,
            kind,
            lessonId: typeof item.lessonId === 'string' ? item.lessonId : undefined,
            rating: item.rating,
            reviewedAt: item.reviewedAt,
            elapsedMs: typeof item.elapsedMs === 'number' ? Math.max(0, item.elapsedMs) : 0,
            isCorrect: Boolean(item.isCorrect),
            confidence: item.confidence,
            illusionFlag: item.illusionFlag,
            errorCause: item.errorCause,
            prevState: item.prevState,
            nextState: item.nextState,
            prevDue: item.prevDue,
            nextDue: item.nextDue,
            scheduledDays: item.scheduledDays,
          };
        })
    : [];

  const dailyStats: DailyStats[] = Array.isArray(obj.dailyStats)
    ? obj.dailyStats
        .map((item) =>
          item && typeof item === 'object'
            ? sanitizeDailyStatsRow(item as Record<string, unknown>)
            : null,
        )
        .filter((item): item is DailyStats => item !== null)
    : [];

  const rawNotesSource = Array.isArray(obj.notes)
    ? obj.notes
    : Array.isArray(obj.customNotes)
      ? obj.customNotes
      : [];

  const notes: LessonNote[] = rawNotesSource
    .filter(
      (item): item is LessonNote =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as LessonNote).itemId === 'string' &&
            typeof (item as LessonNote).content === 'string',
        ),
    )
    .map((item) => ({
      itemId: item.itemId,
      lessonId: typeof item.lessonId === 'string' ? item.lessonId : undefined,
      content: item.content,
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    }));

  return {
    version: 3,
    appName: 'KaoYanMath',
    exportedAt:
      typeof obj.exportedAt === 'string' && obj.exportedAt.length > 0
        ? obj.exportedAt
        : new Date().toISOString(),
    settings: sanitizeSettings(obj.settings as Partial<UserSettings> | undefined),
    lessonProgress,
    videoBindings,
    mistakes,
    weakTheorems,
    examPapers,
    reviewLogs,
    dailyStats,
    notes,
  };
}

/* ============================================================================
 * Dexie v3.0 IndexedDB Database (`kaoyan_math1_v3`)
 * ========================================================================== */

export class KaoYanMathDB extends Dexie {
  lessonProgress!: Table<LessonProgress, string>;
  videoBindings!: Table<LessonVideoBinding, string>;
  mistakes!: Table<MistakeRecord, string>;
  weakTheorems!: Table<WeakTheoremRecord, string>;
  examPapers!: Table<ExamPaperRecord, string>;
  reviewLogs!: Table<ReviewLogEntry, number>;
  dailyStats!: Table<DailyStats, string>;
  settings!: Table<UserSettings, string>;
  notes!: Table<LessonNote, string>;

  constructor() {
    super('kaoyan_math1_v3');
    this.version(3).stores({
      lessonProgress: 'lessonId, masteryStatus, lastStudiedAt, updatedAt',
      videoBindings: 'lessonId, bvid, updatedAt',
      mistakes: 'id, source, subject, lessonId, errorCause, resolved, lastWrongAt, updatedAt',
      weakTheorems: 'conceptId, lessonId, subject, mastered, updatedAt',
      examPapers: 'paperId, year, completed, updatedAt',
      reviewLogs: '++id, itemId, kind, lessonId, reviewedAt',
      dailyStats: 'date',
      settings: 'id',
      notes: 'itemId, lessonId, updatedAt',
    });
  }
}

export const db = new KaoYanMathDB();

export async function getAllLessonProgress(): Promise<LessonProgress[]> {
  return db.lessonProgress.toArray();
}

export async function getLessonProgress(lessonId: string): Promise<LessonProgress | undefined> {
  return db.lessonProgress.get(lessonId);
}

export async function saveLessonProgress(progress: LessonProgress): Promise<void> {
  await db.lessonProgress.put(progress);
}

export async function bulkSaveLessonProgress(items: LessonProgress[]): Promise<void> {
  if (items.length === 0) return;
  await db.lessonProgress.bulkPut(items);
}

export async function getAllVideoBindings(): Promise<LessonVideoBinding[]> {
  return db.videoBindings.toArray();
}

export async function saveVideoBinding(binding: LessonVideoBinding): Promise<void> {
  await db.videoBindings.put(binding);
}

export async function deleteVideoBinding(lessonId: string): Promise<void> {
  await db.videoBindings.delete(lessonId);
}

export async function getAllMistakes(): Promise<MistakeRecord[]> {
  return db.mistakes.toArray();
}

export async function getMistake(id: string): Promise<MistakeRecord | undefined> {
  return db.mistakes.get(id);
}

export async function saveMistake(record: MistakeRecord): Promise<void> {
  await db.mistakes.put(record);
}

export async function deleteMistake(id: string): Promise<void> {
  await db.mistakes.delete(id);
}

export async function getAllWeakTheorems(): Promise<WeakTheoremRecord[]> {
  return db.weakTheorems.toArray();
}

export async function getWeakTheorem(conceptId: string): Promise<WeakTheoremRecord | undefined> {
  return db.weakTheorems.get(conceptId);
}

export async function saveWeakTheorem(record: WeakTheoremRecord): Promise<void> {
  await db.weakTheorems.put(record);
}

export async function deleteWeakTheorem(conceptId: string): Promise<void> {
  await db.weakTheorems.delete(conceptId);
}

export async function getAllExamPapers(): Promise<ExamPaperRecord[]> {
  return db.examPapers.toArray();
}

export async function saveExamPaper(record: ExamPaperRecord): Promise<void> {
  await db.examPapers.put(record);
}

export async function deleteExamPaper(paperId: string): Promise<void> {
  await db.examPapers.delete(paperId);
}

export async function addReviewLog(entry: ReviewLogEntry): Promise<number> {
  const { id: _ignored, ...rest } = entry;
  return db.reviewLogs.add(rest as ReviewLogEntry);
}

export async function getRecentReviewLogs(limit = 120): Promise<ReviewLogEntry[]> {
  return db.reviewLogs.orderBy('reviewedAt').reverse().limit(limit).toArray();
}

export async function getAllDailyStats(): Promise<DailyStats[]> {
  return db.dailyStats.toArray();
}

export async function getDailyStats(date: string): Promise<DailyStats | undefined> {
  return db.dailyStats.get(date);
}

export async function upsertDailyStats(stats: DailyStats): Promise<void> {
  await db.dailyStats.put(stats);
}

export async function getSettings(): Promise<UserSettings> {
  const stored = await db.settings.get('default');
  return sanitizeSettings(stored);
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  await db.settings.put(sanitizeSettings(settings));
}

export async function getAllNotes(): Promise<LessonNote[]> {
  return db.notes.toArray();
}

export async function saveNote(
  itemId: string,
  content: string,
  lessonId?: string,
): Promise<void> {
  const trimmed = content.trim();
  if (!trimmed) {
    await db.notes.delete(itemId);
    return;
  }
  await db.notes.put({
    itemId,
    lessonId,
    content: trimmed,
    updatedAt: Date.now(),
  });
}

export async function deleteNote(itemId: string): Promise<void> {
  await db.notes.delete(itemId);
}

export async function exportBackup(): Promise<BackupPayload> {
  const [
    settings,
    lessonProgress,
    videoBindings,
    mistakes,
    weakTheorems,
    examPapers,
    reviewLogs,
    dailyStats,
    notes,
  ] = await Promise.all([
    getSettings(),
    getAllLessonProgress(),
    getAllVideoBindings(),
    getAllMistakes(),
    getAllWeakTheorems(),
    getAllExamPapers(),
    db.reviewLogs.orderBy('reviewedAt').toArray(),
    getAllDailyStats(),
    getAllNotes(),
  ]);

  return {
    version: 3,
    appName: 'KaoYanMath',
    exportedAt: new Date().toISOString(),
    settings,
    lessonProgress,
    videoBindings,
    mistakes,
    weakTheorems,
    examPapers,
    reviewLogs,
    dailyStats,
    notes,
  };
}

export function mergeLessonProgressRow(a: LessonProgress, b: LessonProgress): LessonProgress {
  const masteryStatus =
    MASTERY_RANK[b.masteryStatus] >= MASTERY_RANK[a.masteryStatus]
      ? b.masteryStatus
      : a.masteryStatus;

  const lastStudiedAt =
    a.lastStudiedAt === null
      ? b.lastStudiedAt
      : b.lastStudiedAt === null
        ? a.lastStudiedAt
        : Math.max(a.lastStudiedAt, b.lastStudiedAt);

  return {
    lessonId: a.lessonId,
    videoWatched: a.videoWatched || b.videoWatched,
    readingDone: a.readingDone || b.readingDone,
    examplesCompleted: Array.from(new Set([...a.examplesCompleted, ...b.examplesCompleted])),
    exercisesSolved: Array.from(new Set([...a.exercisesSolved, ...b.exercisesSolved])),
    exercisesAttempted: Array.from(new Set([...a.exercisesAttempted, ...b.exercisesAttempted])),
    pitfallsCleared: Array.from(new Set([...a.pitfallsCleared, ...b.pitfallsCleared])),
    masteryStatus,
    implicitCredit: Math.min(100, Math.max(a.implicitCredit, b.implicitCredit)),
    timeSpentMs: Math.max(a.timeSpentMs, b.timeSpentMs),
    lastStudiedAt,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

export function mergeMistakeRow(a: MistakeRecord, b: MistakeRecord): MistakeRecord {
  const winner = b.updatedAt >= a.updatedAt ? b : a;
  const fallback = winner === b ? a : b;
  const mergedConcepts = Array.from(
    new Set([...(a.relatedConceptIds ?? []), ...(b.relatedConceptIds ?? [])]),
  );

  return {
    ...winner,
    wrongCount: Math.max(a.wrongCount, b.wrongCount),
    note: winner.note.trim() ? winner.note : fallback.note,
    customSolution: winner.customSolution?.trim()
      ? winner.customSolution
      : fallback.customSolution,
    relatedConceptIds: mergedConcepts.length > 0 ? mergedConcepts : undefined,
    confidence: winner.confidence ?? fallback.confidence,
    illusionFlag: Boolean(winner.illusionFlag || fallback.illusionFlag),
    firstWrongAt: Math.min(a.firstWrongAt, b.firstWrongAt),
    lastWrongAt: Math.max(a.lastWrongAt, b.lastWrongAt),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

export function mergeWeakTheoremRow(
  a: WeakTheoremRecord,
  b: WeakTheoremRecord,
): WeakTheoremRecord {
  const winner = b.updatedAt >= a.updatedAt ? b : a;
  const fallback = winner === b ? a : b;
  return {
    ...winner,
    reasonNote: winner.reasonNote.trim() ? winner.reasonNote : fallback.reasonNote,
    createdAt: Math.min(a.createdAt, b.createdAt),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

export function mergeDailyStatsRow(a: DailyStats, b: DailyStats): DailyStats {
  return {
    date: a.date,
    lessonsTouchedCount: Math.max(a.lessonsTouchedCount, b.lessonsTouchedCount),
    lessonsMasteredCount: Math.max(a.lessonsMasteredCount, b.lessonsMasteredCount),
    exercisesAttemptedCount: Math.max(a.exercisesAttemptedCount, b.exercisesAttemptedCount),
    exercisesCorrectCount: Math.max(a.exercisesCorrectCount, b.exercisesCorrectCount),
    mistakesReviewedCount: Math.max(a.mistakesReviewedCount, b.mistakesReviewedCount),
    mistakesResolvedCount: Math.max(a.mistakesResolvedCount, b.mistakesResolvedCount),
    weakTheoremsReviewedCount: Math.max(
      a.weakTheoremsReviewedCount,
      b.weakTheoremsReviewedCount,
    ),
    pitfallsCompletedCount: Math.max(a.pitfallsCompletedCount, b.pitfallsCompletedCount),
    generatedSolvedCount: Math.max(a.generatedSolvedCount, b.generatedSolvedCount),
    studyDurationMs: Math.max(a.studyDurationMs, b.studyDurationMs),
    pomodoroCount: Math.max(a.pomodoroCount, b.pomodoroCount),
    streakActive: a.streakActive || b.streakActive,
    sureCorrectCount: Math.max(a.sureCorrectCount, b.sureCorrectCount),
    sureWrongCount: Math.max(a.sureWrongCount, b.sureWrongCount),
  };
}

export async function importBackup(
  payload: BackupPayload,
  mode: BackupImportMode = 'replace',
): Promise<void> {
  const validated = validateBackupPayload(payload);

  await db.transaction(
    'rw',
    [
      db.lessonProgress,
      db.videoBindings,
      db.mistakes,
      db.weakTheorems,
      db.examPapers,
      db.reviewLogs,
      db.dailyStats,
      db.settings,
      db.notes,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.lessonProgress.clear(),
          db.videoBindings.clear(),
          db.mistakes.clear(),
          db.weakTheorems.clear(),
          db.examPapers.clear(),
          db.reviewLogs.clear(),
          db.dailyStats.clear(),
          db.settings.clear(),
          db.notes.clear(),
        ]);

        await db.settings.put(sanitizeSettings(validated.settings));
        if (validated.lessonProgress.length > 0) {
          await db.lessonProgress.bulkPut(validated.lessonProgress);
        }
        if (validated.videoBindings.length > 0) {
          await db.videoBindings.bulkPut(validated.videoBindings);
        }
        if (validated.mistakes.length > 0) {
          await db.mistakes.bulkPut(validated.mistakes);
        }
        if (validated.weakTheorems.length > 0) {
          await db.weakTheorems.bulkPut(validated.weakTheorems);
        }
        if (validated.examPapers.length > 0) {
          await db.examPapers.bulkPut(validated.examPapers);
        }
        if (validated.reviewLogs.length > 0) {
          const cleanLogs = validated.reviewLogs.map(({ id: _ignored, ...rest }) => rest);
          await db.reviewLogs.bulkAdd(cleanLogs as ReviewLogEntry[]);
        }
        if (validated.dailyStats.length > 0) {
          await db.dailyStats.bulkPut(validated.dailyStats);
        }
        if (validated.notes.length > 0) {
          await db.notes.bulkPut(validated.notes);
        }
        return;
      }

      // Merge mode: combine existing local records with incoming payload deterministically
      const [
        existingSettings,
        existingLessons,
        existingVideos,
        existingMistakes,
        existingWeakTheorems,
        existingPapers,
        existingLogs,
        existingStats,
        existingNotes,
      ] = await Promise.all([
        db.settings.get('default'),
        db.lessonProgress.toArray(),
        db.videoBindings.toArray(),
        db.mistakes.toArray(),
        db.weakTheorems.toArray(),
        db.examPapers.toArray(),
        db.reviewLogs.toArray(),
        db.dailyStats.toArray(),
        db.notes.toArray(),
      ]);

      const mergedSettings = sanitizeSettings({
        ...existingSettings,
        ...validated.settings,
        onboardingDone: Boolean(existingSettings?.onboardingDone || validated.settings.onboardingDone),
        streakFreezes: Math.max(
          existingSettings?.streakFreezes ?? 0,
          validated.settings.streakFreezes,
        ),
        lastFreezeEarnedStreak: Math.max(
          existingSettings?.lastFreezeEarnedStreak ?? 0,
          validated.settings.lastFreezeEarnedStreak,
        ),
      });
      await db.settings.put(mergedSettings);

      const lessonMap = new Map<string, LessonProgress>();
      for (const item of existingLessons) lessonMap.set(item.lessonId, item);
      for (const item of validated.lessonProgress) {
        const prev = lessonMap.get(item.lessonId);
        lessonMap.set(item.lessonId, prev ? mergeLessonProgressRow(prev, item) : item);
      }
      if (lessonMap.size > 0) {
        await db.lessonProgress.bulkPut(Array.from(lessonMap.values()));
      }

      const videoMap = new Map<string, LessonVideoBinding>();
      for (const item of existingVideos) videoMap.set(item.lessonId, item);
      for (const item of validated.videoBindings) {
        const prev = videoMap.get(item.lessonId);
        if (!prev || item.updatedAt >= prev.updatedAt) {
          videoMap.set(item.lessonId, item);
        }
      }
      if (videoMap.size > 0) {
        await db.videoBindings.bulkPut(Array.from(videoMap.values()));
      }

      const mistakesMap = new Map<string, MistakeRecord>();
      for (const item of existingMistakes) mistakesMap.set(item.id, item);
      for (const item of validated.mistakes) {
        const prev = mistakesMap.get(item.id);
        mistakesMap.set(item.id, prev ? mergeMistakeRow(prev, item) : item);
      }
      if (mistakesMap.size > 0) {
        await db.mistakes.bulkPut(Array.from(mistakesMap.values()));
      }

      const weakMap = new Map<string, WeakTheoremRecord>();
      for (const item of existingWeakTheorems) weakMap.set(item.conceptId, item);
      for (const item of validated.weakTheorems) {
        const prev = weakMap.get(item.conceptId);
        weakMap.set(item.conceptId, prev ? mergeWeakTheoremRow(prev, item) : item);
      }
      if (weakMap.size > 0) {
        await db.weakTheorems.bulkPut(Array.from(weakMap.values()));
      }

      const paperMap = new Map<string, ExamPaperRecord>();
      for (const item of existingPapers) paperMap.set(item.paperId, item);
      for (const item of validated.examPapers) {
        const prev = paperMap.get(item.paperId);
        if (!prev || item.updatedAt >= prev.updatedAt) {
          paperMap.set(item.paperId, item);
        }
      }
      if (paperMap.size > 0) {
        await db.examPapers.bulkPut(Array.from(paperMap.values()));
      }

      const statsMap = new Map<string, DailyStats>();
      for (const item of existingStats) statsMap.set(item.date, item);
      for (const item of validated.dailyStats) {
        const prev = statsMap.get(item.date);
        statsMap.set(item.date, prev ? mergeDailyStatsRow(prev, item) : item);
      }
      if (statsMap.size > 0) {
        await db.dailyStats.bulkPut(Array.from(statsMap.values()));
      }

      const existingLogKeys = new Set<string>(
        existingLogs.map((l) => `${l.itemId}|${l.kind}|${l.reviewedAt}|${l.rating ?? ''}`),
      );
      const newLogs: ReviewLogEntry[] = [];
      for (const log of validated.reviewLogs) {
        const key = `${log.itemId}|${log.kind}|${log.reviewedAt}|${log.rating ?? ''}`;
        if (!existingLogKeys.has(key)) {
          existingLogKeys.add(key);
          const { id: _ignored, ...rest } = log;
          newLogs.push(rest as ReviewLogEntry);
        }
      }
      if (newLogs.length > 0) {
        await db.reviewLogs.bulkAdd(newLogs);
      }

      const notesMap = new Map<string, LessonNote>();
      for (const item of existingNotes) notesMap.set(item.itemId, item);
      for (const item of validated.notes) {
        const prev = notesMap.get(item.itemId);
        if (!prev || item.updatedAt >= prev.updatedAt) {
          notesMap.set(item.itemId, item);
        }
      }
      if (notesMap.size > 0) {
        await db.notes.bulkPut(Array.from(notesMap.values()));
      }
    },
  );
}

/* ============================================================================
 * Anki MathJax TSV Exporter (Mistakes / Weak Theorems / Math-I Exclusive)
 * ========================================================================== */

function sanitizeTsvCell(text: string): string {
  return text.replace(/\t/g, '  ').replace(/\r?\n/g, '<br>');
}

function wrapAnkiDisplayMath(latex: string): string {
  const cleaned = latex.trim();
  if (!cleaned) return '';
  return `\\[${cleaned}\\]`;
}

function convertInlineMathForAnki(text: string): string {
  const withDisplay = text.replace(
    /\$\$([\s\S]+?)\$\$/g,
    (_m, expr: string) => `\\[${expr.trim()}\\]`,
  );
  return withDisplay.replace(/\$([^$\n]+?)\$/g, (_m, expr: string) => `\\(${expr.trim()}\\)`);
}

function formatFormulaRow(
  formula: HandbookFormula,
  extraNote?: string,
  extraTags: string[] = [],
): string {
  const subjectMeta = MATH_SUBJECT_META[formula.subject];
  const exclusiveBadge = formula.math1Exclusive ? ' [数一专属]' : '';
  const front = [
    `<b>${formula.title}</b> (${subjectMeta.shortName} · ${formula.chapterTitle} · ${formula.examFreq}级${exclusiveBadge})`,
    `<i>${formula.lessonTitle}</i>`,
  ].join('<br>');

  const conditionsHtml =
    formula.conditions.length > 0
      ? `<b>适用前提：</b>${formula.conditions.map(convertInlineMathForAnki).join('；')}`
      : '';

  const secondaryHtml =
    formula.secondaryConclusions && formula.secondaryConclusions.length > 0
      ? `<b>二级结论：</b><br>${formula.secondaryConclusions
          .map((sc) => `• ${convertInlineMathForAnki(sc.label)}：${wrapAnkiDisplayMath(sc.latex)}`)
          .join('<br>')}`
      : '';

  const backParts = [
    wrapAnkiDisplayMath(formula.latex),
    conditionsHtml,
    `<b>直觉理解：</b>${convertInlineMathForAnki(formula.intuition)}`,
    formula.mnemonic ? `<b>记忆口诀：</b>${convertInlineMathForAnki(formula.mnemonic)}` : '',
    secondaryHtml,
  ].filter(Boolean);

  const derivationHtml =
    formula.derivationSteps.length > 0
      ? `<b>推导步骤：</b><br>${formula.derivationSteps
          .map((s, idx) => `${idx + 1}. ${convertInlineMathForAnki(s)}`)
          .join('<br>')}`
      : '';

  const extraParts = [
    derivationHtml,
    extraNote ? `<b>个人备注：</b>${convertInlineMathForAnki(extraNote)}` : '',
  ].filter(Boolean);

  const tags = [
    'KaoYanMath1',
    formula.subject,
    `tier-${formula.examFreq}`,
    formula.math1Exclusive ? 'math1-exclusive' : '',
    ...extraTags,
  ].filter(Boolean);

  return [
    sanitizeTsvCell(front),
    sanitizeTsvCell(backParts.join('<br>')),
    sanitizeTsvCell(extraParts.join('<br>')),
    sanitizeTsvCell(tags.join(' ')),
  ].join('\t');
}

/**
 * Exports v3.0 study items into Anki-compatible 4-column TSV preserving MathJax LaTeX.
 */
export function exportAnkiTsv(
  formulas: HandbookFormula[],
  mistakes: MistakeRecord[],
  weakTheorems: WeakTheoremRecord[],
  scope: AnkiExportScope,
  notesMap?: Record<string, string>,
): string {
  const header = ['#separator:tab', '#html:true', '#columns:Front\tBack\tExtra\tTags'];
  const rows: string[] = [];

  if (scope === 'mistakes') {
    const activeMistakes = mistakes.filter((m) => !m.resolved);
    for (const m of activeMistakes) {
      const subjectMeta = MATH_SUBJECT_META[m.subject];
      const causeMeta = ERROR_CAUSE_META[m.errorCause];
      const front = [
        `<b>[错题重做] ${subjectMeta.shortName} · ${m.chapterTitle}</b>`,
        convertInlineMathForAnki(m.stemSummary),
      ].join('<br>');

      const backParts = [
        `<b>错因归类：</b>${causeMeta.label}`,
        `<b>建议动作：</b>${causeMeta.remediationHint}`,
        m.customSolution ? `<b>解答要点：</b>${convertInlineMathForAnki(m.customSolution)}` : '',
      ].filter(Boolean);

      const extraParts = [
        m.note ? `<b>反思笔记：</b>${convertInlineMathForAnki(m.note)}` : '',
        notesMap?.[m.id] ? `<b>附加笔记：</b>${convertInlineMathForAnki(notesMap[m.id])}` : '',
        m.lessonId ? `关联课时：${m.lessonId}` : '',
      ].filter(Boolean);

      const tags = [
        'KaoYanMath1',
        'mistake',
        m.subject,
        `cause-${m.errorCause}`,
        m.illusionFlag ? 'high-confidence-miss' : '',
      ].filter(Boolean);

      rows.push(
        [
          sanitizeTsvCell(front),
          sanitizeTsvCell(backParts.join('<br>')),
          sanitizeTsvCell(extraParts.join('<br>')),
          sanitizeTsvCell(tags.join(' ')),
        ].join('\t'),
      );
    }
  } else if (scope === 'weak-theorems') {
    const formulaById = new Map<string, HandbookFormula>(formulas.map((f) => [f.id, f]));
    const activeWeak = weakTheorems.filter((wt) => !wt.mastered);

    for (const wt of activeWeak) {
      const matched = formulaById.get(wt.conceptId);
      const personalNote = [wt.reasonNote, notesMap?.[wt.conceptId]].filter(Boolean).join('；');
      if (matched) {
        rows.push(formatFormulaRow(matched, personalNote, ['weak-theorem']));
      } else {
        const subjectMeta = MATH_SUBJECT_META[wt.subject];
        rows.push(
          [
            sanitizeTsvCell(`<b>[薄弱定理] ${wt.title}</b> (${subjectMeta.shortName})`),
            sanitizeTsvCell(convertInlineMathForAnki(wt.reasonNote || '回精讲教室复盘完整推导与条件')),
            sanitizeTsvCell(`关联课时：${wt.lessonId}`),
            sanitizeTsvCell(`KaoYanMath1 weak-theorem ${wt.subject}`),
          ].join('\t'),
        );
      }
    }
  } else {
    const exclusive = formulas.filter((f) => f.math1Exclusive);
    for (const formula of exclusive) {
      rows.push(formatFormulaRow(formula, notesMap?.[formula.id]));
    }
  }

  return [...header, ...rows].join('\n');
}

export async function clearAllUserData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.lessonProgress,
      db.videoBindings,
      db.mistakes,
      db.weakTheorems,
      db.examPapers,
      db.reviewLogs,
      db.dailyStats,
      db.settings,
      db.notes,
    ],
    async () => {
      await Promise.all([
        db.lessonProgress.clear(),
        db.videoBindings.clear(),
        db.mistakes.clear(),
        db.weakTheorems.clear(),
        db.examPapers.clear(),
        db.reviewLogs.clear(),
        db.dailyStats.clear(),
        db.settings.clear(),
        db.notes.clear(),
      ]);
      await db.settings.put({ ...DEFAULT_USER_SETTINGS });
    },
  );
}

export const dbService: IMathDatabaseService = {
  getAllLessonProgress,
  getLessonProgress,
  saveLessonProgress,
  bulkSaveLessonProgress,
  getAllVideoBindings,
  saveVideoBinding,
  deleteVideoBinding,
  getAllMistakes,
  getMistake,
  saveMistake,
  deleteMistake,
  getAllWeakTheorems,
  getWeakTheorem,
  saveWeakTheorem,
  deleteWeakTheorem,
  getAllExamPapers,
  saveExamPaper,
  deleteExamPaper,
  addReviewLog,
  getRecentReviewLogs,
  getAllDailyStats,
  getDailyStats,
  upsertDailyStats,
  getSettings,
  saveSettings,
  getAllNotes,
  saveNote,
  deleteNote,
  exportBackup,
  importBackup,
  exportAnkiTsv,
  clearAllUserData,
};
