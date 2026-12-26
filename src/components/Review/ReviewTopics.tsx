import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  PlayCircle,
  X,
} from 'lucide-react';
import {
  getQuestionArticleLink,
  getQuestionVideoLink,
  getTopicResources,
  TOPIC_STUDY_RESOURCES,
} from '../../data/topicResources';
import {
  SubjectPack,
  TopicBrushupRecord,
  TossupQuestion,
  VaultEntry,
} from '../../types/game';
import { ReviewTopicFilter } from '../Arena/GameArena';

interface ReviewTopicsProps {
  vaultEntries: VaultEntry[];
  topicBrushups: TopicBrushupRecord[];
  questions: TossupQuestion[];
  subjects: SubjectPack[];
  enrolledSubjects: SubjectPack[];
  onDrillMissedTopic: (filter: ReviewTopicFilter) => void;
  onDismissClearedTopic: (subjectId: string, category: string) => void;
  onGoToPlay: () => void;
}

interface AggregatedFocusTopic {
  key: string;
  subjectId: string;
  subjectName: string;
  category: string;
  activeMissedCount: number;
  totalMissCount: number;
  lastMissedAt: number;
  concepts: Array<{
    questionId: string;
    answer: string;
    question?: TossupQuestion;
    isActiveMiss: boolean;
    missCount: number;
  }>;
}

export const ReviewTopics: React.FC<ReviewTopicsProps> = ({
  vaultEntries,
  topicBrushups,
  questions,
  subjects,
  enrolledSubjects,
  onDrillMissedTopic,
  onDismissClearedTopic,
  onGoToPlay,
}) => {
  const [selectedSubjectFilter, setSelectedSubjectFilter] =
    useState<string>('ALL');
  const [expandedConceptId, setExpandedConceptId] = useState<string | null>(
    null
  );
  const [expandedGuideSubjectId, setExpandedGuideSubjectId] = useState<
    string | null
  >(() => enrolledSubjects[0]?.id || subjects[0]?.id || null);

  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );
  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  // Build unified focus topic list from active missed entries + recent brush-up history
  const focusTopics = useMemo<AggregatedFocusTopic[]>(() => {
    const activeSet = new Set(vaultEntries.map((v) => v.questionId));
    const grouped = new Map<string, AggregatedFocusTopic>();

    const upsertConcept = (
      questionId: string,
      subjectId: string,
      category: string,
      answerFallback: string,
      missCount: number,
      lastMissedAt: number,
      isActiveMiss: boolean
    ) => {
      const q = questionMap.get(questionId);
      const subjId = q?.subjectId || subjectId;
      const cat = q?.category || category || 'General';
      const key = `${subjId}::${cat.toLowerCase()}`;

      let group = grouped.get(key);
      if (!group) {
        group = {
          key,
          subjectId: subjId,
          subjectName:
            subjectMap.get(subjId)?.shortName ||
            subjectMap.get(subjId)?.name ||
            subjId,
          category: cat,
          activeMissedCount: 0,
          totalMissCount: 0,
          lastMissedAt: 0,
          concepts: [],
        };
        grouped.set(key, group);
      }

      const existing = group.concepts.find((c) => c.questionId === questionId);
      if (existing) {
        existing.isActiveMiss = existing.isActiveMiss || isActiveMiss;
        existing.missCount = Math.max(existing.missCount, missCount);
      } else {
        group.concepts.push({
          questionId,
          answer: q?.answer || answerFallback,
          question: q,
          isActiveMiss,
          missCount,
        });
      }

      if (lastMissedAt > group.lastMissedAt) {
        group.lastMissedAt = lastMissedAt;
      }
    };

    for (const rec of topicBrushups) {
      upsertConcept(
        rec.questionId,
        rec.subjectId,
        rec.category,
        rec.answer,
        rec.missCount,
        rec.lastMissedAt,
        activeSet.has(rec.questionId)
      );
    }

    for (const v of vaultEntries) {
      const q = questionMap.get(v.questionId);
      upsertConcept(
        v.questionId,
        v.subjectId,
        v.category,
        q?.answer || 'Topic concept',
        Math.max(1, v.reviewCount + 1),
        v.addedAt,
        true
      );
    }

    const list = Array.from(grouped.values()).map((g) => {
      g.concepts.sort((a, b) => {
        if (a.isActiveMiss !== b.isActiveMiss) return a.isActiveMiss ? -1 : 1;
        return b.missCount - a.missCount;
      });
      g.activeMissedCount = g.concepts.filter((c) => c.isActiveMiss).length;
      g.totalMissCount = g.concepts.reduce((sum, c) => sum + c.missCount, 0);
      return g;
    });

    list.sort((a, b) => {
      if (a.activeMissedCount !== b.activeMissedCount) {
        return b.activeMissedCount - a.activeMissedCount;
      }
      if (a.totalMissCount !== b.totalMissCount) {
        return b.totalMissCount - a.totalMissCount;
      }
      return b.lastMissedAt - a.lastMissedAt;
    });

    return list;
  }, [vaultEntries, topicBrushups, questionMap, subjectMap]);

  const filterSubjects = useMemo(() => {
    const base = enrolledSubjects.length > 0 ? [...enrolledSubjects] : [...subjects];
    for (const t of focusTopics) {
      const subj = subjectMap.get(t.subjectId);
      if (subj && !base.some((s) => s.id === subj.id)) {
        base.push(subj);
      }
    }
    return base;
  }, [enrolledSubjects, subjects, focusTopics, subjectMap]);

  const visibleFocusTopics = useMemo(() => {
    if (selectedSubjectFilter === 'ALL') return focusTopics;
    return focusTopics.filter((t) => t.subjectId === selectedSubjectFilter);
  }, [focusTopics, selectedSubjectFilter]);

  const guideSubjects = useMemo(() => {
    const base = enrolledSubjects.length > 0 ? enrolledSubjects : subjects;
    if (selectedSubjectFilter === 'ALL') return base;
    return base.filter((s) => s.id === selectedSubjectFilter);
  }, [enrolledSubjects, subjects, selectedSubjectFilter]);

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6 pt-8 pb-14">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-serif text-2xl font-medium text-stone-900">
            Review Topics
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Topics to brush up on from missed questions, with curated articles and videos.
          </p>
        </div>

        {vaultEntries.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onDrillMissedTopic(
                selectedSubjectFilter !== 'ALL'
                  ? { subjectId: selectedSubjectFilter }
                  : {}
              )
            }
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-stone-900 px-4 py-2 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800"
          >
            <span>Drill missed questions ({vaultEntries.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Subject Filter Pills */}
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
            All Subjects
          </button>
          {filterSubjects.map((subj) => {
            const activeCount = focusTopics
              .filter((t) => t.subjectId === subj.id)
              .reduce((sum, t) => sum + t.activeMissedCount, 0);
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectFilter(subj.id);
                  setExpandedGuideSubjectId(subj.id);
                }}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  selectedSubjectFilter === subj.id
                    ? 'bg-stone-900 text-[#FAF9F6]'
                    : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900'
                }`}
              >
                {subj.shortName || subj.name}
                {activeCount > 0 ? ` (${activeCount})` : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* SECTION 1: Personalized Focus Topics */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-stone-400">
            Brush Up From Missed Questions
          </h2>
          {visibleFocusTopics.length > 0 && (
            <span className="font-mono text-[11px] text-stone-400">
              {visibleFocusTopics.length} topic
              {visibleFocusTopics.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {visibleFocusTopics.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-8 text-center space-y-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              No weak topics flagged right now
            </h3>
            <p className="mx-auto max-w-md text-sm text-stone-500">
              As you play, any topic where you miss or pass a question will appear here with targeted reading and video links.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onGoToPlay}
                className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-stone-700 transition hover:border-stone-300 hover:bg-stone-100"
              >
                Go to Play
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleFocusTopics.map((topic) => {
              const topicGuide = getTopicResources(
                topic.subjectId,
                topic.category
              );
              const isAllCleared = topic.activeMissedCount === 0;

              return (
                <div
                  key={topic.key}
                  className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(28,25,23,0.03)] space-y-4"
                >
                  {/* Topic Card Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-stone-400">
                        <span>{topic.subjectName}</span>
                        <span>·</span>
                        <span
                          className={
                            isAllCleared ? 'text-stone-400' : 'text-[#2F5D50]'
                          }
                        >
                          {isAllCleared
                            ? 'Cleared in quiz'
                            : `${topic.activeMissedCount} missed to clear`}
                        </span>
                      </div>
                      <h3 className="mt-0.5 font-serif text-xl font-medium text-stone-900">
                        {topic.category}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isAllCleared ? (
                        <button
                          type="button"
                          onClick={() =>
                            onDrillMissedTopic({
                              subjectId: topic.subjectId,
                              category: topic.category,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-stone-800 transition hover:border-[#2F5D50] hover:text-[#2F5D50]"
                        >
                          <span>Drill missed</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onDismissClearedTopic(
                              topic.subjectId,
                              topic.category
                            )
                          }
                          title="Dismiss cleared topic"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Dismiss</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Specific Missed Concepts with Article + Video links */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-stone-400">
                      Concepts to review
                    </div>
                    <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-[#FAF9F6]/70">
                      {topic.concepts.map((c) => {
                        const isExpanded = expandedConceptId === c.questionId;
                        const articleLink = c.question
                          ? getQuestionArticleLink(c.question)
                          : {
                              title: `Read about ${c.answer}`,
                              source: 'Wikipedia',
                              url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(
                                c.answer
                              )}`,
                              kind: 'article' as const,
                            };
                        const videoLink = c.question
                          ? getQuestionVideoLink(c.question)
                          : {
                              title: `Video: ${c.answer}`,
                              source: 'YouTube',
                              url: `https://www.youtube.com/results?search_query=${encodeURIComponent(
                                `${c.answer} ${topic.category} explained`
                              )}`,
                              kind: 'video' as const,
                            };

                        return (
                          <div key={c.questionId} className="px-3.5 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    c.isActiveMiss
                                      ? 'bg-[#2F5D50]'
                                      : 'bg-stone-300'
                                  }`}
                                />
                                <span className="font-medium text-sm text-stone-900 truncate">
                                  {c.answer}
                                </span>
                                {c.missCount > 1 && (
                                  <span className="font-mono text-[11px] text-stone-400">
                                    ×{c.missCount}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {c.question?.explainer?.summary && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedConceptId(
                                        isExpanded ? null : c.questionId
                                      )
                                    }
                                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
                                  >
                                    {isExpanded ? 'Hide note' : 'Quick note'}
                                  </button>
                                )}
                                <a
                                  href={articleLink.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:border-[#2F5D50] hover:text-[#2F5D50]"
                                >
                                  <BookOpen className="h-3 w-3 text-[#2F5D50]" />
                                  <span>Article</span>
                                  <ExternalLink className="h-2.5 w-2.5 text-stone-400" />
                                </a>
                                <a
                                  href={videoLink.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:border-[#2F5D50] hover:text-[#2F5D50]"
                                >
                                  <PlayCircle className="h-3 w-3 text-[#2F5D50]" />
                                  <span>Video</span>
                                  <ExternalLink className="h-2.5 w-2.5 text-stone-400" />
                                </a>
                              </div>
                            </div>

                            {isExpanded && c.question?.explainer && (
                              <div className="mt-2.5 rounded-lg border border-stone-200/80 bg-white p-3 text-xs leading-relaxed text-stone-600 space-y-1.5">
                                <p>{c.question.explainer.summary}</p>
                                {c.question.explainer.funFact && (
                                  <p className="text-stone-500">
                                    <strong className="font-medium text-[#2F5D50]">
                                      Note:{' '}
                                    </strong>
                                    {c.question.explainer.funFact}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Curated Topic-Level Study Links */}
                  {topicGuide && topicGuide.resources.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-stone-400">
                        Recommended guides for {topic.category}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {topicGuide.resources.map((res) => (
                          <a
                            key={res.url + res.title}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
                          >
                            {res.kind === 'article' ? (
                              <BookOpen className="h-3.5 w-3.5 text-[#2F5D50]" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5 text-[#2F5D50]" />
                            )}
                            <span className="font-medium text-stone-800">
                              {res.title}
                            </span>
                            <span className="text-stone-400">· {res.source}</span>
                            <ExternalLink className="h-3 w-3 text-stone-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Enrolled Subject Study Guides (always available to study ahead) */}
      <section className="space-y-3 border-t border-stone-200 pt-7">
        <div className="space-y-0.5">
          <h2 className="text-xs font-medium uppercase tracking-[0.08em] text-stone-400">
            Subject Study Guides
          </h2>
          <p className="text-xs text-stone-500">
            Trusted articles and video playlists organized by unit so you can read up anytime.
          </p>
        </div>

        <div className="space-y-2.5">
          {guideSubjects.map((subj) => {
            const subjectResources = TOPIC_STUDY_RESOURCES.filter(
              (r) => r.subjectId === subj.id
            );
            if (subjectResources.length === 0) return null;
            const isOpen =
              guideSubjects.length === 1 ||
              expandedGuideSubjectId === subj.id;

            return (
              <div
                key={subj.id}
                className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGuideSubjectId(isOpen ? null : subj.id)
                  }
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#FAF9F6]"
                >
                  <div>
                    <div className="font-serif text-lg font-medium text-stone-900">
                      {subj.name}
                    </div>
                    <div className="text-xs text-stone-500">
                      {subjectResources.length} study topics
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-stone-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-stone-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="divide-y divide-stone-100 border-t border-stone-100 px-5">
                    {subjectResources.map((group) => (
                      <div key={group.category} className="py-4 space-y-2.5">
                        <div>
                          <h3 className="text-sm font-medium text-stone-900">
                            {group.category}
                          </h3>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {group.overview}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {group.resources.map((res) => (
                            <a
                              key={res.url + res.title}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-stone-700 transition hover:border-stone-300 hover:bg-white"
                            >
                              {res.kind === 'article' ? (
                                <BookOpen className="h-3.5 w-3.5 text-[#2F5D50]" />
                              ) : (
                                <PlayCircle className="h-3.5 w-3.5 text-[#2F5D50]" />
                              )}
                              <span className="font-medium text-stone-800">
                                {res.title}
                              </span>
                              <span className="text-stone-400">
                                · {res.source}
                              </span>
                              <ExternalLink className="h-3 w-3 text-stone-400" />
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
