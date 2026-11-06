import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  Cloud,
  Flame,
  RefreshCw,
  Target,
  Trophy,
  UserPlus,
  Zap,
} from 'lucide-react';
import {
  LeaderboardEntry,
  ParentSettings,
  PlayerProfile,
} from '../../types/game';
import {
  fetchWeeklyLeaderboard,
  syncProfileToSupabase,
  WEEKLY_PACE_BOTS,
} from '../../utils/supabaseClient';
import { getCurrentWeekKey } from '../../utils/xpEngine';

interface WeeklyLeaderboardProps {
  profile: PlayerProfile;
  savedRoster: PlayerProfile[];
  settings: ParentSettings;
  onOpenAvatarModal: () => void;
  onUpdateDailyGoal: (goal: number) => void;
}

export const WeeklyLeaderboard: React.FC<WeeklyLeaderboardProps> = ({
  profile,
  savedRoster,
  settings,
  onOpenAvatarModal,
  onUpdateDailyGoal,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLiveCloud, setIsLiveCloud] = useState<boolean>(false);
  const [includePaceBots, setIncludePaceBots] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const weekKey = getCurrentWeekKey();

  const refreshBoard = useCallback(async () => {
    setIsLoading(true);
    if (profile.isRegistered) {
      await syncProfileToSupabase(profile, settings);
    }
    const res = await fetchWeeklyLeaderboard(profile, savedRoster, settings);
    setEntries(res.entries);
    setIsLiveCloud(res.isLiveCloud);
    setIsLoading(false);
  }, [profile, savedRoster, settings]);

  useEffect(() => {
    refreshBoard();
  }, [refreshBoard]);

  const combinedStandings = React.useMemo(() => {
    const base = [...entries];
    if (includePaceBots) {
      for (const bot of WEEKLY_PACE_BOTS) {
        if (
          !base.some(
            (e) => e.nickname.toLowerCase() === bot.nickname.toLowerCase()
          )
        ) {
          base.push(bot);
        }
      }
    }
    return base.sort((a, b) => b.weeklyXp - a.weeklyXp);
  }, [entries, includePaceBots]);

  const dailyPct = Math.min(
    100,
    Math.round((profile.todayXp / Math.max(10, profile.dailyXpGoal)) * 100)
  );
  const weeklyMinutes = Math.max(
    1,
    Math.round(profile.weeklyStudySeconds / 60)
  );
  const weeklyAccuracy =
    profile.weeklyQuestionsPlayed > 0
      ? Math.round(
          (profile.weeklyQuestionsCorrect / profile.weeklyQuestionsPlayed) * 100
        )
      : 100;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* 1. Daily XP Target & Math Academy / Zembla XP Summary Card */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Daily XP Goal Bar */}
        <div className="md:col-span-2 flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-emerald-400" />
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  Daily Focus Goal: {profile.todayXp} / {profile.dailyXpGoal} XP
                </h2>
                <p className="text-xs text-slate-400">
                  Earn XP from active study time + accurate clue buzzes!
                </p>
              </div>
            </div>

            <select
              aria-label="Daily XP Goal"
              value={profile.dailyXpGoal}
              onChange={(e) => onUpdateDailyGoal(Number(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-200"
            >
              <option value={30}>30 XP / day (Light ~10m)</option>
              <option value={50}>50 XP / day (Standard ~15m)</option>
              <option value={100}>100 XP / day (Power ~30m)</option>
            </select>
          </div>

          <div className="my-4 space-y-1.5">
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-950 p-0.5 border border-slate-800">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 transition-all duration-500"
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold text-slate-400">
              <span>
                {dailyPct >= 100
                  ? '🎉 Daily XP Goal Complete!'
                  : `${Math.max(0, profile.dailyXpGoal - profile.todayXp)} XP to hit today's goal`}
              </span>
              <span>{dailyPct}%</span>
            </div>
          </div>

          {/* How XP Works Pills */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
            <div className="rounded-xl bg-slate-950 px-2.5 py-2 border border-slate-800/80">
              <div className="font-extrabold text-amber-300">Gold / Silver / Bronze</div>
              <div className="text-slate-400">+12 / +8 / +5 Mastery XP</div>
            </div>
            <div className="rounded-xl bg-slate-950 px-2.5 py-2 border border-slate-800/80">
              <div className="font-extrabold text-cyan-300">Focused Study Time</div>
              <div className="text-slate-400">+1 to +4 Effort XP / Q</div>
            </div>
            <div className="rounded-xl bg-slate-950 px-2.5 py-2 border border-slate-800/80">
              <div className="font-extrabold text-emerald-300">Streaks & Review</div>
              <div className="text-slate-400">Up to +7 Bonus XP</div>
            </div>
          </div>
        </div>

        {/* Player Weekly Snapshot */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${profile.avatarBg} text-3xl shadow-md`}
            >
              {profile.avatarEmoji}
            </div>
            <div>
              <div className="font-display text-base font-extrabold text-white">
                {profile.name}
              </div>
              <button
                onClick={onOpenAvatarModal}
                className="text-xs font-bold text-amber-400 hover:underline"
              >
                {profile.isRegistered
                  ? 'Switch / Edit Avatar'
                  : '+ Customize Avatar & Join'}
              </button>
            </div>
          </div>

          <div className="my-3 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Weekly XP
              </div>
              <div className="font-display text-xl font-extrabold text-amber-400">
                {profile.weeklyXp}
              </div>
            </div>
            <div className="rounded-xl bg-slate-950 p-2.5 border border-slate-800">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Accuracy
              </div>
              <div className="font-display text-xl font-extrabold text-emerald-400">
                {weeklyAccuracy}%
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              {profile.weeklyStudySeconds > 0 ? `${weeklyMinutes}m focused` : '0m focused'}
            </span>
            <span>Week {weekKey}</span>
          </div>
        </div>
      </div>

      {/* 2. Weekly XP Leaderboard Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Weekly XP Leaderboard
              </h2>
              <p className="text-xs text-slate-400">
                Resets every Monday • Ranked by Math Academy / Zembla Weekly XP
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                isLiveCloud
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>{isLiveCloud ? 'Live Cloud Synced' : 'Local + Pace League'}</span>
            </span>

            <button
              type="button"
              onClick={() => setIncludePaceBots((prev) => !prev)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-white"
            >
              {includePaceBots ? 'Hide Pace Bots' : 'Show Pace Bots'}
            </button>

            <button
              type="button"
              onClick={refreshBoard}
              disabled={isLoading}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {combinedStandings.map((item, idx) => {
            const rank = idx + 1;
            const medal =
              rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
            const studyMin = Math.max(
              0,
              Math.round(item.weeklyStudySeconds / 60)
            );

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                  item.isCurrentUser
                    ? 'border-amber-400/70 bg-amber-400/10'
                    : 'border-slate-800/80 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 text-center font-display text-base font-extrabold text-slate-300">
                    {medal}
                  </div>

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.avatarBg} text-2xl shadow-sm`}
                  >
                    {item.avatarEmoji}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm sm:text-base font-extrabold text-white">
                        {item.nickname}
                      </span>
                      {item.isCurrentUser && (
                        <span className="rounded-md bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-slate-950">
                          YOU
                        </span>
                      )}
                      {item.isBot && (
                        <span className="rounded-md bg-slate-800 px-1.5 py-0.2 text-[10px] font-bold text-slate-400">
                          PACE BOT
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span>{studyMin}m active study</span>
                      <span>•</span>
                      <span>{item.weeklyAccuracyPct}% accuracy</span>
                      {item.bestStreak > 0 && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-0.5 text-orange-300">
                            <Flame className="h-3 w-3 fill-orange-400 text-orange-400" />
                            {item.bestStreak} streak
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="flex items-center justify-end gap-1 font-display text-lg font-extrabold text-amber-400">
                    <Zap className="h-4 w-4 fill-amber-400" />
                    <span>{item.weeklyXp} XP</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.totalXp} career XP
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!profile.isRegistered && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
            <div className="text-xs sm:text-sm text-amber-100">
              <strong>Want to save your spot on the Weekly Leaderboard?</strong> Pick your Explorer Avatar, Nickname, and 4-Emoji Passcode!
            </div>
            <button
              onClick={onOpenAvatarModal}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 shrink-0"
            >
              <UserPlus className="h-4 w-4" />
              <span>Create Avatar Profile</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
