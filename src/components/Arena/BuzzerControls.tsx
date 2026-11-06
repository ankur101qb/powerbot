import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  FastForward,
  HelpCircle,
  Mic,
  MicOff,
  Send,
} from 'lucide-react';
import {
  AnswerVerificationResult,
  ClueTier,
  TossupQuestion,
} from '../../types/game';
import { getPointsForTier } from '../../utils/questionParser';
import { isSpeechRecognitionSupported } from '../../utils/speechService';

export type QuestionPhase =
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
  onBuzz: () => void;
  onPass: () => void;
  onSubmitAnswer: (e?: React.FormEvent) => void;
  onToggleVoiceMic: () => void;
  onOpenExplainer: () => void;
  onNextQuestion: () => void;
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
  onBuzz,
  onPass,
  onSubmitAnswer,
  onToggleVoiceMic,
  onOpenExplainer,
  onNextQuestion,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const speechSupported = isSpeechRecognitionSupported();
  const tierPoints = getPointsForTier(currentTier);

  useEffect(() => {
    if (phase === 'buzzed') {
      inputRef.current?.focus();
    }
  }, [phase]);

  // 1. STREAMING PHASE: Clean Buzzer + Pass Button
  if (phase === 'streaming') {
    return (
      <div className="flex items-stretch gap-3">
        <button
          type="button"
          onClick={onBuzz}
          className="buzzer-3d flex-1 flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-rose-500 to-red-600 px-6 py-4 text-white border border-rose-400/40 focus:outline-none"
        >
          <Bell className="h-6 w-6 fill-white" />
          <span className="font-display text-xl sm:text-2xl font-extrabold tracking-wide">
            BUZZ IN (+{tierPoints})
          </span>
        </button>

        <button
          type="button"
          onClick={onPass}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-4 text-sm font-bold text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white"
        >
          <FastForward className="h-4 w-4 text-amber-400" />
          <span>Pass</span>
        </button>
      </div>
    );
  }

  // 2. BUZZED PHASE: Voice-to-Text + Input Box
  if (phase === 'buzzed') {
    const timerPct = Math.max(
      0,
      Math.min(100, (answerTimeRemaining / Math.max(1, answerTimeTotal)) * 100)
    );

    return (
      <div className="rounded-2xl border border-amber-400/60 bg-slate-900 p-4 shadow-xl">
        <div className="mb-2.5 flex items-center justify-between text-xs font-bold">
          <div className="flex items-center gap-2">
            {isListeningVoice ? (
              <span className="inline-flex items-center gap-1.5 text-rose-300">
                <Mic className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
                <span>Listening... Speak or type your answer</span>
              </span>
            ) : (
              <span className="text-amber-300">
                Type or speak your answer (+{tierPoints} pts)
              </span>
            )}
            {voiceError && (
              <span className="text-slate-400">({voiceError})</span>
            )}
          </div>
          <span className="font-mono text-amber-300">
            {answerTimeRemaining.toFixed(1)}s
          </span>
        </div>

        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
          <div
            style={{ width: `${timerPct}%` }}
            className={`h-full transition-all duration-100 ${
              timerPct > 35 ? 'bg-amber-400' : 'bg-rose-500'
            }`}
          />
        </div>

        <form onSubmit={onSubmitAnswer} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Your answer..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-11 text-base font-bold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            {speechSupported && (
              <button
                type="button"
                onClick={onToggleVoiceMic}
                title={isListeningVoice ? 'Mute Mic' : 'Speak Answer'}
                className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 transition ${
                  isListeningVoice
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Send className="h-4 w-4" />
            <span>Submit</span>
          </button>
        </form>
      </div>
    );
  }

  // 3. JUDGED PHASE: Clean Result Banner
  const isCorrect = verificationResult?.isCorrect ?? false;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-xl ${
        isCorrect
          ? 'border-emerald-500/50 bg-emerald-950/30'
          : 'border-slate-700 bg-slate-900'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          {ghostOutcomeMessage && (
            <div className="text-xs font-semibold text-cyan-300">
              {ghostOutcomeMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {isCorrect ? (
              <span className="inline-flex items-center gap-1.5 font-display text-lg font-extrabold text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                Correct! +{pointsAwarded} pts
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-display text-lg font-extrabold text-amber-300">
                <HelpCircle className="h-5 w-5" />
                Added to Review List
              </span>
            )}

            <span className="text-sm text-slate-300">
              • Answer:{' '}
              <strong className="font-display text-base text-white">
                {question.answer}
              </strong>
            </span>

            {userAnswer && (
              <span className="text-xs text-slate-400">
                (You said: "{userAnswer}")
              </span>
            )}

            {xpSummaryText && (
              <span className="rounded-lg bg-amber-400/15 px-2 py-0.5 text-xs font-bold text-amber-300 border border-amber-400/30">
                ⚡ {xpSummaryText}
              </span>
            )}
          </div>

          {verificationResult?.feedbackNote && (
            <p className="text-xs text-emerald-300">
              {verificationResult.feedbackNote}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenExplainer}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <BookOpen className="h-4 w-4 text-cyan-400" />
            <span>Learn More</span>
          </button>

          <button
            type="button"
            onClick={onNextQuestion}
            className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
