import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Flame, RefreshCw, Trophy } from 'lucide-react';
import { getRankForPoints } from '../../data/labCatalog';
import {
  LabItemDefinition,
  LeaderboardEntry,
  ParentSettings,
  PlayerProfile,
  ProgramSettings,
  SubjectPack,
} from '../../types/game';
import {
  fetchWeeklyLeaderboard,
  syncProfileToSupabase,
} from '../../utils/supabaseClient';
import {
  calculateDayStreak,
  calculateXpWindowTotals,
  DAILY_XP_GOAL_OPTIONS,
  getCurrentWeekKey,
  getLastNDaysXpSeries,
  getWeeklyXpGoal,
} from '../../utils/xpEngine';
import { SecretLab } from '../Lab/SecretLab';

interface WeeklyLeaderboardProps {
  profile: PlayerProfile;
  savedRoster: PlayerProfile[];
  subjects: SubjectPack[];
  enrolledSubjects: SubjectPack[];
  programSettings: ProgramSettings;
  settings: ParentSettings;
  onOpenAvatarModal: () => void;
  onOpenEnrollModal: () => void;
  onUpdateDailyGoal: (goal: number) => void;
  onUnlockLabItem: (item: LabItemDefinition) => void;
}

const LEADERBOARD_TOP_LIMIT = 5;

export const WeeklyLeaderboard: React.FC<WeeklyLeaderboardProps> = ({
  profile,
  savedRoster,
  subjects,
  enrolledSubjects,
  programSettings,
  settings,
  onOpenAvatarModal,
  onOpenEnrollModal,
  onUpdateDailyGoal,
  onUnlockLabItem,
}) => {
  const [leaderboardScope, setLeaderboardScope] = useState<string>('OVERALL');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLiveCloud, setIsLiveCloud] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showMilestones, setShowMilestones] = useState<boolean>(false);

  const weekKey = getCurrentWeekKey();
  const currentRank = getRankForPoints(profile.totalPoints);

  // Fall back to OVERALL if currently selected subject was unenrolled
  useEffect(() => {
    if (
      leaderboardScope !== 'OVERALL' &&
      !enrolledSubjects.some((s) => s.id === leaderboardScope)
    ) {
      setLeaderboardScope('OVERALL');
    }
  }, [enrolledSubjects, leaderboardScope]);

  const refreshBoard = useCallback(async () => {
    setIsLoading(true);
    if (profile.isRegistered) {
      await syncProfileToSupabase(profile, settings);
    }
    const res = await fetchWeeklyLeaderboard(
      profile,
      savedRoster,
      settings,
      leaderboardScope
    );
    setEntries(res.entries);
    setIsLiveCloud(res.isLiveCloud);
    setIsLoading(false);
  }, [profile, savedRoster, settings, leaderboardScope]);

  useEffect(() => {
    refreshBoard();
  }, [refreshBoard]);

  // 7-day bar chart series, day streak, and 7d / 30d / lifetime XP totals
  const last7DaysSeries = useMemo(() => {
    const mergedHistory = { ...(profile.dailyXpHistory || {}) };
    if (profile.todayDateKey && profile.todayXp > (mergedHistory[profile.todayDateKey] || 0)) {
      mergedHistory[profile.todayDateKey] = profile.todayXp;
    }
    return getLastNDaysXpSeries(mergedHistory, 7);
  }, [profile.dailyXpHistory, profile.todayDateKey, profile.todayXp]);

  const dayStreakSummary = useMemo(() => {
    const mergedHistory = { ...(profile.dailyXpHistory || {}) };
    if (profile.todayDateKey && profile.todayXp > (mergedHistory[profile.todayDateKey] || 0)) {
      mergedHistory[profile.todayDateKey] = profile.todayXp;
    }
    const computed = calculateDayStreak(mergedHistory);
    return {
      currentStreak: computed.currentStreak,
      longestStreak: Math.max(profile.bestDayStreak || 0, computed.longestStreak),
      activeToday: computed.activeToday,
    };
  }, [
    profile.dailyXpHistory,
    profile.todayDateKey,
    profile.todayXp,
    profile.bestDayStreak,
  ]);

  const xpTotals = useMemo(
    () => calculateXpWindowTotals(profile),
    [profile]
  );

  const dailyGoal = profile.dailyXpGoal || 100;
  const weeklyGoal = getWeeklyXpGoal(dailyGoal);
  const weeklyTargetMinutes = Math.round(weeklyGoal / 5);

  const dailyPct = Math.min(
    100,
    Math.round((xpTotals.todayXp / Math.max(10, dailyGoal)) * 100)
  );
  const weeklyPct = Math.min(
    100,
    Math.round((xpTotals.last7DaysXp / Math.max(50, weeklyGoal)) * 100)
  );

  // Chart Y-axis scale: always leaves comfortable headroom above both max bar and daily goal line
  const maxDailyXp = useMemo(
    () => last7DaysSeries.reduce((m, d) => Math.max(m, d.xp), 0),
    [last7DaysSeries]
  );
  const chartCeiling = useMemo(() => {
    const rawMax = Math.max(dailyGoal, maxDailyXp, 50);
    return Math.ceil((rawMax * 1.15) / 25) * 25;
  }, [dailyGoal, maxDailyXp]);

  const goalLineBottomPct = Math.min(
    94,
    Math.max(8, Math.round((dailyGoal / chartCeiling) * 100))
  );

  const weeklyMinutes =
    profile.weeklyStudySeconds > 0
      ? Math.max(1, Math.round(profile.weeklyStudySeconds / 60))
      : 0;
  const overallAccuracy =
    profile.stats.questionsPlayed > 0
      ? Math.round(
          (profile.stats.questionsCorrect / profile.stats.questionsPlayed) * 100
        )
      : null;

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const enrolledBreakdown = useMemo(() => {
    return enrolledSubjects.map((subj) => {
      const sp = profile.subjectProgress?.[subj.id];
      const isThisWeek = sp?.currentWeekKey === weekKey;
      const wPlayed = isThisWeek ? sp?.weeklyQuestionsPlayed || 0 : 0;
      const wCorrect = isThisWeek ? sp?.weeklyQuestionsCorrect || 0 : 0;
      const acc = wPlayed > 0 ? Math.round((wCorrect / wPlayed) * 100) : null;
      return {
        subject: subj,
        todayXp: sp?.todayXp || 0,
        weeklyXp: isThisWeek ? sp?.weeklyXp || 0 : 0,
        totalXp: sp?.totalXp || 0,
        accuracy: acc,
        rank: getRankForPoints(sp?.totalPoints || 0).rank,
      };
    });
  }, [enrolledSubjects, profile.subjectProgress, weekKey]);

  // Top 5 real kids sorted by weekly XP + signed-in kid's standing
  const { topEntries, currentUserStanding, totalRanked } = useMemo(() => {
    const ranked = entries.map((entry, idx) => ({
      entry,
      rank: idx + 1,
    }));
    const top = ranked.slice(0, LEADERBOARD_TOP_LIMIT);
    const mine = ranked.find((r) => r.entry.isCurrentUser) || null;
    return {
      topEntries: top,
      currentUserStanding: mine,
      totalRanked: ranked.length,
    };
  }, [entries]);

  const showSeparateUserRow =
    currentUserStanding !== null &&
    currentUserStanding.rank > LEADERBOARD_TOP_LIMIT;

  const activeScopeName =
    leaderboardScope === 'OVERALL'
      ? 'Overall'
      : subjectById.get(leaderboardScope)?.name || 'Subject';

  const renderLeaderboardRow = (item: LeaderboardEntry, rank: number) => {
    const studyMin =
      item.weeklyStudySeconds > 0
        ? Math.max(1, Math.round(item.weeklyStudySeconds / 60))
        : 0;
    const hasPlayedThisWeek = (item.weeklyQuestionsPlayed || 0) > 0;

    return (
      <div
        key={`${item.id}-${rank}`}
        className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
          item.isCurrentUser ? 'bg-[#EEF4F1]/80' : ''
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            className={`w-6 text-right font-mono text-xs shrink-0 ${
              rank === 1
                ? 'font-semibold text-[#2F5D50]'
                : 'text-stone-400'
            }`}
          >
            #{rank}
          </span>

          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${item.avatarBg} text-base`}
          >
            {item.avatarEmoji}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-stone-900">
                {item.nickname}
              </span>
              {item.isCurrentUser && (
                <span className="rounded-full bg-[#2F5D50]/10 px-2 py-0.5 text-[10px] font-medium text-[#2F5D50]">
                  You
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-400">
              {(item.dayStreak || 0) > 0 && (
                <>
                  <span className="inline-flex items-center gap-0.5 text-amber-700/90">
                    <Flame className="h-3 w-3" />
                    {item.dayStreak}d
                  </span>
                  <span>·</span>
                </>
              )}
              <span>{studyMin}m</span>
              <span>·</span>
              <span>
                {hasPlayedThisWeek
                  ? `${item.weeklyAccuracyPct}% acc (${item.weeklyQuestionsCorrect || 0}/${item.weeklyQuestionsPlayed})`
                  : 'No questions yet'}
              </span>
              {item.bestStreak > 0 && (
                <>
                  <span>·</span>
                  <span>{item.bestStreak} best streak</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="font-mono text-sm font-medium text-stone-900">
            {item.weeklyXp} XP
          </div>
          <div className="font-mono text-[11px] text-stone-400">
            {item.totalXp} lifetime
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6 pt-8 pb-12">
      {/* 1. Top Hero: 7-Day Daily XP Bar Chart + Day Streak + Weekly Target */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              Last 7 days · {profile.name}
            </div>
            <h1 className="font-serif text-2xl font-medium text-stone-900">
              Daily XP
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Day Streak Pill */}
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                dayStreakSummary.currentStreak > 0
                  ? 'border-amber-200/90 bg-amber-50/70 text-amber-900'
                  : 'border-stone-200 bg-[#FAF9F6] text-stone-600'
              }`}
            >
              <Flame
                className={`h-3.5 w-3.5 ${
                  dayStreakSummary.currentStreak > 0
                    ? 'text-amber-600'
                    : 'text-stone-400'
                }`}
              />
              <span className="font-mono font-medium">
                {dayStreakSummary.currentStreak}{' '}
                {dayStreakSummary.currentStreak === 1 ? 'day' : 'days'}
              </span>
              <span className="text-stone-400">streak</span>
            </div>

            {/* Daily / Weekly Target Picker */}
            <select
              aria-label="Daily XP Goal"
              value={
                DAILY_XP_GOAL_OPTIONS.some((o) => o.daily === dailyGoal)
                  ? dailyGoal
                  : 100
              }
              onChange={(e) => onUpdateDailyGoal(Number(e.target.value))}
              className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-stone-700 focus:border-[#2F5D50] focus:outline-none"
            >
              {DAILY_XP_GOAL_OPTIONS.map((opt) => (
                <option key={opt.daily} value={opt.daily}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 7-Day Bar Chart */}
        <div className="rounded-xl border border-stone-100 bg-[#FAF9F6]/70 px-4 pt-6 pb-4">
          <div className="relative mt-4 h-40 flex items-end justify-between gap-2 sm:gap-4">
            {/* Horizontal Daily Goal Reference Line */}
            <div
              style={{ bottom: `${goalLineBottomPct}%` }}
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#2F5D50]/35"
            >
              <span className="absolute -top-4 right-0 rounded bg-[#FAF9F6] px-1 font-mono text-[10px] text-[#2F5D50]/80">
                Goal {dailyGoal}
              </span>
            </div>

            {last7DaysSeries.map((day) => {
              const heightPct =
                day.xp > 0
                  ? Math.max(4, Math.min(100, (day.xp / chartCeiling) * 100))
                  : 0;
              const metGoal = day.xp >= dailyGoal;

              return (
                <div
                  key={day.dateKey}
                  className="relative z-10 flex h-full flex-1 items-end justify-center"
                >
                  <div
                    title={`${day.shortDateLabel}: ${day.xp} XP`}
                    style={{
                      height: day.xp > 0 ? `${heightPct}%` : '4px',
                    }}
                    className={`relative w-full max-w-[44px] rounded-t-lg transition-all duration-500 ${
                      day.xp === 0
                        ? 'rounded-b-lg bg-stone-200/80'
                        : metGoal
                        ? 'bg-[#2F5D50]'
                        : day.isToday
                        ? 'bg-[#2F5D50]/70'
                        : 'bg-[#7EA89A]'
                    }`}
                  >
                    <span
                      className={`absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] tabular-nums ${
                        day.xp > 0
                          ? day.isToday
                            ? 'font-semibold text-stone-900'
                            : 'text-stone-600'
                          : 'text-stone-300'
                      }`}
                    >
                      {day.xp}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-Axis Labels */}
          <div className="mt-2.5 flex items-start justify-between gap-2 sm:gap-4 border-t border-stone-200/80 pt-2.5">
            {last7DaysSeries.map((day) => (
              <div key={day.dateKey} className="flex-1 text-center">
                <div
                  className={`text-xs ${
                    day.isToday
                      ? 'font-semibold text-stone-900'
                      : 'text-stone-500'
                  }`}
                >
                  {day.weekdayLabel}
                </div>
                <div className="font-mono text-[10px] text-stone-400">
                  {day.shortDateLabel}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Today & Weekly Target Progress Strips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500">Today’s goal</span>
              <span className="font-mono font-medium text-stone-800">
                {xpTotals.todayXp} / {dailyGoal} XP
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-[#2F5D50] transition-all duration-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500">
                Weekly target (~{weeklyTargetMinutes} min/wk)
              </span>
              <span className="font-mono font-medium text-stone-800">
                {xpTotals.last7DaysXp} / {weeklyGoal} XP
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                style={{ width: `${weeklyPct}%` }}
                className="h-full rounded-full bg-stone-800 transition-all duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Streak & XP Totals (Day Streak · Last 7 Days · Last 30 Days · Lifetime) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs text-stone-400">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            <span>Day streak</span>
          </div>
          <div className="mt-1.5 font-mono text-2xl font-medium text-stone-900">
            {dayStreakSummary.currentStreak}
            <span className="ml-1 text-xs font-sans font-normal text-stone-400">
              {dayStreakSummary.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400">
            {dayStreakSummary.activeToday
              ? `Best: ${dayStreakSummary.longestStreak}d`
              : dayStreakSummary.currentStreak > 0
              ? 'Practice today to extend'
              : 'Start today'}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-4">
          <div className="text-xs text-stone-400">Last 7 days</div>
          <div className="mt-1.5 font-mono text-2xl font-medium text-stone-900">
            {xpTotals.last7DaysXp}
            <span className="ml-1 text-xs font-normal text-stone-400">XP</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400">
            {xpTotals.activeDaysLast7}/7 days · {weeklyMinutes}m
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-4">
          <div className="text-xs text-stone-400">Last 30 days</div>
          <div className="mt-1.5 font-mono text-2xl font-medium text-stone-900">
            {xpTotals.last30DaysXp}
            <span className="ml-1 text-xs font-normal text-stone-400">XP</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400">
            {xpTotals.activeDaysLast30} active{' '}
            {xpTotals.activeDaysLast30 === 1 ? 'day' : 'days'}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-4">
          <div className="text-xs text-stone-400">Lifetime XP</div>
          <div className="mt-1.5 font-mono text-2xl font-medium text-stone-900">
            {xpTotals.lifetimeXp}
            <span className="ml-1 text-xs font-normal text-stone-400">XP</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-400">
            {currentRank.rank}
            {overallAccuracy !== null ? ` · ${overallAccuracy}% acc` : ''}
          </div>
        </div>
      </section>

      {/* 3. Enrolled Subject Tracks (Compact) */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-stone-400">
            Enrolled subjects
          </span>
          <button
            type="button"
            onClick={onOpenEnrollModal}
            className="text-xs font-medium text-[#2F5D50] hover:underline"
          >
            Manage subjects
          </button>
        </div>

        {enrolledBreakdown.length === 0 ? (
          <p className="text-xs text-stone-400">
            No subjects enrolled yet. Choose 1–2+ subjects to track per-subject XP.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-[#FAF9F6]">
            {enrolledBreakdown.map((item) => (
              <div
                key={item.subject.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-stone-800">
                    {item.subject.name}
                  </span>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-400">{item.rank}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-stone-500">
                  <span>{item.todayXp} today</span>
                  <span className="text-stone-300">·</span>
                  <span className="font-medium text-stone-800">
                    {item.weeklyXp} wk XP
                  </span>
                  <span className="text-stone-300">·</span>
                  <span>
                    {item.accuracy !== null ? `${item.accuracy}%` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Bottom Leaderboard: Top 5 Students by Weekly XP + Signed-In Student's Stats */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#2F5D50]" />
              <h2 className="font-serif text-xl font-medium text-stone-900">
                Weekly Leaderboard · {activeScopeName}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-stone-400">
              {programSettings.programName} · Top {LEADERBOARD_TOP_LIMIT} by weekly XP · Resets Monday ·{' '}
              {isLiveCloud ? 'Synced' : 'Local'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {currentUserStanding && (
              <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs text-stone-600">
                Your rank: #{currentUserStanding.rank} of {totalRanked}
              </span>
            )}
            <button
              type="button"
              onClick={refreshBoard}
              disabled={isLoading}
              aria-label="Refresh leaderboard"
              className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-500 transition hover:border-stone-300 hover:text-stone-900"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Scope Selector: Overall + Each Enrolled Subject */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLeaderboardScope('OVERALL')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              leaderboardScope === 'OVERALL'
                ? 'bg-stone-900 text-[#FAF9F6]'
                : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'
            }`}
          >
            Overall
          </button>

          {enrolledSubjects.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setLeaderboardScope(subj.id)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                leaderboardScope === subj.id
                  ? 'bg-stone-900 text-[#FAF9F6]'
                  : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'
              }`}
            >
              {subj.shortName || subj.name}
            </button>
          ))}
        </div>

        <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
          {topEntries.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-stone-400">
              No student activity recorded yet this week. Answer a question to get on the board.
            </div>
          ) : (
            <>
              {topEntries.map(({ entry, rank }) =>
                renderLeaderboardRow(entry, rank)
              )}

              {/* If the signed-in kid is outside Top 5, always include their row right below */}
              {showSeparateUserRow && currentUserStanding && (
                <>
                  <div className="bg-[#FAF9F6] px-4 py-1.5 text-center font-mono text-[11px] tracking-widest text-stone-400">
                    ···
                  </div>
                  {renderLeaderboardRow(
                    currentUserStanding.entry,
                    currentUserStanding.rank
                  )}
                </>
              )}
            </>
          )}
        </div>

        {totalRanked > LEADERBOARD_TOP_LIMIT && (
          <p className="text-right text-[11px] text-stone-400">
            Showing top {LEADERBOARD_TOP_LIMIT} of {totalRanked} students
          </p>
        )}

        {!profile.isRegistered && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3.5">
            <p className="text-xs text-stone-600">
              Create a profile with an avatar and 4-emoji passcode to save your streak, daily XP, and leaderboard spot across devices.
            </p>
            <button
              type="button"
              onClick={onOpenAvatarModal}
              className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800 shrink-0"
            >
              Create profile
            </button>
          </div>
        )}
      </section>

      {/* 5. Folded Milestones & Study Collection */}
      <section className="border-t border-stone-200 pt-6">
        <button
          type="button"
          onClick={() => setShowMilestones((prev) => !prev)}
          className="flex w-full items-center justify-between text-left focus:outline-none group"
        >
          <div>
            <h2 className="font-serif text-lg font-medium text-stone-900 group-hover:text-[#2F5D50] transition">
              Milestones &amp; Collection
            </h2>
            <p className="text-xs text-stone-400">
              {currentRank.rank} · {profile.earnedBadgeIds.length} milestones ·{' '}
              {profile.unlockedLabItemIds.length} items collected
            </p>
          </div>
          <span className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-500 group-hover:border-stone-300">
            {showMilestones ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showMilestones && (
          <SecretLab profile={profile} onUnlockLabItem={onUnlockLabItem} />
        )}
      </section>
    </div>
  );
};
