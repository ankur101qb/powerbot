import React from 'react';
import { ClueStyleMode, ClueTier, GhostBotProfile } from '../../types/game';
import { getPointsForTier } from '../../utils/questionParser';

interface ClueHeatGaugeProps {
  clueStyle: ClueStyleMode;
  currentWordIndex: number;
  totalWords: number;
  goldEndIndex: number;
  silverEndIndex: number;
  currentTier: ClueTier;
  ghostBot: GhostBotProfile;
  ghostHasBuzzed: boolean;
}

export const ClueHeatGauge: React.FC<ClueHeatGaugeProps> = ({
  clueStyle,
  currentWordIndex,
  totalWords,
  goldEndIndex,
  silverEndIndex,
  currentTier,
  ghostBot,
  ghostHasBuzzed,
}) => {
  const safeTotal = Math.max(1, totalWords);
  const progressPct = Math.min(
    100,
    Math.round(((currentWordIndex + 1) / safeTotal) * 100)
  );

  // In Quick Clue (Zembla / Bronze-only) mode, keep the bar ultra-simple!
  if (clueStyle === 'bronze-only') {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-2.5">
        <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300 border border-emerald-500/30">
          🌱 Quick Clue (+10 pts)
        </span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-950">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-150"
          />
        </div>
        {ghostBot.id !== 'solo' && (
          <span className="text-xs font-semibold text-slate-400">
            {ghostBot.avatarEmoji} {ghostHasBuzzed ? 'Buzzed!' : ghostBot.name}
          </span>
        )}
      </div>
    );
  }

  // Pyramidal Mode: Clean single-row progress bar with Gold / Silver / Bronze indicator
  const goldPct = Math.max(
    15,
    Math.min(45, Math.round(((goldEndIndex + 1) / safeTotal) * 100))
  );
  const silverPct = Math.max(
    goldPct + 20,
    Math.min(85, Math.round(((silverEndIndex + 1) / safeTotal) * 100))
  );

  const tierPoints = getPointsForTier(currentTier);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-2.5">
      <span
        className={`rounded-lg px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide ${
          currentTier === 'GOLD'
            ? 'bg-amber-400 text-slate-950'
            : currentTier === 'SILVER'
            ? 'bg-cyan-300 text-slate-950'
            : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
        }`}
      >
        {currentTier} • +{tierPoints} pts
      </span>

      {/* Sleek Progress Bar */}
      <div className="relative h-3 flex-1 min-w-[160px] overflow-hidden rounded-full bg-slate-950">
        <div
          style={{ width: `${progressPct}%` }}
          className={`h-full rounded-full transition-all duration-150 ${
            currentTier === 'GOLD'
              ? 'bg-amber-400'
              : currentTier === 'SILVER'
              ? 'bg-cyan-300'
              : 'bg-orange-400'
          }`}
        />
        <div
          style={{ left: `${goldPct}%` }}
          className="absolute top-0 h-full w-0.5 bg-slate-900"
          title="Gold / Silver split"
        />
        <div
          style={{ left: `${silverPct}%` }}
          className="absolute top-0 h-full w-0.5 bg-slate-900"
          title="Silver / Bronze split"
        />
      </div>

      {ghostBot.id !== 'solo' && (
        <span className="text-xs font-semibold text-slate-400">
          {ghostBot.avatarEmoji} {ghostHasBuzzed ? 'Buzzed!' : ghostBot.name}
        </span>
      )}
    </div>
  );
};
