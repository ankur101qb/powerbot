import React, { useState } from 'react';
import { Clock, Eye, Play, Trash2, Unlock } from 'lucide-react';
import { TossupQuestion, VaultEntry } from '../../types/game';
import { parseTossupQuestion } from '../../utils/questionParser';

interface MysteryVaultProps {
  vaultEntries: VaultEntry[];
  questions: TossupQuestion[];
  onStartVaultReview: (questionIds: string[]) => void;
  onRemoveFromVault: (questionId: string) => void;
  onUnlockAllDueNow: () => void;
}

export const MysteryVault: React.FC<MysteryVaultProps> = ({
  vaultEntries,
  questions,
  onStartVaultReview,
  onRemoveFromVault,
  onUnlockAllDueNow,
}) => {
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(
    null
  );

  const now = Date.now();
  const questionMap = new Map(questions.map((q) => [q.id, q]));

  const enrichedEntries = vaultEntries
    .map((entry) => {
      const question = questionMap.get(entry.questionId);
      if (!question) return null;
      const isDue = entry.nextReviewAt <= now;
      const hoursRemaining = Math.max(
        1,
        Math.ceil((entry.nextReviewAt - now) / (1000 * 60 * 60))
      );
      return {
        entry,
        question,
        isDue,
        hoursRemaining,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const dueEntries = enrichedEntries.filter((e) => e.isDue);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Review Queue
          </h1>
          <p className="text-sm text-slate-400">
            Questions you pass or miss are saved here so you can practice them again.
          </p>
        </div>

        {enrichedEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {dueEntries.length < enrichedEntries.length && (
              <button
                onClick={onUnlockAllDueNow}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                <Unlock className="h-3.5 w-3.5 text-amber-400" />
                <span>Unlock All Now</span>
              </button>
            )}

            <button
              onClick={() =>
                onStartVaultReview(
                  (dueEntries.length > 0 ? dueEntries : enrichedEntries).map(
                    (e) => e.question.id
                  )
                )
              }
              className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>
                Practice{' '}
                {dueEntries.length > 0
                  ? `${dueEntries.length} Due`
                  : `All ${enrichedEntries.length}`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {enrichedEntries.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center space-y-2">
          <div className="text-3xl">✨</div>
          <h3 className="font-display text-lg font-bold text-white">
            No Questions Waiting for Review
          </h3>
          <p className="mx-auto max-w-md text-xs text-slate-400">
            When you pass or miss a question in the Play tab, it will automatically show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {enrichedEntries.map(({ question, isDue, hoursRemaining }) => {
            const isExpanded = expandedQuestionId === question.id;
            const parsed = parseTossupQuestion(question);

            return (
              <div
                key={question.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4 transition hover:border-slate-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
                      {question.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        isDue
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {isDue ? 'Ready now' : `In ~${hoursRemaining}h`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setExpandedQuestionId(isExpanded ? null : question.id)
                      }
                      className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-slate-700"
                    >
                      <Eye className="h-3.5 w-3.5 text-cyan-400" />
                      <span>{isExpanded ? 'Hide' : 'Peek'}</span>
                    </button>

                    <button
                      onClick={() => onStartVaultReview([question.id])}
                      className="flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                    >
                      <Play className="h-3 w-3 fill-slate-950" />
                      <span>Practice</span>
                    </button>

                    <button
                      onClick={() => onRemoveFromVault(question.id)}
                      title="Remove"
                      className="rounded-lg p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {!isExpanded ? (
                  <p className="mt-2.5 line-clamp-1 text-sm text-slate-300">
                    {parsed.bronzeCleanText}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                    <div className="font-display text-base font-extrabold text-amber-300">
                      Answer: {question.answer}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">
                      {parsed.cleanText}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
