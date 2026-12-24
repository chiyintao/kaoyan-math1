import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllUserData, db, exportBackup, importBackup } from '@/db/database';
import { createInitialProgress } from '@/engine/fsrsEngine';
import {
  buildBlindZongceQueue,
  computeKnowledgeGraphStatus,
  getKnowledgeNodeForChapter,
  KNOWLEDGE_NODES,
} from '@/engine/knowledgeGraph';
import {
  markMistakeCalibration,
  recordCalibrationStat,
  recordGeneratedSolveStat,
  useMathStore,
} from '@/stores/useMathStore';
import type { DrillQuestion, FormulaCard, FormulaProgress, MistakeRecord } from '@/types';

function makeFormula(overrides: Partial<FormulaCard> & { id: string }): FormulaCard {
  return {
    title: overrides.id,
    subject: 'calculus',
    chapter: '函数极限与连续',
    examFreq: 'S',
    promptLatex: 'x',
    answerLatex: 'x',
    conditions: [],
    intuition: '',
    example: { problemLatex: 'x', solutionLatex: 'x', takeaway: '' },
    tags: [],
    ...overrides,
  };
}

function makeDrill(overrides: Partial<DrillQuestion> & { id: string }): DrillQuestion {
  return {
    subject: 'calculus',
    chapter: '函数极限与连续',
    type: 'choice',
    difficulty: 2,
    examFreq: 'S',
    szuTier: 'must',
    stem: '$x$',
    options: [
      { key: 'A', text: '1' },
      { key: 'B', text: '2' },
      { key: 'C', text: '3' },
      { key: 'D', text: '4' },
    ],
    answer: 'A',
    hint: 'hint',
    solutionSteps: ['step'],
    mistakeTags: [],
    ...overrides,
  };
}

describe('knowledgeGraph — 24-Node DAG, FIRe & Rohrer Blind 综测', () => {
  it('defines a valid 24-node acyclic prerequisite DAG covering all 3 subjects', () => {
    expect(KNOWLEDGE_NODES).toHaveLength(24);
    const idSet = new Set(KNOWLEDGE_NODES.map((n) => n.id));
    expect(idSet.size).toBe(24);

    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'calculus')).toHaveLength(12);
    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'linear')).toHaveLength(6);
    expect(KNOWLEDGE_NODES.filter((n) => n.subject === 'probability')).toHaveLength(6);

    // Every prerequisite must exist and graph must be acyclic (DAG)
    const state = new Map<string, 'visiting' | 'done'>();
    const visit = (id: string): void => {
      const s = state.get(id);
      if (s === 'visiting') throw new Error(`Cycle detected at ${id}`);
      if (s === 'done') return;
      state.set(id, 'visiting');
      const node = KNOWLEDGE_NODES.find((n) => n.id === id)!;
      for (const prereq of node.prerequisites) {
        expect(idSet.has(prereq)).toBe(true);
        visit(prereq);
      }
      state.set(id, 'done');
    };
    for (const node of KNOWLEDGE_NODES) visit(node.id);
  });

  it('maps real corpus chapters (including Math I exclusive splits) to exact KnowledgeNodes', () => {
    expect(getKnowledgeNodeForChapter('calculus', '函数极限与连续').id).toBe('calc-limit');
    expect(getKnowledgeNodeForChapter('calculus', '曲线曲面积分').id).toBe('calc-line-surf');
    expect(getKnowledgeNodeForChapter('calculus', '重积分').id).toBe('calc-double-int');
    expect(
      getKnowledgeNodeForChapter('calculus', '重积分', { title: '三重积分球面坐标换元', math1Exclusive: true }).id,
    ).toBe('calc-triple-int');
    expect(
      getKnowledgeNodeForChapter('calculus', '无穷级数', { title: '傅里叶级数狄利克雷收敛', math1Exclusive: true }).id,
    ).toBe('calc-fourier');
    expect(getKnowledgeNodeForChapter('linear', '特征值与特征向量').id).toBe('lin-eigen');
    expect(getKnowledgeNodeForChapter('probability', '假设检验').id).toBe('prob-stat-est');
  });

  it('propagates FIRe implicit repetition credit upward to prerequisites and diagnoses weakPrereqs', () => {
    const formulas: FormulaCard[] = [
      makeFormula({ id: 'f-lim', subject: 'calculus', chapter: '函数极限与连续' }),
      makeFormula({ id: 'f-der', subject: 'calculus', chapter: '一元函数微分学' }),
      makeFormula({ id: 'f-int', subject: 'calculus', chapter: '一元函数积分学' }),
      makeFormula({ id: 'f-ode', subject: 'calculus', chapter: '常微分方程' }),
      makeFormula({ id: 'f-quad', subject: 'linear', chapter: '二次型' }),
    ];

    // User mastered ODE directly, without touching Integral directly yet -> FIRe credits calc-int!
    const progressMap: Record<string, FormulaProgress> = {
      'f-ode': {
        ...createInitialProgress('f-ode', 1000),
        mastered: true,
        status: 'mastered',
        state: 2,
        reps: 5,
      },
    };
    const mistakeMap: Record<string, MistakeRecord> = {
      'd-quad': {
        itemId: 'd-quad',
        itemType: 'drill',
        subject: 'linear',
        chapter: '二次型',
        reason: 'concept',
        wrongCount: 2,
        resolved: false,
        note: '',
        illusionFlag: true,
        firstWrongAt: 1000,
        lastWrongAt: 2000,
        updatedAt: 2000,
      },
    };

    const statuses = computeKnowledgeGraphStatus(formulas, [], progressMap, mistakeMap);
    const byId = Object.fromEntries(statuses.map((s) => [s.node.id, s]));

    expect(byId['calc-ode'].directMastery).toBe(100);
    expect(byId['calc-ode'].state).toBe('mastered');

    // FIRe credit trickled from calc-ode -> calc-int -> calc-deriv!
    expect(byId['calc-int'].directMastery).toBe(0);
    expect(byId['calc-int'].fireCredit).toBe(25);
    expect(byId['calc-int'].mastery).toBe(25);
    expect(byId['calc-deriv'].fireCredit).toBeGreaterThan(0);

    // Quadratic form has weak prerequisites (lin-eigen, lin-system, lin-vector, lin-matrix, lin-det)
    expect(byId['lin-quad'].state).toBe('fragile');
    expect(byId['lin-quad'].weakPrereqs).toContain('lin-eigen');
    expect(byId['lin-quad'].weakPrereqs).toContain('lin-det');
  });

  it('builds a Rohrer-interleaved Blind 综测 queue mixing all 3 subjects without consecutive same-chapter drills', () => {
    const drills: DrillQuestion[] = [
      makeDrill({ id: 'c1', subject: 'calculus', chapter: '函数极限与连续' }),
      makeDrill({ id: 'c2', subject: 'calculus', chapter: '函数极限与连续' }),
      makeDrill({ id: 'c3', subject: 'calculus', chapter: '常微分方程' }),
      makeDrill({ id: 'c4', subject: 'calculus', chapter: '曲线曲面积分' }),
      makeDrill({ id: 'l1', subject: 'linear', chapter: '行列式' }),
      makeDrill({ id: 'l2', subject: 'linear', chapter: '特征值与特征向量' }),
      makeDrill({ id: 'p1', subject: 'probability', chapter: '数字特征' }),
      makeDrill({ id: 'p2', subject: 'probability', chapter: '参数估计' }),
    ];

    const mistakeMap: Record<string, MistakeRecord> = {
      l2: {
        itemId: 'l2',
        itemType: 'drill',
        subject: 'linear',
        chapter: '特征值与特征向量',
        reason: 'formula',
        wrongCount: 3,
        resolved: false,
        note: '',
        illusionFlag: true,
        firstWrongAt: 1000,
        lastWrongAt: 2000,
        updatedAt: 2000,
      },
    };

    const queue = buildBlindZongceQueue(drills, mistakeMap, {}, 8);
    expect(queue).toHaveLength(8);

    // High-confidence illusion mistake must be prioritized first!
    expect(queue[0].id).toBe('l2');

    // Mixes all 3 subjects
    const subjects = new Set(queue.map((q) => q.subject));
    expect(subjects.has('calculus')).toBe(true);
    expect(subjects.has('linear')).toBe(true);
    expect(subjects.has('probability')).toBe(true);

    // Zero consecutive questions from the same chapter!
    for (let i = 1; i < queue.length; i++) {
      expect(queue[i].chapter).not.toBe(queue[i - 1].chapter);
    }
  });
});

describe('v2.0 Calibration & Generated Solve Persistence', () => {
  beforeEach(async () => {
    await db.open();
    await clearAllUserData();
    useMathStore.setState({
      dailyStatsMap: {},
      mistakesMap: {},
      celebrationEvent: null,
    });
  });

  it('persists sureCorrectCount, sureWrongCount, generatedSolvedCount, and illusionFlag through backup export/import', async () => {
    await recordCalibrationStat(true, true);
    await recordCalibrationStat(true, false);
    await recordCalibrationStat(false, false); // non-sure doesn't increment sure* counters
    await recordGeneratedSolveStat(true);
    await recordGeneratedSolveStat(true);

    await useMathStore.getState().logMistake('d-calc-001', 'drill', 'calculus', '极限', 'concept');
    await markMistakeCalibration('d-calc-001', 'sure', false);

    const today = useMathStore.getState().getTodayStats();
    expect(today.sureCorrectCount).toBe(1);
    expect(today.sureWrongCount).toBe(1);
    expect(today.generatedSolvedCount).toBe(2);
    expect(useMathStore.getState().mistakesMap['d-calc-001'].confidence).toBe('sure');
    expect(useMathStore.getState().mistakesMap['d-calc-001'].illusionFlag).toBe(true);

    // Round-trip through BackupPayload export & merge import
    const backup = await exportBackup();
    await clearAllUserData();
    await importBackup(backup, 'merge');

    const restoredStats = await db.dailyStats.toArray();
    expect(restoredStats[0].sureCorrectCount).toBe(1);
    expect(restoredStats[0].sureWrongCount).toBe(1);
    expect(restoredStats[0].generatedSolvedCount).toBe(2);

    const restoredMistake = await db.mistakes.get('d-calc-001');
    expect(restoredMistake?.confidence).toBe('sure');
    expect(restoredMistake?.illusionFlag).toBe(true);
  });
});
