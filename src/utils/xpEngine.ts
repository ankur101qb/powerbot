import { ClueTier } from '../types/game';

/**
 * Returns the ISO Week string (e.g., "2026-W45") so weekly leaderboards
 * automatically reset every Monday at 00:00 local time.
 */
export function getCurrentWeekKey(now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Thursday in current week decides the year
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  const weekNumber =
    1 +
    Math.round(
      ((date.getTime() - week1.getTime()) / 86400000 -
        3 +
        ((week1.getDay() + 6) % 7)) /
        7
    );
  return `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
}

/**
 * Returns today's calendar key (e.g., "2026-11-02") for tracking the Daily XP Goal.
 */
export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface XpGainBreakdown {
  totalXp: number;
  masteryXp: number;
  effortTimeXp: number;
  streakBonusXp: number;
  reviewBonusXp: number;
  creditedSeconds: number;
  summaryText: string;
}

/**
 * Math Academy / Zembla Hybrid XP Engine:
 *
 * Design Principles:
 * 1. Anti-Gaming Guard: Rapidly passing/guessing in < 2.2 seconds yields 0 XP.
 * 2. Active Focus Time Cap: Caps credited study time at 45 seconds per question so leaving a tab idle doesn't inflate XP.
 * 3. Effort + Mastery Balance:
 *    - Focused Reading/Study Effort: +1 XP per 12 seconds of active engagement (up to +4 XP per question when reading/studying).
 *    - Clue Tier Mastery (when correct):
 *        • GOLD (Early Lead-In): +12 XP
 *        • SILVER (Supporting Clue): +8 XP
 *        • BRONZE / Quick Clue: +5 XP
 *    - Streak Multiplier: +2 XP for 3+ streak, +4 XP for 5+ streak.
 *    - Spaced Review Vault Bonus: +3 XP when mastering a card from the Review Queue.
 */
export function calculateQuestionXp(params: {
  outcome: 'correct' | 'missed' | 'passed' | 'ghost_sniped';
  tier: ClueTier;
  activeSecondsOnQuestion: number;
  currentStreakAfter: number;
  isFromReviewVault: boolean;
}): XpGainBreakdown {
  const {
    outcome,
    tier,
    activeSecondsOnQuestion,
    currentStreakAfter,
    isFromReviewVault,
  } = params;

  // Clamp active seconds between 0 and 45s per question
  const creditedSeconds = Math.max(
    0,
    Math.min(45, Math.round(activeSecondsOnQuestion))
  );

  // Anti-gaming guard: if player clicked Pass or spammed wrong guess in under 2 seconds, 0 XP
  if (outcome !== 'correct' && creditedSeconds < 3) {
    return {
      totalXp: 0,
      masteryXp: 0,
      effortTimeXp: 0,
      streakBonusXp: 0,
      reviewBonusXp: 0,
      creditedSeconds,
      summaryText: '0 XP (Read clues for at least 3s to earn study effort XP)',
    };
  }

  // 1. Focused Study Time XP (1 XP per 12s of focused reading, min 1 XP if >= 5s)
  const effortTimeXp =
    creditedSeconds >= 5 ? Math.max(1, Math.min(4, Math.floor(creditedSeconds / 12))) : 0;

  if (outcome !== 'correct') {
    // Even on a tough miss/pass, if the student genuinely read the question (>= 5s), reward +1 to +2 Effort XP for studying!
    const studyXp = Math.min(2, effortTimeXp);
    return {
      totalXp: studyXp,
      masteryXp: 0,
      effortTimeXp: studyXp,
      streakBonusXp: 0,
      reviewBonusXp: 0,
      creditedSeconds,
      summaryText: studyXp > 0 ? `+${studyXp} Study Effort XP` : '0 XP',
    };
  }

  // 2. Mastery XP by Clue Tier
  const masteryXp =
    tier === 'GOLD' ? 12 : tier === 'SILVER' ? 8 : 5;

  // 3. Streak Bonus XP
  const streakBonusXp =
    currentStreakAfter >= 5 ? 4 : currentStreakAfter >= 3 ? 2 : 0;

  // 4. Review Queue Mastery Bonus
  const reviewBonusXp = isFromReviewVault ? 3 : 0;

  const totalXp = masteryXp + effortTimeXp + streakBonusXp + reviewBonusXp;

  const parts: string[] = [`+${masteryXp} ${tier} Mastery`];
  if (effortTimeXp > 0) parts.push(`+${effortTimeXp} Focus Time`);
  if (streakBonusXp > 0) parts.push(`+${streakBonusXp} Streak`);
  if (reviewBonusXp > 0) parts.push(`+${reviewBonusXp} Review Bonus`);

  return {
    totalXp,
    masteryXp,
    effortTimeXp,
    streakBonusXp,
    reviewBonusXp,
    creditedSeconds,
    summaryText: `+${totalXp} XP (${parts.join(' • ')})`,
  };
}
