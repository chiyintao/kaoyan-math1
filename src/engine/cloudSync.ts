import { sanitizeSettings, validateBackupPayload } from '@/db/database';
import type {
  BackupPayload,
  BookmarkEntry,
  DailyStats,
  FormulaProgress,
  ItemNote,
  MistakeRecord,
  ReviewLogEntry,
  UserSettings,
} from '@/types';

export type SyncProvider = 'none' | 'github-gist' | 'lan';

export interface SyncConfig {
  provider: SyncProvider;
  githubToken: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt: number | null;
  deviceName: string;
}

export interface SyncResult {
  provider: SyncProvider;
  syncedAt: number;
  gistId?: string;
  progressCount: number;
  mistakesCount: number;
  dailyStatsCount: number;
  reviewLogCount: number;
  notesCount: number;
  bookmarksCount: number;
  createdRemote?: boolean;
}

export interface LanSyncStatus {
  available: boolean;
  hasSnapshot: boolean;
  updatedAt: string | null;
}

const SYNC_CONFIG_STORAGE_KEY = 'kaoyanmath_sync_config';
const GIST_FILENAME = 'kaoyanmath-sync.json';
const PAIRING_PREFIX = 'KYLX1:';
const LEGACY_PAIRING_PREFIXES = ['KYLX1:', 'KYM1:'] as const;
const MAX_MERGED_REVIEW_LOGS = 12_000;

function detectDefaultDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Math-Device';
  const ua = navigator.userAgent || '';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows-PC';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  return 'Browser';
}

export function getDefaultSyncConfig(): SyncConfig {
  return {
    provider: 'none',
    githubToken: '',
    gistId: '',
    autoSync: false,
    lastSyncedAt: null,
    deviceName: detectDefaultDeviceName(),
  };
}

export function loadSyncConfig(): SyncConfig {
  const defaults = getDefaultSyncConfig();
  if (typeof localStorage === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    const provider: SyncProvider =
      parsed.provider === 'github-gist' || parsed.provider === 'lan' || parsed.provider === 'none'
        ? parsed.provider
        : defaults.provider;
    return {
      provider,
      githubToken: typeof parsed.githubToken === 'string' ? parsed.githubToken.trim() : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId.trim() : '',
      autoSync: Boolean(parsed.autoSync),
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'number' && Number.isFinite(parsed.lastSyncedAt)
          ? parsed.lastSyncedAt
          : null,
      deviceName:
        typeof parsed.deviceName === 'string' && parsed.deviceName.trim()
          ? parsed.deviceName.trim()
          : defaults.deviceName,
    };
  } catch {
    return defaults;
  }
}

export function saveSyncConfig(patch: Partial<SyncConfig>): SyncConfig {
  const current = loadSyncConfig();
  const next: SyncConfig = {
    ...current,
    ...patch,
    githubToken:
      typeof patch.githubToken === 'string' ? patch.githubToken.trim() : current.githubToken,
    gistId: typeof patch.gistId === 'string' ? patch.gistId.trim() : current.gistId,
    deviceName:
      typeof patch.deviceName === 'string' && patch.deviceName.trim()
        ? patch.deviceName.trim()
        : current.deviceName,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / privacy mode storage restrictions
    }
  }
  return next;
}

export function clearSyncConfig(): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(SYNC_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes GitHub token + Gist ID into a compact QR/clipboard pairing code (`KYLX1:...`).
 */
export function encodePairingCode(token: string, gistId: string): string {
  const cleanToken = token.trim();
  const cleanGistId = gistId.trim();
  if (!cleanToken || !cleanGistId) {
    throw new Error('生成配对码需要同时提供 GitHub Token 与 Gist ID');
  }
  const json = JSON.stringify({ t: cleanToken, g: cleanGistId });
  return `${PAIRING_PREFIX}${utf8ToBase64(json)}`;
}

/**
 * Decodes a `KYLX1:` (or legacy `KYM1:`) pairing code back into `{ token, gistId }`.
 */
export function decodePairingCode(code: string): { token: string; gistId: string } {
  const trimmed = code.trim();
  const matchedPrefix = LEGACY_PAIRING_PREFIXES.find((p) => trimmed.startsWith(p));
  if (!matchedPrefix) {
    throw new Error('配对码格式无效（应以 KYLX1: 开头）');
  }
  const encoded = trimmed.slice(matchedPrefix.length).trim();
  if (!encoded) {
    throw new Error('配对码内容为空');
  }
  let parsed: { t?: unknown; g?: unknown };
  try {
    parsed = JSON.parse(base64ToUtf8(encoded)) as { t?: unknown; g?: unknown };
  } catch {
    throw new Error('配对码解码失败，请确认完整复制无截断');
  }
  if (
    typeof parsed.t !== 'string' ||
    !parsed.t.trim() ||
    typeof parsed.g !== 'string' ||
    !parsed.g.trim()
  ) {
    throw new Error('配对码缺少有效的 Token 或 Gist ID');
  }
  return {
    token: parsed.t.trim(),
    gistId: parsed.g.trim(),
  };
}

function parseIsoTimestamp(iso: string | undefined): number {
  if (!iso) return 0;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : 0;
}

function mergeSettings(
  local: UserSettings,
  remote: UserSettings,
  localExportedAt: number,
  remoteExportedAt: number,
): UserSettings {
  const localSafe = sanitizeSettings(local);
  const remoteSafe = sanitizeSettings(remote);
  const remoteNewer = remoteExportedAt > localExportedAt;

  const latestFreezeDate =
    !localSafe.lastFreezeUsedDate
      ? remoteSafe.lastFreezeUsedDate
      : !remoteSafe.lastFreezeUsedDate
        ? localSafe.lastFreezeUsedDate
        : localSafe.lastFreezeUsedDate >= remoteSafe.lastFreezeUsedDate
          ? localSafe.lastFreezeUsedDate
          : remoteSafe.lastFreezeUsedDate;

  const sharedBase = remoteNewer && remoteSafe.onboardingDone ? remoteSafe : localSafe;

  return sanitizeSettings({
    ...sharedBase,
    // Keep device-local display & audio ergonomics intact while syncing study plan & habits
    theme: localSafe.theme,
    soundEffects: localSafe.soundEffects,
    cardDensity: localSafe.cardDensity,
    onboardingDone: localSafe.onboardingDone || remoteSafe.onboardingDone,
    lastFreezeEarnedStreak: Math.max(
      localSafe.lastFreezeEarnedStreak,
      remoteSafe.lastFreezeEarnedStreak,
    ),
    lastFreezeUsedDate: latestFreezeDate,
    streakFreezes: remoteNewer
      ? remoteSafe.streakFreezes
      : Math.max(localSafe.streakFreezes, remoteSafe.streakFreezes),
  });
}

function mergeFormulaProgressItem(
  a: FormulaProgress,
  b: FormulaProgress,
  leechThreshold: number,
): FormulaProgress {
  let winner: FormulaProgress;
  if (b.updatedAt !== a.updatedAt) {
    winner = b.updatedAt > a.updatedAt ? b : a;
  } else if (b.reps !== a.reps) {
    winner = b.reps > a.reps ? b : a;
  } else {
    winner = (b.lastReviewedAt ?? 0) >= (a.lastReviewedAt ?? 0) ? b : a;
  }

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

function mergeMistakeItem(a: MistakeRecord, b: MistakeRecord): MistakeRecord {
  const winner = b.updatedAt > a.updatedAt ? b : a;
  const other = winner === b ? a : b;
  return {
    ...winner,
    wrongCount: Math.max(a.wrongCount, b.wrongCount),
    note: winner.note.trim() ? winner.note : other.note,
    confidence: winner.confidence ?? other.confidence,
    illusionFlag: Boolean(winner.illusionFlag || other.illusionFlag),
    firstWrongAt: Math.min(a.firstWrongAt, b.firstWrongAt),
    lastWrongAt: Math.max(a.lastWrongAt, b.lastWrongAt),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

function mergeDailyStatsItem(a: DailyStats, b: DailyStats): DailyStats {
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

/**
 * Deterministic bidirectional merge of two KaoYanMath backups (PC <-> Phone <-> Tablet).
 */
export function mergeBackupPayloads(
  localRaw: BackupPayload,
  remoteRaw: BackupPayload,
): BackupPayload {
  const local = validateBackupPayload(localRaw);
  const remote = validateBackupPayload(remoteRaw);

  const localTs = parseIsoTimestamp(local.exportedAt);
  const remoteTs = parseIsoTimestamp(remote.exportedAt);
  const mergedSettings = mergeSettings(local.settings, remote.settings, localTs, remoteTs);

  // 1. FormulaProgress
  const progressMap = new Map<string, FormulaProgress>();
  for (const item of local.formulaProgress) progressMap.set(item.formulaId, item);
  for (const item of remote.formulaProgress) {
    const existing = progressMap.get(item.formulaId);
    progressMap.set(
      item.formulaId,
      existing
        ? mergeFormulaProgressItem(existing, item, mergedSettings.leechThreshold)
        : item,
    );
  }
  const formulaProgress = Array.from(progressMap.values()).sort((a, b) =>
    a.formulaId.localeCompare(b.formulaId),
  );

  // 2. Mistakes
  const mistakesMap = new Map<string, MistakeRecord>();
  for (const item of local.mistakes) mistakesMap.set(item.itemId, item);
  for (const item of remote.mistakes) {
    const existing = mistakesMap.get(item.itemId);
    mistakesMap.set(item.itemId, existing ? mergeMistakeItem(existing, item) : item);
  }
  const mistakes = Array.from(mistakesMap.values()).sort((a, b) =>
    a.itemId.localeCompare(b.itemId),
  );

  // 3. DailyStats
  const statsMap = new Map<string, DailyStats>();
  for (const item of local.dailyStats) statsMap.set(item.date, item);
  for (const item of remote.dailyStats) {
    const existing = statsMap.get(item.date);
    statsMap.set(item.date, existing ? mergeDailyStatsItem(existing, item) : item);
  }
  const dailyStats = Array.from(statsMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // 4. ReviewLogs (deduplicated)
  const logMap = new Map<string, ReviewLogEntry>();
  for (const entry of [...local.reviewLogs, ...remote.reviewLogs]) {
    const key = `${entry.itemId}|${entry.reviewedAt}|${entry.rating}|${entry.mode}`;
    if (!logMap.has(key)) {
      const { id: _ignored, ...rest } = entry;
      logMap.set(key, rest as ReviewLogEntry);
    }
  }
  const reviewLogs = Array.from(logMap.values())
    .sort((a, b) => a.reviewedAt - b.reviewedAt)
    .slice(-MAX_MERGED_REVIEW_LOGS);

  // 5. CustomNotes (last-write-wins by updatedAt)
  const notesMap = new Map<string, ItemNote>();
  for (const note of local.customNotes ?? []) notesMap.set(note.itemId, note);
  for (const note of remote.customNotes ?? []) {
    const existing = notesMap.get(note.itemId);
    if (!existing || note.updatedAt > existing.updatedAt) {
      notesMap.set(note.itemId, note);
    }
  }
  const customNotes = Array.from(notesMap.values()).sort((a, b) =>
    a.itemId.localeCompare(b.itemId),
  );

  // 6. Bookmarks (union by itemId)
  const bookmarksMap = new Map<string, BookmarkEntry>();
  for (const bm of local.bookmarks ?? []) bookmarksMap.set(bm.itemId, bm);
  for (const bm of remote.bookmarks ?? []) {
    const existing = bookmarksMap.get(bm.itemId);
    if (!existing || bm.createdAt < existing.createdAt) {
      bookmarksMap.set(bm.itemId, bm);
    }
  }
  const bookmarks = Array.from(bookmarksMap.values()).sort((a, b) =>
    a.itemId.localeCompare(b.itemId),
  );

  return {
    version: 1,
    appName: 'KaoYanMath',
    exportedAt: new Date().toISOString(),
    settings: mergedSettings,
    formulaProgress,
    mistakes,
    reviewLogs,
    dailyStats,
    customNotes,
    bookmarks,
  };
}

interface GitHubGistFile {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GitHubGistResponse {
  id: string;
  files?: Record<string, GitHubGistFile>;
}

async function fetchGistFileContent(
  file: GitHubGistFile,
  headers: Record<string, string>,
): Promise<string | null> {
  if (!file.truncated && typeof file.content === 'string') {
    return file.content;
  }
  if (file.raw_url) {
    const rawRes = await fetch(file.raw_url, { headers });
    if (rawRes.ok) {
      return rawRes.text();
    }
  }
  return typeof file.content === 'string' ? file.content : null;
}

/**
 * Bidirectional sync using a private (Secret) GitHub Gist (`kaoyanmath-sync.json`).
 */
export async function syncWithGitHubGist(
  config: SyncConfig,
  exportLocal: () => Promise<BackupPayload>,
  applyMerged: (payload: BackupPayload) => Promise<void>,
): Promise<SyncResult> {
  const token = config.githubToken.trim();
  if (!token) {
    throw new Error('请先填写 GitHub Personal Access Token（需勾选 gist 权限）');
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const localPayload = validateBackupPayload(await exportLocal());
  let gistId = config.gistId.trim();
  let mergedPayload = localPayload;
  let createdRemote = false;

  if (gistId) {
    const getRes = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      method: 'GET',
      headers,
    });
    if (getRes.status === 401 || getRes.status === 403) {
      throw new Error('GitHub Token 认证失败或缺少 gist 权限');
    }
    if (getRes.status === 404) {
      throw new Error(`未找到 Gist (${gistId})，请检查 Gist ID 或清空后重新创建`);
    }
    if (!getRes.ok) {
      throw new Error(`拉取 GitHub Gist 失败（HTTP ${getRes.status}）`);
    }

    const gistData = (await getRes.json()) as GitHubGistResponse;
    const files = gistData.files ?? {};
    const targetFile = files[GIST_FILENAME] ?? Object.values(files)[0];
    if (targetFile) {
      const content = await fetchGistFileContent(targetFile, headers);
      if (content && content.trim()) {
        try {
          const parsedRemote = JSON.parse(content) as unknown;
          const remotePayload = validateBackupPayload(parsedRemote);
          mergedPayload = mergeBackupPayloads(localPayload, remotePayload);
        } catch {
          // If remote Gist was empty or non-KaoYanMath placeholder, overwrite cleanly with local
          mergedPayload = localPayload;
        }
      }
    }

    await applyMerged(mergedPayload);

    const patchRes = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      method: 'PATCH',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: '研数破晓 · KaoYanMath I 三端同步快照（Secret Gist）',
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(mergedPayload),
          },
        },
      }),
    });
    if (!patchRes.ok) {
      throw new Error(`上传合并快照至 GitHub Gist 失败（HTTP ${patchRes.status}）`);
    }
  } else {
    const postRes = await fetch('https://api.github.com/gists', {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: '研数破晓 · KaoYanMath I 三端同步快照（Secret Gist）',
        public: false,
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(mergedPayload),
          },
        },
      }),
    });
    if (postRes.status === 401 || postRes.status === 403) {
      throw new Error('GitHub Token 认证失败或缺少 gist 权限');
    }
    if (!postRes.ok) {
      throw new Error(`创建 Secret Gist 失败（HTTP ${postRes.status}）`);
    }
    const created = (await postRes.json()) as GitHubGistResponse;
    gistId = created.id;
    createdRemote = true;
  }

  const syncedAt = Date.now();
  saveSyncConfig({
    provider: 'github-gist',
    githubToken: token,
    gistId,
    lastSyncedAt: syncedAt,
  });

  return {
    provider: 'github-gist',
    syncedAt,
    gistId,
    progressCount: mergedPayload.formulaProgress.length,
    mistakesCount: mergedPayload.mistakes.length,
    dailyStatsCount: mergedPayload.dailyStats.length,
    reviewLogCount: mergedPayload.reviewLogs.length,
    notesCount: mergedPayload.customNotes?.length ?? 0,
    bookmarksCount: mergedPayload.bookmarks?.length ?? 0,
    createdRemote,
  };
}

function isStaticGitHubPagesHost(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  const host = (window.location.hostname || '').toLowerCase();
  return host === 'github.io' || host.endsWith('.github.io');
}

/**
 * Checks whether local LAN sync server (`/api/sync/status`) is reachable.
 * Automatically skips network probe on static `*.github.io` hosts.
 */
export async function checkLanSyncStatus(): Promise<LanSyncStatus> {
  if (isStaticGitHubPagesHost()) {
    return { available: false, hasSnapshot: false, updatedAt: null };
  }
  try {
    const res = await fetch('/api/sync/status', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { available: false, hasSnapshot: false, updatedAt: null };
    }
    const data = (await res.json()) as Partial<LanSyncStatus>;
    return {
      available: Boolean(data.available),
      hasSnapshot: Boolean(data.hasSnapshot),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
    };
  } catch {
    return { available: false, hasSnapshot: false, updatedAt: null };
  }
}

/**
 * Bidirectional LAN snapshot sync via `/api/sync` (`server/lanSyncPlugin.ts`).
 */
export async function syncWithLanServer(
  exportLocal: () => Promise<BackupPayload>,
  applyMerged: (payload: BackupPayload) => Promise<void>,
): Promise<SyncResult> {
  if (isStaticGitHubPagesHost()) {
    throw new Error('GitHub Pages 静态托管不支持局域网同步，请使用 GitHub Secret Gist 同步');
  }

  const localPayload = validateBackupPayload(await exportLocal());
  let mergedPayload = localPayload;
  let createdRemote = false;

  const getRes = await fetch('/api/sync', {
    method: 'GET',
    cache: 'no-store',
  });

  if (getRes.status === 200) {
    const rawRemote = (await getRes.json()) as unknown;
    const remotePayload = validateBackupPayload(rawRemote);
    mergedPayload = mergeBackupPayloads(localPayload, remotePayload);
    await applyMerged(mergedPayload);
  } else if (getRes.status === 204) {
    createdRemote = true;
  } else {
    throw new Error(`连接局域网同步服务失败（HTTP ${getRes.status}）`);
  }

  const postRes = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mergedPayload),
  });
  if (!postRes.ok) {
    throw new Error(`写入局域网同步快照失败（HTTP ${postRes.status}）`);
  }

  const syncedAt = Date.now();
  saveSyncConfig({
    provider: 'lan',
    lastSyncedAt: syncedAt,
  });

  return {
    provider: 'lan',
    syncedAt,
    progressCount: mergedPayload.formulaProgress.length,
    mistakesCount: mergedPayload.mistakes.length,
    dailyStatsCount: mergedPayload.dailyStats.length,
    reviewLogCount: mergedPayload.reviewLogs.length,
    notesCount: mergedPayload.customNotes?.length ?? 0,
    bookmarksCount: mergedPayload.bookmarks?.length ?? 0,
    createdRemote,
  };
}
