import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyDailyStats, createEmptyLessonProgress } from '@/db/database';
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
import { createInitialSchedule } from '@/engine/fsrsEngine';
import { DEFAULT_USER_SETTINGS, type BackupPayload } from '@/types';

function makePayload(overrides: Partial<BackupPayload> = {}): BackupPayload {
  return {
    version: 3,
    appName: 'KaoYanMath',
    exportedAt: '2026-12-25T08:00:00.000Z',
    settings: { ...DEFAULT_USER_SETTINGS },
    lessonProgress: [],
    videoBindings: [],
    mistakes: [],
    weakTheorems: [],
    examPapers: [],
    reviewLogs: [],
    dailyStats: [],
    notes: [],
    ...overrides,
  };
}

describe('cloudSync — v3.0 GitHub Secret Gist & LAN 3-Device Sync', () => {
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

  it('encodes KYM3: pairing codes and decodes KYM3:, KYLX1:, and KYM1: prefixes', () => {
    const code = encodePairingCode('ghp_testToken_999', 'a1b2c3d4e5');
    expect(code.startsWith('KYM3:')).toBe(true);
    expect(decodePairingCode(code)).toEqual({
      token: 'ghp_testToken_999',
      gistId: 'a1b2c3d4e5',
    });

    const body = code.slice('KYM3:'.length);
    expect(decodePairingCode(`KYLX1:${body}`)).toEqual({
      token: 'ghp_testToken_999',
      gistId: 'a1b2c3d4e5',
    });
    expect(decodePairingCode(`KYM1:${body}`)).toEqual({
      token: 'ghp_testToken_999',
      gistId: 'a1b2c3d4e5',
    });

    expect(() => decodePairingCode('INVALID:abc')).toThrow();
    expect(() => encodePairingCode('', 'abc')).toThrow();
  });

  it('deterministically merges all v3 tables while preserving local theme & splitPaneDefault', () => {
    const local = makePayload({
      exportedAt: '2026-12-25T09:00:00.000Z',
      settings: {
        ...DEFAULT_USER_SETTINGS,
        theme: 'midnight',
        splitPaneDefault: false,
        targetScore: 120,
        streakFreezes: 1,
      },
      lessonProgress: [
        {
          ...createEmptyLessonProgress('les-01-01', 1000),
          videoWatched: true,
          exercisesSolved: ['q-01-01-1'],
          masteryStatus: 'practiced',
          implicitCredit: 10,
          updatedAt: 2000,
        },
        {
          ...createEmptyLessonProgress('les-13-01', 1500),
          readingDone: true,
          masteryStatus: 'learning',
          updatedAt: 1500,
        },
      ],
      videoBindings: [
        {
          lessonId: 'les-01-01',
          bvid: 'BV1Eb411u7Fw',
          page: 2,
          updatedAt: 1000,
        },
      ],
      mistakes: [
        {
          id: 'q-01-02-1',
          source: 'lesson_exercise',
          subject: 'calculus',
          lessonId: 'les-01-02',
          chapterId: 'ch-01',
          chapterTitle: '函数、极限与连续',
          stemSummary: '泰勒展开定阶',
          errorCause: 'concept',
          wrongCount: 2,
          resolved: false,
          note: '本地反思备注',
          fsrs: createInitialSchedule(1000),
          firstWrongAt: 1000,
          lastWrongAt: 2000,
          updatedAt: 2000,
        },
      ],
      weakTheorems: [
        {
          conceptId: 'con-01-02-1',
          lessonId: 'les-01-02',
          chapterId: 'ch-01',
          subject: 'calculus',
          title: '麦克劳林常用展开',
          reasonNote: '容易忘 tan x 系数',
          mastered: false,
          fsrs: createInitialSchedule(1000),
          createdAt: 1000,
          updatedAt: 1000,
        },
      ],
      examPapers: [
        {
          paperId: 'math1-2024',
          year: 2024,
          title: '2024 数学一真题',
          completed: true,
          score: 118,
          updatedAt: 1500,
        },
      ],
      dailyStats: [
        {
          ...createEmptyDailyStats('2026-12-25'),
          exercisesAttemptedCount: 6,
          mistakesReviewedCount: 4,
          pomodoroCount: 1,
          streakActive: true,
        },
      ],
      reviewLogs: [
        {
          itemId: 'q-01-02-1',
          kind: 'mistake',
          lessonId: 'les-01-02',
          rating: 3,
          reviewedAt: 2000,
          elapsedMs: 3200,
          isCorrect: true,
        },
      ],
      notes: [{ itemId: 'les-01-01', lessonId: 'les-01-01', content: '旧笔记', updatedAt: 1000 }],
    });

    const remote = makePayload({
      exportedAt: '2026-12-25T10:00:00.000Z',
      settings: {
        ...DEFAULT_USER_SETTINGS,
        theme: 'forest',
        splitPaneDefault: true,
        targetScore: 135,
        onboardingDone: true,
        streakFreezes: 2,
      },
      lessonProgress: [
        {
          ...createEmptyLessonProgress('les-01-01', 1000),
          readingDone: true,
          exercisesSolved: ['q-01-01-2', 'q-01-01-3'],
          masteryStatus: 'mastered',
          implicitCredit: 25,
          updatedAt: 5000,
        },
        {
          ...createEmptyLessonProgress('les-19-01', 3000),
          videoWatched: true,
          masteryStatus: 'learning',
          updatedAt: 3000,
        },
      ],
      videoBindings: [
        {
          lessonId: 'les-01-01',
          bvid: 'BV1Eb411u7Fw',
          page: 5,
          updatedAt: 5000,
        },
      ],
      mistakes: [
        {
          id: 'q-01-02-1',
          source: 'lesson_exercise',
          subject: 'calculus',
          lessonId: 'les-01-02',
          chapterId: 'ch-01',
          chapterTitle: '函数、极限与连续',
          stemSummary: '泰勒展开定阶',
          errorCause: 'calculation',
          wrongCount: 1,
          resolved: true,
          note: '',
          fsrs: createInitialSchedule(4000),
          firstWrongAt: 1500,
          lastWrongAt: 4000,
          updatedAt: 4000,
        },
      ],
      weakTheorems: [
        {
          conceptId: 'con-01-02-1',
          lessonId: 'les-01-02',
          chapterId: 'ch-01',
          subject: 'calculus',
          title: '麦克劳林常用展开',
          reasonNote: '',
          mastered: true,
          fsrs: createInitialSchedule(4000),
          createdAt: 1000,
          updatedAt: 4000,
        },
      ],
      examPapers: [
        {
          paperId: 'math1-2025',
          year: 2025,
          title: '2025 数学一真题',
          completed: true,
          score: 131,
          updatedAt: 4500,
        },
      ],
      dailyStats: [
        {
          ...createEmptyDailyStats('2026-12-25'),
          exercisesAttemptedCount: 3,
          mistakesReviewedCount: 9,
          pomodoroCount: 2,
          streakActive: true,
        },
      ],
      reviewLogs: [
        local.reviewLogs[0],
        {
          itemId: 'con-01-02-1',
          kind: 'weak_theorem',
          lessonId: 'les-01-02',
          rating: 4,
          reviewedAt: 3000,
          elapsedMs: 2000,
          isCorrect: true,
        },
      ],
      notes: [
        {
          itemId: 'les-01-01',
          lessonId: 'les-01-01',
          content: '平板补充的新笔记',
          updatedAt: 5000,
        },
      ],
    });

    const merged = mergeBackupPayloads(local, remote);
    expect(merged.version).toBe(3);

    // Local UI ergonomics preserved; newer remote study goals adopted
    expect(merged.settings.theme).toBe('midnight');
    expect(merged.settings.splitPaneDefault).toBe(false);
    expect(merged.settings.targetScore).toBe(135);
    expect(merged.settings.onboardingDone).toBe(true);

    // LessonProgress unions all 3 lessons + merges solved arrays & masteryStatus
    expect(merged.lessonProgress).toHaveLength(3);
    const les01 = merged.lessonProgress.find((l) => l.lessonId === 'les-01-01')!;
    expect(les01.videoWatched).toBe(true);
    expect(les01.readingDone).toBe(true);
    expect(les01.exercisesSolved.sort()).toEqual(['q-01-01-1', 'q-01-01-2', 'q-01-01-3']);
    expect(les01.masteryStatus).toBe('mastered');
    expect(les01.implicitCredit).toBe(25);

    // VideoBinding last-write-wins
    expect(merged.videoBindings[0].page).toBe(5);

    // Mistake keeps newer resolved/cause while preserving non-empty local note & max wrongCount
    expect(merged.mistakes[0].resolved).toBe(true);
    expect(merged.mistakes[0].errorCause).toBe('calculation');
    expect(merged.mistakes[0].wrongCount).toBe(2);
    expect(merged.mistakes[0].note).toBe('本地反思备注');

    // WeakTheorem preserves non-empty reasonNote & adopts newer mastered=true
    expect(merged.weakTheorems[0].mastered).toBe(true);
    expect(merged.weakTheorems[0].reasonNote).toBe('容易忘 tan x 系数');

    // ExamPapers unioned
    expect(merged.examPapers).toHaveLength(2);

    // DailyStats element-wise max
    expect(merged.dailyStats[0].exercisesAttemptedCount).toBe(6);
    expect(merged.dailyStats[0].mistakesReviewedCount).toBe(9);
    expect(merged.dailyStats[0].pomodoroCount).toBe(2);

    // ReviewLogs deduplicated & newer note wins
    expect(merged.reviewLogs).toHaveLength(2);
    expect(merged.notes[0].content).toBe('平板补充的新笔记');
  });

  it('skips /api/sync/status probe automatically on *.github.io static hosts', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, hostname: 'student.github.io' },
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
      lessonProgress: [{ ...createEmptyLessonProgress('les-01-01', 1000), videoWatched: true }],
    });
    const remote = makePayload({
      lessonProgress: [{ ...createEmptyLessonProgress('les-13-01', 2000), readingDone: true }],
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
    expect(applied!.lessonProgress).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('creates a new Secret Gist when gistId is empty and merges on subsequent syncs', async () => {
    const local = makePayload({
      lessonProgress: [{ ...createEmptyLessonProgress('les-01-01', 1000), videoWatched: true }],
    });
    const remote = makePayload({
      lessonProgress: [{ ...createEmptyLessonProgress('les-13-01', 2000), readingDone: true }],
    });

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://api.github.com/gists' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { public: boolean };
        expect(body.public).toBe(false);
        return new Response(JSON.stringify({ id: 'gist_new_v3' }), { status: 201 });
      }
      if (url.endsWith('/gists/gist_new_v3') && init?.method === 'GET') {
        return new Response(
          JSON.stringify({
            id: 'gist_new_v3',
            files: {
              'kaoyanmath-sync.json': { content: JSON.stringify(remote), truncated: false },
            },
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/gists/gist_new_v3') && init?.method === 'PATCH') {
        return new Response(JSON.stringify({ id: 'gist_new_v3' }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const createRes = await syncWithGitHubGist(
      { ...loadSyncConfig(), provider: 'github-gist', githubToken: 'ghp_123', gistId: '' },
      async () => local,
      async () => {},
    );
    expect(createRes.createdRemote).toBe(true);
    expect(createRes.gistId).toBe('gist_new_v3');

    let appliedCount = 0;
    const mergeRes = await syncWithGitHubGist(
      loadSyncConfig(),
      async () => local,
      async (p) => {
        appliedCount = p.lessonProgress.length;
      },
    );
    expect(mergeRes.createdRemote).toBe(false);
    expect(mergeRes.progressCount).toBe(2);
    expect(appliedCount).toBe(2);
  });
});
