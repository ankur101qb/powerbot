import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { GameArena } from './components/Arena/GameArena';
import { AvatarAuthModal } from './components/Auth/AvatarAuthModal';
import { CoachAuthGuard } from './components/Auth/CoachAuthGuard';
import { ParentStudio } from './components/Coach/ParentStudio';
import { SecretLab } from './components/Lab/SecretLab';
import { WeeklyLeaderboard } from './components/Leaderboard/WeeklyLeaderboard';
import { ActiveTab, Navbar } from './components/Navbar';
import { MysteryVault } from './components/Vault/MysteryVault';
import { STARTER_QUESTIONS } from './data/starterSciencePack';
import {
  ClueTier,
  LabItemDefinition,
  ParentSettings,
  PlayerProfile,
  SubjectPack,
  TossupQuestion,
  VaultEntry,
} from './types/game';
import { soundEngine } from './utils/soundEffects';
import {
  addQuestionToVault,
  loadCustomQuestions,
  loadParentSettings,
  loadPlayerProfile,
  loadProfileRoster,
  loadSubjectPacks,
  loadVaultEntries,
  markVaultQuestionMastered,
  normalizeProfileTimeWindows,
  saveCustomQuestions,
  saveParentSettings,
  savePlayerProfile,
  saveProfileToRoster,
  saveSubjectPacks,
  saveVaultEntries,
} from './utils/storage';
import {
  deleteCustomQuestionFromSupabase,
  fetchCloudCustomQuestions,
  syncCustomQuestionsToSupabase,
  syncProfileToSupabase,
} from './utils/supabaseClient';
import { calculateQuestionXp } from './utils/xpEngine';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('arena');
  const [profile, setProfile] = useState<PlayerProfile>(() =>
    loadPlayerProfile()
  );
  const [savedRoster, setSavedRoster] = useState<PlayerProfile[]>(() =>
    loadProfileRoster()
  );
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState<boolean>(false);

  const [subjects, setSubjects] = useState<SubjectPack[]>(() =>
    loadSubjectPacks()
  );
  const [activeSubjectId, setActiveSubjectId] = useState<string>('science-bee');
  const [customQuestions, setCustomQuestions] = useState<TossupQuestion[]>(() =>
    loadCustomQuestions()
  );
  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>(() =>
    loadVaultEntries()
  );
  const [settings, setSettings] = useState<ParentSettings>(() =>
    loadParentSettings()
  );
  const [vaultQueueIds, setVaultQueueIds] = useState<string[] | null>(null);

  useEffect(() => {
    soundEngine.enabled = settings.enableSoundEffects;
  }, [settings.enableSoundEffects]);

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

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) || subjects[0],
    [subjects, activeSubjectId]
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
      syncProfileToSupabase(normalized, settings).catch(() => {});
    },
    [settings]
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

      if (outcome === 'correct') {
        setVaultEntries((prev) => markVaultQuestionMastered(prev, question.id));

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

          if (nextGoldBuzzes >= 3) {
            nextBadges.add('lead-in-legend');
          }
          if (prev.stats.consecutiveMisses >= 2) {
            nextBadges.add('comeback-kid');
          }
          if (nextCatStreak >= 5) {
            nextBadges.add('category-streak-5');
          }
          if (nextStreak >= 10) {
            nextBadges.add('hot-streak-10');
          }

          return {
            ...prev,
            totalPoints: prev.totalPoints + pointsEarned,
            totalXp: prev.totalXp + xpBreakdown.totalXp,
            todayXp: prev.todayXp + xpBreakdown.totalXp,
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
        setVaultEntries((prev) => addQuestionToVault(prev, question, outcome));

        handleUpdateProfile((prev) => ({
          ...prev,
          totalXp: prev.totalXp + xpBreakdown.totalXp,
          todayXp: prev.todayXp + xpBreakdown.totalXp,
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
        }));
      }

      return xpBreakdown.summaryText;
    },
    [profile.stats.currentStreak, handleUpdateProfile]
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
    setActiveSubjectId(newPack.id);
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

  const vaultDueCount = useMemo(() => {
    const now = Date.now();
    return vaultEntries.filter((e) => e.nextReviewAt <= now).length;
  }, [vaultEntries]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        subjects={subjects}
        activeSubjectId={activeSubjectId}
        setActiveSubjectId={setActiveSubjectId}
        vaultDueCount={vaultDueCount}
        vaultTotalCount={vaultEntries.length}
        onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
      />

      <main className="flex-1 pb-12">
        {activeTab === 'arena' && (
          <GameArena
            subject={activeSubject}
            questions={allQuestions}
            vaultQueueIds={vaultQueueIds}
            onClearVaultQueue={() => setVaultQueueIds(null)}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onRecordQuestionOutcome={handleRecordQuestionOutcome}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === 'leaderboard' && (
          <WeeklyLeaderboard
            profile={profile}
            savedRoster={savedRoster}
            settings={settings}
            onOpenAvatarModal={() => setIsAvatarModalOpen(true)}
            onUpdateDailyGoal={(goal) =>
              handleUpdateProfile((prev) => ({ ...prev, dailyXpGoal: goal }))
            }
          />
        )}

        {activeTab === 'lab' && (
          <SecretLab
            profile={profile}
            onUnlockLabItem={handleUnlockLabItem}
          />
        )}

        {activeTab === 'vault' && (
          <MysteryVault
            vaultEntries={vaultEntries}
            questions={allQuestions}
            onStartVaultReview={(ids) => {
              setVaultQueueIds(ids);
              setActiveTab('arena');
            }}
            onRemoveFromVault={(qId) => {
              setVaultEntries((prev) => {
                const updated = prev.filter((e) => e.questionId !== qId);
                saveVaultEntries(updated);
                return updated;
              });
            }}
            onUnlockAllDueNow={() => {
              setVaultEntries((prev) => {
                const now = Date.now() - 1000;
                const updated = prev.map((e) => ({
                  ...e,
                  nextReviewAt: now,
                }));
                saveVaultEntries(updated);
                return updated;
              });
            }}
          />
        )}

        {activeTab === 'coach' && (
          <CoachAuthGuard settings={settings}>
            <ParentStudio
              subjects={subjects}
              activeSubject={activeSubject}
              onAddSubject={handleAddSubject}
              allQuestions={allQuestions}
              customQuestions={customQuestions}
              onImportQuestions={handleImportQuestions}
              onDeleteCustomQuestion={handleDeleteCustomQuestion}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          </CoachAuthGuard>
        )}
      </main>

      {/* Kid-Safe Avatar + Nickname + 4-Emoji Secret Passcode Sign-Up & Switcher */}
      <AvatarAuthModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentProfile={profile}
        savedRoster={savedRoster}
        settings={settings}
        onSelectProfile={handleSelectOrCreateProfile}
      />
    </div>
  );
};

export default App;
