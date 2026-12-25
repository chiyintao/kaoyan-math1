import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type FSRS,
  type Grade,
} from 'ts-fsrs';
import type {
  ForecastDay,
  FsrsScheduleState,
  FSRSStateCode,
  IMathFsrsEngine,
  ReviewRating,
  SchedulingPreviewMap,
} from '@/types';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

/**
 * Math-native re-solving / weak-theorem review ratings (zero flashcard/vocab copy).
 */
export const REVIEW_RATING_META: Record<
  ReviewRating,
  { label: string; shortcut: '1' | '2' | '3' | '4' }
> = {
  1: { label: '还没懂', shortcut: '1' },
  2: { label: '磕绊做对', shortcut: '2' },
  3: { label: '顺利拿下', shortcut: '3' },
  4: { label: '彻底吃透', shortcut: '4' },
};

const schedulerCache = new Map<number, FSRS>();

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function clampRetention(retention: number): number {
  if (!Number.isFinite(retention)) return 0.9;
  return Number(Math.min(0.97, Math.max(0.8, retention)).toFixed(2));
}

function getScheduler(requestRetention: number): FSRS {
  const clamped = clampRetention(requestRetention);
  const cached = schedulerCache.get(clamped);
  if (cached) return cached;

  // Single 10m relearning step for failed re-solves, then day-scale math review intervals.
  const params = generatorParameters({
    request_retention: clamped,
    maximum_interval: 36500,
    enable_fuzz: true,
    enable_short_term: true,
    learning_steps: ['10m'],
    relearning_steps: ['10m'],
  });
  const instance = fsrs(params);
  schedulerCache.set(clamped, instance);
  return instance;
}

function toFsrsStateCode(state: State): FSRSStateCode {
  switch (state) {
    case State.New:
      return 0;
    case State.Learning:
      return 1;
    case State.Review:
      return 2;
    case State.Relearning:
      return 3;
    default:
      return 0;
  }
}

function toFsrsGrade(rating: ReviewRating): Grade {
  switch (rating) {
    case 1:
      return Rating.Again;
    case 2:
      return Rating.Hard;
    case 3:
      return Rating.Good;
    case 4:
      return Rating.Easy;
  }
}

function toFsrsCard(schedule: FsrsScheduleState): Card {
  const card: Card = {
    due: new Date(schedule.due),
    stability: schedule.stability,
    difficulty: schedule.difficulty,
    scheduled_days: schedule.scheduledDays,
    learning_steps: schedule.learningSteps,
    reps: schedule.reps,
    lapses: schedule.lapses,
    state: schedule.state as State,
  };
  if (schedule.lastReviewedAt !== null) {
    card.last_review = new Date(schedule.lastReviewedAt);
  }
  return card;
}

function fromFsrsCard(card: Card, lastReviewedAt: number | null): FsrsScheduleState {
  return {
    due: card.due.getTime(),
    stability: Number(card.stability.toFixed(4)),
    difficulty: Number(card.difficulty.toFixed(4)),
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: toFsrsStateCode(card.state),
    lastReviewedAt,
  };
}

/**
 * Creates a fresh FSRS-6 schedule state for a newly logged mistake or bookmarked weak theorem.
 */
export function createInitialSchedule(now: number = Date.now()): FsrsScheduleState {
  const empty = createEmptyCard(new Date(now));
  return fromFsrsCard(empty, null);
}

/**
 * Formats an FSRS scheduling interval into readable Chinese math-review wording.
 */
export function formatInterval(nextDue: number, now: number = Date.now()): string {
  const diffMs = Math.max(0, nextDue - now);
  if (diffMs < MS_PER_MINUTE) {
    return '不到 1 分钟';
  }
  if (diffMs < MS_PER_HOUR) {
    const mins = Math.max(1, Math.round(diffMs / MS_PER_MINUTE));
    return `${mins} 分钟`;
  }
  if (diffMs < MS_PER_DAY) {
    const hours = Math.max(1, Math.round(diffMs / MS_PER_HOUR));
    return `${hours} 小时`;
  }
  const days = diffMs / MS_PER_DAY;
  if (days < 30) {
    return `${Math.max(1, Math.round(days))} 天`;
  }
  if (days < 365) {
    const months = (days / 30).toFixed(1).replace(/\.0$/, '');
    return `${months} 个月`;
  }
  const years = (days / 365).toFixed(1).replace(/\.0$/, '');
  return `${years} 年`;
}

/**
 * Previews the 4 FSRS-6 rating outcomes for a MistakeRecord or WeakTheoremRecord.
 */
export function previewRatings(
  schedule: FsrsScheduleState | null,
  requestRetention: number,
  now: number = Date.now(),
): SchedulingPreviewMap {
  const base = schedule ?? createInitialSchedule(now);
  const scheduler = getScheduler(requestRetention);
  const recordLog = scheduler.repeat(toFsrsCard(base), new Date(now));

  const ratings: readonly ReviewRating[] = [1, 2, 3, 4];
  const previews = {} as SchedulingPreviewMap;

  for (const rating of ratings) {
    const grade = toFsrsGrade(rating);
    const outcome = recordLog[grade];
    const nextFsrs = fromFsrsCard(outcome.card, now);
    const meta = REVIEW_RATING_META[rating];

    previews[rating] = {
      rating,
      label: meta.label,
      shortcut: meta.shortcut,
      intervalLabel: formatInterval(nextFsrs.due, now),
      nextDue: nextFsrs.due,
      scheduledDays: nextFsrs.scheduledDays,
      nextFsrs,
    };
  }

  return previews;
}

/**
 * Applies a single FSRS-6 rating review to a mistake or weak theorem schedule.
 */
export function applyReview(
  schedule: FsrsScheduleState | null,
  rating: ReviewRating,
  requestRetention: number,
  now: number = Date.now(),
): {
  nextFsrs: FsrsScheduleState;
  prevState: FsrsScheduleState['state'];
  prevDue: number;
} {
  const base = schedule ?? createInitialSchedule(now);
  const scheduler = getScheduler(requestRetention);
  const grade = toFsrsGrade(rating);
  const outcome = scheduler.next(toFsrsCard(base), new Date(now), grade);
  const nextFsrs = fromFsrsCard(outcome.card, now);

  return {
    nextFsrs,
    prevState: base.state,
    prevDue: base.due,
  };
}

/**
 * Returns estimated memory retrievability in `[0, 1]` at timestamp `now`.
 */
export function getRetrievability(
  schedule: FsrsScheduleState,
  now: number = Date.now(),
): number {
  if (schedule.state === 0 || schedule.stability <= 0 || schedule.lastReviewedAt === null) {
    return 0;
  }
  if (now <= schedule.lastReviewedAt) {
    return 1;
  }
  const scheduler = getScheduler(0.9);
  const raw = scheduler.retrievability(toFsrsCard(schedule), new Date(now));
  if (!Number.isFinite(raw)) return 0;
  return Math.min(1, Math.max(0, raw));
}

/**
 * Returns true if the mistake or weak theorem schedule is due for re-solving / review at `now`.
 */
export function isDue(schedule: FsrsScheduleState, now: number = Date.now()): boolean {
  return schedule.due <= now;
}

/**
 * Builds an N-day forecast of upcoming mistake + weak-theorem reviews.
 * Overdue and today's due items are bundled into day 0 ("今天").
 */
export function getReviewForecast(
  schedules: FsrsScheduleState[],
  days: number = 14,
  now: number = Date.now(),
): ForecastDay[] {
  const safeDays = Math.max(1, Math.min(60, Math.round(days)));
  const nowDate = new Date(now);
  const todayStart = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
  ).getTime();

  const counts = new Array<number>(safeDays).fill(0);

  for (const sched of schedules) {
    if (sched.due <= todayStart + MS_PER_DAY - 1) {
      counts[0] += 1;
    } else {
      const offset = Math.floor((sched.due - todayStart) / MS_PER_DAY);
      if (offset >= 1 && offset < safeDays) {
        counts[offset] += 1;
      }
    }
  }

  const forecast: ForecastDay[] = [];
  let cumulative = 0;
  for (let i = 0; i < safeDays; i++) {
    const dayDate = new Date(todayStart + i * MS_PER_DAY);
    const dateKey = formatLocalDateKey(dayDate);
    const label =
      i === 0
        ? '今天'
        : i === 1
          ? '明天'
          : `${dayDate.getMonth() + 1}/${dayDate.getDate()}`;
    cumulative += counts[i];
    forecast.push({
      date: dateKey,
      label,
      dueCount: counts[i],
      cumulativeCount: cumulative,
    });
  }

  return forecast;
}

export const fsrsEngine: IMathFsrsEngine = {
  createInitialSchedule,
  previewRatings,
  applyReview,
  getRetrievability,
  isDue,
  formatInterval,
  getReviewForecast,
};
