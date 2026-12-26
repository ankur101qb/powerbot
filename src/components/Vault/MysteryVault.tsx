import React, { useMemo, useState } from 'react';
import { Eye, Play, Trash2 } from 'lucide-react';
import { SubjectPack, TossupQuestion, VaultEntry } from '../../types/game';
import { parseTossupQuestion } from '../../utils/questionParser';

interface MysteryVaultProps {
  vaultEntries: VaultEntry[];
  questions: TossupQuestion[];
  subjects: SubjectPack[];
  enrolledSubjects: SubjectPack[];
  onStartVaultReview: (questionIds: string[]) => void;
  onRemoveFromVault: (questionId: string) => void;
  onUnlockAllDueNow: () => void;
}

export const MysteryVault: React.FC<MysteryVaultProps> = ({
  vaultEntries,
  questions,
  subjects,
  enrolledSubjects,
  onStartVaultReview,
  onRemoveFromVault,
  onUnlockAllDueNow,
}) => {
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(
    null
  );
  const [selectedSubjectFilter, setSelectedSubjectFilter] =
    useState<string>('ALL');

  const now = Date.now();
  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );
  const subjectNameMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s.shortName || s.name])),
    [subjects]
  );

  const enrichedEntries = useMemo(() => {
    return vaultEntries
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
  }, [vaultEntries, questionMap, now]);

  const filterSubjects = useMemo(() => {
    const presentIds = new Set(enrichedEntries.map((e) => e.question.subjectId));
    const list = enrolledSubjects.filter((s) => presentIds.has(s.id));
    for (const s of subjects) {
      if (presentIds.has(s.id) && !list.some((x) => x.id === s.id)) {
        list.push(s);
      }
    }
    return list;
  }, [enrichedEntries, enrolledSubjects, subjects]);

  const visibleEntries = useMemo(() => {
    if (selectedSubjectFilter === 'ALL') return enrichedEntries;
    return enrichedEntries.filter(
      (e) => e.question.subjectId === selectedSubjectFilter
    );
  }, [enrichedEntries, selectedSubjectFilter]);

  const dueEntries = visibleEntries.filter((e) => e.isDue);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 pt-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-serif text-2xl font-medium text-stone-900">
            Review Queue
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Questions you pass or miss appear here for spaced practice.
          </p>
        </div>

        {visibleEntries.length > 0 && (
          <div className="flex items-center gap-2">
            {dueEntries.length < visibleEntries.length && (
              <button
                type="button"
                onClick={onUnlockAllDueNow}
                className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
              >
                Unlock all now
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onStartVaultReview(
                  (dueEntries.length > 0 ? dueEntries : visibleEntries).map(
                    (e) => e.question.id
                  )
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                Practice{' '}
                {dueEntries.length > 0
                  ? `${dueEntries.length} due`
                  : `all ${visibleEntries.length}`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Quiet Subject Filter Pills */}
      {filterSubjects.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSubjectFilter('ALL')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              selectedSubjectFilter === 'ALL'
                ? 'bg-stone-900 text-[#FAF9F6]'
                : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'
            }`}
          >
            All ({enrichedEntries.length})
          </button>
          {filterSubjects.map((subj) => {
            const count = enrichedEntries.filter(
              (e) => e.question.subjectId === subj.id
            ).length;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubjectFilter(subj.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  selectedSubjectFilter === subj.id
                    ? 'bg-stone-900 text-[#FAF9F6]'
                    : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'
                }`}
              >
                {subj.shortName || subj.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/90 bg-white px-6 py-14 text-center space-y-2">
          <h3 className="font-serif text-lg font-medium text-stone-900">
            All caught up
          </h3>
          <p className="mx-auto max-w-sm text-sm text-stone-500">
            Passed or missed questions from your Play sessions will be collected here automatically.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-stone-200/80 overflow-hidden rounded-2xl border border-stone-200/90 bg-white">
          {visibleEntries.map(({ question, isDue, hoursRemaining }) => {
            const isExpanded = expandedQuestionId === question.id;
            const parsed = parseTossupQuestion(question);
            const subjLabel = subjectNameMap.get(question.subjectId);

            return (
              <div key={question.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    {subjLabel && (
                      <>
                        <span className="font-medium text-stone-700">
                          {subjLabel}
                        </span>
                        <span className="text-stone-300">·</span>
                      </>
                    )}
                    <span className="uppercase tracking-[0.06em] text-stone-400">
                      {question.category}
                    </span>
                    <span className="text-stone-300">·</span>
                    <span
                      className={
                        isDue ? 'font-medium text-[#2F5D50]' : 'text-stone-400'
                      }
                    >
                      {isDue ? 'Ready now' : `In ~${hoursRemaining}h`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedQuestionId(isExpanded ? null : question.id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
                    >
                      <Eye className="h-3.5 w-3.5 text-stone-400" />
                      <span>{isExpanded ? 'Hide' : 'Peek'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartVaultReview([question.id])}
                      className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800"
                    >
                      Practice
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveFromVault(question.id)}
                      title="Remove from review"
                      aria-label="Remove from review"
                      className="rounded-lg p-1 text-stone-400 transition hover:text-stone-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {!isExpanded ? (
                  <p className="line-clamp-1 font-serif text-base text-stone-700">
                    {parsed.bronzeCleanText}
                  </p>
                ) : (
                  <div className="mt-2 space-y-2 rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-4">
                    <div className="font-serif text-base font-medium text-[#2F5D50]">
                      {question.answer}
                    </div>
                    <p className="font-serif text-sm leading-relaxed text-stone-700">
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
