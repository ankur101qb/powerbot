import React from 'react';
import {
  BookOpen,
  ExternalLink,
  Lightbulb,
  Play,
  X,
} from 'lucide-react';
import { TossupQuestion } from '../../types/game';

interface BountyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  question: TossupQuestion;
}

export const BountyDrawer: React.FC<BountyDrawerProps> = ({
  isOpen,
  onClose,
  question,
}) => {
  if (!isOpen) return null;

  const explainer = question.explainer || {
    summary: `${question.answer} is a key ${question.category} topic. Review the highlighted clues to spot it even faster next time!`,
    funFact: 'Try switching between Quick Clues and Full Pyramidal mode to test your memory!',
    diagramType: 'general' as const,
    videoTitle: `Learn More About ${question.answer}`,
    videoChannel: 'Educational Video',
    videoSearchQuery: `${question.answer} explained for kids`,
  };

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    explainer.videoSearchQuery
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="relative flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                {question.category}
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
                {question.answer}
              </h2>
            </div>

            <button
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Summary */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <BookOpen className="h-4 w-4" />
              <span>Quick Summary</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-200">
              {explainer.summary}
            </p>
          </div>

          {/* Fun Fact Callout */}
          {explainer.funFact && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Lightbulb className="h-4 w-4 text-amber-400" />
                <span>Did You Know?</span>
              </div>
              <p className="text-sm text-amber-100">{explainer.funFact}</p>
            </div>
          )}

          {/* Video Link */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-400">
              📺 Watch Short Explainer Video
            </div>
            <h4 className="font-display text-sm font-bold text-white">
              {explainer.videoTitle}
            </h4>
            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-rose-500"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              <span>Watch on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-slate-800 py-3 font-display text-sm font-bold text-white hover:bg-slate-700"
        >
          Close
        </button>
      </div>
    </div>
  );
};
