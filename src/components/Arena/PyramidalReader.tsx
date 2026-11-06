import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  ClueStyleMode,
  ParsedQuestion,
  ParsedWordToken,
  TossupQuestion,
} from '../../types/game';

interface PyramidalReaderProps {
  question: TossupQuestion;
  parsed: ParsedQuestion;
  activeTokens: ParsedWordToken[];
  clueStyle: ClueStyleMode;
  visibleWordCount: number;
  isRevealed: boolean;
  buzzIndex: number | null;
  enableTts: boolean;
  onToggleTts: () => void;
}

export const PyramidalReader: React.FC<PyramidalReaderProps> = ({
  question,
  parsed,
  activeTokens,
  clueStyle,
  visibleWordCount,
  isRevealed,
  buzzIndex,
  enableTts,
  onToggleTts,
}) => {
  // When revealed, show the full question in pyramidal mode, or the quick clue in bronze-only mode
  const tokensToRender = isRevealed
    ? clueStyle === 'bronze-only'
      ? activeTokens
      : parsed.tokens
    : activeTokens.slice(0, visibleWordCount);

  return (
    <div className="relative flex min-h-[220px] flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/95 p-6 sm:p-8 shadow-xl">
      {/* Minimal Header: Category & Read-Aloud Toggle */}
      <div className="mb-3 flex items-center justify-between">
        <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold text-slate-300">
          {question.category}
        </span>

        <button
          type="button"
          onClick={onToggleTts}
          title="Toggle Read-Aloud Voice"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            enableTts
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {enableTts ? (
            <>
              <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
              <span>Read Aloud: On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5" />
              <span>Read Aloud: Off</span>
            </>
          )}
        </button>
      </div>

      {/* Clean Question Text */}
      <div className="my-auto py-3">
        <p className="font-sans text-xl sm:text-2xl leading-relaxed text-slate-100">
          {tokensToRender.map((token, idx) => {
            const isBuzzSpot = buzzIndex !== null && idx === buzzIndex - 1;

            let highlightClass = '';
            if (isRevealed && clueStyle === 'pyramidal') {
              if (token.isCoreDefinition) {
                highlightClass =
                  'underline decoration-sky-400 decoration-2 underline-offset-4 text-sky-100';
              } else if (token.isTriggerTrivia) {
                highlightClass =
                  'bg-amber-300/20 text-amber-100 rounded px-1';
              }
            }

            return (
              <React.Fragment key={token.index}>
                <span className={highlightClass}>{token.word}</span>
                {isBuzzSpot && (
                  <span
                    title="You buzzed here!"
                    className="mx-1.5 inline-flex items-center rounded-full bg-rose-500 px-2 py-0.5 align-middle text-[11px] font-bold text-white"
                  >
                    🔔
                  </span>
                )}{' '}
              </React.Fragment>
            );
          })}

          {!isRevealed && visibleWordCount < activeTokens.length && (
            <span className="inline-block h-5 w-2 animate-pulse rounded-sm bg-amber-400 align-middle ml-1" />
          )}
        </p>
      </div>

      {/* Subtle Footer Hint */}
      {isRevealed && clueStyle === 'pyramidal' ? (
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded bg-amber-300/30" />
            <span>Key Clue</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 border-b-2 border-sky-400" />
            <span>Core Definition</span>
          </span>
        </div>
      ) : (
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>Press Space to buzz in • Press P to pass</span>
        </div>
      )}
    </div>
  );
};
