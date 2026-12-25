import {
  mergeDailyStatsRow,
  mergeLessonProgressRow,
  mergeMistakeRow,
  mergeWeakTheoremRow,
  sanitizeSettings,
  validateBackupPayload,
} from '@/db/database';
import type {
  BackupPayload,
  DailyStats,
  ExamPaperRecord,
  LessonNote,
  LessonProgress,
  LessonVideoBinding,
  MistakeRecord,
  ReviewLogEntry,
  UserSettings,
  WeakTheoremRecord,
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
  videoBindingsCount: number;
  mistakesCount: number;
  weakTheoremsCount: number;
  examPapersCount: number;
  dailyStatsCount: number;
  reviewLogCount: number;
  notesCount: number;
  createdRemote?: boolean;
}

export interface LanSyncStatus {
  available: boolean;
  hasSnapshot: boolean;
  updatedAt: string | null;
}

const SYNC_CONFIG_STORAGE_KEY = 'kaoyanmath_sync_config';
const GIST_FILENAME = 'kaoyanmath-sync.json';
const PAIRING_PREFIX = 'KYM3:';
const ACCEPTED_PAIRING_PREFIXES = ['KYM3:', 'KYLX1:', 'KYM1:'] as const;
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
 * Encodes GitHub token + Gist ID into a compact QR/clipboard pairing code (`KYM3:...`).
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
 * Decodes a `KYM3:` (or legacy `KYLX1:` / `KYM1:`) pairing code back into `{ token, gistId }`.
 */
export function decodePairingCode(code: string): { token: string; gistId: string } {
  const trimmed = code.trim();
  const matchedPrefix = ACCEPTED_PAIRING_PREFIXES.find((p) => trimmed.startsWith(p));
  if (!matchedPrefix) {
    throw new Error('配对码格式无效（应以 KYM3: 开头）');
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
    // Keep device-local display, audio & split-pane ergonomics intact while syncing study plan & teachers
    theme: localSafe.theme,
    soundEffects: localSafe.soundEffects,
    splitPaneDefault: localSafe.splitPaneDefault,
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

/**
 * Deterministic bidirectional merge of two v3.0 KaoYanMath backups (PC <-> Phone <-> Tablet),
 * safely accepting and upgrading older v1 snapshots as well.
 */
export function mergeBackupPayloads(
  localRaw: BackupPayload | unknown,
  remoteRaw: BackupPayload | unknown,
): BackupPayload {
  const local = validateBackupPayload(localRaw);
  const remote = validateBackupPayload(remoteRaw);

  const localTs = parseIsoTimestamp(local.exportedAt);
  const remoteTs = parseIsoTimestamp(remote.exportedAt);
  const mergedSettings = mergeSettings(local.settings, remote.settings, localTs, remoteTs);

  // 1. LessonProgress
  const lessonMap = new Map<string, LessonProgress>();
  for (const item of local.lessonProgress) lessonMap.set(item.lessonId, item);
  for (const item of remote.lessonProgress) {
    const existing = lessonMap.get(item.lessonId);
    lessonMap.set(item.lessonId, existing ? mergeLessonProgressRow(existing, item) : item);
  }
  const lessonProgress = Array.from(lessonMap.values()).sort((a, b) =>
    a.lessonId.localeCompare(b.lessonId),
  );

  // 2. VideoBindings (last-write-wins by updatedAt)
  const videoMap = new Map<string, LessonVideoBinding>();
  for (const item of local.videoBindings) videoMap.set(item.lessonId, item);
  for (const item of remote.videoBindings) {
    const existing = videoMap.get(item.lessonId);
    if (!existing || item.updatedAt > existing.updatedAt) {
      videoMap.set(item.lessonId, item);
    }
  }
  const videoBindings = Array.from(videoMap.values()).sort((a, b) =>
    a.lessonId.localeCompare(b.lessonId),
  );

  // 3. Mistakes
  const mistakesMap = new Map<string, MistakeRecord>();
  for (const item of local.mistakes) mistakesMap.set(item.id, item);
  for (const item of remote.mistakes) {
    const existing = mistakesMap.get(item.id);
    mistakesMap.set(item.id, existing ? mergeMistakeRow(existing, item) : item);
  }
  const mistakes = Array.from(mistakesMap.values()).sort((a, b) => a.id.localeCompare(b.id));

  // 4. WeakTheorems
  const weakMap = new Map<string, WeakTheoremRecord>();
  for (const item of local.weakTheorems) weakMap.set(item.conceptId, item);
  for (const item of remote.weakTheorems) {
    const existing = weakMap.get(item.conceptId);
    weakMap.set(item.conceptId, existing ? mergeWeakTheoremRow(existing, item) : item);
  }
  const weakTheorems = Array.from(weakMap.values()).sort((a, b) =>
    a.conceptId.localeCompare(b.conceptId),
  );

  // 5. ExamPapers (last-write-wins by updatedAt)
  const paperMap = new Map<string, ExamPaperRecord>();
  for (const item of local.examPapers) paperMap.set(item.paperId, item);
  for (const item of remote.examPapers) {
    const existing = paperMap.get(item.paperId);
    if (!existing || item.updatedAt > existing.updatedAt) {
      paperMap.set(item.paperId, item);
    }
  }
  const examPapers = Array.from(paperMap.values()).sort((a, b) =>
    a.paperId.localeCompare(b.paperId),
  );

  // 6. DailyStats
  const statsMap = new Map<string, DailyStats>();
  for (const item of local.dailyStats) statsMap.set(item.date, item);
  for (const item of remote.dailyStats) {
    const existing = statsMap.get(item.date);
    statsMap.set(item.date, existing ? mergeDailyStatsRow(existing, item) : item);
  }
  const dailyStats = Array.from(statsMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // 7. ReviewLogs (deduplicated)
  const logMap = new Map<string, ReviewLogEntry>();
  for (const entry of [...local.reviewLogs, ...remote.reviewLogs]) {
    const key = `${entry.itemId}|${entry.kind}|${entry.reviewedAt}|${entry.rating ?? ''}`;
    if (!logMap.has(key)) {
      const { id: _ignored, ...rest } = entry;
      logMap.set(key, rest as ReviewLogEntry);
    }
  }
  const reviewLogs = Array.from(logMap.values())
    .sort((a, b) => a.reviewedAt - b.reviewedAt)
    .slice(-MAX_MERGED_REVIEW_LOGS);

  // 8. LessonNotes (last-write-wins by updatedAt)
  const notesMap = new Map<string, LessonNote>();
  for (const note of local.notes) notesMap.set(note.itemId, note);
  for (const note of remote.notes) {
    const existing = notesMap.get(note.itemId);
    if (!existing || note.updatedAt > existing.updatedAt) {
      notesMap.set(note.itemId, note);
    }
  }
  const notes = Array.from(notesMap.values()).sort((a, b) => a.itemId.localeCompare(b.itemId));

  return {
    version: 3,
    appName: 'KaoYanMath',
    exportedAt: new Date().toISOString(),
    settings: mergedSettings,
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

function buildSyncResult(
  provider: SyncProvider,
  syncedAt: number,
  payload: BackupPayload,
  extras: { gistId?: string; createdRemote?: boolean } = {},
): SyncResult {
  return {
    provider,
    syncedAt,
    gistId: extras.gistId,
    progressCount: payload.lessonProgress.length,
    videoBindingsCount: payload.videoBindings.length,
    mistakesCount: payload.mistakes.length,
    weakTheoremsCount: payload.weakTheorems.length,
    examPapersCount: payload.examPapers.length,
    dailyStatsCount: payload.dailyStats.length,
    reviewLogCount: payload.reviewLogs.length,
    notesCount: payload.notes.length,
    createdRemote: extras.createdRemote,
  };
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
        description: '研数破晓 · KaoYanMath I v3.0 三端同步快照（Secret Gist）',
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
        description: '研数破晓 · KaoYanMath I v3.0 三端同步快照（Secret Gist）',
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

  return buildSyncResult('github-gist', syncedAt, mergedPayload, { gistId, createdRemote });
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
 * Bidirectional LAN snapshot sync via `/api/sync`.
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

  return buildSyncResult('lan', syncedAt, mergedPayload, { createdRemote });
}
