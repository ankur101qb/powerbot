import React from 'react';
import { PlayerProfile } from '../types/game';

export type ActiveTab =
  | 'arena'
  | 'review-questions'
  | 'review-topics'
  | 'progress'
  | 'coach';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  profile: PlayerProfile;
  missedQuestionCount: number;
  focusTopicCount: number;
  onOpenAvatarModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  profile,
  missedQuestionCount,
  focusTopicCount,
  onOpenAvatarModal,
}) => {
  const studentNavItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel?: string;
    count?: number;
  }> = [
    { id: 'arena', label: 'Play' },
    {
      id: 'review-questions',
      label: 'Review Questions',
      shortLabel: 'Questions',
      count: missedQuestionCount,
    },
    {
      id: 'review-topics',
      label: 'Review Topics',
      shortLabel: 'Topics',
      count: focusTopicCount,
    },
    { id: 'progress', label: 'Progress' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('arena')}
          className="shrink-0 font-serif text-lg font-medium tracking-tight text-stone-900 transition hover:text-[#2F5D50] focus:outline-none"
        >
          PowerBot
        </button>

        {/* Quiet 4 Student Tabs + Subtle Coaches-Only Link */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-0.5 sm:gap-4 overflow-x-auto no-scrollbar"
        >
          {studentNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 px-2 py-4 text-xs sm:text-sm transition focus:outline-none ${
                  isActive
                    ? 'font-medium text-stone-900'
                    : 'font-normal text-stone-500 hover:text-stone-800'
                }`}
              >
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel || item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono text-[11px] ${
                      isActive ? 'text-[#2F5D50]' : 'text-stone-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute inset-x-1 bottom-0 h-[1.5px] bg-[#2F5D50]" />
                )}
              </button>
            );
          })}

          <span
            aria-hidden="true"
            className="mx-1 hidden sm:inline-block h-3.5 w-px bg-stone-200 shrink-0"
          />

          <button
            type="button"
            onClick={() => setActiveTab('coach')}
            className={`relative flex shrink-0 items-center px-2 py-4 text-xs transition focus:outline-none ${
              activeTab === 'coach'
                ? 'font-medium text-stone-900'
                : 'font-normal text-stone-400 hover:text-stone-700'
            }`}
          >
            <span>Coaches-Only</span>
            {activeTab === 'coach' && (
              <span className="absolute inset-x-1 bottom-0 h-[1.5px] bg-[#2F5D50]" />
            )}
          </button>
        </nav>

        {/* Single Calm Profile Chip */}
        <button
          type="button"
          onClick={onOpenAvatarModal}
          title="Switch profile or customize avatar"
          className="flex items-center gap-2 rounded-full border border-stone-200/90 bg-white pl-1 pr-3 py-1 text-xs text-stone-700 transition hover:border-stone-300 hover:bg-stone-50 focus:outline-none"
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${profile.avatarBg} text-xs`}
          >
            {profile.avatarEmoji}
          </span>
          <span className="hidden sm:inline max-w-[84px] truncate font-medium text-stone-800">
            {profile.name}
          </span>
          <span className="hidden md:inline font-mono text-[11px] text-stone-400">
            {profile.todayXp}/{profile.dailyXpGoal}
          </span>
        </button>
      </div>
    </header>
  );
};
