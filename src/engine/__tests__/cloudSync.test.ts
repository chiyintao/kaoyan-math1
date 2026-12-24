import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkLanSyncStatus,
  clearSyncConfig,
  decodePairingCode,
  encodePairingCode,
  loadSyncConfig,
  mergeBackupPayloads,
  saveSyncConfig,
  syncWithGitHubGist,
  syncWithLanServer,
} from '@/engine/cloudSync';
import { createInitialProgress } from '@/engine/fsrsEngine';
import { DEFAULT_USER_SETTINGS, type BackupPayload } from '@/types';

function makePayload(overrides: Partial<BackupPayload> = {}): BackupPayload {
  return {
    version: 1,
    appName: 'KaoYanMath',
    exportedAt: '2026-12-25T08:00:00.000Z',
    settings: { ...DEFAULT_USER_SETTINGS },
    formulaProgress: [],
    mistakes: [],
    reviewLogs: [],
    dailyStats: [],
    customNotes: [],
    bookmarks: [],
    ...overrides,
  };
}

describe('cloudSync (GitHub Secret Gist & LAN 3-device sync)', () => {
  beforeEach(() => {
    clearSyncConfig();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('persists, updates, and clears SyncConfig in localStorage', () => {
    expect(loadSyncConfig().provider).toBe('none');
    const saved = saveSyncConfig({
      provider: 'github-gist',
      githubToken: '  ghp_secret123  ',
      gistId: '  gist_abc  ',
      autoSync: true,
    });
    expect(saved.githubToken).toBe('ghp_secret123');
    expect(saved.gistId).toBe('gist_abc');
    expect(loadSyncConfig().autoSync).toBe(true);

    clearSyncConfig();
    expect(loadSyncConfig().provider).toBe('none');
  });

  it('encodes and decodes KYLX1: pairing codes (and supports KYM1: legacy prefix)', () => {
    const code = encodePairingCode('ghp_testToken_999', 'a1b2c3d4e5');
    expect(code.startsWith('KYLX1:')).toBe(true);
    expect(decodePairingCode(code)).toEqual({
      token: 'ghp_testToken_999',
      gistId: 'a1b2c3d4e5',
    });

    // Legacy KYM1: prefix compatibility
    const legacy = `KYM1:${code.slice('KYLX1:'.length)}`;
    expect(decodePairingCode(legacy)).toEqual({
      token: 'ghp_testToken_999',
      gistId: 'a1b2c3d4e5',
    });

    expect(() => decodePairingCode('INVALID:abc')).toThrow();
    expect(() => encodePairingCode('', 'abc')).toThrow();
  });

  it('deterministically merges two backups across all tables while keeping local theme', () => {
    const local = makePayload({
      exportedAt: '2026-12-25T09:00:00.000Z',
      settings: { ...DEFAULT_USER_SETTINGS, theme: 'midnight', targetScore: 120, streakFreezes: 1 },
      formulaProgress: [
        {
          ...createInitialProgress('f-calc-001', 1000),
          reps: 2,
          starred: true,
          wrongCount: 2,
          updatedAt: 2000,
        },
        {
          ...createInitialProgress('f-lin-001', 1000),
          reps: 1,
          updatedAt: 1500,
        },
      ],
      mistakes: [
        {
          itemId: 'd-calc-001',
          itemType: 'drill',
          subject: 'calculus',
          chapter: '极限',
          reason: 'formula',
          wrongCount: 2,
          resolved: false,
          note: '本地备注',
          firstWrongAt: 1000,
          lastWrongAt: 2000,
          updatedAt: 2000,
        },
      ],
      dailyStats: [
        {
          date: '2026-12-25',
          newFormulasCount: 6,
          reviewedFormulasCount: 10,
          drillsCompletedCount: 4,
          drillsCorrectCount: 3,
          pitfallsCompletedCount: 2,
          pitfallsCorrectCount: 2,
          methodsStudiedCount: 1,
          correctCount: 15,
          wrongCount: 2,
          studyDurationMs: 500_000,
          pomodoroCount: 1,
          streakActive: true,
        },
      ],
      reviewLogs: [
        {
          itemId: 'f-calc-001',
          rating: 3,
          mode: 'formula',
          reviewedAt: 2000,
          elapsedMs: 1200,
          prevState: 0,
          nextState: 1,
          prevDue: 1000,
          nextDue: 3000,
          prevStability: 0,
          nextStability: 2.1,
          prevDifficulty: 0,
          nextDifficulty: 5,
          scheduledDays: 0,
          learningSteps: 0,
          isCorrect: true,
        },
      ],
      customNotes: [{ itemId: 'f-calc-001', content: '旧笔记', updatedAt: 1000 }],
      bookmarks: [{ itemId: 'm-calc-001', itemType: 'method', createdAt: 1000 }],
    });

    const remote = makePayload({
      exportedAt: '2026-12-25T10:00:00.000Z',
      settings: {
        ...DEFAULT_USER_SETTINGS,
        theme: 'forest',
        targetScore: 135,
        onboardingDone: true,
        streakFreezes: 2,
      },
      formulaProgress: [
        {
          ...createInitialProgress('f-calc-001', 1000),
          reps: 4,
          starred: false, // should remain starred because local starred it!
          wrongCount: 1,
          updatedAt: 5000,
        },
        {
          ...createInitialProgress('f-prob-001', 3000),
          reps: 1,
          updatedAt: 3000,
        },
      ],
      mistakes: [
        {
          itemId: 'd-calc-001',
          itemType: 'drill',
          subject: 'calculus',
          chapter: '极限',
          reason: 'calculation',
          wrongCount: 1,
          resolved: true,
          note: '',
          firstWrongAt: 1500,
          lastWrongAt: 4000,
          updatedAt: 4000,
        },
      ],
      dailyStats: [
        {
          date: '2026-12-25',
          newFormulasCount: 3,
          reviewedFormulasCount: 18,
          drillsCompletedCount: 2,
          drillsCorrectCount: 2,
          pitfallsCompletedCount: 6,
          pitfallsCorrectCount: 5,
          methodsStudiedCount: 2,
          correctCount: 22,
          wrongCount: 3,
          studyDurationMs: 900_000,
          pomodoroCount: 2,
          streakActive: true,
        },
      ],
      reviewLogs: [
        // Duplicate of local log -> must deduplicate!
        local.reviewLogs[0],
        {
          ...local.reviewLogs[0],
          itemId: 'f-prob-001',
          reviewedAt: 3000,
        },
      ],
      customNotes: [{ itemId: 'f-calc-001', content: '新笔记（手机补充）', updatedAt: 5000 }],
      bookmarks: [{ itemId: 'm-lin-001', itemType: 'method', createdAt: 2000 }],
    });

    const merged = mergeBackupPayloads(local, remote);
    // Preserves local device UI theme while adopting newer remote study goal
    expect(merged.settings.theme).toBe('midnight');
    expect(merged.settings.targetScore).toBe(135);
    expect(merged.settings.onboardingDone).toBe(true);

    // Union of all 3 formulas, keeping newer reps + OR starred + max wrongCount
    expect(merged.formulaProgress).toHaveLength(3);
    const fCalc = merged.formulaProgress.find((f) => f.formulaId === 'f-calc-001')!;
    expect(fCalc.reps).toBe(4);
    expect(fCalc.starred).toBe(true);
    expect(fCalc.wrongCount).toBe(2);

    // Mistake keeps newer resolved/reason while preserving non-empty note & max wrongCount
    expect(merged.mistakes[0].resolved).toBe(true);
    expect(merged.mistakes[0].reason).toBe('calculation');
    expect(merged.mistakes[0].wrongCount).toBe(2);
    expect(merged.mistakes[0].note).toBe('本地备注');

    // DailyStats takes element-wise max
    expect(merged.dailyStats[0].newFormulasCount).toBe(6);
    expect(merged.dailyStats[0].reviewedFormulasCount).toBe(18);
    expect(merged.dailyStats[0].pomodoroCount).toBe(2);

    // ReviewLogs deduplicated
    expect(merged.reviewLogs).toHaveLength(2);
    // Newer note wins; bookmarks unioned
    expect(merged.customNotes?.[0].content).toBe('新笔记（手机补充）');
    expect(merged.bookmarks).toHaveLength(2);
  });

  it('skips /api/sync/status probe automatically on *.github.io static hosts', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, hostname: 'alice.github.io' },
    });

    try {
      const status = await checkLanSyncStatus();
      expect(status).toEqual({ available: false, hasSnapshot: false, updatedAt: null });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('performs bidirectional LAN sync via GET /api/sync and POST /api/sync', async () => {
    const local = makePayload({
      formulaProgress: [{ ...createInitialProgress('f-local', 1000), reps: 1, updatedAt: 1000 }],
    });
    const remote = makePayload({
      formulaProgress: [{ ...createInitialProgress('f-remote', 2000), reps: 2, updatedAt: 2000 }],
    });

    let applied: BackupPayload | null = null;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'GET') {
        return new Response(JSON.stringify(remote), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await syncWithLanServer(
      async () => local,
      async (p) => {
        applied = p;
      },
    );

    expect(res.provider).toBe('lan');
    expect(res.progressCount).toBe(2);
    expect(applied!.formulaProgress).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('creates a new Secret Gist when gistId is empty and merges on subsequent syncs', async () => {
    const local = makePayload({
      formulaProgress: [{ ...createInitialProgress('f-calc-001', 1000), reps: 1, updatedAt: 1000 }],
    });
    const remote = makePayload({
      formulaProgress: [{ ...createInitialProgress('f-lin-001', 2000), reps: 2, updatedAt: 2000 }],
    });

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://api.github.com/gists' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { public: boolean };
        expect(body.public).toBe(false);
        return new Response(JSON.stringify({ id: 'gist_new_001' }), { status: 201 });
      }
      if (url.endsWith('/gists/gist_new_001') && init?.method === 'GET') {
        return new Response(
          JSON.stringify({
            id: 'gist_new_001',
            files: {
              'kaoyanmath-sync.json': { content: JSON.stringify(remote), truncated: false },
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/gists/gist_new_001') && init?.method === 'PATCH') {
        return new Response(JSON.stringify({ id: 'gist_new_001' }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // First sync: creates Secret Gist
    const createRes = await syncWithGitHubGist(
      { ...loadSyncConfig(), provider: 'github-gist', githubToken: 'ghp_123', gistId: '' },
      async () => local,
      async () => {},
    );
    expect(createRes.createdRemote).toBe(true);
    expect(createRes.gistId).toBe('gist_new_001');

    // Second sync: pulls remote Gist, merges both items, applies locally & PATCHes
    let appliedCount = 0;
    const mergeRes = await syncWithGitHubGist(
      loadSyncConfig(),
      async () => local,
      async (p) => {
        appliedCount = p.formulaProgress.length;
      },
    );
    expect(mergeRes.createdRemote).toBe(false);
    expect(mergeRes.progressCount).toBe(2);
    expect(appliedCount).toBe(2);
  });
});
