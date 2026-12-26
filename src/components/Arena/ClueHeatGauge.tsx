import React from 'react';
import { ClueStyleMode, ClueTier } from '../../types/game';

interface ClueHeatGaugeProps {
  clueStyle: ClueStyleMode;
  currentWordIndex: number;
  totalWords: number;
  goldEndIndex: number;
  silverEndIndex: number;
  currentTier: ClueTier;
}

export const ClueHeatGauge: React.FC<ClueHeatGaugeProps> = ({
  clueStyle,
  currentWordIndex,
  totalWords,
  goldEndIndex,
  silverEndIndex,
  currentTier,
}) => {
  const safeTotal = Math.max(1, totalWords);
  const progressPct = Math.min(
    100,
    Math.round(((currentWordIndex + 1) / safeTotal) * 100)
  );

  if (clueStyle === 'bronze-only') {
    return (
      <div className="h-[3px] w-full overflow-hidden bg-stone-100">
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full bg-[#2F5D50]/70 transition-all duration-150"
        />
      </div>
    );
  }

  const goldPct = Math.max(
    15,
    Math.min(45, Math.round(((goldEndIndex + 1) / safeTotal) * 100))
  );
  const silverPct = Math.max(
    goldPct + 20,
    Math.min(85, Math.round(((silverEndIndex + 1) / safeTotal) * 100))
  );

  const barColor =
    currentTier === 'GOLD'
      ? 'bg-amber-600/75'
      : currentTier === 'SILVER'
      ? 'bg-slate-500/75'
      : 'bg-[#8C6239]/75';

  return (
    <div className="relative h-[3px] w-full overflow-hidden bg-stone-100">
      <div
        style={{ width: `${progressPct}%` }}
        className={`h-full transition-all duration-150 ${barColor}`}
      />
      <div
        style={{ left: `${goldPct}%` }}
        className="absolute top-0 h-full w-[1.5px] bg-white"
      />
      <div
        style={{ left: `${silverPct}%` }}
        className="absolute top-0 h-full w-[1.5px] bg-white"
      />
    </div>
  );
};
