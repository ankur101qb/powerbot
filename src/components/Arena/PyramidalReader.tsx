import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  ClueStyleMode,
  ClueTier,
  GhostBotProfile,
  ParsedQuestion,
  ParsedWordToken,
  TossupQuestion,
} from '../../types/game';
import { getPointsForTier } from '../../utils/questionParser';
import { ClueHeatGauge } from './ClueHeatGauge';

interface PyramidalReaderProps {
  subjectName: string;
  question: TossupQuestion;
  parsed: ParsedQuestion;
  activeTokens: ParsedWordToken[];
  clueStyle: ClueStyleMode;
  currentTier: ClueTier;
  activeWordIndex: number;
  visibleWordCount: number;
  isReady: boolean;
  isRevealed: boolean;
  buzzIndex: number | null;
  ghostBot: GhostBotProfile;
  ghostHasBuzzed: boolean;
  enableTts: boolean;
  onToggleTts: () => void;
}

export const PyramidalReader: React.FC<PyramidalReaderProps> = ({
  subjectName,
  question,
  parsed,
  activeTokens,
  clueStyle,
  currentTier,
  activeWordIndex,
  visibleWordCount,
  isReady,
  isRevealed,
  buzzIndex,
  ghostBot,
  ghostHasBuzzed,
  enableTts,
  onToggleTts,
}) => {
  const tokensToRender = isRevealed
    ? clueStyle === 'bronze-only'
      ? activeTokens
      : parsed.tokens
    : activeTokens.slice(0, visibleWordCount);

  const tierPoints = getPointsForTier(currentTier);
  const tierLabel =
    currentTier === 'GOLD'
      ? 'Gold'
      : currentTier === 'SILVER'
      ? 'Silver'
      : 'Bronze';

  const tierBadgeStyle =
    currentTier === 'GOLD'
      ? 'text-amber-800 bg-amber-50 border-amber-200/80'
      : currentTier === 'SILVER'
      ? 'text-slate-600 bg-slate-100 border-slate-200/80'
      : 'text-[#7C4F2B] bg-[#FBF4EE] border-[#EBD8C8]';

  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      {/* Razor-thin progress indicator integrated at card top */}
      {isReady ? (
        <div className="h-[3px] w-full bg-stone-100" />
      ) : (
        <ClueHeatGauge
          clueStyle={clueStyle}
          currentWordIndex={activeWordIndex}
          totalWords={activeTokens.length}
          goldEndIndex={parsed.goldEndIndex}
          silverEndIndex={parsed.silverEndIndex}
          currentTier={currentTier}
        />
      )}

      <div className="flex min-h-[260px] flex-col justify-between p-6 sm:p-10">
        {/* Quiet Card Header */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              {isReady ? subjectName : question.category}
            </span>
            {!isReady && ghostBot.id !== 'solo' && (
              <span className="text-[11px] text-stone-400">
                · {ghostBot.name} {ghostHasBuzzed ? '(buzzed)' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isReady && clueStyle === 'pyramidal' && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tierBadgeStyle}`}
              >
                {tierLabel} · +{tierPoints}
              </span>
            )}

            <button
              type="button"
              onClick={onToggleTts}
              title={enableTts ? 'Turn off read aloud' : 'Turn on read aloud'}
              aria-label={enableTts ? 'Turn off read aloud' : 'Turn on read aloud'}
              className={`rounded-lg p-1.5 transition focus:outline-none ${
                enableTts
                  ? 'bg-[#EEF4F1] text-[#2F5D50]'
                  : 'text-stone-400 hover:bg-stone-100 hover:text-stone-700'
              }`}
            >
              {enableTts ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Ready Prompt OR Editorial Question Text */}
        {isReady ? (
          <div className="my-auto py-6 text-center space-y-2">
            <h2 className="font-serif text-2xl sm:text-[28px] font-normal text-stone-900">
              Ready when you are.
            </h2>
            <p className="text-sm text-stone-500">
              {subjectName} ·{' '}
              {clueStyle === 'bronze-only'
                ? 'Quick Clues (giveaway only)'
                : 'Pyramidal clues (Gold to Bronze)'}
              {ghostBot.id !== 'solo' ? ` · Pace: ${ghostBot.name}` : ''}
            </p>
          </div>
        ) : (
          <div className="my-auto py-2">
            <p className="font-serif text-[21px] sm:text-[25px] leading-[1.68] text-stone-900">
              {tokensToRender.map((token, idx) => {
                const isBuzzSpot = buzzIndex !== null && idx === buzzIndex - 1;

                let highlightClass = '';
                if (isRevealed && clueStyle === 'pyramidal') {
                  if (token.isCoreDefinition) {
                    highlightClass =
                      'underline decoration-stone-400 decoration-1 underline-offset-[5px]';
                  } else if (token.isTriggerTrivia) {
                    highlightClass = 'bg-amber-100/75 rounded-sm px-0.5';
                  }
                }

                return (
                  <React.Fragment key={token.index}>
                    <span className={highlightClass}>{token.word}</span>
                    {isBuzzSpot && (
                      <span
                        title="Buzz point"
                        className="mx-1.5 inline-block h-5 w-[2px] rounded-full bg-[#2F5D50] align-middle"
                      />
                    )}{' '}
                  </React.Fragment>
                );
              })}

              {!isRevealed && visibleWordCount < activeTokens.length && (
                <span className="ml-1 inline-block h-5 w-[1.5px] animate-pulse bg-stone-400 align-middle" />
              )}
            </p>
          </div>
        )}

        {/* Quiet Card Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs text-stone-400">
          {isReady ? (
            <span>Press Space or click Start question to begin</span>
          ) : isRevealed && clueStyle === 'pyramidal' ? (
            <div className="flex items-center gap-5">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-3.5 rounded-sm bg-amber-100 border border-amber-200/80" />
                <span>Key clue</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-3.5 border-b border-stone-400" />
                <span>Core definition</span>
              </span>
            </div>
          ) : (
            <span>Space to buzz · P to pass</span>
          )}
        </div>
      </div>
    </div>
  );
};
