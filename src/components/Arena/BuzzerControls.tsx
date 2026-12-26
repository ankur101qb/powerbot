import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Mic,
  MicOff,
  Play,
} from 'lucide-react';
import {
  AnswerVerificationResult,
  ClueTier,
  TossupQuestion,
} from '../../types/game';
import { getPointsForTier } from '../../utils/questionParser';
import { isSpeechRecognitionSupported } from '../../utils/speechService';

export type QuestionPhase =
  | 'ready'
  | 'streaming'
  | 'buzzed'
  | 'ghost_buzzed'
  | 'judged';

interface BuzzerControlsProps {
  phase: QuestionPhase;
  currentTier: ClueTier;
  question: TossupQuestion;
  userAnswer: string;
  setUserAnswer: (val: string) => void;
  isListeningVoice: boolean;
  voiceError: string | null;
  answerTimeRemaining: number;
  answerTimeTotal: number;
  verificationResult: AnswerVerificationResult | null;
  pointsAwarded: number;
  xpSummaryText?: string | null;
  ghostOutcomeMessage: string | null;
  onStartQuestion: () => void;
  onBuzz: () => void;
  onPass: () => void;
  onSubmitAnswer: (e?: React.FormEvent) => void;
  onToggleVoiceMic: () => void;
  onOpenExplainer: () => void;
  onNextQuestion: () => void;
  nextButtonLabel?: string;
}

export const BuzzerControls: React.FC<BuzzerControlsProps> = ({
  phase,
  currentTier,
  question,
  userAnswer,
  setUserAnswer,
  isListeningVoice,
  voiceError,
  answerTimeRemaining,
  answerTimeTotal,
  verificationResult,
  pointsAwarded,
  xpSummaryText,
  ghostOutcomeMessage,
  onStartQuestion,
  onBuzz,
  onPass,
  onSubmitAnswer,
  onToggleVoiceMic,
  onOpenExplainer,
  onNextQuestion,
  nextButtonLabel = 'Next',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const speechSupported = isSpeechRecognitionSupported();
  const tierPoints = getPointsForTier(currentTier);

  useEffect(() => {
    if (phase === 'buzzed') {
      inputRef.current?.focus();
    }
  }, [phase]);

  // 0. READY PHASE: Calm Manual Start (No Auto-Start!)
  if (phase === 'ready') {
    return (
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={onStartQuestion}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-8 py-3.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 active:scale-[0.995] focus:outline-none focus:ring-2 focus:ring-[#2F5D50]/30"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Start question</span>
        </button>
      </div>
    );
  }

  // 1. STREAMING PHASE: Calm Matte Buzzer + Quiet Pass
  if (phase === 'streaming') {
    return (
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBuzz}
          className="flex flex-1 items-center justify-center gap-2.5 rounded-xl bg-stone-900 px-6 py-3.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 active:scale-[0.995] focus:outline-none focus:ring-2 focus:ring-[#2F5D50]/30"
        >
          <span>Buzz in</span>
          <span className="font-mono text-xs text-stone-400">
            +{tierPoints}
          </span>
        </button>

        <button
          type="button"
          onClick={onPass}
          className="rounded-xl border border-stone-200 bg-white px-5 py-3.5 text-sm font-normal text-stone-600 transition hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900 focus:outline-none"
        >
          Pass
        </button>
      </div>
    );
  }

  // 2. BUZZED PHASE: Clean Input + Hairline Countdown
  if (phase === 'buzzed') {
    const timerPct = Math.max(
      0,
      Math.min(100, (answerTimeRemaining / Math.max(1, answerTimeTotal)) * 100)
    );

    return (
      <div className="overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="h-[2px] w-full bg-stone-100">
          <div
            style={{ width: `${timerPct}%` }}
            className={`h-full transition-all duration-100 ${
              timerPct > 30 ? 'bg-[#2F5D50]' : 'bg-amber-600'
            }`}
          />
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center gap-2">
              {isListeningVoice ? (
                <span className="inline-flex items-center gap-1.5 text-[#2F5D50] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2F5D50] animate-pulse" />
                  <span>Listening — speak or type your answer</span>
                </span>
              ) : (
                <span>Your answer (+{tierPoints} pts)</span>
              )}
              {voiceError && (
                <span className="text-stone-400">({voiceError})</span>
              )}
            </div>
            <span className="font-mono text-stone-500">
              {answerTimeRemaining.toFixed(1)}s
            </span>
          </div>

          <form onSubmit={onSubmitAnswer} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Type your answer..."
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-2.5 pr-11 text-base text-stone-900 placeholder-stone-400 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
              />
              {speechSupported && (
                <button
                  type="button"
                  onClick={onToggleVoiceMic}
                  title={isListeningVoice ? 'Mute microphone' : 'Speak answer'}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 transition ${
                    isListeningVoice
                      ? 'bg-[#EEF4F1] text-[#2F5D50]'
                      : 'text-stone-400 hover:bg-stone-100 hover:text-stone-700'
                  }`}
                >
                  {isListeningVoice ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#2F5D50] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#244A3F] focus:outline-none"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. JUDGED PHASE: Calm Verdict Strip
  const isCorrect = verificationResult?.isCorrect ?? false;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition ${
        isCorrect
          ? 'border-[#2F5D50]/20 bg-[#EEF4F1]'
          : 'border-stone-200 bg-white'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          {ghostOutcomeMessage && (
            <div className="text-xs text-stone-500">{ghostOutcomeMessage}</div>
          )}

          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            {isCorrect ? (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-[#2F5D50]">
                <Check className="h-4 w-4" />
                Correct · +{pointsAwarded} pts
              </span>
            ) : (
              <span className="text-sm font-medium text-stone-500">
                Saved to review
              </span>
            )}

            <span className="font-serif text-lg font-medium text-stone-900">
              {question.answer}
            </span>

            {userAnswer && (
              <span className="text-xs text-stone-500">
                (you answered “{userAnswer}”)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
            {xpSummaryText && <span className="font-mono">{xpSummaryText}</span>}
            {verificationResult?.feedbackNote && (
              <span>{verificationResult.feedbackNote}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenExplainer}
            className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
          >
            <BookOpen className="h-3.5 w-3.5 text-stone-500" />
            <span>Learn more</span>
          </button>

          <button
            type="button"
            onClick={onNextQuestion}
            className="flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800"
          >
            <span>{nextButtonLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
