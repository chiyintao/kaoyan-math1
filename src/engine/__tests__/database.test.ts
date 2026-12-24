import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllUserData,
  db,
  dbService,
  exportAnkiTsv,
  exportBackup,
  getLocalDateKey,
  importBackup,
  sanitizeSettings,
  validateBackupPayload,
} from '@/db/database';
import { createInitialProgress } from '@/engine/fsrsEngine';
import { DEFAULT_USER_SETTINGS, type BackupPayload, type FormulaCard } from '@/types';

const SAMPLE_FORMULAS: FormulaCard[] = [
  {
    id: 'f-calc-001',
    title: '高斯公式（散度定理）',
    subject: 'calculus',
    chapter: '曲面积分',
    examFreq: 'S',
    math1Exclusive: true,
    promptLatex: '\\iint_{\\Sigma} P\\,dy\\,dz + Q\\,dz\\,dx + R\\,dx\\,dy',
    answerLatex: '\\iiint_{\\Omega} \\left(\\frac{\\partial P}{\\partial x}+\\frac{\\partial Q}{\\partial y}+\\frac{\\partial R}{\\partial z}\\right)dv',
    conditions: ['$\\Sigma$ 为闭曲面外侧', '一阶偏导在 $\\Omega$ 上连续'],
    intuition: '穿过闭曲面的总通量等于内部散度的体积分',
    mnemonic: '曲面积分变三重，偏导求和取外侧',
    secondaryConclusions: [{ label: '体积特例', latex: '\\frac{1}{3}\\iint_{\\Sigma} x\\,dy\\,dz+y\\,dz\\,dx+z\\,dx\\,dy = V' }],
    example: {
      problemLatex: 'P=x, Q=y, R=z',
      solutionLatex: '3V',
      takeaway: '缺面必补面，奇点必挖洞',
    },
    tags: ['场论', '数一独有'],
  },
  {
    id: 'f-lin-001',
    title: '伴随矩阵核心恒等式',
    subject: 'linear',
    chapter: '矩阵',
    examFreq: 'S',
    promptLatex: 'A A^* = A^* A = ?',
    answerLatex: '|A| E',
    conditions: ['$A$ 为 $n$ 阶方阵'],
    intuition: '按行展开与异行代数余子式乘积为零的矩阵写法',
    example: {
      problemLatex: '|A^*|',
      solutionLatex: '|A|^{n-1}',
      takeaway: '常与逆矩阵公式联考',
    },
    tags: ['伴随矩阵'],
  },
];

describe('database (KaoYanMathDB)', () => {
  beforeEach(async () => {
    await db.open();
    await clearAllUserData();
  });

  it('formats local date keys consistently as YYYY-MM-DD', () => {
    const dt = new Date(2027, 0, 5, 23, 59, 59);
    expect(getLocalDateKey(dt)).toBe('2027-01-05');
  });

  it('sanitizes partial or out-of-range settings safely with defaults', () => {
    const sanitized = sanitizeSettings({
      theme: 'invalid' as unknown as 'paper',
      targetScore: 200,
      requestRetention: 0.4,
      dailyNewLimit: -5,
      streakFreezes: 99,
      targetSchool: '  深圳大学  ',
    });

    expect(sanitized.theme).toBe(DEFAULT_USER_SETTINGS.theme);
    expect(sanitized.targetScore).toBe(150);
    expect(sanitized.requestRetention).toBe(0.8);
    expect(sanitized.dailyNewLimit).toBe(1);
    expect(sanitized.streakFreezes).toBe(5);
    expect(sanitized.targetSchool).toBe('深圳大学');
  });

  it('validates BackupPayload strictly and rejects invalid shapes', () => {
    expect(() => validateBackupPayload(null)).toThrow();
    expect(() => validateBackupPayload({ version: 2, appName: 'KaoYanMath' })).toThrow();
    expect(() => validateBackupPayload({ version: 1, appName: 'KaoYanLex' })).toThrow();
    expect(() =>
      validateBackupPayload({ version: 1, appName: 'KaoYanMath', formulaProgress: [] }),
    ).toThrow();

    const valid = validateBackupPayload({
      version: 1,
      appName: 'KaoYanMath',
      exportedAt: '2026-12-25T00:00:00.000Z',
      settings: { targetScore: 135 },
      formulaProgress: [],
      mistakes: [],
      reviewLogs: [],
      dailyStats: [],
    });
    expect(valid.settings.targetScore).toBe(135);
    expect(valid.settings.theme).toBe('paper');
  });

  it('persists and retrieves progress, mistakes, review logs, notes, and bookmarks', async () => {
    const prog = { ...createInitialProgress('f-calc-001', 1000), starred: true, reps: 2 };
    await dbService.saveProgress(prog);
    expect((await dbService.getProgress('f-calc-001'))?.starred).toBe(true);

    await dbService.saveMistake({
      itemId: 'd-calc-001',
      itemType: 'drill',
      subject: 'calculus',
      chapter: '曲面积分',
      reason: 'condition',
      wrongCount: 2,
      resolved: false,
      note: '忘记补底面 z=0',
      firstWrongAt: 1000,
      lastWrongAt: 2000,
      updatedAt: 2000,
    });
    expect((await dbService.getMistake('d-calc-001'))?.wrongCount).toBe(2);

    const logId = await dbService.addReviewLog({
      itemId: 'f-calc-001',
      rating: 3,
      mode: 'formula',
      reviewedAt: 3000,
      elapsedMs: 1200,
      prevState: 0,
      nextState: 1,
      prevDue: 1000,
      nextDue: 2000,
      prevStability: 0,
      nextStability: 2.3,
      prevDifficulty: 0,
      nextDifficulty: 5.1,
      scheduledDays: 0,
      learningSteps: 0,
      isCorrect: true,
    });
    expect(logId).toBeGreaterThan(0);
    expect(await dbService.getRecentReviewLogs(10)).toHaveLength(1);

    await dbService.saveNote('f-calc-001', '高斯公式先看曲面是否封闭');
    expect((await dbService.getAllNotes())[0].content).toBe('高斯公式先看曲面是否封闭');

    expect(await dbService.toggleBookmark('m-calc-001', 'method')).toBe(true);
    expect(await dbService.getAllBookmarks()).toHaveLength(1);
    expect(await dbService.toggleBookmark('m-calc-001', 'method')).toBe(false);
    expect(await dbService.getAllBookmarks()).toHaveLength(0);
  });

  it('exports and imports backups in both replace and merge modes', async () => {
    const p1 = { ...createInitialProgress('f-calc-001', 1000), reps: 1, updatedAt: 1000 };
    await dbService.saveProgress(p1);
    await dbService.upsertDailyStats({
      date: '2026-12-20',
      newFormulasCount: 5,
      reviewedFormulasCount: 10,
      drillsCompletedCount: 3,
      drillsCorrectCount: 2,
      pitfallsCompletedCount: 4,
      pitfallsCorrectCount: 4,
      methodsStudiedCount: 1,
      correctCount: 16,
      wrongCount: 1,
      studyDurationMs: 600_000,
      pomodoroCount: 1,
      streakActive: true,
    });

    const snapshot = await exportBackup();
    expect(snapshot.version).toBe(1);
    expect(snapshot.appName).toBe('KaoYanMath');
    expect(snapshot.formulaProgress).toHaveLength(1);

    // Incoming payload with a newer update for f-calc-001 + new f-lin-001
    const incoming: BackupPayload = {
      ...snapshot,
      formulaProgress: [
        { ...p1, reps: 3, starred: true, updatedAt: 5000 },
        { ...createInitialProgress('f-lin-001', 4000), reps: 2, updatedAt: 4000 },
      ],
      dailyStats: [
        {
          ...snapshot.dailyStats[0],
          newFormulasCount: 8,
          drillsCompletedCount: 1, // smaller than local 3 -> merge must keep max (3)
        },
      ],
    };

    await importBackup(incoming, 'merge');
    const allProg = await dbService.getAllProgress();
    expect(allProg).toHaveLength(2);
    expect((await dbService.getProgress('f-calc-001'))?.reps).toBe(3);
    const mergedDay = await dbService.getDailyStats('2026-12-20');
    expect(mergedDay?.newFormulasCount).toBe(8);
    expect(mergedDay?.drillsCompletedCount).toBe(3);

    // Replace mode overwrites cleanly
    await importBackup(snapshot, 'replace');
    expect(await dbService.getAllProgress()).toHaveLength(1);
  });

  it('exports Anki TSV preserving LaTeX in MathJax notation without breaking tab structure', () => {
    const progressMap = {
      'f-calc-001': {
        ...createInitialProgress('f-calc-001', 1000),
        starred: true,
        leech: true,
        reps: 4,
      },
    };
    const tsv = exportAnkiTsv(
      SAMPLE_FORMULAS,
      progressMap,
      'math1-exclusive',
      undefined,
      { 'f-calc-001': '切记判断封闭曲面法向量方向' },
    );

    const lines = tsv.split('\n');
    expect(lines[0]).toBe('#separator:tab');
    expect(lines[1]).toBe('#html:true');
    // Only f-calc-001 is math1Exclusive -> 3 header lines + 1 card line
    expect(lines).toHaveLength(4);
    const cols = lines[3].split('\t');
    expect(cols).toHaveLength(4);
    expect(cols[0]).toContain('\\[\\iint_{\\Sigma}');
    expect(cols[1]).toContain('\\[\\iiint_{\\Omega}');
    expect(cols[1]).toContain('\\(\\Sigma\\)');
    expect(cols[2]).toContain('切记判断封闭曲面法向量方向');
    expect(cols[3]).toContain('math1-exclusive');
  });
});
