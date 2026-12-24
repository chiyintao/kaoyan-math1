import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAllUserData, db, getLocalDateKey } from '@/db/database';
import { playEffect, soundEngine } from '@/audio/soundEngine';
import { clearCorpusCache, resolveCorpusUrl, searchAllCorpus, searchFormulas } from '@/engine/corpusLoader';
import { createEmptyDailyStats, useMathStore } from '@/stores/useMathStore';
import type {
  DrillQuestion,
  FormulaCard,
  MethodPlaybook,
  PitfallTrap,
  SzuRoadmapData,
} from '@/types';

const MOCK_FORMULAS: FormulaCard[] = [
  {
    id: 'f-calc-001',
    title: '泰勒中值定理与常用展开',
    subject: 'calculus',
    chapter: '导数与微分中值',
    examFreq: 'S',
    promptLatex: '\\sin x = ?',
    answerLatex: 'x - \\frac{x^3}{6} + o(x^3)',
    conditions: ['x \\to 0'],
    intuition: '用多项式局部逼近光滑曲线',
    example: { problemLatex: '\\lim_{x\\to 0}\\frac{x-\\sin x}{x^3}', solutionLatex: '\\frac{1}{6}', takeaway: '加减法优先泰勒展开' },
    tags: ['泰勒', '极限'],
  },
  {
    id: 'f-calc-002',
    title: '斯托克斯公式',
    subject: 'calculus',
    chapter: '曲面积分',
    examFreq: 'S',
    math1Exclusive: true,
    promptLatex: '\\oint_{\\Gamma} Pdx+Qdy+Rdz',
    answerLatex: '\\iint_{\\Sigma} (\\nabla \\times \\vec{F})\\cdot d\\vec{S}',
    conditions: ['定向遵循右手法则'],
    intuition: '空间曲线环量等于旋度通量',
    example: { problemLatex: '空间圆周积分', solutionLatex: '转化为平面面积分', takeaway: '数一独有高频大题' },
    tags: ['场论', '数一专属'],
  },
  {
    id: 'f-lin-001',
    title: '实对称矩阵正交对角化',
    subject: 'linear',
    chapter: '特征值与二次型',
    examFreq: 'S',
    promptLatex: 'A^T = A \\implies Q^T A Q = ?',
    answerLatex: '\\Lambda',
    conditions: ['$A$ 为实对称矩阵'],
    intuition: '不同特征值对应的特征向量正交',
    example: { problemLatex: '化二次型为标准形', solutionLatex: '施密特正交化并单位化', takeaway: '线代压轴必考' },
    tags: ['实对称', '正交矩阵'],
  },
  {
    id: 'f-prob-001',
    title: 't 分布构造定义',
    subject: 'probability',
    chapter: '三大抽样分布',
    examFreq: 'A',
    promptLatex: 'T = \\frac{X}{\\sqrt{Y/n}}',
    answerLatex: 'T \\sim t(n)',
    conditions: ['$X\\sim N(0,1)$, $Y\\sim \\chi^2(n)$ 且相互独立'],
    intuition: '未知方差替代后的厚尾正态',
    example: { problemLatex: '双侧置信区间', solutionLatex: '使用 t_{\\alpha/2}(n-1)', takeaway: '识别独立与自由度' },
    tags: ['抽样分布'],
  },
];

const MOCK_METHODS: MethodPlaybook[] = [
  {
    id: 'm-calc-001',
    title: '0/0 型未定式泰勒展开定阶法',
    subject: 'calculus',
    chapter: '极限与连续',
    examFreq: 'S',
    triggerSignals: ['分子分母出现加减抵消', '含 sin/tan/ln/e^x 复合'],
    steps: [{ stepTitle: '定分母阶数', explanation: '展开至与分母同阶' }],
    classicExample: {
      prompt: '求极限',
      steps: [{ label: '展开', content: '使用三阶展开' }],
      answerLatex: '\\frac{1}{6}',
    },
    pitfalls: ['展开阶数不够导致漏项'],
    tags: ['泰勒'],
  },
];

const MOCK_DRILLS: DrillQuestion[] = [
  {
    id: 'd-calc-001',
    subject: 'calculus',
    chapter: '极限与连续',
    type: 'choice',
    difficulty: 2,
    examFreq: 'S',
    szuTier: 'must',
    stem: '求 $\\lim_{x\\to 0}\\frac{x-\\sin x}{x^3}$ 的值。',
    options: [
      { key: 'A', text: '$\\frac{1}{6}$' },
      { key: 'B', text: '$\\frac{1}{3}$' },
      { key: 'C', text: '$\\frac{1}{2}$' },
      { key: 'D', text: '$1$' },
    ],
    answer: 'A',
    hint: '对 $\\sin x$ 展开到三阶',
    solutionSteps: ['$\\sin x = x - x^3/6 + o(x^3)$', '极限为 $1/6$'],
    mistakeTags: ['泰勒展开'],
    relatedFormulaIds: ['f-calc-001'],
  },
];

const MOCK_PITFALLS: PitfallTrap[] = [
  {
    id: 'p-calc-001',
    subject: 'calculus',
    chapter: '多元微分学',
    title: '偏导数存在能否推出连续',
    examFreq: 'S',
    statement: '二元函数在某点两个一阶偏导数均存在，则函数在该点必连续。',
    isTrue: false,
    myth: '误将一元可导必连续类比到多元偏导数',
    truth: '偏导数仅刻画沿坐标轴方向的变化率，不能保证沿任意路径趋近时极限存在',
    counterexampleLatex: 'f(x,y) = \\frac{xy}{x^2+y^2}\\,(x^2+y^2\\neq 0),\\; f(0,0)=0',
    examTip: '可微才必连续且偏导存在',
  },
];

const MOCK_SZU: SzuRoadmapData = {
  university: '深圳大学',
  colleges: [
    {
      name: '计算机与软件学院',
      majors: ['计算机科学与技术'],
      typicalMathTarget: 120,
      recentLineNote: '请以深圳大学研招网最新简章为准',
    },
  ],
  scoreTiers: [
    {
      targetScore: 120,
      label: '稳妥上岸',
      choiceBlankGoal: 65,
      bigQuestionGoal: 55,
      calculusGoal: 68,
      linearGoal: 26,
      probabilityGoal: 26,
      strategy: '选填稳拿65+，线代概率大题全拿',
    },
  ],
  phases: [{ id: 'p1', name: '基础阶段', months: '3-6月', focus: '概念与公式', milestones: ['完成一轮公式'] }],
  examTimePlan: [
    { section: '选择题', questions: '10题', points: 50, minutes: 45, tactic: '特值与排除法' },
  ],
};

function stubCorpusFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('data/formulas.json')) return new Response(JSON.stringify(MOCK_FORMULAS), { status: 200 });
    if (url.endsWith('data/methods.json')) return new Response(JSON.stringify(MOCK_METHODS), { status: 200 });
    if (url.endsWith('data/drills.json')) return new Response(JSON.stringify(MOCK_DRILLS), { status: 200 });
    if (url.endsWith('data/pitfalls.json')) return new Response(JSON.stringify(MOCK_PITFALLS), { status: 200 });
    if (url.endsWith('data/szu_roadmap.json')) return new Response(JSON.stringify(MOCK_SZU), { status: 200 });
    return new Response('Not Found', { status: 404 });
  });
}

describe('useMathStore, corpusLoader & habit systems', () => {
  beforeEach(async () => {
    await db.open();
    await clearAllUserData();
    clearCorpusCache();
    useMathStore.setState({
      initialized: false,
      isLoading: false,
      loadError: null,
      route: 'dashboard',
      focusedItemId: null,
      activeSubjectFilter: 'all',
      formulas: [],
      formulaById: {},
      methods: [],
      methodById: {},
      drills: [],
      drillById: {},
      pitfalls: [],
      pitfallById: {},
      szuRoadmap: null,
      progressMap: {},
      mistakesMap: {},
      dailyStatsMap: {},
      recentLogs: [],
      notesMap: {},
      bookmarksMap: {},
      undoStack: [],
      pendingSessionConfig: null,
      celebrationEvent: null,
      toastMessage: null,
    });
    vi.stubGlobal('fetch', stubCorpusFetch());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hydrates full corpus, syncs theme to documentElement, and supports fast search', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    expect(st.initialized).toBe(true);
    expect(st.formulas).toHaveLength(4);
    expect(st.formulaById['f-calc-002'].math1Exclusive).toBe(true);
    expect(st.szuRoadmap?.university).toBe('深圳大学');
    expect(document.documentElement.dataset.theme).toBe('paper');

    await st.updateSettings({ theme: 'midnight' });
    expect(document.documentElement.dataset.theme).toBe('midnight');

    // Corpus search helpers
    expect(searchFormulas(st.formulas, { query: '斯托克斯', math1Only: true })).toHaveLength(1);
    const hits = searchAllCorpus(
      { formulas: st.formulas, methods: st.methods, drills: st.drills, pitfalls: st.pitfalls },
      '泰勒',
    );
    expect(hits.length).toBeGreaterThanOrEqual(3);
  });

  it('records FSRS formula review and supports clean Undo rollback across DB & DailyStats', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    const prog = await st.recordFormulaReview('f-calc-001', 3, 'formula', 4200);
    expect(prog.reps).toBe(1);
    expect(useMathStore.getState().undoStack).toHaveLength(1);
    expect(useMathStore.getState().getTodayStats().newFormulasCount).toBe(1);
    expect(useMathStore.getState().getTodayStats().correctCount).toBe(1);

    const undone = await useMathStore.getState().undoLastReview();
    expect(undone).toBe(true);
    expect(useMathStore.getState().progressMap['f-calc-001']).toBeUndefined();
    expect(useMathStore.getState().getTodayStats().newFormulasCount).toBe(0);
    expect(useMathStore.getState().getTodayStats().correctCount).toBe(0);
    expect(await useMathStore.getState().undoLastReview()).toBe(false);
  });

  it('supports starring, mastering, pushing to study queue, notes, bookmarks, and Pomodoro', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    expect(await st.toggleStarred('f-lin-001')).toBe(true);
    expect(await st.toggleMastered('f-lin-001')).toBe(true);
    expect(useMathStore.getState().progressMap['f-lin-001'].status).toBe('mastered');

    // Pushing to study unmasters and schedules due now
    const pushed = await st.pushFormulaToStudy('f-lin-001');
    expect(pushed.mastered).toBe(false);
    expect(useMathStore.getState().getTodayQueue('linear').dueIds).toContain('f-lin-001');

    await st.saveItemNote('f-lin-001', '正交矩阵满足 Q^T = Q^{-1}');
    expect(useMathStore.getState().notesMap['f-lin-001']).toBe('正交矩阵满足 Q^T = Q^{-1}');

    expect(await st.toggleBookmark('m-calc-001', 'method')).toBe(true);
    expect(useMathStore.getState().bookmarksMap['m-calc-001']).toBeDefined();

    await st.recordPomodoroComplete(25 * 60_000);
    expect(useMathStore.getState().getTodayStats().pomodoroCount).toBe(1);
  });

  it('auto-logs mistakes on wrong drill/pitfall attempts and supports mistake lifecycle', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    await st.recordDrillAttempt('d-calc-001', false, 'formula', 8000);
    await st.recordPitfallAttempt('p-calc-001', false, 'concept', 3500);

    expect(useMathStore.getState().mistakesMap['d-calc-001'].reason).toBe('formula');
    expect(useMathStore.getState().mistakesMap['p-calc-001'].itemType).toBe('pitfall');
    expect(useMathStore.getState().getQueueSummary().unresolvedMistakesCount).toBe(2);

    await st.updateMistakeReason('d-calc-001', 'calculation', '泰勒展开系数写错');
    expect(useMathStore.getState().mistakesMap['d-calc-001'].note).toBe('泰勒展开系数写错');

    expect(await st.toggleMistakeResolved('d-calc-001')).toBe(true);
    expect(useMathStore.getState().getQueueSummary().unresolvedMistakesCount).toBe(1);

    await st.removeMistake('p-calc-001');
    expect(useMathStore.getState().mistakesMap['p-calc-001']).toBeUndefined();
  });

  it('applies pace presets, onboarding, one-shot pendingSessionConfig, and micro-goal celebration', async () => {
    await useMathStore.getState().initializeApp();
    const st = useMathStore.getState();

    await st.applyPacePreset('gentle');
    expect(useMathStore.getState().settings.dailyNewLimit).toBe(8);
    expect(useMathStore.getState().settings.microGoalItems).toBe(3);

    await st.applyPacePreset('sprint');
    expect(useMathStore.getState().settings.dailyNewLimit).toBe(25);
    expect(useMathStore.getState().settings.microGoalItems).toBe(8);

    await st.completeOnboarding({ targetScore: 135, microGoalItems: 2 });
    expect(useMathStore.getState().settings.onboardingDone).toBe(true);
    expect(useMathStore.getState().settings.targetScore).toBe(135);

    // One-shot pending session config
    st.navigate('formulas', { sessionLimit: 5, deck: 'tier-s' });
    const consumed = useMathStore.getState().consumePendingSessionConfig();
    expect(consumed?.limit).toBe(5);
    expect(useMathStore.getState().consumePendingSessionConfig()).toBeNull();

    // Completing 2 items triggers automatic daily micro-goal celebration
    await useMathStore.getState().recordFormulaReview('f-calc-001', 3);
    expect(useMathStore.getState().celebrationEvent).toBeNull();
    await useMathStore.getState().recordFormulaReview('f-calc-002', 3);
    expect(useMathStore.getState().celebrationEvent?.kind).toBe('daily');
  });

  it('protects streaks with Streak Freeze shields and evaluates all 8 SZU achievements', async () => {
    await useMathStore.getState().initializeApp();

    const now = new Date();
    const keyOffset = (delta: number) =>
      getLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta));

    // Active 2 days ago and 3 days ago, missed ONLY yesterday -> 1 freeze shield protects!
    const twoDaysAgo = keyOffset(-2);
    const threeDaysAgo = keyOffset(-3);
    useMathStore.setState((s) => ({
      dailyStatsMap: {
        ...s.dailyStatsMap,
        [threeDaysAgo]: { ...createEmptyDailyStats(threeDaysAgo), newFormulasCount: 5, streakActive: true },
        [twoDaysAgo]: { ...createEmptyDailyStats(twoDaysAgo), newFormulasCount: 5, streakActive: true },
      },
      settings: { ...s.settings, streakFreezes: 1, microGoalItems: 3 },
    }));

    const beforeCheckin = useMathStore.getState().getEffectiveStreakInfo();
    expect(beforeCheckin.frozeYesterday).toBe(true);
    expect(beforeCheckin.streakDays).toBe(2);

    // Reviewing 1 formula today consumes shield for yesterday and extends streak to 3!
    await useMathStore.getState().recordFormulaReview('f-calc-001', 3);
    const afterCheckin = useMathStore.getState().getEffectiveStreakInfo();
    expect(afterCheckin.streakDays).toBe(3);
    expect(afterCheckin.freezesAvailable).toBe(0);
    expect(useMathStore.getState().settings.lastFreezeUsedDate).toBe(keyOffset(-1));

    // All 8 achievements exist and first-formula is unlocked
    const achievements = useMathStore.getState().getAchievements();
    expect(achievements).toHaveLength(8);
    expect(achievements.find((a) => a.id === 'first-formula')?.unlocked).toBe(true);
    expect(achievements.find((a) => a.id === 'streak-7')?.unlocked).toBe(false);
  });

  it('computes 3-subject mastery breakdown cleanly', async () => {
    await useMathStore.getState().initializeApp();
    await useMathStore.getState().recordFormulaReview('f-calc-001', 4);
    await useMathStore.getState().toggleMastered('f-calc-001');
    await useMathStore.getState().recordDrillAttempt('d-calc-001', false, 'careless');

    const mastery = useMathStore.getState().getSubjectMastery();
    expect(mastery.calculus.total).toBe(2);
    expect(mastery.calculus.studied).toBe(1);
    expect(mastery.calculus.mastered).toBe(1);
    expect(mastery.calculus.mistakes).toBe(1);
    expect(mastery.linear.total).toBe(1);
    expect(mastery.probability.total).toBe(1);
  });

  it('keeps soundEngine silently safe in jsdom and resolves subpath-safe corpus URLs', () => {
    expect(() => {
      playEffect('flip', true);
      playEffect('correct', true);
      playEffect('wrong', false);
      soundEngine.playEffect('pomodoro', true);
      soundEngine.playEffect('complete', true);
      soundEngine.playEffect('tick', true);
    }).not.toThrow();

    const url = resolveCorpusUrl('data/formulas.json');
    expect(url.endsWith('/data/formulas.json')).toBe(true);
  });

  it('retries corpus initialization cleanly after a transient fetch failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Server Error', { status: 500 })),
    );
    await useMathStore.getState().initializeApp();
    expect(useMathStore.getState().initialized).toBe(false);
    expect(useMathStore.getState().loadError).toBeTruthy();

    vi.stubGlobal('fetch', stubCorpusFetch());
    await useMathStore.getState().retryInitialize();
    expect(useMathStore.getState().initialized).toBe(true);
    expect(useMathStore.getState().loadError).toBeNull();
  });

  it('caps undo stack at 20 steps and awards a bonus shield at 7-day streak', async () => {
    await useMathStore.getState().initializeApp();

    // Seed 6 consecutive past days (days -6..-1)
    const now = new Date();
    const keyOffset = (delta: number) =>
      getLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta));
    const pastStats: Record<string, ReturnType<typeof createEmptyDailyStats>> = {};
    for (let d = -6; d <= -1; d++) {
      const k = keyOffset(d);
      pastStats[k] = { ...createEmptyDailyStats(k), newFormulasCount: 5, streakActive: true };
    }
    useMathStore.setState((s) => ({
      dailyStatsMap: pastStats,
      settings: { ...s.settings, streakFreezes: 1, lastFreezeEarnedStreak: 0 },
    }));

    // Perform 22 reviews -> triggers 7-day bonus shield AND verifies 20-step undo cap
    for (let i = 0; i < 22; i++) {
      await useMathStore.getState().recordFormulaReview('f-calc-001', 3);
    }

    expect(useMathStore.getState().undoStack).toHaveLength(20);
    expect(useMathStore.getState().settings.streakFreezes).toBe(2);
    expect(useMathStore.getState().settings.lastFreezeEarnedStreak).toBe(7);
    expect(useMathStore.getState().getEffectiveStreakInfo().streakDays).toBe(7);
    expect(
      useMathStore.getState().getAchievements().find((a) => a.id === 'streak-7')?.unlocked,
    ).toBe(true);
  });
});
