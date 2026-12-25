import { describe, expect, it } from 'vitest';
import {
  applyReview,
  createInitialSchedule,
  formatInterval,
  fsrsEngine,
  getRetrievability,
  getReviewForecast,
  isDue,
  previewRatings,
} from '@/engine/fsrsEngine';
import type { FsrsScheduleState } from '@/types';

const BASE_TIME = new Date(2026, 5, 15, 10, 0, 0).getTime();
const DAY_MS = 86_400_000;

describe('fsrsEngine — v3.0 Mistake Re-solving & Weak-Theorem FSRS-6 Engine', () => {
  it('previews all 4 math-native ratings with single 10m relearning step and day-scale review intervals', () => {
    const previews = previewRatings(null, 0.9, BASE_TIME);

    expect(previews[1].label).toBe('还没懂');
    expect(previews[2].label).toBe('磕绊做对');
    expect(previews[3].label).toBe('顺利拿下');
    expect(previews[4].label).toBe('彻底吃透');
    expect([
      previews[1].shortcut,
      previews[2].shortcut,
      previews[3].shortcut,
      previews[4].shortcut,
    ]).toEqual(['1', '2', '3', '4']);

    // Rating 1 ("还没懂") schedules single 10-minute short-term relearning step
    expect(previews[1].nextDue - BASE_TIME).toBe(10 * 60_000);
    expect(previews[1].intervalLabel).toBe('10 分钟');

    // Rating 4 ("彻底吃透") graduates straight into day-scale Review state
    expect(previews[4].nextFsrs.state).toBe(2);
    expect(previews[4].nextDue).toBeGreaterThan(previews[3].nextDue);
  });

  it('grows stability across consecutive successful re-solves and decays retrievability over time', () => {
    let sched: FsrsScheduleState | null = null;
    let now = BASE_TIME;

    // 1st review: Good ("顺利拿下")
    const r1 = applyReview(sched, 3, 0.9, now);
    sched = r1.nextFsrs;
    expect(r1.prevState).toBe(0);
    expect(sched.reps).toBe(1);
    expect(sched.stability).toBeGreaterThan(0);
    expect(getRetrievability(sched, now)).toBe(1);

    // 2nd review at due time: Good
    now = sched.due;
    const r2 = applyReview(sched, 3, 0.9, now);
    sched = r2.nextFsrs;
    expect(sched.reps).toBe(2);
    expect(sched.state).toBe(2);

    // 3rd review at due time: Good -> stability strictly grows
    const prevStability = sched.stability;
    now = sched.due;
    const r3 = applyReview(sched, 3, 0.9, now);
    expect(r3.nextFsrs.stability).toBeGreaterThan(prevStability);

    // Retrievability decays monotonically after review
    const retDay1 = getRetrievability(r3.nextFsrs, now + DAY_MS);
    const retDay10 = getRetrievability(r3.nextFsrs, now + 10 * DAY_MS);
    expect(retDay1).toBeLessThanOrEqual(1);
    expect(retDay1).toBeGreaterThan(retDay10);
    expect(retDay10).toBeGreaterThan(0);
  });

  it('drops a failed Review mistake back to 10m Relearning step and increments lapses', () => {
    let now = BASE_TIME;
    // Graduate to Review
    let sched = applyReview(null, 4, 0.9, now).nextFsrs;
    expect(sched.state).toBe(2);
    expect(sched.lapses).toBe(0);

    // Fail re-solve when due -> enters Relearning with 10m step
    now = sched.due;
    const failed = applyReview(sched, 1, 0.9, now);
    sched = failed.nextFsrs;
    expect(failed.prevState).toBe(2);
    expect(sched.state).toBe(3);
    expect(sched.lapses).toBe(1);
    expect(sched.due - now).toBe(10 * 60_000);
  });

  it('treats freshly logged mistakes/weak-theorems as immediately due and respects future due dates', () => {
    const fresh = createInitialSchedule(BASE_TIME);
    expect(isDue(fresh, BASE_TIME)).toBe(true);
    expect(getRetrievability(fresh, BASE_TIME)).toBe(0);

    const reviewed = applyReview(fresh, 1, 0.9, BASE_TIME).nextFsrs;
    expect(isDue(reviewed, BASE_TIME + 5 * 60_000)).toBe(false);
    expect(isDue(reviewed, BASE_TIME + 11 * 60_000)).toBe(true);
  });

  it('formats intervals cleanly from seconds to years', () => {
    expect(formatInterval(BASE_TIME + 20_000, BASE_TIME)).toBe('不到 1 分钟');
    expect(formatInterval(BASE_TIME + 10 * 60_000, BASE_TIME)).toBe('10 分钟');
    expect(formatInterval(BASE_TIME + 3 * 3_600_000, BASE_TIME)).toBe('3 小时');
    expect(formatInterval(BASE_TIME + 5 * DAY_MS, BASE_TIME)).toBe('5 天');
    expect(formatInterval(BASE_TIME + 45 * DAY_MS, BASE_TIME)).toBe('1.5 个月');
    expect(formatInterval(BASE_TIME + 400 * DAY_MS, BASE_TIME)).toBe('1.1 年');
  });

  it('builds a 14-day review forecast bundling overdue items into today', () => {
    const schedules: FsrsScheduleState[] = [
      { ...createInitialSchedule(BASE_TIME), due: BASE_TIME - 2 * DAY_MS, state: 2, reps: 2 },
      { ...createInitialSchedule(BASE_TIME), due: BASE_TIME + DAY_MS, state: 2, reps: 2 },
      { ...createInitialSchedule(BASE_TIME), due: BASE_TIME + 5 * DAY_MS, state: 2, reps: 2 },
      { ...createInitialSchedule(BASE_TIME), due: BASE_TIME + 20 * DAY_MS, state: 2, reps: 2 },
    ];

    const forecast = getReviewForecast(schedules, 14, BASE_TIME);
    expect(forecast).toHaveLength(14);
    expect(forecast[0].label).toBe('今天');
    expect(forecast[1].label).toBe('明天');
    expect(forecast[0].dueCount).toBe(1);
    expect(forecast[1].dueCount).toBe(1);
    expect(forecast[5].dueCount).toBe(1);
    expect(forecast[13].cumulativeCount).toBe(3);

    expect(fsrsEngine.applyReview).toBe(applyReview);
    expect(fsrsEngine.getReviewForecast).toBe(getReviewForecast);
  });
});
