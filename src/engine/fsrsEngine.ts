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
import { getLocalDateKey } from '@/db/database';
import type {
  DeckId,
  ExamFreqTier,
  ExamQuotaRecommendation,
  ForecastDay,
  ForgettingCurvePoint,
  FormulaCard,
  FormulaProgress,
  FormulaStatus,
  FSRSStateCode,
  IMathFsrsEngine,
  ReviewLogEntry,
  ReviewRating,
  SchedulingPreviewMap,
  StudyMode,
} from '@/types';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const DEFAULT_LEECH_THRESHOLD = 5;

const RATING_LABELS: Record<ReviewRating, { label: string; shortcut: '1' | '2' | '3' | '4' }> = {
  1: { label: '忘了', shortcut: '1' },
  2: { label: '模糊', shortcut: '2' },
  3: { label: '认识', shortcut: '3' },
  4: { label: '太简单', shortcut: '4' },
};

const FREQ_RANK: Record<ExamFreqTier, number> = {
  S: 0,
  A: 1,
  B: 2,
  C: 3,
};

const schedulerCache = new Map<number, FSRS>();

function clampRetention(retention: number): number {
  if (!Number.isFinite(retention)) return 0.9;
  return Number(Math.min(0.97, Math.max(0.8, retention)).toFixed(2));
}

function getScheduler(requestRetention: number): FSRS {
  const clamped = clampRetention(requestRetention);
  const cached = schedulerCache.get(clamped);
  if (cached) return cached;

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

function mapStateToStatus(state: FSRSStateCode, mastered: boolean): FormulaStatus {
  if (mastered) return 'mastered';
  switch (state) {
    case 0:
      return 'new';
    case 1:
      return 'learning';
    case 2:
      return 'review';
    case 3:
      return 'relearning';
  }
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

function toFsrsCard(progress: FormulaProgress): Card {
  const card: Card = {
    due: new Date(progress.due),
    stability: progress.stability,
    difficulty: progress.difficulty,
    scheduled_days: progress.scheduledDays,
    learning_steps: progress.learningSteps,
    reps: progress.reps,
    lapses: progress.lapses,
    state: progress.state as State,
  };
  if (progress.lastReviewedAt !== null) {
    card.last_review = new Date(progress.lastReviewedAt);
  }
  return card;
}

export function createInitialProgress(
  formulaId: string,
  now: number = Date.now(),
): FormulaProgress {
  const empty = createEmptyCard(new Date(now));
  return {
    formulaId,
    due: empty.due.getTime(),
    stability: empty.stability,
    difficulty: empty.difficulty,
    scheduledDays: empty.scheduled_days,
    learningSteps: empty.learning_steps,
    reps: empty.reps,
    state: toFsrsStateCode(empty.state),
    status: 'new',
    starred: false,
    mastered: false,
    lapses: empty.lapses,
    leech: false,
    lastReviewedAt: null,
    wrongCount: 0,
    correctCount: 0,
    updatedAt: now,
  };
}

function buildNextProgress(
  base: FormulaProgress,
  nextCard: Card,
  rating: ReviewRating,
  leechThreshold: number,
  now: number,
): FormulaProgress {
  const nextState = toFsrsStateCode(nextCard.state);
  const isCorrect = rating >= 2;
  const nextLapses = nextCard.lapses;
  const threshold = Math.max(2, leechThreshold || DEFAULT_LEECH_THRESHOLD);
  const nextMastered = rating === 1 ? false : base.mastered;

  return {
    ...base,
    due: nextCard.due.getTime(),
    stability: Number(nextCard.stability.toFixed(4)),
    difficulty: Number(nextCard.difficulty.toFixed(4)),
    scheduledDays: nextCard.scheduled_days,
    learningSteps: nextCard.learning_steps,
    reps: nextCard.reps,
    state: nextState,
    status: mapStateToStatus(nextState, nextMastered),
    mastered: nextMastered,
    lapses: nextLapses,
    leech: base.leech || nextLapses >= threshold,
    lastReviewedAt: now,
    wrongCount: base.wrongCount + (isCorrect ? 0 : 1),
    correctCount: base.correctCount + (isCorrect ? 1 : 0),
    updatedAt: now,
  };
}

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

export function previewRatings(
  progress: FormulaProgress | null,
  formulaId: string,
  requestRetention: number,
  leechThreshold: number = DEFAULT_LEECH_THRESHOLD,
  now: number = Date.now(),
): SchedulingPreviewMap {
  const base = progress ?? createInitialProgress(formulaId, now);
  const scheduler = getScheduler(requestRetention);
  const recordLog = scheduler.repeat(toFsrsCard(base), new Date(now));

  const ratings: readonly ReviewRating[] = [1, 2, 3, 4];
  const previews = {} as SchedulingPreviewMap;

  for (const rating of ratings) {
    const grade = toFsrsGrade(rating);
    const outcome = recordLog[grade];
    const nextProgress = buildNextProgress(base, outcome.card, rating, leechThreshold, now);
    const meta = RATING_LABELS[rating];

    previews[rating] = {
      rating,
      label: meta.label,
      shortcut: meta.shortcut,
      intervalLabel: formatInterval(nextProgress.due, now),
      nextDue: nextProgress.due,
      scheduledDays: nextProgress.scheduledDays,
      nextProgress,
    };
  }

  return previews;
}

export function applyReview(
  progress: FormulaProgress | null,
  formulaId: string,
  rating: ReviewRating,
  mode: StudyMode,
  elapsedMs: number,
  requestRetention: number,
  leechThreshold: number = DEFAULT_LEECH_THRESHOLD,
  now: number = Date.now(),
): {
  nextProgress: FormulaProgress;
  reviewLog: ReviewLogEntry;
} {
  const base = progress ?? createInitialProgress(formulaId, now);
  const scheduler = getScheduler(requestRetention);
  const grade = toFsrsGrade(rating);
  const outcome = scheduler.next(toFsrsCard(base), new Date(now), grade);
  const nextProgress = buildNextProgress(base, outcome.card, rating, leechThreshold, now);

  const reviewLog: ReviewLogEntry = {
    itemId: formulaId,
    rating,
    mode,
    reviewedAt: now,
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    prevState: base.state,
    nextState: nextProgress.state,
    prevDue: base.due,
    nextDue: nextProgress.due,
    prevStability: base.stability,
    nextStability: nextProgress.stability,
    prevDifficulty: base.difficulty,
    nextDifficulty: nextProgress.difficulty,
    scheduledDays: nextProgress.scheduledDays,
    learningSteps: nextProgress.learningSteps,
    isCorrect: rating >= 2,
  };

  return { nextProgress, reviewLog };
}

export function getRetrievability(
  progress: FormulaProgress,
  now: number = Date.now(),
): number {
  if (progress.state === 0 || progress.stability <= 0 || progress.lastReviewedAt === null) {
    return 0;
  }
  if (now <= progress.lastReviewedAt) {
    return 1;
  }
  const scheduler = getScheduler(0.9);
  const raw = scheduler.retrievability(toFsrsCard(progress), new Date(now));
  if (!Number.isFinite(raw)) return 0;
  return Math.min(1, Math.max(0, raw));
}

export function isDue(progress: FormulaProgress, now: number = Date.now()): boolean {
  if (progress.mastered || progress.status === 'mastered') {
    return false;
  }
  if (progress.state === 0 && progress.status === 'new' && progress.reps === 0) {
    return false;
  }
  return progress.due <= now;
}

export function filterFormulasByDeck(
  formulas: FormulaCard[],
  progressMap: Record<string, FormulaProgress>,
  deck: DeckId,
  now: number = Date.now(),
): FormulaCard[] {
  switch (deck) {
    case 'all':
      return formulas;
    case 'calculus':
    case 'linear':
    case 'probability':
      return formulas.filter((f) => f.subject === deck);
    case 'math1-exclusive':
      return formulas.filter((f) => Boolean(f.math1Exclusive));
    case 'tier-s':
      return formulas.filter((f) => f.examFreq === 'S');
    case 'starred':
      return formulas.filter((f) => Boolean(progressMap[f.id]?.starred));
    case 'leech':
      return formulas.filter((f) => Boolean(progressMap[f.id]?.leech));
    case 'due':
      return formulas.filter((f) => {
        const prog = progressMap[f.id];
        return Boolean(prog && isDue(prog, now));
      });
  }
}

export function buildFormulaQueue(
  formulas: FormulaCard[],
  progressMap: Record<string, FormulaProgress>,
  deck: DeckId,
  dailyNewLimit: number,
  dailyReviewLimit: number,
  todayNewDone: number,
  todayReviewDone: number,
  now: number = Date.now(),
): {
  dueIds: string[];
  newIds: string[];
  queueIds: string[];
} {
  const deckFormulas = filterFormulasByDeck(formulas, progressMap, deck, now);
  const remainingReviews = Math.max(0, dailyReviewLimit - todayReviewDone);
  const remainingNew = deck === 'due' ? 0 : Math.max(0, dailyNewLimit - todayNewDone);

  const dueCandidates: { card: FormulaCard; progress: FormulaProgress; index: number }[] = [];
  const newCandidates: { card: FormulaCard; index: number }[] = [];

  for (let i = 0; i < deckFormulas.length; i++) {
    const card = deckFormulas[i];
    const progress = progressMap[card.id];
    if (!progress) {
      newCandidates.push({ card, index: i });
      continue;
    }
    if (progress.mastered || progress.status === 'mastered') {
      continue;
    }
    if (progress.state === 0 && progress.status === 'new' && progress.reps === 0) {
      newCandidates.push({ card, index: i });
      continue;
    }
    if (isDue(progress, now)) {
      dueCandidates.push({ card, progress, index: i });
    }
  }

  dueCandidates.sort((a, b) => {
    if (a.progress.due !== b.progress.due) return a.progress.due - b.progress.due;
    const freqDiff = FREQ_RANK[a.card.examFreq] - FREQ_RANK[b.card.examFreq];
    if (freqDiff !== 0) return freqDiff;
    return a.index - b.index;
  });

  newCandidates.sort((a, b) => {
    const freqDiff = FREQ_RANK[a.card.examFreq] - FREQ_RANK[b.card.examFreq];
    if (freqDiff !== 0) return freqDiff;
    return a.index - b.index;
  });

  const dueIds = dueCandidates.slice(0, remainingReviews).map((item) => item.card.id);
  const newIds = newCandidates.slice(0, remainingNew).map((item) => item.card.id);
  const queueIds = [...dueIds, ...newIds];

  return { dueIds, newIds, queueIds };
}

/** Alias matching brief naming while strictly keeping `buildFormulaQueue` contract. */
export const buildStudyQueue = buildFormulaQueue;

export function getReviewForecast(
  progressMap: Record<string, FormulaProgress>,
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
  const entries = Object.values(progressMap);

  for (const prog of entries) {
    if (prog.mastered || prog.status === 'mastered') continue;
    if (prog.state === 0 && prog.status === 'new' && prog.reps === 0) continue;

    if (prog.due <= todayStart + MS_PER_DAY - 1) {
      counts[0] += 1;
    } else {
      const offset = Math.floor((prog.due - todayStart) / MS_PER_DAY);
      if (offset >= 1 && offset < safeDays) {
        counts[offset] += 1;
      }
    }
  }

  const forecast: ForecastDay[] = [];
  let cumulative = 0;
  for (let i = 0; i < safeDays; i++) {
    const dayDate = new Date(todayStart + i * MS_PER_DAY);
    const dateKey = getLocalDateKey(dayDate);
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

/**
 * Generates dual retention trajectories (unscheduled Ebbinghaus/FSRS natural decay vs FSRS-6
 * scheduled spaced repetition) over `days` days.
 */
export function getForgettingCurveData(
  requestRetention: number = 0.9,
  days: number = 30,
): ForgettingCurvePoint[] {
  const safeDays = Math.max(7, Math.min(90, Math.round(days)));
  const targetR = clampRetention(requestRetention);
  const decay = 0.5;
  const factor = Math.pow(0.9, -1 / decay) - 1; // 19/81 for FSRS-5/6 forgetting curve

  const forgettingFormula = (elapsedDays: number, stability: number): number => {
    if (elapsedDays <= 0) return 1;
    return Math.pow(1 + (factor * elapsedDays) / Math.max(0.1, stability), -decay);
  };

  // Unreviewed natural decay starting with typical initial math formula stability ~0.9 day
  const naturalS = 0.9;

  // FSRS-6 scheduled trajectory: whenever retention drops to targetR, review boosts stability
  let fsrsS = 1.6;
  let lastReviewDay = 0;
  const points: ForgettingCurvePoint[] = [];

  for (let day = 0; day <= safeDays; day++) {
    const naturalR = forgettingFormula(day, naturalS);
    let fsrsR = forgettingFormula(day - lastReviewDay, fsrsS);

    if (day > 0 && fsrsR <= targetR + 0.005) {
      // Scheduled FSRS-6 review triggers right before forgetting threshold -> memory recovers & stabilizes
      lastReviewDay = day;
      fsrsS = Math.min(180, fsrsS * 2.35);
      fsrsR = 0.99;
    }

    points.push({
      day,
      label: day === 0 ? '首学' : `第${day}天`,
      naturalRetention: Math.round(naturalR * 100),
      fsrsRetention: Math.round(Math.min(1, Math.max(targetR, fsrsR)) * 100),
    });
  }

  return points;
}

export function getExamQuotaPlan(
  totalFormulas: number,
  progressMap: Record<string, FormulaProgress>,
  examDate: string,
  dailyNewLimit: number,
  now: number = Date.now(),
): ExamQuotaRecommendation {
  const nowDate = new Date(now);
  const todayStart = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
  ).getTime();

  let daysLeft = 180;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate);
  if (match) {
    const targetDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    daysLeft = Math.max(0, Math.ceil((targetDate.getTime() - todayStart) / MS_PER_DAY));
  }

  const studiedCount = Object.values(progressMap).filter(
    (p) => p.reps > 0 || p.mastered || p.state !== 0,
  ).length;
  const unlearnedCount = Math.max(0, totalFormulas - studiedCount);

  // Reserve 14 days pre-exam for pure mock & review when enough time remains
  const learningWindowDays = daysLeft > 21 ? daysLeft - 14 : Math.max(1, daysLeft);
  const recommendedDailyNew =
    unlearnedCount === 0 ? 0 : Math.max(1, Math.ceil(unlearnedCount / learningWindowDays));

  const safeLimit = Math.max(1, dailyNewLimit);
  const projectedDays = unlearnedCount === 0 ? 0 : Math.ceil(unlearnedCount / safeLimit);
  const projectedCompletionDate = getLocalDateKey(todayStart + projectedDays * MS_PER_DAY);

  let status: ExamQuotaRecommendation['status'];
  if (unlearnedCount === 0 || recommendedDailyNew <= safeLimit * 0.7) {
    status = 'relaxed';
  } else if (recommendedDailyNew <= safeLimit) {
    status = 'on-track';
  } else if (recommendedDailyNew <= safeLimit * 1.5) {
    status = 'tight';
  } else {
    status = 'urgent';
  }

  return {
    daysLeft,
    unlearnedCount,
    recommendedDailyNew,
    projectedCompletionDate,
    status,
  };
}

export function estimateDailyWorkload(
  activeCards: number,
  requestRetention: number,
  dailyNew: number,
): {
  estimatedDailyReviews: number;
  loadLevel: 'light' | 'balanced' | 'intense';
} {
  const r = clampRetention(requestRetention);
  const retentionFactor = Math.log(0.9) / Math.log(r); // ~1.0 at 0.90, ~2.05 at 0.95, ~0.65 at 0.85
  const safeNew = Math.max(0, dailyNew);
  const safeActive = Math.max(0, activeCards);
  const estimatedDailyReviews = Math.max(
    0,
    Math.round((safeNew * 4.2 + safeActive * 0.085) * retentionFactor),
  );

  const loadLevel =
    estimatedDailyReviews < 55
      ? 'light'
      : estimatedDailyReviews <= 115
        ? 'balanced'
        : 'intense';

  return { estimatedDailyReviews, loadLevel };
}

export const fsrsEngine: IMathFsrsEngine = {
  createInitialProgress,
  previewRatings,
  applyReview,
  getRetrievability,
  isDue,
  formatInterval,
  buildFormulaQueue,
  getReviewForecast,
  getForgettingCurveData,
  getExamQuotaPlan,
};
