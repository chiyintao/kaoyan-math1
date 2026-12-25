import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllUserData,
  createEmptyDailyStats,
  createEmptyLessonProgress,
  db,
  dbService,
  exportAnkiTsv,
  exportBackup,
  getLocalDateKey,
  importBackup,
  sanitizeSettings,
  validateBackupPayload,
} from '@/db/database';
import { createInitialSchedule } from '@/engine/fsrsEngine';
import {
  DEFAULT_USER_SETTINGS,
  type BackupPayload,
  type HandbookFormula,
  type MistakeRecord,
  type WeakTheoremRecord,
} from '@/types';

const SAMPLE_HANDBOOK: HandbookFormula[] = [
  {
    id: 'con-11-03-1',
    lessonId: 'les-11-03',
    lessonTitle: '高斯公式与散度通量',
    chapterId: 'ch-11',
    chapterTitle: '曲线积分与曲面积分',
    courseSubject: 'calculus_lower',
    subject: 'calculus',
    title: '高斯公式（散度定理）',
    kind: 'theorem',
    latex:
      '\\iint_{\\Sigma} P\\,dy\\,dz + Q\\,dz\\,dx + R\\,dx\\,dy = \\iiint_{\\Omega} \\left(\\frac{\\partial P}{\\partial x}+\\frac{\\partial Q}{\\partial y}+\\frac{\\partial R}{\\partial z}\\right)dv',
    conditions: ['$\\Sigma$ 为闭曲面外侧', '$P,Q,R$ 在 $\\Omega$ 上有一阶连续偏导'],
    intuition: '穿过闭曲面的总通量等于内部散度的体积分',
    derivationSteps: ['按坐标轴将区域投影拆分为上下曲面', '应用牛顿-莱布尼茨公式合并三项'],
    secondaryConclusions: [
      {
        label: '体积公式',
        latex: '\\frac{1}{3}\\iint_{\\Sigma} x\\,dy\\,dz+y\\,dz\\,dx+z\\,dx\\,dy = V',
      },
    ],
    mnemonic: '曲面积分变三重，偏导求和取外侧',
    examFreq: 'S',
    math1Exclusive: true,
  },
  {
    id: 'con-14-02-1',
    lessonId: 'les-14-02',
    lessonTitle: '逆矩阵、伴随矩阵与矩阵方程',
    chapterId: 'ch-14',
    chapterTitle: '矩阵及其运算',
    courseSubject: 'linear_algebra',
    subject: 'linear',
    title: '伴随矩阵核心恒等式',
    kind: 'formula',
    latex: 'A A^* = A^* A = |A| E',
    conditions: ['$A$ 为 $n$ 阶方阵'],
    intuition: '按行展开与异行代数余子式乘积为零的矩阵写法',
    derivationSteps: ['写出 $AA^*$ 的 $(i,j)$ 元展开式', '结合克莱姆法则得对角阵 $|A|E$'],
    examFreq: 'S',
    math1Exclusive: false,
  },
];

describe('database — v3.0 Dexie Schema (`kaoyan_math1_v3`) & Backup/Anki Services', () => {
  beforeEach(async () => {
    await db.open();
    await clearAllUserData();
  });

  it('formats local date keys consistently as YYYY-MM-DD', () => {
    const dt = new Date(2027, 0, 5, 23, 59, 59);
    expect(getLocalDateKey(dt)).toBe('2027-01-05');
  });

  it('sanitizes partial/out-of-range settings into universal v3 defaults', () => {
    const sanitized = sanitizeSettings({
      theme: 'invalid' as unknown as 'paper',
      targetScore: 200,
      requestRetention: 0.4,
      dailyReviewLimit: -5,
      streakFreezes: 99,
      personalGoalNote: '  冲刺数一 135+  ',
      preferredTeachers: {
        calculus: 'zhangyu',
        linear: 'invalid-teacher' as unknown as 'liyongle',
        probability: 'fanghao',
      },
    });

    expect(sanitized.theme).toBe(DEFAULT_USER_SETTINGS.theme);
    expect(sanitized.targetScore).toBe(150);
    expect(sanitized.requestRetention).toBe(0.8);
    expect(sanitized.dailyReviewLimit).toBe(5);
    expect(sanitized.streakFreezes).toBe(5);
    expect(sanitized.personalGoalNote).toBe('冲刺数一 135+');
    expect(sanitized.preferredTeachers).toEqual({
      calculus: 'zhangyu',
      linear: 'liyongle',
      probability: 'fanghao',
    });
    expect(sanitized.examDate).toBe('2026-12-20');
    expect(sanitized.splitPaneDefault).toBe(true);
  });

  it('validates v3 BackupPayload strictly, rejects bad shapes, and migrates legacy v1 snapshots', () => {
    expect(() => validateBackupPayload(null)).toThrow();
    expect(() => validateBackupPayload({ version: 2, appName: 'KaoYanMath' })).toThrow();
    expect(() => validateBackupPayload({ version: 3, appName: 'OtherApp' })).toThrow();
    expect(() =>
      validateBackupPayload({ version: 3, appName: 'KaoYanMath', lessonProgress: [] }),
    ).toThrow();

    // Valid v3 payload
    const valid = validateBackupPayload({
      version: 3,
      appName: 'KaoYanMath',
      exportedAt: '2026-12-25T00:00:00.000Z',
      settings: { targetScore: 135 },
      lessonProgress: [],
      videoBindings: [],
      mistakes: [],
      weakTheorems: [],
      examPapers: [],
      reviewLogs: [],
      dailyStats: [],
      notes: [],
    });
    expect(valid.version).toBe(3);
    expect(valid.settings.targetScore).toBe(135);
    expect(valid.settings.theme).toBe('paper');

    // Legacy v1 migration -> cleanly upgrades to version 3
    const migrated = validateBackupPayload({
      version: 1,
      appName: 'KaoYanMath',
      exportedAt: '2026-06-01T00:00:00.000Z',
      settings: { targetScore: 128 },
      formulaProgress: [],
      mistakes: [
        {
          itemId: 'legacy-d-1',
          itemType: 'drill',
          subject: 'calculus',
          chapter: '极限与连续',
          reason: 'careless',
          wrongCount: 2,
          resolved: false,
          note: '符号算反',
          firstWrongAt: 1000,
          lastWrongAt: 2000,
          updatedAt: 2000,
        },
      ],
      reviewLogs: [],
      dailyStats: [
        {
          date: '2026-06-01',
          drillsCompletedCount: 6,
          drillsCorrectCount: 5,
          streakActive: true,
        },
      ],
      customNotes: [{ itemId: 'les-01-01', content: '旧版笔记', updatedAt: 1000 }],
    });

    expect(migrated.version).toBe(3);
    expect(migrated.mistakes).toHaveLength(1);
    expect(migrated.mistakes[0].id).toBe('legacy-d-1');
    expect(migrated.mistakes[0].errorCause).toBe('misread');
    expect(migrated.dailyStats[0].exercisesAttemptedCount).toBe(6);
    expect(migrated.notes[0].content).toBe('旧版笔记');
  });

  it('persists and retrieves all 9 v3 tables cleanly', async () => {
    const lp = {
      ...createEmptyLessonProgress('les-01-01', 1000),
      videoWatched: true,
      readingDone: true,
      masteryStatus: 'learning' as const,
    };
    await dbService.saveLessonProgress(lp);
    expect((await dbService.getLessonProgress('les-01-01'))?.videoWatched).toBe(true);

    await dbService.saveVideoBinding({
      lessonId: 'les-01-01',
      bvid: 'BV1Eb411u7Fw',
      page: 3,
      teacherName: '宋浩',
      updatedAt: 2000,
    });
    expect((await dbService.getAllVideoBindings())[0].page).toBe(3);

    await dbService.saveMistake({
      id: 'q-11-03-1',
      source: 'lesson_exercise',
      subject: 'calculus',
      lessonId: 'les-11-03',
      chapterId: 'ch-11',
      chapterTitle: '曲线积分与曲面积分',
      stemSummary: '高斯公式补面',
      errorCause: 'concept',
      wrongCount: 2,
      resolved: false,
      note: '忘记补底面 z=0',
      fsrs: createInitialSchedule(2000),
      firstWrongAt: 1000,
      lastWrongAt: 2000,
      updatedAt: 2000,
    });
    expect((await dbService.getMistake('q-11-03-1'))?.wrongCount).toBe(2);

    await dbService.saveWeakTheorem({
      conceptId: 'con-11-03-1',
      lessonId: 'les-11-03',
      chapterId: 'ch-11',
      subject: 'calculus',
      title: '高斯公式（散度定理）',
      reasonNote: '容易忘外侧定向符号',
      mastered: false,
      fsrs: createInitialSchedule(2000),
      createdAt: 2000,
      updatedAt: 2000,
    });
    expect((await dbService.getWeakTheorem('con-11-03-1'))?.title).toContain('高斯公式');

    await dbService.saveExamPaper({
      paperId: 'math1-2025',
      year: 2025,
      title: '2025 考研数学一真题',
      completed: true,
      score: 126,
      durationMinutes: 172,
      calculusScore: 68,
      linearScore: 29,
      probabilityScore: 29,
      updatedAt: 3000,
    });
    expect((await dbService.getAllExamPapers())[0].score).toBe(126);

    const logId = await dbService.addReviewLog({
      itemId: 'q-11-03-1',
      kind: 'mistake',
      lessonId: 'les-11-03',
      rating: 3,
      reviewedAt: 3000,
      elapsedMs: 4200,
      isCorrect: true,
    });
    expect(logId).toBeGreaterThan(0);
    expect(await dbService.getRecentReviewLogs(10)).toHaveLength(1);

    await dbService.saveNote('les-11-03', '补面之后记得减去补面本身的积分', 'les-11-03');
    expect((await dbService.getAllNotes())[0].content).toContain('补面');
  });

  it('exports and imports v3 backups in both replace and merge modes', async () => {
    const lp1 = {
      ...createEmptyLessonProgress('les-01-01', 1000),
      videoWatched: true,
      exercisesSolved: ['q-1'],
      masteryStatus: 'practiced' as const,
      updatedAt: 1000,
    };
    await dbService.saveLessonProgress(lp1);
    await dbService.upsertDailyStats({
      ...createEmptyDailyStats('2026-12-20'),
      exercisesAttemptedCount: 6,
      exercisesCorrectCount: 5,
      pomodoroCount: 2,
      streakActive: true,
    });

    const snapshot = await exportBackup();
    expect(snapshot.version).toBe(3);
    expect(snapshot.appName).toBe('KaoYanMath');
    expect(snapshot.lessonProgress).toHaveLength(1);

    const incoming: BackupPayload = {
      ...snapshot,
      lessonProgress: [
        {
          ...lp1,
          readingDone: true,
          exercisesSolved: ['q-2', 'q-3'],
          masteryStatus: 'mastered',
          updatedAt: 5000,
        },
        {
          ...createEmptyLessonProgress('les-13-01', 4000),
          videoWatched: true,
          masteryStatus: 'learning',
          updatedAt: 4000,
        },
      ],
      dailyStats: [
        {
          ...snapshot.dailyStats[0],
          exercisesAttemptedCount: 10,
          pomodoroCount: 1, // local is 2 -> merge must keep max (2)
        },
      ],
    };

    await importBackup(incoming, 'merge');
    const allLessons = await dbService.getAllLessonProgress();
    expect(allLessons).toHaveLength(2);
    const mergedLes01 = await dbService.getLessonProgress('les-01-01');
    expect(mergedLes01?.exercisesSolved.sort()).toEqual(['q-1', 'q-2', 'q-3']);
    expect(mergedLes01?.masteryStatus).toBe('mastered');

    const mergedDay = await dbService.getDailyStats('2026-12-20');
    expect(mergedDay?.exercisesAttemptedCount).toBe(10);
    expect(mergedDay?.pomodoroCount).toBe(2);

    // Replace mode overwrites cleanly
    await importBackup(snapshot, 'replace');
    expect(await dbService.getAllLessonProgress()).toHaveLength(1);
  });

  it('exports Anki TSV for math1-exclusive, weak-theorems, and mistakes preserving MathJax LaTeX', () => {
    const mistakes: MistakeRecord[] = [
      {
        id: 'q-11-03-1',
        source: 'lesson_exercise',
        subject: 'calculus',
        lessonId: 'les-11-03',
        chapterId: 'ch-11',
        chapterTitle: '曲线积分与曲面积分',
        stemSummary: '计算 $\\iint_{\\Sigma} x\\,dy\\,dz$',
        errorCause: 'concept',
        wrongCount: 1,
        resolved: false,
        note: '注意外侧定向',
        fsrs: createInitialSchedule(1000),
        firstWrongAt: 1000,
        lastWrongAt: 1000,
        updatedAt: 1000,
      },
    ];
    const weakTheorems: WeakTheoremRecord[] = [
      {
        conceptId: 'con-11-03-1',
        lessonId: 'les-11-03',
        chapterId: 'ch-11',
        subject: 'calculus',
        title: '高斯公式（散度定理）',
        reasonNote: '奇点必须挖球洞',
        mastered: false,
        fsrs: createInitialSchedule(1000),
        createdAt: 1000,
        updatedAt: 1000,
      },
    ];

    const exclusiveTsv = exportAnkiTsv(
      SAMPLE_HANDBOOK,
      mistakes,
      weakTheorems,
      'math1-exclusive',
      { 'con-11-03-1': '先看封闭性' },
    );
    const lines = exclusiveTsv.split('\n');
    expect(lines).toHaveLength(4); // 3 header lines + 1 math1-exclusive card
    const cols = lines[3].split('\t');
    expect(cols).toHaveLength(4);
    expect(cols[1]).toContain('\\[\\iint_{\\Sigma}');
    expect(cols[1]).toContain('\\(\\Sigma\\)');
    expect(cols[2]).toContain('先看封闭性');
    expect(cols[3]).toContain('math1-exclusive');

    const mistakeTsv = exportAnkiTsv(SAMPLE_HANDBOOK, mistakes, weakTheorems, 'mistakes');
    expect(mistakeTsv.split('\n')).toHaveLength(4);
    expect(mistakeTsv).toContain('cause-concept');

    const weakTsv = exportAnkiTsv(SAMPLE_HANDBOOK, mistakes, weakTheorems, 'weak-theorems');
    expect(weakTsv.split('\n')).toHaveLength(4);
    expect(weakTsv).toContain('奇点必须挖球洞');
  });
});
