import { describe, expect, it } from 'vitest';
import {
  applyReview,
  buildFormulaQueue,
  buildStudyQueue,
  createInitialProgress,
  estimateDailyWorkload,
  formatInterval,
  fsrsEngine,
  getExamQuotaPlan,
  getForgettingCurveData,
  getRetrievability,
  getReviewForecast,
  isDue,
  previewRatings,
} from '@/engine/fsrsEngine';
import type { FormulaCard, FormulaProgress } from '@/types';

const BASE_TIME = new Date(2026, 5, 15, 10, 0, 0).getTime();
const DAY_MS = 86_400_000;

function makeFormula(overrides: Partial<FormulaCard> & { id: string }): FormulaCard {
  return {
    title: `公式 ${overrides.id}`,
    subject: 'calculus',
    chapter: '极限与连续',
    examFreq: 'A',
    promptLatex: '\\lim_{x \\to 0} \\frac{\\sin x}{x}',
    answerLatex: '= 1',
    conditions: ['x \\to 0'],
    intuition: '单位圆弧长与弦长等价',
    example: {
      problemLatex: '\\lim_{x\\to 0}\\frac{\\sin 2x}{x}',
      solutionLatex: '= 2',
      takeaway: '等价无穷小替换',
    },
    tags: ['极限'],
    ...overrides,
  };
}

describe('fsrsEngine (ts-fsrs@6.0.1)', () => {
  it('previews all 4 ratings with v2.8 labels and single 10m short-term step', () => {
    const previews = previewRatings(null, 'f-calc-001', 0.9, 5, BASE_TIME);

    expect(previews[1].label).toBe('忘了');
    expect(previews[2].label).toBe('模糊');
    expect(previews[3].label).toBe('认识');
    expect(previews[4].label).toBe('太简单');
    expect([previews[1].shortcut, previews[2].shortcut, previews[3].shortcut, previews[4].shortcut]).toEqual([
      '1',
      '2',
      '3',
      '4',
    ]);

    // Again on New card schedules to single 10m learning step
    expect(previews[1].nextDue - BASE_TIME).toBe(10 * 60_000);
    expect(previews[1].intervalLabel).toBe('10 分钟');
    // Easy jumps straight to >= 1 day Review
    expect(previews[4].nextDue).toBeGreaterThan(previews[3].nextDue);
    expect(previews[4].nextProgress.state).toBe(2);
  });

  it('grows stability & intervals across repeated Good reviews and computes retrievability', () => {
    let progress: FormulaProgress | null = null;
    let now = BASE_TIME;

    // 1st review: Good
    const r1 = applyReview(progress, 'f-calc-001', 3, 'formula', 3500, 0.9, 5, now);
    progress = r1.nextProgress;
    expect(r1.reviewLog.isCorrect).toBe(true);
    expect(progress.reps).toBe(1);
    expect(progress.correctCount).toBe(1);
    expect(progress.stability).toBeGreaterThan(0);
    expect(getRetrievability(progress, now)).toBe(1);

    // 2nd review at due time: Good
    now = progress.due;
    const r2 = applyReview(progress, 'f-calc-001', 3, 'formula', 2800, 0.9, 5, now);
    progress = r2.nextProgress;
    expect(progress.reps).toBe(2);
    expect(progress.state).toBe(2);

    // 3rd review at due time: Good -> stability & interval increase
    const prevStability = progress.stability;
    now = progress.due;
    const r3 = applyReview(progress, 'f-calc-001', 3, 'formula', 2200, 0.9, 5, now);
    expect(r3.nextProgress.stability).toBeGreaterThan(prevStability);

    // Retrievability decays monotonically as time passes
    const retDay1 = getRetrievability(r3.nextProgress, now + DAY_MS);
    const retDay10 = getRetrievability(r3.nextProgress, now + 10 * DAY_MS);
    expect(retDay1).toBeLessThanOrEqual(1);
    expect(retDay1).toBeGreaterThan(retDay10);
    expect(retDay10).toBeGreaterThan(0);
  });

  it('flags a formula as leech once lapses reach leechThreshold', () => {
    let now = BASE_TIME;
    // Graduate card to Review via Easy
    let prog = applyReview(null, 'f-lin-001', 4, 'formula', 1000, 0.9, 2, now).nextProgress;
    expect(prog.state).toBe(2);
    expect(prog.leech).toBe(false);

    // Lapse 1
    now = prog.due;
    prog = applyReview(prog, 'f-lin-001', 1, 'formula', 1500, 0.9, 2, now).nextProgress;
    expect(prog.lapses).toBe(1);
    expect(prog.leech).toBe(false);
    expect(prog.status).toBe('relearning');

    // Recover back to Review then Lapse 2 -> hits threshold 2
    now = prog.due;
    prog = applyReview(prog, 'f-lin-001', 3, 'formula', 1500, 0.9, 2, now).nextProgress;
    now = prog.due;
    prog = applyReview(prog, 'f-lin-001', 1, 'formula', 1500, 0.9, 2, now).nextProgress;
    expect(prog.lapses).toBe(2);
    expect(prog.leech).toBe(true);
  });

  it('distinguishes untouched new cards, mastered cards, and due cards in isDue', () => {
    const fresh = createInitialProgress('f-1', BASE_TIME);
    expect(isDue(fresh, BASE_TIME + 1000)).toBe(false);
    expect(getRetrievability(fresh, BASE_TIME)).toBe(0);

    const reviewed = applyReview(fresh, 'f-1', 1, 'formula', 1000, 0.9, 5, BASE_TIME).nextProgress;
    expect(isDue(reviewed, BASE_TIME + 5 * 60_000)).toBe(false);
    expect(isDue(reviewed, BASE_TIME + 11 * 60_000)).toBe(true);

    const mastered: FormulaProgress = { ...reviewed, mastered: true, status: 'mastered' };
    expect(isDue(mastered, BASE_TIME + 100 * DAY_MS)).toBe(false);
  });

  it('formats intervals cleanly from seconds to years', () => {
    expect(formatInterval(BASE_TIME + 20_000, BASE_TIME)).toBe('不到 1 分钟');
    expect(formatInterval(BASE_TIME + 10 * 60_000, BASE_TIME)).toBe('10 分钟');
    expect(formatInterval(BASE_TIME + 3 * 3_600_000, BASE_TIME)).toBe('3 小时');
    expect(formatInterval(BASE_TIME + 5 * DAY_MS, BASE_TIME)).toBe('5 天');
    expect(formatInterval(BASE_TIME + 45 * DAY_MS, BASE_TIME)).toBe('1.5 个月');
    expect(formatInterval(BASE_TIME + 400 * DAY_MS, BASE_TIME)).toBe('1.1 年');
  });

  it('builds study queues across decks with frequency priority and daily limits', () => {
    const cards: FormulaCard[] = [
      makeFormula({ id: 'c1', subject: 'calculus', examFreq: 'B' }),
      makeFormula({ id: 'c2', subject: 'calculus', examFreq: 'S', math1Exclusive: true }),
      makeFormula({ id: 'l1', subject: 'linear', examFreq: 'S' }),
      makeFormula({ id: 'p1', subject: 'probability', examFreq: 'A', math1Exclusive: true }),
    ];

    const dueProg: FormulaProgress = {
      ...createInitialProgress('c1', BASE_TIME - 3 * DAY_MS),
      state: 2,
      status: 'review',
      reps: 2,
      due: BASE_TIME - DAY_MS,
      starred: true,
      leech: true,
    };
    const progressMap: Record<string, FormulaProgress> = { c1: dueProg };

    // All deck: due card first, then S-tier new cards before A/B
    const allQ = buildFormulaQueue(cards, progressMap, 'all', 2, 10, 0, 0, BASE_TIME);
    expect(buildStudyQueue).toBe(buildFormulaQueue);
    expect(allQ.dueIds).toEqual(['c1']);
    expect(allQ.newIds).toEqual(['c2', 'l1']); // limited to 2, both S-tier
    expect(allQ.queueIds).toEqual(['c1', 'c2', 'l1']);

    // Math1-exclusive deck
    const m1Q = buildFormulaQueue(cards, progressMap, 'math1-exclusive', 10, 10, 0, 0, BASE_TIME);
    expect(m1Q.queueIds).toEqual(['c2', 'p1']);

    // Due-only deck excludes new cards
    const dueQ = buildFormulaQueue(cards, progressMap, 'due', 10, 10, 0, 0, BASE_TIME);
    expect(dueQ.dueIds).toEqual(['c1']);
    expect(dueQ.newIds).toEqual([]);

    // Starred & leech decks
    expect(buildFormulaQueue(cards, progressMap, 'starred', 10, 10, 0, 0, BASE_TIME).queueIds).toEqual(['c1']);
    expect(buildFormulaQueue(cards, progressMap, 'leech', 10, 10, 0, 0, BASE_TIME).queueIds).toEqual(['c1']);
  });

  it('generates 14-day review forecast with overdue bundled into today', () => {
    const progressMap: Record<string, FormulaProgress> = {
      overdue: {
        ...createInitialProgress('overdue', BASE_TIME),
        state: 2,
        status: 'review',
        reps: 2,
        due: BASE_TIME - 2 * DAY_MS,
      },
      tomorrow: {
        ...createInitialProgress('tomorrow', BASE_TIME),
        state: 2,
        status: 'review',
        reps: 2,
        due: BASE_TIME + DAY_MS,
      },
      day5: {
        ...createInitialProgress('day5', BASE_TIME),
        state: 2,
        status: 'review',
        reps: 2,
        due: BASE_TIME + 5 * DAY_MS,
      },
      mastered: {
        ...createInitialProgress('mastered', BASE_TIME),
        state: 2,
        status: 'mastered',
        mastered: true,
        reps: 4,
        due: BASE_TIME + DAY_MS,
      },
    };

    const forecast = getReviewForecast(progressMap, 14, BASE_TIME);
    expect(forecast).toHaveLength(14);
    expect(forecast[0].label).toBe('今天');
    expect(forecast[1].label).toBe('明天');
    expect(forecast[0].dueCount).toBe(1);
    expect(forecast[1].dueCount).toBe(1);
    expect(forecast[5].dueCount).toBe(1);
    expect(forecast[13].cumulativeCount).toBe(3);
  });

  it('produces dual forgetting curve where FSRS retention stays near target while natural decays', () => {
    const curve = getForgettingCurveData(0.9, 30);
    expect(curve).toHaveLength(31);
    expect(curve[0].naturalRetention).toBe(100);
    expect(curve[30].naturalRetention).toBeLessThan(50);

    for (const pt of curve) {
      expect(pt.fsrsRetention).toBeGreaterThanOrEqual(89);
      expect(pt.fsrsRetention).toBeLessThanOrEqual(100);
    }
    expect(curve[30].fsrsRetention).toBeGreaterThan(curve[30].naturalRetention);
  });

  it('computes exam quota plan and daily workload estimates', () => {
    const plan = getExamQuotaPlan(220, {}, '2026-08-15', 15, BASE_TIME);
    expect(plan.daysLeft).toBeGreaterThan(50);
    expect(plan.unlearnedCount).toBe(220);
    expect(plan.recommendedDailyNew).toBeGreaterThanOrEqual(4);
    expect(plan.status).toBe('relaxed');

    const urgentPlan = getExamQuotaPlan(220, {}, '2026-06-25', 5, BASE_TIME);
    expect(urgentPlan.status).toBe('urgent');

    const light = estimateDailyWorkload(30, 0.85, 8);
    const intense = estimateDailyWorkload(200, 0.96, 25);
    expect(light.loadLevel).toBe('light');
    expect(intense.loadLevel).toBe('intense');
    expect(intense.estimatedDailyReviews).toBeGreaterThan(light.estimatedDailyReviews);

    // Ensure singleton matches named exports
    expect(fsrsEngine.buildFormulaQueue).toBe(buildFormulaQueue);
  });
});
