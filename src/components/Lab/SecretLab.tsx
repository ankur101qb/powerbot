import React, { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import {
  BADGE_CATALOG,
  getRankForPoints,
  LAB_ITEMS,
  SCHOLAR_RANKS,
} from '../../data/labCatalog';
import { LabItemDefinition, PlayerProfile } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';

interface SecretLabProps {
  profile: PlayerProfile;
  onUnlockLabItem: (item: LabItemDefinition) => void;
}

export const SecretLab: React.FC<SecretLabProps> = ({
  profile,
  onUnlockLabItem,
}) => {
  const [selectedItem, setSelectedItem] = useState<LabItemDefinition>(
    LAB_ITEMS[0]
  );

  const currentRank = getRankForPoints(profile.totalPoints);
  const availablePoints = profile.totalPoints - profile.spentPoints;

  const handlePurchase = (item: LabItemDefinition) => {
    if (profile.unlockedLabItemIds.includes(item.id)) {
      setSelectedItem(item);
      return;
    }
    if (availablePoints < item.costPoints) return;

    soundEngine.playVictoryFanfare();
    onUnlockLabItem(item);
    setSelectedItem(item);
  };

  return (
    <div className="space-y-8 pt-4">
      {/* 1. Rank Progression Strip */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              Current standing · {profile.totalPoints} total points
            </div>
            <h3 className="mt-1 font-serif text-xl font-medium text-stone-900">
              {currentRank.rank}
            </h3>
            <p className="mt-0.5 text-xs text-stone-500">
              {currentRank.perkDescription}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SCHOLAR_RANKS.map((tier) => {
            const isCurrent = tier.rank === currentRank.rank;
            const reached = profile.totalPoints >= tier.minPoints;
            return (
              <div
                key={tier.rank}
                className={`rounded-xl border px-3 py-2.5 transition ${
                  isCurrent
                    ? 'border-[#2F5D50]/40 bg-[#EEF4F1]'
                    : reached
                    ? 'border-stone-200 bg-[#FAF9F6]'
                    : 'border-stone-100 bg-[#FAF9F6]/60 opacity-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-serif font-medium text-stone-900">
                    {tier.rank}
                  </span>
                  <span className="font-mono text-[11px] text-stone-400">
                    {tier.badgeEmoji}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-stone-400">
                  {tier.minPoints}+ pts
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Study Collection */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-serif text-lg font-medium text-stone-900">
            Study Collection
          </h3>
          <span className="font-mono text-xs text-stone-500">
            {availablePoints} pts available
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LAB_ITEMS.map((item) => {
              const unlocked = profile.unlockedLabItemIds.includes(item.id);
              const isSelected = selectedItem.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                    isSelected
                      ? 'border-[#2F5D50] bg-white'
                      : unlocked
                      ? 'border-stone-200 bg-white hover:border-stone-300'
                      : 'border-stone-200/70 bg-[#FAF9F6] opacity-70 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`text-2xl ${unlocked ? '' : 'grayscale opacity-70'}`}
                  >
                    {item.emoji}
                  </span>
                  <span className="mt-2 text-xs font-medium text-stone-800 line-clamp-1">
                    {item.name}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-stone-400">
                    {unlocked ? 'Collected' : `${item.costPoints} pts`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detail Card */}
          <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{selectedItem.emoji}</span>
                {profile.unlockedLabItemIds.includes(selectedItem.id) ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2F5D50]">
                    <Check className="h-3.5 w-3.5" />
                    Collected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-stone-500">
                    <Lock className="h-3 w-3" />
                    {selectedItem.costPoints} pts
                  </span>
                )}
              </div>

              <h4 className="font-serif text-base font-medium text-stone-900">
                {selectedItem.name}
              </h4>

              <p className="text-xs leading-relaxed text-stone-600">
                {selectedItem.description}
              </p>

              <p className="border-t border-stone-100 pt-2.5 text-xs leading-relaxed text-stone-500">
                {selectedItem.funFact}
              </p>
            </div>

            {!profile.unlockedLabItemIds.includes(selectedItem.id) && (
              <button
                type="button"
                onClick={() => handlePurchase(selectedItem)}
                disabled={availablePoints < selectedItem.costPoints}
                className={`mt-4 w-full rounded-xl py-2 text-xs font-medium transition ${
                  availablePoints >= selectedItem.costPoints
                    ? 'bg-stone-900 text-[#FAF9F6] hover:bg-stone-800'
                    : 'cursor-not-allowed bg-stone-100 text-stone-400'
                }`}
              >
                {availablePoints >= selectedItem.costPoints
                  ? `Collect for ${selectedItem.costPoints} pts`
                  : `${selectedItem.costPoints - availablePoints} more pts needed`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Milestones / Badges */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-serif text-lg font-medium text-stone-900">
            Milestones
          </h3>
          <span className="font-mono text-xs text-stone-400">
            {profile.earnedBadgeIds.length} / {BADGE_CATALOG.length}
          </span>
        </div>

        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {BADGE_CATALOG.map((badge) => {
            const isEarned = profile.earnedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex items-center justify-between gap-4 px-4 py-3 ${
                  isEarned ? '' : 'opacity-55'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-[#FAF9F6] font-mono text-[11px] text-stone-600">
                    {badge.icon}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-stone-900">
                      {badge.name}
                    </div>
                    <div className="text-xs text-stone-500">
                      {badge.description}
                    </div>
                  </div>
                </div>
                {isEarned && (
                  <span className="shrink-0 text-xs font-medium text-[#2F5D50]">
                    Earned
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
