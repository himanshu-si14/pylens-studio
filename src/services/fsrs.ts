import type { FsrsCardState } from '../types/schema';

/**
 * FSRS (Free Spaced Repetition Scheduler) DSR model (PRD §6.2, Eq. 2).
 * R(t) = (1 + FACTOR * (t / S)) ^ (-DECAY)
 * With DECAY = 0.5 and FACTOR = 19/81, R(S) == 0.90 exactly.
 */
export const FSRS_DECAY = 0.5;
export const FSRS_FACTOR = 19 / 81;
const DAY_MS = 24 * 60 * 60 * 1000;

export type FsrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export function computeRetrievability(elapsedDays: number, stabilityDays: number): number {
  if (stabilityDays <= 0) return 0;
  const t = Math.max(0, elapsedDays);
  return Math.pow(1 + FSRS_FACTOR * (t / stabilityDays), -FSRS_DECAY);
}

export function intervalForRetention(stabilityDays: number, targetRetention: number): number {
  const clamped = Math.min(0.95, Math.max(0.75, targetRetention));
  const raw = (stabilityDays / FSRS_FACTOR) * (Math.pow(clamped, -1 / FSRS_DECAY) - 1);
  return Math.max(0.25, Math.round(raw * 10) / 10);
}

export function createInitialFsrsCard(
  cardId: string,
  kcId: string,
  chapterId: number,
  initialOffsetMs = 0
): FsrsCardState {
  return {
    cardId,
    kcId,
    chapterId,
    difficulty: 5.0,
    stability: 1.0,
    retrievability: 1.0,
    reps: 0,
    lapses: 0,
    state: 'new',
    dueAt: Date.now() + initialOffsetMs,
    paramSeed: 1,
  };
}

export function reviewFsrsCard(
  card: FsrsCardState,
  rating: FsrsRating,
  targetRetention = 0.9,
  nowMs = Date.now()
): FsrsCardState {
  const elapsedDays = card.lastReviewedAt
    ? Math.max(0, (nowMs - card.lastReviewedAt) / DAY_MS)
    : 0;
  const currentR = card.reps === 0 ? 1.0 : computeRetrievability(elapsedDays, card.stability);

  // Difficulty update bounded to [1, 10]
  const diffDelta =
    rating === 1 ? 1.1 : rating === 2 ? 0.35 : rating === 3 ? -0.15 : -0.65;
  const nextD = Math.min(10, Math.max(1, Number((card.difficulty + diffDelta).toFixed(2))));

  let nextS = card.stability;
  let nextState = card.state;
  let nextLapses = card.lapses;
  let nextDueAt: number;

  if (rating === 1) {
    // Orbit same-session retry rule: re-enqueue shortly inside current study session
    nextS = Math.max(0.35, Number((card.stability * 0.45).toFixed(2)));
    nextState = card.reps === 0 ? 'learning' : 'relearning';
    nextLapses += 1;
    nextDueAt = nowMs + 60 * 1000; // 1 minute retry
  } else {
    const ratingMult = rating === 2 ? 1.25 : rating === 3 ? 2.15 : 3.25;
    if (card.reps === 0) {
      nextS = rating === 2 ? 1.0 : rating === 3 ? 2.5 : 5.5;
    } else {
      // Reward overdue recall smoothly (no SM-2 ease hell ratchet)
      const overdueBonus = 1 + 0.55 * (1 - currentR);
      const difficultyBrake = 1 - (nextD - 1) / 22;
      nextS = Number(
        Math.max(0.8, card.stability * ratingMult * overdueBonus * difficultyBrake).toFixed(2)
      );
    }
    nextState = 'review';
    const intervalDays = intervalForRetention(nextS, targetRetention);
    nextDueAt = nowMs + intervalDays * DAY_MS;
  }

  return {
    ...card,
    difficulty: nextD,
    stability: nextS,
    retrievability: rating === 1 ? 0.5 : 1.0,
    reps: card.reps + 1,
    lapses: nextLapses,
    state: nextState,
    lastReviewedAt: nowMs,
    dueAt: nextDueAt,
    // Increment paramSeed so literals & slices permute on next repetition
    paramSeed: card.paramSeed + 1,
  };
}

export function previewIntervals(card: FsrsCardState, targetRetention = 0.9): Record<FsrsRating, string> {
  const format = (dueAt: number, nowMs: number) => {
    const diffMin = Math.round((dueAt - nowMs) / 60000);
    if (diffMin < 60) return `${Math.max(1, diffMin)}m`;
    const diffHr = diffMin / 60;
    if (diffHr < 24) return `${Math.round(diffHr)}h`;
    const diffDays = Math.round(diffHr / 24);
    return `${diffDays}d`;
  };
  const now = Date.now();
  return {
    1: format(reviewFsrsCard(card, 1, targetRetention, now).dueAt, now),
    2: format(reviewFsrsCard(card, 2, targetRetention, now).dueAt, now),
    3: format(reviewFsrsCard(card, 3, targetRetention, now).dueAt, now),
    4: format(reviewFsrsCard(card, 4, targetRetention, now).dueAt, now),
  };
}
