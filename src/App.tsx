import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { GameArena, ReviewTopicFilter } from './components/Arena/GameArena';
import { AvatarAuthModal } from './components/Auth/AvatarAuthModal';
import { CoachAuthGuard } from './components/Auth/CoachAuthGuard';
import { ParentStudio } from './components/Coach/ParentStudio';
import { WeeklyLeaderboard } from './components/Leaderboard/WeeklyLeaderboard';
import { ActiveTab, Navbar } from './components/Navbar';
import { ReviewTopics } from './components/Review/ReviewTopics';
import { SubjectEnrollmentModal } from './components/Subjects/SubjectEnrollmentModal';
import { STARTER_QUESTIONS } from './data/starterSciencePack';
import {
  ClueStyleMode,
  ClueTier,
  LabItemDefinition,
  ParentSettings,
  PlayerProfile,
  ProgramSettings,
  SubjectPack,
  TopicBrushupRecord,
  TossupQuestion,
  VaultEntry,
} from './types/game';
import { soundEngine } from './utils/soundEffects';
import {
  addQuestionToVault,
  createDefaultSubjectProgress,
  dismissTopicBrushupCategory,
  loadCustomQuestions,
  loadParentSettings,
  loadPlayerProfile,
  loadProfileRoster,
  loadSubjectPacks,
  loadTopicBrushups,
  loadVaultEntries,
  markTopicBrushupCleared,
  markVaultQuestionMastered,
  normalizeProfileTimeWindows,
  recordTopicBrushupMiss,
  saveCustomQuestions,
  saveParentSettings,
  savePlayerProfile,
  saveProfileToRoster,
  saveSubjectPacks,
} from './utils/storage';
import {
  DEFAULT_PROGRAM_SETTINGS,
  deleteCustomQuestionFromSupabase,
  fetchCloudCustomQuestions,
  fetchKidDailyXpHistorySupabase,
  fetchProgramSettings,
  syncCustomQuestionsToSupabase,
  syncProfileToSupabase,
} from './utils/supabaseClient';
import {
  calculateDayStreak,
  calculateQuestionXp,
  getTodayDateKey,
} from './utils/xpEngine';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('arena');
  const [profile, setProfile] = useState<PlayerProfile>(() =>
    loadPlayerProfile()
  );
  const [savedRoster, setSavedRoster] = useState<PlayerProfile[]>(() =>
    loadProfileRoster()
  );
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState<boolean>(false);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState<boolean>(false);

  const [subjects, setSubjects] = useState<SubjectPack[]>(() =>
    loadSubjectPacks()
  );
  const [activeSubjectId, setActiveSubjectId] = useState<string>(() => {
    const initialProfile = loadPlayerProfile();
    if (
      initialProfile.activeSubjectId &&
      (initialProfile.activeSubjectId === 'ALL_ENROLLED' ||
        initialProfile.enrolledSubjectIds.includes(
          initialProfile.activeSubjectId
        ))
    ) {
      return initialProfile.activeSubjectId;
    }
    return initialProfile.enrolledSubjectIds[0] || 'history';
  });
  const [customQuestions, setCustomQuestions] = useState<TossupQuestion[]>(() =>
    loadCustomQuestions()
  );
  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>(() =>
    loadVaultEntries(loadPlayerProfile().id)
  );
  const [topicBrushups, setTopicBrushups] = useState<TopicBrushupRecord[]>(() =>
    loadTopicBrushups(loadPlayerProfile().id)
  );
  const [settings, setSettings] = useState<ParentSettings>(() =>
    loadParentSettings()
  );
  const [programSettings, setProgramSettings] = useState<ProgramSettings>(
    DEFAULT_PROGRAM_SETTINGS
  );
  const [reviewTopicFilter, setReviewTopicFilter] =
    useState<ReviewTopicFilter | null>(null);

  // Reload per-student missed queue & topic brush-up history whenever active profile switches
  useEffect(() => {
    setVaultEntries(loadVaultEntries(profile.id));
    setTopicBrushups(loadTopicBrushups(profile.id));
  }, [profile.id]);

  // Hydrate multi-device daily XP history from Supabase for registered profiles
  useEffect(() => {
    if (!profile.isRegistered) return;
    let cancelled = false;
    fetchKidDailyXpHistorySupabase(settings)
      .then((cloudHistory) => {
        if (cancelled || Object.keys(cloudHistory).length === 0) return;
        setProfile((prev) => {
          const mergedHistory: Record<string, number> = {
            ...(prev.dailyXpHistory || {}),
          };
          let changed = false;
          for (const [dateKey, xp] of Object.entries(cloudHistory)) {
            if (xp > (mergedHistory[dateKey] || 0)) {
              mergedHistory[dateKey] = xp;
              changed = true;
            }
          }
          if (!changed) return prev;
          const todayKey = getTodayDateKey();
          const streakInfo = calculateDayStreak(mergedHistory);
          const updated: PlayerProfile = {
            ...prev,
            dailyXpHistory: mergedHistory,
            todayDateKey: todayKey,
            todayXp: Math.max(prev.todayXp, mergedHistory[todayKey] || 0),
            dayStreak: streakInfo.currentStreak,
            bestDayStreak: Math.max(
              prev.bestDayStreak || 0,
              streakInfo.longestStreak
            ),
          };
          savePlayerProfile(updated);
          return updated;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [profile.id, profile.isRegistered, settings]);

  useEffect(() => {
    soundEngine.enabled = settings.enableSoundEffects;
  }, [settings.enableSoundEffects]);

  // Load global program settings from Supabase and apply school defaults
  useEffect(() => {
    let cancelled = false;
    fetchProgramSettings(settings)
      .then((ps) => {
        if (cancelled) return;
        setProgramSettings(ps);
        setSettings((prev) => ({
          ...prev,
          readingSpeedWpm: ps.defaultReadingSpeedWpm,
          answerTimerSeconds: ps.defaultAnswerTimerSeconds,
          defaultClueStyle: ps.defaultClueStyle,
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchCloudCustomQuestions(settings)
      .then((cloudQuestions) => {
        if (cancelled || cloudQuestions.length === 0) return;
        setCustomQuestions((prev) => {
          const byId = new Map<string, TossupQuestion>();
          for (const q of prev) byId.set(q.id, q);
          for (const q of cloudQuestions) byId.set(q.id, q);
          const merged = Array.from(byId.values());
          saveCustomQuestions(merged);
          return merged;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [settings]);

  const allQuestions = useMemo(
    () => [...STARTER_QUESTIONS, ...customQuestions],
    [customQuestions]
  );

  const enrolledSubjects = useMemo(() => {
    const enrolledSet = new Set(profile.enrolledSubjectIds);
    return subjects.filter((s) => enrolledSet.has(s.id));
  }, [subjects, profile.enrolledSubjectIds]);

  const activeSubject = useMemo(() => {
    if (activeSubjectId === 'ALL_ENROLLED') {
      const pool = enrolledSubjects.length > 0 ? enrolledSubjects : subjects;
      const allCategories = Array.from(
        new Set(pool.flatMap((s) => s.categories))
      );
      return {
        id: 'ALL_ENROLLED',
        name: 'All Enrolled',
        shortName: 'All Enrolled',
        description: 'Questions across your enrolled subjects.',
        icon: '',
        accentColor: 'stone',
        categories: allCategories,
      } satisfies SubjectPack;
    }
    return (
      subjects.find((s) => s.id === activeSubjectId) ||
      enrolledSubjects[0] ||
      subjects[0]
    );
  }, [subjects, enrolledSubjects, activeSubjectId]);

  const coachDefaultSubject = useMemo(
    () =>
      subjects.find((s) => s.id === activeSubjectId) ||
      enrolledSubjects[0] ||
      subjects[0],
    [subjects, enrolledSubjects, activeSubjectId]
  );

  const handleUpdateProfile = useCallback(
    (updater: (prev: PlayerProfile) => PlayerProfile) => {
      setProfile((prev) => {
        const refreshed = normalizeProfileTimeWindows(prev);
        const next = updater(refreshed);
        savePlayerProfile(next);
        if (next.isRegistered) {
          setSavedRoster(saveProfileToRoster(next));
          syncProfileToSupabase(next, settings).catch(() => {});
        }
        return next;
      });
    },
    [settings]
  );

  const handleSelectOrCreateProfile = useCallback(
    (selected: PlayerProfile) => {
      const normalized = normalizeProfileTimeWindows(selected);
      setProfile(normalized);
      savePlayerProfile(normalized);
      setSavedRoster(saveProfileToRoster(normalized));
      if (normalized.enrolledSubjectIds.length > 0) {
        setActiveSubjectId(
          normalized.activeSubjectId &&
            (normalized.activeSubjectId === 'ALL_ENROLLED' ||
              normalized.enrolledSubjectIds.includes(
                normalized.activeSubjectId
              ))
            ? normalized.activeSubjectId
            : normalized.enrolledSubjectIds[0]
        );
      }
      syncProfileToSupabase(normalized, settings).catch(() => {});
    },
    [settings]
  );

  const handleSaveEnrollments = useCallback(
    (enrolledIds: string[]) => {
      const uniqueIds = Array.from(new Set(enrolledIds));
      if (uniqueIds.length === 0) return;

      const nextActive =
        activeSubjectId === 'ALL_ENROLLED' && uniqueIds.length > 1
          ? 'ALL_ENROLLED'
          : uniqueIds.includes(activeSubjectId)
          ? activeSubjectId
          : uniqueIds[0];

      setActiveSubjectId(nextActive);

      handleUpdateProfile((prev) => {
        const nextProgress = { ...prev.subjectProgress };
        for (const id of Object.keys(nextProgress)) {
          nextProgress[id] = {
            ...nextProgress[id],
            isEnrolled: uniqueIds.includes(id),
          };
        }
        for (const id of uniqueIds) {
          if (!nextProgress[id]) {
            nextProgress[id] = createDefaultSubjectProgress(
              id,
              true,
              settings.defaultClueStyle || 'pyramidal'
            );
          } else {
            nextProgress[id] = { ...nextProgress[id], isEnrolled: true };
          }
        }
        return {
          ...prev,
          enrolledSubjectIds: uniqueIds,
          activeSubjectId: nextActive,
          subjectProgress: nextProgress,
        };
      });
    },
    [activeSubjectId, handleUpdateProfile, settings.defaultClueStyle]
  );

  const handleSelectSubjectId = useCallback(
    (nextId: string) => {
      setActiveSubjectId(nextId);
      handleUpdateProfile((prev) => ({
        ...prev,
        activeSubjectId: nextId,
      }));
    },
    [handleUpdateProfile]
  );

  const handleUpdateSubjectClueStyle = useCallback(
    (subjectId: string, style: ClueStyleMode) => {
      handleUpdateProfile((prev) => {
        const existing =
          prev.subjectProgress[subjectId] ||
          createDefaultSubjectProgress(
            subjectId,
            prev.enrolledSubjectIds.includes(subjectId),
            style
          );
        return {
          ...prev,
          subjectProgress: {
            ...prev.subjectProgress,
            [subjectId]: {
              ...existing,
              preferredClueStyle: style,
            },
          },
        };
      });
    },
    [handleUpdateProfile]
  );

  const handleUpdateSettings = useCallback((next: ParentSettings) => {
    setSettings(next);
    saveParentSettings(next);
  }, []);

  const handleRecordQuestionOutcome = useCallback(
    (
      question: TossupQuestion,
      outcome: 'correct' | 'missed' | 'passed' | 'ghost_sniped',
      tier: ClueTier,
      pointsEarned: number,
      activeSecondsOnQuestion: number,
      isFromReviewVault: boolean
    ): string => {
      const nextStreakAfter =
        outcome === 'correct' ? profile.stats.currentStreak + 1 : 0;

      const xpBreakdown = calculateQuestionXp({
        outcome,
        tier,
        activeSecondsOnQuestion,
        currentStreakAfter: nextStreakAfter,
        isFromReviewVault,
      });

      const subjId = question.subjectId;

      if (outcome === 'correct') {
        setVaultEntries((prev) =>
          markVaultQuestionMastered(prev, question.id, profile.id)
        );
        setTopicBrushups((prev) =>
          markTopicBrushupCleared(prev, question.id, profile.id)
        );

        handleUpdateProfile((prev) => {
          const nextStreak = prev.stats.currentStreak + 1;
          const nextBestStreak = Math.max(prev.stats.bestStreak, nextStreak);
          const nextGoldBuzzes =
            prev.stats.goldBuzzes + (tier === 'GOLD' ? 1 : 0);
          const nextSilverBuzzes =
            prev.stats.silverBuzzes + (tier === 'SILVER' ? 1 : 0);
          const nextBronzeBuzzes =
            prev.stats.bronzeBuzzes + (tier === 'BRONZE' ? 1 : 0);
          const nextConsecGold =
            tier === 'GOLD' ? prev.stats.consecutiveGoldBuzzes + 1 : 0;

          const prevCatStreak =
            prev.stats.categoryStreaks[question.category] || 0;
          const nextCatStreak = prevCatStreak + 1;
          const updatedCategoryStreaks = {
            ...prev.stats.categoryStreaks,
            [question.category]: nextCatStreak,
          };

          const nextBadges = new Set(prev.earnedBadgeIds);
          if (nextGoldBuzzes >= 3) nextBadges.add('lead-in-legend');
          if (prev.stats.consecutiveMisses >= 2) nextBadges.add('comeback-kid');
          if (nextCatStreak >= 5) nextBadges.add('category-streak-5');
          if (nextStreak >= 10) nextBadges.add('hot-streak-10');

          // Per-subject progress update
          const prevSubj =
            prev.subjectProgress[subjId] ||
            createDefaultSubjectProgress(
              subjId,
              prev.enrolledSubjectIds.includes(subjId)
            );
          const nextSubjStreak = prevSubj.currentStreak + 1;
          const nextSubjProgress = {
            ...prevSubj,
            totalPoints: prevSubj.totalPoints + pointsEarned,
            totalXp: prevSubj.totalXp + xpBreakdown.totalXp,
            todayXp: prevSubj.todayXp + xpBreakdown.totalXp,
            weeklyXp: prevSubj.weeklyXp + xpBreakdown.totalXp,
            weeklyStudySeconds:
              prevSubj.weeklyStudySeconds + xpBreakdown.creditedSeconds,
            weeklyQuestionsCorrect: prevSubj.weeklyQuestionsCorrect + 1,
            weeklyQuestionsPlayed: prevSubj.weeklyQuestionsPlayed + 1,
            questionsPlayed: prevSubj.questionsPlayed + 1,
            questionsCorrect: prevSubj.questionsCorrect + 1,
            currentStreak: nextSubjStreak,
            bestStreak: Math.max(prevSubj.bestStreak, nextSubjStreak),
          };

          const todayKey = getTodayDateKey();
          const nextTodayXp = prev.todayXp + xpBreakdown.totalXp;
          const nextDailyHistory: Record<string, number> = {
            ...(prev.dailyXpHistory || {}),
            [todayKey]: Math.max(
              (prev.dailyXpHistory?.[todayKey] || 0) + xpBreakdown.totalXp,
              nextTodayXp
            ),
          };
          const dayStreakInfo = calculateDayStreak(nextDailyHistory);

          return {
            ...prev,
            subjectProgress: {
              ...prev.subjectProgress,
              [subjId]: nextSubjProgress,
            },
            totalPoints: prev.totalPoints + pointsEarned,
            totalXp: prev.totalXp + xpBreakdown.totalXp,
            todayDateKey: todayKey,
            todayXp: nextTodayXp,
            dailyXpHistory: nextDailyHistory,
            dayStreak: dayStreakInfo.currentStreak,
            bestDayStreak: Math.max(
              prev.bestDayStreak || 0,
              dayStreakInfo.longestStreak
            ),
            weeklyXp: prev.weeklyXp + xpBreakdown.totalXp,
            weeklyStudySeconds:
              prev.weeklyStudySeconds + xpBreakdown.creditedSeconds,
            weeklyQuestionsCorrect: prev.weeklyQuestionsCorrect + 1,
            weeklyQuestionsPlayed: prev.weeklyQuestionsPlayed + 1,
            earnedBadgeIds: Array.from(nextBadges),
            stats: {
              ...prev.stats,
              questionsPlayed: prev.stats.questionsPlayed + 1,
              questionsCorrect: prev.stats.questionsCorrect + 1,
              goldBuzzes: nextGoldBuzzes,
              silverBuzzes: nextSilverBuzzes,
              bronzeBuzzes: nextBronzeBuzzes,
              currentStreak: nextStreak,
              bestStreak: nextBestStreak,
              consecutiveMisses: 0,
              consecutiveGoldBuzzes: nextConsecGold,
              categoryStreaks: updatedCategoryStreaks,
            },
          };
        });
      } else {
        setVaultEntries((prev) =>
          addQuestionToVault(prev, question, outcome, profile.id)
        );
        setTopicBrushups((prev) =>
          recordTopicBrushupMiss(prev, question, profile.id)
        );

        handleUpdateProfile((prev) => {
          const prevSubj =
            prev.subjectProgress[subjId] ||
            createDefaultSubjectProgress(
              subjId,
              prev.enrolledSubjectIds.includes(subjId)
            );
          const nextSubjProgress = {
            ...prevSubj,
            totalXp: prevSubj.totalXp + xpBreakdown.totalXp,
            todayXp: prevSubj.todayXp + xpBreakdown.totalXp,
            weeklyXp: prevSubj.weeklyXp + xpBreakdown.totalXp,
            weeklyStudySeconds:
              prevSubj.weeklyStudySeconds + xpBreakdown.creditedSeconds,
            weeklyQuestionsPlayed: prevSubj.weeklyQuestionsPlayed + 1,
            questionsPlayed: prevSubj.questionsPlayed + 1,
            currentStreak: 0,
          };

          const todayKey = getTodayDateKey();
          const nextTodayXp = prev.todayXp + xpBreakdown.totalXp;
          const nextDailyHistory: Record<string, number> = {
            ...(prev.dailyXpHistory || {}),
            [todayKey]: Math.max(
              (prev.dailyXpHistory?.[todayKey] || 0) + xpBreakdown.totalXp,
              nextTodayXp
            ),
          };
          const dayStreakInfo = calculateDayStreak(nextDailyHistory);

          return {
            ...prev,
            subjectProgress: {
              ...prev.subjectProgress,
              [subjId]: nextSubjProgress,
            },
            totalXp: prev.totalXp + xpBreakdown.totalXp,
            todayDateKey: todayKey,
            todayXp: nextTodayXp,
            dailyXpHistory: nextDailyHistory,
            dayStreak: dayStreakInfo.currentStreak,
            bestDayStreak: Math.max(
              prev.bestDayStreak || 0,
              dayStreakInfo.longestStreak
            ),
            weeklyXp: prev.weeklyXp + xpBreakdown.totalXp,
            weeklyStudySeconds:
              prev.weeklyStudySeconds + xpBreakdown.creditedSeconds,
            weeklyQuestionsPlayed: prev.weeklyQuestionsPlayed + 1,
            stats: {
              ...prev.stats,
              questionsPlayed: prev.stats.questionsPlayed + 1,
              currentStreak: 0,
              consecutiveMisses:
                outcome === 'missed'
                  ? prev.stats.consecutiveMisses + 1
                  : prev.stats.consecutiveMisses,
              consecutiveGoldBuzzes: 0,
              categoryStreaks: {
                ...prev.stats.categoryStreaks,
                [question.category]: 0,
              },
            },
          };
        });
      }

      return xpBreakdown.summaryText;
    },
    [profile.id, profile.stats.currentStreak, handleUpdateProfile]
  );

  const handleUnlockLabItem = useCallback(
    (item: LabItemDefinition) => {
      handleUpdateProfile((prev) => {
        if (prev.unlockedLabItemIds.includes(item.id)) return prev;
        return {
          ...prev,
          spentPoints: prev.spentPoints + item.costPoints,
          unlockedLabItemIds: [...prev.unlockedLabItemIds, item.id],
        };
      });
    },
    [handleUpdateProfile]
  );

  const handleAddSubject = useCallback((newPack: SubjectPack) => {
    setSubjects((prev) => {
      const existingIdx = prev.findIndex((p) => p.id === newPack.id);
      let updated: SubjectPack[];
      if (existingIdx >= 0) {
        updated = [...prev];
        updated[existingIdx] = newPack;
      } else {
        updated = [...prev, newPack];
      }
      saveSubjectPacks(updated);
      return updated;
    });
  }, []);

  const handleImportQuestions = useCallback(
    (newQuestions: TossupQuestion[], bankSubject?: SubjectPack) => {
      if (bankSubject) {
        handleAddSubject(bankSubject);
      }
      setCustomQuestions((prev) => {
        const updated = [...newQuestions, ...prev];
        saveCustomQuestions(updated);
        return updated;
      });
      syncCustomQuestionsToSupabase(newQuestions, settings).catch(() => {});
    },
    [handleAddSubject, settings]
  );

  const handleDeleteCustomQuestion = useCallback(
    (id: string) => {
      setCustomQuestions((prev) => {
        const updated = prev.filter((q) => q.id !== id);
        saveCustomQuestions(updated);
        return updated;
      });
      deleteCustomQuestionFromSupabase(id, settings).catch(() => {});
    },
    [settings]
  );

  const activeFocusTopicCount = useMemo(() => {
    const keys = new Set(
      vaultEntries.map(
        (e) => `${e.subjectId}::${(e.category || 'General').toLowerCase()}`
      )
    );
    return keys.size;
  }, [vaultEntries]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 flex flex-col">
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab !== 'review-questions') {
            setReviewTopicFilter(null);
          }
          setActiveTab(tab);
        }}
        profile={profile}
        missedQuestionCount={vaultEntries.length}
        focusTopicCount={activeFocusTopicCount}
        onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'arena' && (
          <GameArena
            key="play"
            surfaceMode="play"
            subject={activeSubject}
            subjects={subjects}
            enrolledSubjects={enrolledSubjects}
            activeSubjectId={activeSubjectId}
            onSelectSubjectId={handleSelectSubjectId}
            onSaveEnrollments={handleSaveEnrollments}
            onOpenEnrollModal={() => setIsEnrollModalOpen(true)}
            onUpdateSubjectClueStyle={handleUpdateSubjectClueStyle}
            questions={allQuestions}
            vaultQuestionIds={vaultEntries.map((e) => e.questionId)}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onRecordQuestionOutcome={handleRecordQuestionOutcome}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'review-questions' && (
          <GameArena
            key="review-questions"
            surfaceMode="review-questions"
            subject={activeSubject}
            subjects={subjects}
            enrolledSubjects={enrolledSubjects}
            activeSubjectId={activeSubjectId}
            onSelectSubjectId={handleSelectSubjectId}
            onSaveEnrollments={handleSaveEnrollments}
            onOpenEnrollModal={() => setIsEnrollModalOpen(true)}
            onUpdateSubjectClueStyle={handleUpdateSubjectClueStyle}
            questions={allQuestions}
            vaultQuestionIds={vaultEntries.map((e) => e.questionId)}
            reviewFilter={reviewTopicFilter}
            onClearReviewFilter={() => setReviewTopicFilter(null)}
            onGoToPlay={() => {
              setReviewTopicFilter(null);
              setActiveTab('arena');
            }}
            onGoToReviewTopics={() => {
              setReviewTopicFilter(null);
              setActiveTab('review-topics');
            }}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onRecordQuestionOutcome={handleRecordQuestionOutcome}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'review-topics' && (
          <ReviewTopics
            vaultEntries={vaultEntries}
            topicBrushups={topicBrushups}
            questions={allQuestions}
            subjects={subjects}
            enrolledSubjects={enrolledSubjects}
            onDrillMissedTopic={(filter) => {
              setReviewTopicFilter(filter);
              setActiveTab('review-questions');
            }}
            onDismissClearedTopic={(subjectId, category) => {
              setTopicBrushups((prev) =>
                dismissTopicBrushupCategory(prev, subjectId, category, profile.id)
              );
            }}
            onGoToPlay={() => setActiveTab('arena')}
          />
        )}

        {activeTab === 'progress' && (
          <WeeklyLeaderboard
            profile={profile}
            savedRoster={savedRoster}
            subjects={subjects}
            enrolledSubjects={enrolledSubjects}
            programSettings={programSettings}
            settings={settings}
            onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
            onOpenEnrollModal={() => setIsEnrollModalOpen(true)}
            onUpdateDailyGoal={(goal) =>
              handleUpdateProfile((prev) => ({ ...prev, dailyXpGoal: goal }))
            }
            onUnlockLabItem={handleUnlockLabItem}
          />
        )}

        {activeTab === 'coach' && (
          <CoachAuthGuard settings={settings}>
            {(coachSession) => (
              <ParentStudio
                coachRole={coachSession.role}
                coachEmail={coachSession.email}
                programSettings={programSettings}
                onUpdateProgramSettings={(nextPs) => {
                  setProgramSettings(nextPs);
                  setSettings((prev) => {
                    const updated = {
                      ...prev,
                      readingSpeedWpm: nextPs.defaultReadingSpeedWpm,
                      answerTimerSeconds: nextPs.defaultAnswerTimerSeconds,
                      defaultClueStyle: nextPs.defaultClueStyle,
                    };
                    saveParentSettings(updated);
                    return updated;
                  });
                }}
                subjects={subjects}
                activeSubject={coachDefaultSubject}
                onAddSubject={handleAddSubject}
                allQuestions={allQuestions}
                customQuestions={customQuestions}
                onImportQuestions={handleImportQuestions}
                onDeleteCustomQuestion={handleDeleteCustomQuestion}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
          </CoachAuthGuard>
        )}
      </main>

      <AvatarAuthModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentProfile={profile}
        savedRoster={savedRoster}
        subjects={subjects}
        requireJoinCode={programSettings.requireJoinCode}
        programName={programSettings.programName}
        settings={settings}
        onSelectProfile={handleSelectOrCreateProfile}
      />

      <SubjectEnrollmentModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        subjects={subjects}
        questions={allQuestions}
        profile={profile}
        onSaveEnrollments={handleSaveEnrollments}
      />
    </div>
  );
};

export default App;
