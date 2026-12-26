import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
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
  getPaceBotsForScope,
  syncProfileToSupabase,
} from '../../utils/supabaseClient';
import { getCurrentWeekKey } from '../../utils/xpEngine';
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
  const [includePaceBots, setIncludePaceBots] = useState<boolean>(
    programSettings.showPaceBots
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showMilestones, setShowMilestones] = useState<boolean>(false);

  useEffect(() => {
    setIncludePaceBots(programSettings.showPaceBots);
  }, [programSettings.showPaceBots]);

  const weekKey = getCurrentWeekKey();
  const currentRank = getRankForPoints(profile.totalPoints);

  // If currently selected subject was unenrolled, fall back cleanly to OVERALL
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

  const combinedStandings = useMemo(() => {
    const base = [...entries];
    if (includePaceBots) {
      const bots = getPaceBotsForScope(leaderboardScope);
      for (const bot of bots) {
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
  }, [entries, includePaceBots, leaderboardScope]);

  const dailyPct = Math.min(
    100,
    Math.round((profile.todayXp / Math.max(10, profile.dailyXpGoal)) * 100)
  );
  const weeklyMinutes =
    profile.weeklyStudySeconds > 0
      ? Math.max(1, Math.round(profile.weeklyStudySeconds / 60))
      : 0;
  const weeklyAccuracy =
    profile.weeklyQuestionsPlayed > 0
      ? Math.round(
          (profile.weeklyQuestionsCorrect / profile.weeklyQuestionsPlayed) * 100
        )
      : 100;

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  // Subjects that have today XP or are enrolled
  const enrolledBreakdown = useMemo(() => {
    return enrolledSubjects.map((subj) => {
      const sp = profile.subjectProgress?.[subj.id];
      const isThisWeek = sp?.currentWeekKey === weekKey;
      const wPlayed = isThisWeek ? sp?.weeklyQuestionsPlayed || 0 : 0;
      const wCorrect = isThisWeek ? sp?.weeklyQuestionsCorrect || 0 : 0;
      const acc = wPlayed > 0 ? Math.round((wCorrect / wPlayed) * 100) : 100;
      return {
        subject: subj,
        todayXp: sp?.todayXp || 0,
        weeklyXp: isThisWeek ? sp?.weeklyXp || 0 : 0,
        totalXp: sp?.totalXp || 0,
        accuracy: acc,
        clueStyle: sp?.preferredClueStyle || 'pyramidal',
        rank: getRankForPoints(sp?.totalPoints || 0).rank,
      };
    });
  }, [enrolledSubjects, profile.subjectProgress, weekKey]);

  const activeScopeName =
    leaderboardScope === 'OVERALL'
      ? 'Overall'
      : subjectById.get(leaderboardScope)?.name || 'Subject';

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 sm:px-6 pt-8 pb-12">
      {/* 1. Today's Focus (Overall Goal + Per-Subject Breakdown) */}
      <section className="rounded-2xl border border-stone-200/90 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              Daily focus · Week {weekKey}
            </div>
            <h1 className="font-serif text-2xl font-medium text-stone-900">
              {profile.todayXp} / {profile.dailyXpGoal} XP today
            </h1>
          </div>

          <select
            aria-label="Daily XP Goal"
            value={profile.dailyXpGoal}
            onChange={(e) => onUpdateDailyGoal(Number(e.target.value))}
            className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-stone-700 focus:border-[#2F5D50] focus:outline-none"
          >
            <option value={30}>30 XP / day (~10m)</option>
            <option value={50}>50 XP / day (~15m)</option>
            <option value={100}>100 XP / day (~30m)</option>
          </select>
        </div>

        {/* Overall Daily Focus Progress Bar */}
        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              style={{ width: `${dailyPct}%` }}
              className="h-full rounded-full bg-[#2F5D50] transition-all duration-500"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>
              {dailyPct >= 100
                ? 'Daily goal reached.'
                : `${Math.max(0, profile.dailyXpGoal - profile.todayXp)} XP remaining today`}
            </span>
            <span className="font-mono">{dailyPct}%</span>
          </div>
        </div>

        {/* Quiet 3-Column Overall Weekly Stat Strip */}
        <div className="grid grid-cols-3 divide-x divide-stone-200 border-t border-stone-100 pt-5 text-center sm:text-left">
          <div className="pr-3">
            <div className="text-xs text-stone-400">Overall weekly XP</div>
            <div className="mt-1 font-mono text-xl font-medium text-stone-900">
              {profile.weeklyXp}
            </div>
          </div>
          <div className="px-4">
            <div className="text-xs text-stone-400">Focused time</div>
            <div className="mt-1 font-mono text-xl font-medium text-stone-900">
              {weeklyMinutes}m
            </div>
          </div>
          <div className="pl-4">
            <div className="text-xs text-stone-400">Accuracy</div>
            <div className="mt-1 font-mono text-xl font-medium text-stone-900">
              {weeklyAccuracy}%
            </div>
          </div>
        </div>

        {/* Enrolled Subject Tracks Breakdown */}
        <div className="border-t border-stone-100 pt-5 space-y-3">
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
                    <span>{item.accuracy}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Weekly Standings (Overall + Per-Subject Tabs) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-medium text-stone-900">
              Weekly Standings · {activeScopeName}
            </h2>
            <p className="text-xs text-stone-400">
              {programSettings.programName} · Resets every Monday ·{' '}
              {isLiveCloud ? 'Synced' : 'Local'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIncludePaceBots((prev) => !prev)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
            >
              {includePaceBots ? 'Hide pace bots' : 'Show pace bots'}
            </button>

            <button
              type="button"
              onClick={refreshBoard}
              disabled={isLoading}
              aria-label="Refresh standings"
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
          {combinedStandings.map((item, idx) => {
            const rank = idx + 1;
            const studyMin = Math.max(
              0,
              Math.round(item.weeklyStudySeconds / 60)
            );

            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                  item.isCurrentUser ? 'bg-[#EEF4F1]/75' : ''
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-5 text-right font-mono text-xs text-stone-400">
                    {rank}
                  </span>

                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${item.avatarBg} text-base`}
                  >
                    {item.avatarEmoji}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-stone-900">
                        {item.nickname}
                      </span>
                      {item.isCurrentUser && (
                        <span className="text-[11px] font-medium text-[#2F5D50]">
                          You
                        </span>
                      )}
                      {item.isBot && (
                        <span className="text-[11px] text-stone-400">Pace</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
                      <span>{studyMin}m</span>
                      <span>·</span>
                      <span>{item.weeklyAccuracyPct}% accuracy</span>
                      {item.bestStreak > 0 && (
                        <>
                          <span>·</span>
                          <span>{item.bestStreak} best streak</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono text-sm font-medium text-stone-900">
                    {item.weeklyXp} XP
                  </div>
                  <div className="font-mono text-[11px] text-stone-400">
                    {item.totalXp} career
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!profile.isRegistered && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3.5">
            <p className="text-xs text-stone-600">
              Create a profile with an avatar and 4-emoji passcode to sync your subjects and standings across devices.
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

      {/* 3. Folded Milestones & Study Collection */}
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
