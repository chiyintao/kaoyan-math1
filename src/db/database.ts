import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_USER_SETTINGS,
  MATH_SUBJECT_META,
  type AnkiExportScope,
  type AppTheme,
  type BackupImportMode,
  type BackupPayload,
  type BookmarkEntry,
  type BookmarkItemType,
  type DailyStats,
  type DeckId,
  type FormulaCard,
  type FormulaProgress,
  type IMathDatabaseService,
  type ItemNote,
  type MistakeRecord,
  type ReviewLogEntry,
  type UserSettings,
} from '@/types';

const VALID_THEMES = new Set<AppTheme>(['paper', 'midnight', 'forest']);
const VALID_DECKS = new Set<DeckId>([
  'all',
  'calculus',
  'linear',
  'probability',
  'math1-exclusive',
  'tier-s',
  'starred',
  'leech',
  'due',
]);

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

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/**
 * Safely merges partial/legacy settings with `DEFAULT_USER_SETTINGS` and clamps bounds.
 */
export function sanitizeSettings(raw?: Partial<UserSettings> | null): UserSettings {
  const input = raw && typeof raw === 'object' ? raw : {};
  const theme: AppTheme =
    typeof input.theme === 'string' && VALID_THEMES.has(input.theme as AppTheme)
      ? (input.theme as AppTheme)
      : DEFAULT_USER_SETTINGS.theme;

  const activeDeck: DeckId =
    typeof input.activeDeck === 'string' && VALID_DECKS.has(input.activeDeck as DeckId)
      ? (input.activeDeck as DeckId)
      : DEFAULT_USER_SETTINGS.activeDeck;

  const examDate =
    typeof input.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.examDate)
      ? input.examDate
      : DEFAULT_USER_SETTINGS.examDate;

  const lastFreezeUsedDate =
    typeof input.lastFreezeUsedDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.lastFreezeUsedDate)
      ? input.lastFreezeUsedDate
      : null;

  return {
    id: 'default',
    theme,
    targetSchool:
      typeof input.targetSchool === 'string' && input.targetSchool.trim()
        ? input.targetSchool.trim()
        : DEFAULT_USER_SETTINGS.targetSchool,
    targetMajor:
      typeof input.targetMajor === 'string'
        ? input.targetMajor.trim()
        : DEFAULT_USER_SETTINGS.targetMajor,
    targetScore: Math.round(
      clampNumber(input.targetScore, DEFAULT_USER_SETTINGS.targetScore, 60, 150),
    ),
    examDate,
    dailyNewLimit: Math.round(
      clampNumber(input.dailyNewLimit, DEFAULT_USER_SETTINGS.dailyNewLimit, 1, 100),
    ),
    dailyReviewLimit: Math.round(
      clampNumber(input.dailyReviewLimit, DEFAULT_USER_SETTINGS.dailyReviewLimit, 10, 500),
    ),
    requestRetention: Number(
      clampNumber(input.requestRetention, DEFAULT_USER_SETTINGS.requestRetention, 0.8, 0.97).toFixed(
        2,
      ),
    ),
    cardDensity: input.cardDensity === 'deep' ? 'deep' : 'zen',
    microLoopEnabled:
      typeof input.microLoopEnabled === 'boolean'
        ? input.microLoopEnabled
        : DEFAULT_USER_SETTINGS.microLoopEnabled,
    microCapsuleSize: Math.round(
      clampNumber(input.microCapsuleSize, DEFAULT_USER_SETTINGS.microCapsuleSize, 3, 20),
    ),
    microGoalItems: Math.round(
      clampNumber(input.microGoalItems, DEFAULT_USER_SETTINGS.microGoalItems, 1, 50),
    ),
    celebrationEffects:
      typeof input.celebrationEffects === 'boolean'
        ? input.celebrationEffects
        : DEFAULT_USER_SETTINGS.celebrationEffects,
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
    activeDeck,
    soundEffects:
      typeof input.soundEffects === 'boolean'
        ? input.soundEffects
        : DEFAULT_USER_SETTINGS.soundEffects,
    leechThreshold: Math.round(
      clampNumber(input.leechThreshold, DEFAULT_USER_SETTINGS.leechThreshold, 2, 20),
    ),
    pomodoroMinutes: Math.round(
      clampNumber(input.pomodoroMinutes, DEFAULT_USER_SETTINGS.pomodoroMinutes, 5, 90),
    ),
    breakMinutes: Math.round(
      clampNumber(input.breakMinutes, DEFAULT_USER_SETTINGS.breakMinutes, 1, 30),
    ),
  };
}

/**
 * Strictly validates an imported or synced BackupPayload (`version: 1, appName: 'KaoYanMath'`).
 */
export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件格式无效：内容不是合法的 JSON 对象');
  }

  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    throw new Error(`不支持的备份版本号：${String(obj.version)}（当前仅支持 version = 1）`);
  }
  if (obj.appName !== 'KaoYanMath') {
    throw new Error(`备份来源不匹配：期望 KaoYanMath，实际为 ${String(obj.appName)}`);
  }
  if (!Array.isArray(obj.formulaProgress)) {
    throw new Error('备份文件缺少 formulaProgress 数组');
  }
  if (!Array.isArray(obj.mistakes)) {
    throw new Error('备份文件缺少 mistakes 数组');
  }
  if (!Array.isArray(obj.reviewLogs)) {
    throw new Error('备份文件缺少 reviewLogs 数组');
  }
  if (!Array.isArray(obj.dailyStats)) {
    throw new Error('备份文件缺少 dailyStats 数组');
  }

  const formulaProgress: FormulaProgress[] = obj.formulaProgress.filter(
    (item): item is FormulaProgress =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as FormulaProgress).formulaId === 'string' &&
          typeof (item as FormulaProgress).due === 'number',
      ),
  );

  const mistakes: MistakeRecord[] = obj.mistakes.filter(
    (item): item is MistakeRecord =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as MistakeRecord).itemId === 'string' &&
          typeof (item as MistakeRecord).itemType === 'string',
      ),
  );

  const reviewLogs: ReviewLogEntry[] = obj.reviewLogs.filter(
    (item): item is ReviewLogEntry =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as ReviewLogEntry).itemId === 'string' &&
          typeof (item as ReviewLogEntry).reviewedAt === 'number',
      ),
  );

  const dailyStats: DailyStats[] = obj.dailyStats.filter(
    (item): item is DailyStats =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as DailyStats).date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test((item as DailyStats).date),
      ),
  );

  const customNotes: ItemNote[] = Array.isArray(obj.customNotes)
    ? obj.customNotes.filter(
        (item): item is ItemNote =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as ItemNote).itemId === 'string' &&
              typeof (item as ItemNote).content === 'string',
          ),
      )
    : [];

  const bookmarks: BookmarkEntry[] = Array.isArray(obj.bookmarks)
    ? obj.bookmarks.filter(
        (item): item is BookmarkEntry =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as BookmarkEntry).itemId === 'string' &&
              typeof (item as BookmarkEntry).itemType === 'string',
          ),
      )
    : [];

  return {
    version: 1,
    appName: 'KaoYanMath',
    exportedAt:
      typeof obj.exportedAt === 'string' && obj.exportedAt.length > 0
        ? obj.exportedAt
        : new Date().toISOString(),
    settings: sanitizeSettings(obj.settings as Partial<UserSettings> | undefined),
    formulaProgress,
    mistakes,
    reviewLogs,
    dailyStats,
    customNotes,
    bookmarks,
  };
}

export class KaoYanMathDB extends Dexie {
  formulaProgress!: Table<FormulaProgress, string>;
  mistakes!: Table<MistakeRecord, string>;
  reviewLogs!: Table<ReviewLogEntry, number>;
  dailyStats!: Table<DailyStats, string>;
  settings!: Table<UserSettings, string>;
  customNotes!: Table<ItemNote, string>;
  bookmarks!: Table<BookmarkEntry, string>;

  constructor() {
    super('KaoYanMathDB');
    this.version(1).stores({
      formulaProgress: 'formulaId, due, status, starred, mastered, leech, lastReviewedAt',
      mistakes: 'itemId, itemType, subject, resolved, lastWrongAt',
      reviewLogs: '++id, itemId, reviewedAt, mode',
      dailyStats: 'date',
      settings: 'id',
      customNotes: 'itemId, updatedAt',
      bookmarks: 'itemId, itemType, createdAt',
    });
  }
}

export const db = new KaoYanMathDB();

export async function getAllProgress(): Promise<FormulaProgress[]> {
  return db.formulaProgress.toArray();
}

export async function getProgress(formulaId: string): Promise<FormulaProgress | undefined> {
  return db.formulaProgress.get(formulaId);
}

export async function saveProgress(progress: FormulaProgress): Promise<void> {
  await db.formulaProgress.put(progress);
}

export async function bulkSaveProgress(items: FormulaProgress[]): Promise<void> {
  if (items.length === 0) return;
  await db.formulaProgress.bulkPut(items);
}

export async function deleteProgress(formulaId: string): Promise<void> {
  await db.formulaProgress.delete(formulaId);
}

export async function getAllMistakes(): Promise<MistakeRecord[]> {
  return db.mistakes.toArray();
}

export async function getMistake(itemId: string): Promise<MistakeRecord | undefined> {
  return db.mistakes.get(itemId);
}

export async function saveMistake(record: MistakeRecord): Promise<void> {
  await db.mistakes.put(record);
}

export async function deleteMistake(itemId: string): Promise<void> {
  await db.mistakes.delete(itemId);
}

export async function addReviewLog(entry: ReviewLogEntry): Promise<number> {
  const { id: _ignored, ...rest } = entry;
  return db.reviewLogs.add(rest as ReviewLogEntry);
}

export async function deleteReviewLog(id: number): Promise<void> {
  await db.reviewLogs.delete(id);
}

export async function getRecentReviewLogs(limit = 100): Promise<ReviewLogEntry[]> {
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

export async function getAllNotes(): Promise<ItemNote[]> {
  return db.customNotes.toArray();
}

export async function saveNote(itemId: string, content: string): Promise<void> {
  const trimmed = content.trim();
  if (!trimmed) {
    await db.customNotes.delete(itemId);
    return;
  }
  await db.customNotes.put({
    itemId,
    content: trimmed,
    updatedAt: Date.now(),
  });
}

export async function deleteNote(itemId: string): Promise<void> {
  await db.customNotes.delete(itemId);
}

export async function getAllBookmarks(): Promise<BookmarkEntry[]> {
  return db.bookmarks.toArray();
}

export async function toggleBookmark(
  itemId: string,
  itemType: BookmarkItemType,
): Promise<boolean> {
  const existing = await db.bookmarks.get(itemId);
  if (existing) {
    await db.bookmarks.delete(itemId);
    return false;
  }
  await db.bookmarks.put({
    itemId,
    itemType,
    createdAt: Date.now(),
  });
  return true;
}

export async function exportBackup(): Promise<BackupPayload> {
  const [settings, formulaProgress, mistakes, reviewLogs, dailyStats, customNotes, bookmarks] =
    await Promise.all([
      getSettings(),
      getAllProgress(),
      getAllMistakes(),
      db.reviewLogs.orderBy('reviewedAt').toArray(),
      getAllDailyStats(),
      getAllNotes(),
      getAllBookmarks(),
    ]);

  return {
    version: 1,
    appName: 'KaoYanMath',
    exportedAt: new Date().toISOString(),
    settings,
    formulaProgress,
    mistakes,
    reviewLogs,
    dailyStats,
    customNotes,
    bookmarks,
  };
}

function mergeDailyStatsRow(a: DailyStats, b: DailyStats): DailyStats {
  return {
    date: a.date,
    newFormulasCount: Math.max(a.newFormulasCount, b.newFormulasCount),
    reviewedFormulasCount: Math.max(a.reviewedFormulasCount, b.reviewedFormulasCount),
    drillsCompletedCount: Math.max(a.drillsCompletedCount, b.drillsCompletedCount),
    drillsCorrectCount: Math.max(a.drillsCorrectCount, b.drillsCorrectCount),
    pitfallsCompletedCount: Math.max(a.pitfallsCompletedCount, b.pitfallsCompletedCount),
    pitfallsCorrectCount: Math.max(a.pitfallsCorrectCount, b.pitfallsCorrectCount),
    methodsStudiedCount: Math.max(a.methodsStudiedCount, b.methodsStudiedCount),
    correctCount: Math.max(a.correctCount, b.correctCount),
    wrongCount: Math.max(a.wrongCount, b.wrongCount),
    studyDurationMs: Math.max(a.studyDurationMs, b.studyDurationMs),
    pomodoroCount: Math.max(a.pomodoroCount, b.pomodoroCount),
    streakActive: a.streakActive || b.streakActive,
    sureCorrectCount: Math.max(a.sureCorrectCount ?? 0, b.sureCorrectCount ?? 0),
    sureWrongCount: Math.max(a.sureWrongCount ?? 0, b.sureWrongCount ?? 0),
    generatedSolvedCount: Math.max(a.generatedSolvedCount ?? 0, b.generatedSolvedCount ?? 0),
  };
}

function mergeFormulaProgressRow(
  a: FormulaProgress,
  b: FormulaProgress,
  leechThreshold: number,
): FormulaProgress {
  const winner =
    b.updatedAt > a.updatedAt
      ? b
      : a.updatedAt > b.updatedAt
        ? a
        : b.reps > a.reps
          ? b
          : a;
  const lapses = Math.max(a.lapses, b.lapses);
  return {
    ...winner,
    starred: a.starred || b.starred,
    wrongCount: Math.max(a.wrongCount, b.wrongCount),
    correctCount: Math.max(a.correctCount, b.correctCount),
    lapses,
    leech: winner.leech || lapses >= leechThreshold,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

function mergeMistakeRow(a: MistakeRecord, b: MistakeRecord): MistakeRecord {
  const winner = b.updatedAt >= a.updatedAt ? b : a;
  const fallback = winner === b ? a : b;
  return {
    ...winner,
    wrongCount: Math.max(a.wrongCount, b.wrongCount),
    note: winner.note.trim() ? winner.note : fallback.note,
    confidence: winner.confidence ?? fallback.confidence,
    illusionFlag: Boolean(winner.illusionFlag || fallback.illusionFlag),
    firstWrongAt: Math.min(a.firstWrongAt, b.firstWrongAt),
    lastWrongAt: Math.max(a.lastWrongAt, b.lastWrongAt),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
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
      db.formulaProgress,
      db.mistakes,
      db.reviewLogs,
      db.dailyStats,
      db.settings,
      db.customNotes,
      db.bookmarks,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.formulaProgress.clear(),
          db.mistakes.clear(),
          db.reviewLogs.clear(),
          db.dailyStats.clear(),
          db.settings.clear(),
          db.customNotes.clear(),
          db.bookmarks.clear(),
        ]);

        await db.settings.put(sanitizeSettings(validated.settings));
        if (validated.formulaProgress.length > 0) {
          await db.formulaProgress.bulkPut(validated.formulaProgress);
        }
        if (validated.mistakes.length > 0) {
          await db.mistakes.bulkPut(validated.mistakes);
        }
        if (validated.reviewLogs.length > 0) {
          const cleanLogs = validated.reviewLogs.map(({ id: _ignored, ...rest }) => rest);
          await db.reviewLogs.bulkAdd(cleanLogs as ReviewLogEntry[]);
        }
        if (validated.dailyStats.length > 0) {
          await db.dailyStats.bulkPut(validated.dailyStats);
        }
        if (validated.customNotes && validated.customNotes.length > 0) {
          await db.customNotes.bulkPut(validated.customNotes);
        }
        if (validated.bookmarks && validated.bookmarks.length > 0) {
          await db.bookmarks.bulkPut(validated.bookmarks);
        }
        return;
      }

      // Merge mode: combine existing local records with incoming payload deterministically
      const [
        existingSettings,
        existingProgress,
        existingMistakes,
        existingLogs,
        existingStats,
        existingNotes,
        existingBookmarks,
      ] = await Promise.all([
        db.settings.get('default'),
        db.formulaProgress.toArray(),
        db.mistakes.toArray(),
        db.reviewLogs.toArray(),
        db.dailyStats.toArray(),
        db.customNotes.toArray(),
        db.bookmarks.toArray(),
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

      const progressMap = new Map<string, FormulaProgress>();
      for (const item of existingProgress) progressMap.set(item.formulaId, item);
      for (const item of validated.formulaProgress) {
        const prev = progressMap.get(item.formulaId);
        progressMap.set(
          item.formulaId,
          prev ? mergeFormulaProgressRow(prev, item, mergedSettings.leechThreshold) : item,
        );
      }
      if (progressMap.size > 0) {
        await db.formulaProgress.bulkPut(Array.from(progressMap.values()));
      }

      const mistakesMap = new Map<string, MistakeRecord>();
      for (const item of existingMistakes) mistakesMap.set(item.itemId, item);
      for (const item of validated.mistakes) {
        const prev = mistakesMap.get(item.itemId);
        mistakesMap.set(item.itemId, prev ? mergeMistakeRow(prev, item) : item);
      }
      if (mistakesMap.size > 0) {
        await db.mistakes.bulkPut(Array.from(mistakesMap.values()));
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
        existingLogs.map((l) => `${l.itemId}|${l.reviewedAt}|${l.rating}|${l.mode}`),
      );
      const newLogs: ReviewLogEntry[] = [];
      for (const log of validated.reviewLogs) {
        const key = `${log.itemId}|${log.reviewedAt}|${log.rating}|${log.mode}`;
        if (!existingLogKeys.has(key)) {
          existingLogKeys.add(key);
          const { id: _ignored, ...rest } = log;
          newLogs.push(rest as ReviewLogEntry);
        }
      }
      if (newLogs.length > 0) {
        await db.reviewLogs.bulkAdd(newLogs);
      }

      const notesMap = new Map<string, ItemNote>();
      for (const item of existingNotes) notesMap.set(item.itemId, item);
      for (const item of validated.customNotes ?? []) {
        const prev = notesMap.get(item.itemId);
        if (!prev || item.updatedAt >= prev.updatedAt) {
          notesMap.set(item.itemId, item);
        }
      }
      if (notesMap.size > 0) {
        await db.customNotes.bulkPut(Array.from(notesMap.values()));
      }

      const bookmarksMap = new Map<string, BookmarkEntry>();
      for (const item of existingBookmarks) bookmarksMap.set(item.itemId, item);
      for (const item of validated.bookmarks ?? []) {
        if (!bookmarksMap.has(item.itemId)) {
          bookmarksMap.set(item.itemId, item);
        }
      }
      if (bookmarksMap.size > 0) {
        await db.bookmarks.bulkPut(Array.from(bookmarksMap.values()));
      }
    },
  );
}

function sanitizeTsvCell(text: string): string {
  return text.replace(/\t/g, '  ').replace(/\r?\n/g, '<br>');
}

function wrapAnkiDisplayMath(latex: string): string {
  const cleaned = latex.trim();
  if (!cleaned) return '';
  return `\\[${cleaned}\\]`;
}

function convertInlineMathForAnki(text: string): string {
  // Convert $$...$$ to \[...\] and $...$ to \(...\) so Anki MathJax renders cleanly
  const withDisplay = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => `\\[${expr.trim()}\\]`);
  return withDisplay.replace(/\$([^$\n]+?)\$/g, (_m, expr: string) => `\\(${expr.trim()}\\)`);
}

/**
 * Exports filtered formulas into Anki-compatible 4-column TSV preserving LaTeX in MathJax notation.
 * Columns: Front \t Back \t NotesAndExample \t Tags
 */
export function exportAnkiTsv(
  formulas: FormulaCard[],
  progressMap: Record<string, FormulaProgress>,
  scope: AnkiExportScope,
  mistakesMap?: Record<string, MistakeRecord>,
  notesMap?: Record<string, string>,
): string {
  const selected = formulas.filter((card) => {
    const prog = progressMap[card.id];
    switch (scope) {
      case 'starred':
        return Boolean(prog?.starred);
      case 'leech':
        return Boolean(prog?.leech);
      case 'math1-exclusive':
        return Boolean(card.math1Exclusive);
      case 'studied':
        return Boolean(prog && (prog.reps > 0 || prog.mastered || prog.state !== 0));
      case 'mistakes': {
        const inMistakes = Boolean(mistakesMap?.[card.id] && !mistakesMap[card.id].resolved);
        return inMistakes || Boolean(prog && prog.wrongCount > 0);
      }
    }
  });

  const header = [
    '#separator:tab',
    '#html:true',
    '#columns:Front\tBack\tExtra\tTags',
  ];

  const rows = selected.map((card) => {
    const subjectMeta = MATH_SUBJECT_META[card.subject];
    const exclusiveBadge = card.math1Exclusive ? ' [数一专属]' : '';
    const front = [
      `<b>${card.title}</b> (${subjectMeta.shortName} · ${card.chapter} · ${card.examFreq}级${exclusiveBadge})`,
      wrapAnkiDisplayMath(card.promptLatex),
    ].join('<br>');

    const conditionsHtml =
      card.conditions.length > 0
        ? `<b>适用前提：</b>${card.conditions.map(convertInlineMathForAnki).join('；')}`
        : '';

    const secondaryHtml =
      card.secondaryConclusions && card.secondaryConclusions.length > 0
        ? `<b>二级结论：</b><br>${card.secondaryConclusions
            .map((sc) => `• ${convertInlineMathForAnki(sc.label)}：${wrapAnkiDisplayMath(sc.latex)}`)
            .join('<br>')}`
        : '';

    const backParts = [
      wrapAnkiDisplayMath(card.answerLatex),
      conditionsHtml,
      `<b>直觉理解：</b>${convertInlineMathForAnki(card.intuition)}`,
      card.mnemonic ? `<b>记忆口诀：</b>${convertInlineMathForAnki(card.mnemonic)}` : '',
      secondaryHtml,
    ].filter(Boolean);

    const personalNote = notesMap?.[card.id];
    const extraParts = [
      `<b>经典例题：</b>${wrapAnkiDisplayMath(card.example.problemLatex)}`,
      `<b>解答：</b>${wrapAnkiDisplayMath(card.example.solutionLatex)}`,
      `<b>得分要点：</b>${convertInlineMathForAnki(card.example.takeaway)}`,
      personalNote ? `<b>个人笔记：</b>${convertInlineMathForAnki(personalNote)}` : '',
    ].filter(Boolean);

    const tagList = [
      'KaoYanMath1',
      card.subject,
      `tier-${card.examFreq}`,
      card.math1Exclusive ? 'math1-exclusive' : '',
      ...card.tags.map((t) => t.replace(/\s+/g, '_')),
    ].filter(Boolean);

    return [
      sanitizeTsvCell(front),
      sanitizeTsvCell(backParts.join('<br>')),
      sanitizeTsvCell(extraParts.join('<br>')),
      sanitizeTsvCell(tagList.join(' ')),
    ].join('\t');
  });

  return [...header, ...rows].join('\n');
}

export async function clearAllUserData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.formulaProgress,
      db.mistakes,
      db.reviewLogs,
      db.dailyStats,
      db.settings,
      db.customNotes,
      db.bookmarks,
    ],
    async () => {
      await Promise.all([
        db.formulaProgress.clear(),
        db.mistakes.clear(),
        db.reviewLogs.clear(),
        db.dailyStats.clear(),
        db.settings.clear(),
        db.customNotes.clear(),
        db.bookmarks.clear(),
      ]);
      await db.settings.put({ ...DEFAULT_USER_SETTINGS });
    },
  );
}

export const dbService: IMathDatabaseService = {
  getAllProgress,
  getProgress,
  saveProgress,
  bulkSaveProgress,
  deleteProgress,
  getAllMistakes,
  getMistake,
  saveMistake,
  deleteMistake,
  addReviewLog,
  deleteReviewLog,
  getRecentReviewLogs,
  getAllDailyStats,
  getDailyStats,
  upsertDailyStats,
  getSettings,
  saveSettings,
  getAllNotes,
  saveNote,
  deleteNote,
  getAllBookmarks,
  toggleBookmark,
  exportBackup,
  importBackup,
  exportAnkiTsv,
  clearAllUserData,
};
