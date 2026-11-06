import React, { useState } from 'react';
import confetti from 'canvas-confetti';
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
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
    });
    onUnlockLabItem(item);
    setSelectedItem(item);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* 1. Compact Rank Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-3xl border border-amber-400/30">
            {currentRank.badgeEmoji}
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Current Rank • {profile.totalPoints} Total Points
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              {currentRank.rank}
            </h1>
            <p className="text-xs text-slate-400">{currentRank.perkDescription}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {SCHOLAR_RANKS.map((tier) => {
            const reached = profile.totalPoints >= tier.minPoints;
            return (
              <div
                key={tier.rank}
                title={`${tier.rank} (${tier.minPoints} pts)`}
                className={`flex flex-col items-center rounded-xl border px-3 py-2 text-center ${
                  tier.rank === currentRank.rank
                    ? 'border-amber-400 bg-amber-400/15'
                    : reached
                    ? 'border-slate-700 bg-slate-800/70'
                    : 'border-slate-800 bg-slate-950/60 opacity-45'
                }`}
              >
                <span className="text-xl">{tier.badgeEmoji}</span>
                <span className="mt-0.5 text-[10px] font-bold text-slate-300">
                  {tier.rank.split(' ')[1]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Collectibles Grid & Selected Item Card */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-white">
              Explorer Trophy Room
            </h2>
            <span className="text-xs font-bold text-amber-300">
              Spendable Points: {availablePoints} pts
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {LAB_ITEMS.map((item) => {
              const unlocked = profile.unlockedLabItemIds.includes(item.id);
              const canAfford = availablePoints >= item.costPoints;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition ${
                    selectedItem.id === item.id
                      ? 'border-amber-400 bg-slate-900'
                      : unlocked
                      ? 'border-emerald-500/30 bg-slate-900/80 hover:border-emerald-400'
                      : 'border-slate-800 bg-slate-950/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  <span className={`text-3xl ${unlocked ? '' : 'grayscale'}`}>
                    {item.emoji}
                  </span>
                  <span className="mt-2 font-display text-xs font-bold text-white line-clamp-1">
                    {item.name}
                  </span>
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      unlocked
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : canAfford
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {unlocked ? 'Unlocked' : `${item.costPoints} pts`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inspector Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-3xl">{selectedItem.emoji}</span>
              {profile.unlockedLabItemIds.includes(selectedItem.id) ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                  <Check className="h-4 w-4" /> Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                  <Lock className="h-3.5 w-3.5" /> {selectedItem.costPoints} pts
                </span>
              )}
            </div>

            <h3 className="font-display text-lg font-extrabold text-white">
              {selectedItem.name}
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedItem.description}
            </p>

            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-100">
              <strong className="text-amber-300">Fun Fact:</strong>{' '}
              {selectedItem.funFact}
            </div>
          </div>

          <div className="mt-4">
            {!profile.unlockedLabItemIds.includes(selectedItem.id) && (
              <button
                onClick={() => handlePurchase(selectedItem)}
                disabled={availablePoints < selectedItem.costPoints}
                className={`w-full rounded-xl py-2.5 font-display text-xs font-extrabold transition ${
                  availablePoints >= selectedItem.costPoints
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'cursor-not-allowed bg-slate-800 text-slate-500'
                }`}
              >
                {availablePoints >= selectedItem.costPoints
                  ? `Unlock for ${selectedItem.costPoints} pts`
                  : `Need ${selectedItem.costPoints - availablePoints} more pts`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Badges */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-extrabold text-white">
          Badges ({profile.earnedBadgeIds.length} / {BADGE_CATALOG.length})
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {BADGE_CATALOG.map((badge) => {
            const isEarned = profile.earnedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                  isEarned
                    ? 'border-amber-400/40 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/40 opacity-60'
                }`}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl">
                  {badge.icon}
                </div>
                <div>
                  <h4 className="font-display text-sm font-bold text-white">
                    {badge.name}
                  </h4>
                  <p className="text-xs text-slate-400">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
