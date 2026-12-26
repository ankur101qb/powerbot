import React from 'react';
import { BookOpen, ExternalLink, PlayCircle, X } from 'lucide-react';
import {
  getQuestionArticleLink,
  getQuestionVideoLink,
} from '../../data/topicResources';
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
    summary: `${question.answer} is a key topic in ${question.category}. Review the highlighted clues to recognize it earlier next time.`,
    funFact:
      'Switching between Quick Clues and Pyramidal mode helps build both core recall and early clue recognition.',
    diagramType: 'general' as const,
    videoTitle: `Learn more about ${question.answer}`,
    videoChannel: 'Educational Video',
    videoSearchQuery: `${question.answer} explained`,
  };

  const articleLink = getQuestionArticleLink(question);
  const videoLink = getQuestionVideoLink(question);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/25 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-stone-200 bg-[#FAF9F6] p-6 sm:p-8 shadow-xl"
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-5">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
                {question.category}
              </span>
              <h2 className="mt-1 font-serif text-2xl font-medium text-stone-900">
                {question.answer}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-200/60 hover:text-stone-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Summary */}
          <div className="space-y-2">
            <h3 className="text-xs font-medium uppercase tracking-[0.06em] text-stone-400">
              Overview
            </h3>
            <p className="font-serif text-[17px] leading-[1.7] text-stone-800">
              {explainer.summary}
            </p>
          </div>

          {/* Fun Fact Callout */}
          {explainer.funFact && (
            <div className="rounded-xl border border-stone-200/90 bg-white p-4 space-y-1.5">
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#2F5D50]">
                Did you know
              </div>
              <p className="text-sm leading-relaxed text-stone-700">
                {explainer.funFact}
              </p>
            </div>
          )}

          {/* Study Links: Article & Video */}
          <div className="border-t border-stone-200 pt-5 space-y-2.5">
            <div className="text-xs font-medium uppercase tracking-[0.06em] text-stone-400">
              Brush up further
            </div>
            <div className="flex flex-col gap-2">
              <a
                href={articleLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-medium text-stone-800 transition hover:border-stone-300 hover:bg-stone-50"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#2F5D50]" />
                  <span className="truncate">{articleLink.title}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-normal text-stone-400">
                  <span>{articleLink.source}</span>
                  <ExternalLink className="h-3 w-3" />
                </span>
              </a>
              <a
                href={videoLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-medium text-stone-800 transition hover:border-stone-300 hover:bg-stone-50"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <PlayCircle className="h-3.5 w-3.5 shrink-0 text-[#2F5D50]" />
                  <span className="truncate">{videoLink.title}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-normal text-stone-400">
                  <span>{videoLink.source}</span>
                  <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full rounded-xl border border-stone-200 bg-white py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
        >
          Close
        </button>
      </div>
    </div>
  );
};
