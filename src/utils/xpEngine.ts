import { ClueTier, PlayerProfile } from '../types/game';

/**
 * Calibrated XP Targets:
 * ~5–6 XP per focused minute → 100 XP/day ≈ 15–20 min/day,
 * and 500 XP/week ≈ 100 min/week (5–7 days of steady practice).
 */
export const DEFAULT_DAILY_XP_GOAL = 100;

export const DAILY_XP_GOAL_OPTIONS = [
  { daily: 75, weekly: 375, label: '75 XP / day (~12–15m · 375/wk)' },
  { daily: 100, weekly: 500, label: '100 XP / day (~15–20m · 500/wk)' },
  { daily: 150, weekly: 750, label: '150 XP / day (~25–30m · 750/wk)' },
] as const;

export function getWeeklyXpGoal(dailyXpGoal: number): number {
  const safeDaily = Math.max(25, Math.round(dailyXpGoal || DEFAULT_DAILY_XP_GOAL));
  return safeDaily * 5;
}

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
 * Returns a local calendar key (e.g., "2026-12-26") offset by `daysAgo` days.
 */
export function getDateKeyOffset(daysAgo: number = 0, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns today's local calendar key (e.g., "2026-12-26").
 */
export function getTodayDateKey(now: Date = new Date()): string {
  return getDateKeyOffset(0, now);
}

export interface DailyXpPoint {
  dateKey: string;
  weekdayLabel: string;
  shortDateLabel: string;
  xp: number;
  isToday: boolean;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Returns an ordered array of the last `days` calendar days (oldest -> today)
 * for rendering the 7-day daily XP bar chart.
 */
export function getLastNDaysXpSeries(
  dailyXpHistory: Record<string, number> | undefined,
  days: number = 7,
  now: Date = new Date()
): DailyXpPoint[] {
  const history = dailyXpHistory || {};
  const result: DailyXpPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;
    const isToday = offset === 0;

    result.push({
      dateKey,
      weekdayLabel: isToday ? 'Today' : WEEKDAY_SHORT[d.getDay()],
      shortDateLabel: `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`,
      xp: Math.max(0, Math.round(history[dateKey] || 0)),
      isToday,
    });
  }

  return result;
}

export interface DayStreakSummary {
  currentStreak: number;
  longestStreak: number;
  activeToday: boolean;
}

function parseDateKeyLocal(dateKey: string): Date | null {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/**
 * Computes consecutive active study days (days with XP > 0).
 * If the student hasn't practiced yet today but practiced yesterday, their streak
 * stays alive until midnight so it doesn't appear broken in the morning.
 */
export function calculateDayStreak(
  dailyXpHistory: Record<string, number> | undefined,
  now: Date = new Date()
): DayStreakSummary {
  const history = dailyXpHistory || {};
  const todayKey = getDateKeyOffset(0, now);
  const yesterdayKey = getDateKeyOffset(1, now);

  const activeToday = (history[todayKey] || 0) > 0;
  const activeYesterday = (history[yesterdayKey] || 0) > 0;

  let currentStreak = 0;
  if (activeToday || activeYesterday) {
    let offset = activeToday ? 0 : 1;
    while (offset < 366) {
      const key = getDateKeyOffset(offset, now);
      if ((history[key] || 0) > 0) {
        currentStreak++;
        offset++;
      } else {
        break;
      }
    }
  }

  // Compute longest consecutive run across recorded history
  const activeDates = Object.entries(history)
    .filter(([, xp]) => xp > 0)
    .map(([k]) => parseDateKeyLocal(k))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  let longestStreak = currentStreak;
  let run = 0;
  let prevTime: number | null = null;
  for (const d of activeDates) {
    const t = d.getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      run++;
    } else if (prevTime === null || t !== prevTime) {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevTime = t;
  }

  return { currentStreak, longestStreak, activeToday };
}

export interface XpWindowTotals {
  todayXp: number;
  last7DaysXp: number;
  last30DaysXp: number;
  lifetimeXp: number;
  activeDaysLast7: number;
  activeDaysLast30: number;
}

/**
 * Computes rolling 7-day, rolling 30-day, and lifetime XP totals cleanly from dailyXpHistory.
 */
export function calculateXpWindowTotals(
  profile: Pick<
    PlayerProfile,
    'dailyXpHistory' | 'todayXp' | 'todayDateKey' | 'weeklyXp' | 'currentWeekKey' | 'totalXp'
  >,
  now: Date = new Date()
): XpWindowTotals {
  const history = { ...(profile.dailyXpHistory || {}) };
  const todayKey = getDateKeyOffset(0, now);
  if (profile.todayDateKey === todayKey && profile.todayXp > (history[todayKey] || 0)) {
    history[todayKey] = profile.todayXp;
  }

  let last7DaysXp = 0;
  let activeDaysLast7 = 0;
  for (let i = 0; i < 7; i++) {
    const xp = Math.max(0, Math.round(history[getDateKeyOffset(i, now)] || 0));
    last7DaysXp += xp;
    if (xp > 0) activeDaysLast7++;
  }

  let last30DaysXp = 0;
  let activeDaysLast30 = 0;
  for (let i = 0; i < 30; i++) {
    const xp = Math.max(0, Math.round(history[getDateKeyOffset(i, now)] || 0));
    last30DaysXp += xp;
    if (xp > 0) activeDaysLast30++;
  }

  const todayXp = Math.max(0, Math.round(history[todayKey] || 0));
  const lifetimeXp = Math.max(profile.totalXp || 0, last30DaysXp, last7DaysXp);

  return {
    todayXp,
    last7DaysXp,
    last30DaysXp: Math.max(last30DaysXp, last7DaysXp),
    lifetimeXp,
    activeDaysLast7,
    activeDaysLast30,
  };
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
 * Calibrated Math Academy / Zembla Hybrid XP Engine:
 *
 * Designed so ~15–20 minutes of focused daily practice earns ~100 XP/day
 * (~500 XP/week ≈ 100 minutes/week):
 * 1. Anti-Gaming Guard: Rapidly passing/guessing in < 3s yields 0 XP.
 * 2. Active Focus Time Cap: Caps credited study time at 45s per question.
 * 3. Effort + Mastery Balance (~3–5 XP per question):
 *    - Clue Tier Mastery (when correct):
 *        • GOLD (Early Lead-In): +4 XP
 *        • SILVER (Supporting Clue): +3 XP
 *        • BRONZE / Quick Clue: +2 XP
 *    - Focused Reading Effort: +1 XP if >= 15s of genuine reading.
 *      (On a miss/pass after >= 15s of reading, earns +1 Study Effort XP.)
 *    - Streak Bonus: +1 XP for 5+ correct in a row.
 *    - Review Mastery Bonus: +1 XP when clearing a missed question in Review Questions.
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

  const creditedSeconds = Math.max(
    0,
    Math.min(45, Math.round(activeSecondsOnQuestion))
  );

  // Anti-gaming guard: clicking Pass or spamming wrong guess in < 3s yields 0 XP
  if (outcome !== 'correct' && creditedSeconds < 3) {
    return {
      totalXp: 0,
      masteryXp: 0,
      effortTimeXp: 0,
      streakBonusXp: 0,
      reviewBonusXp: 0,
      creditedSeconds,
      summaryText: '0 XP (Read clues carefully to earn study XP)',
    };
  }

  // Focused Reading Effort: +1 XP when spending >= 15s actively reading/thinking
  const effortTimeXp = creditedSeconds >= 15 ? 1 : 0;

  if (outcome !== 'correct') {
    return {
      totalXp: effortTimeXp,
      masteryXp: 0,
      effortTimeXp,
      streakBonusXp: 0,
      reviewBonusXp: 0,
      creditedSeconds,
      summaryText: effortTimeXp > 0 ? `+${effortTimeXp} Study Effort XP` : '0 XP',
    };
  }

  // Mastery XP by Clue Tier (calibrated to ~5-6 XP/min)
  const masteryXp = tier === 'GOLD' ? 4 : tier === 'SILVER' ? 3 : 2;

  // Streak Bonus XP
  const streakBonusXp = currentStreakAfter >= 5 ? 1 : 0;

  // Review Queue Mastery Bonus
  const reviewBonusXp = isFromReviewVault ? 1 : 0;

  const totalXp = masteryXp + effortTimeXp + streakBonusXp + reviewBonusXp;

  const parts: string[] = [`+${masteryXp} ${tier}`];
  if (effortTimeXp > 0) parts.push(`+${effortTimeXp} Focus`);
  if (streakBonusXp > 0) parts.push(`+${streakBonusXp} Streak`);
  if (reviewBonusXp > 0) parts.push(`+${reviewBonusXp} Review`);

  return {
    totalXp,
    masteryXp,
    effortTimeXp,
    streakBonusXp,
    reviewBonusXp,
    creditedSeconds,
    summaryText: `+${totalXp} XP (${parts.join(' · ')})`,
  };
}
