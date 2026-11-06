import React from 'react';
import {
  BarChart3,
  BookOpen,
  Flame,
  FolderKanban,
  Play,
  Trophy,
  Zap,
} from 'lucide-react';
import { PlayerProfile, SubjectPack } from '../types/game';

export type ActiveTab = 'arena' | 'leaderboard' | 'vault' | 'lab' | 'coach';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  profile: PlayerProfile;
  subjects: SubjectPack[];
  activeSubjectId: string;
  setActiveSubjectId: (id: string) => void;
  vaultDueCount: number;
  vaultTotalCount: number;
  onOpenAvatarModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  profile,
  subjects,
  activeSubjectId,
  setActiveSubjectId,
  vaultTotalCount,
  onOpenAvatarModal,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
        {/* Left: Brand & Subject Switcher */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActiveTab('arena')}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-md shadow-orange-500/20">
              <Zap className="h-5 w-5 fill-slate-950 text-slate-950" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Power<span className="text-amber-400">Bot</span>
            </span>
          </button>

          <select
            aria-label="Select Subject"
            value={activeSubjectId}
            onChange={(e) => setActiveSubjectId(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-slate-700 focus:border-amber-400 focus:outline-none"
          >
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.icon} {subj.shortName || subj.name}
              </option>
            ))}
          </select>
        </div>

        {/* Center: Clean Navigation */}
        <nav className="flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-900/80 p-1">
          <button
            onClick={() => setActiveTab('arena')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'arena'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Play</span>
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'leaderboard'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Leaderboard</span>
          </button>

          <button
            onClick={() => setActiveTab('vault')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'vault'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Review</span>
            {vaultTotalCount > 0 && (
              <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-300">
                {vaultTotalCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('lab')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'lab'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Rewards</span>
          </button>

          <button
            onClick={() => setActiveTab('coach')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              activeTab === 'coach'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Parent / Coach</span>
            <span className="md:hidden">Coach</span>
          </button>
        </nav>

        {/* Right: Daily XP Pill & Kid Avatar Profile Button */}
        <div className="flex items-center gap-2">
          {profile.stats.currentStreak > 0 && (
            <div
              title="Current Streak"
              className="flex items-center gap-1 rounded-xl bg-orange-500/15 px-2 py-1 text-xs font-bold text-orange-300"
            >
              <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-400" />
              <span>{profile.stats.currentStreak}</span>
            </div>
          )}

          {/* Daily XP Goal Pill */}
          <button
            onClick={() => setActiveTab('leaderboard')}
            title="Daily XP Progress (Click for Weekly Leaderboard)"
            className="hidden sm:flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
          >
            <Zap className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
            <span>
              {profile.todayXp}/{profile.dailyXpGoal} XP
            </span>
          </button>

          {/* Kid Avatar & Nickname Button */}
          <button
            onClick={onOpenAvatarModal}
            title="Switch Explorer or Customize Avatar"
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 pl-1.5 pr-3 py-1 text-xs font-bold text-white hover:border-amber-400/50"
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br ${profile.avatarBg} text-sm`}
            >
              {profile.avatarEmoji}
            </span>
            <span className="max-w-[95px] truncate">{profile.name}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
