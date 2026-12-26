import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { GHOST_BOTS } from '../../data/ghostBots';
import {
  AnswerVerificationResult,
  ClueStyleMode,
  ClueTier,
  GhostBotProfile,
  ParentSettings,
  PlayerProfile,
  SubjectPack,
  TossupQuestion,
} from '../../types/game';
import { verifyAnswerLocal } from '../../utils/answerJudge';
import { verifyAnswerWithGemini } from '../../utils/geminiService';
import {
  getActiveTokens,
  getPointsForTier,
  parseTossupQuestion,
} from '../../utils/questionParser';
import { soundEngine } from '../../utils/soundEffects';
import {
  speakTossupText,
  stopTossupSpeech,
  voiceInput,
} from '../../utils/speechService';
import { SubjectPickerGrid } from '../Subjects/SubjectEnrollmentModal';
import { BountyDrawer } from './BountyDrawer';
import { BuzzerControls, QuestionPhase } from './BuzzerControls';
import { PyramidalReader } from './PyramidalReader';

export type ArenaGameMode = 'race-to-5' | 'free-play' | 'vault-review';

interface GameArenaProps {
  subject: SubjectPack;
  subjects: SubjectPack[];
  enrolledSubjects: SubjectPack[];
  activeSubjectId: string;
  onSelectSubjectId: (id: string) => void;
  onSaveEnrollments: (enrolledIds: string[]) => void;
  onOpenEnrollModal: () => void;
  onUpdateSubjectClueStyle: (subjectId: string, style: ClueStyleMode) => void;
  questions: TossupQuestion[];
  vaultQueueIds: string[] | null;
  onClearVaultQueue: () => void;
  profile: PlayerProfile;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
  onRecordQuestionOutcome: (
    question: TossupQuestion,
    outcome: 'correct' | 'missed' | 'passed' | 'ghost_sniped',
    tier: ClueTier,
    pointsEarned: number,
    activeSecondsOnQuestion: number,
    isFromReviewVault: boolean
  ) => string;
  settings: ParentSettings;
  onUpdateSettings: (next: ParentSettings) => void;
}

export function getBonusStarsForQuestionCount(questionNum: number): number {
  if (questionNum <= 8) return 5;
  if (questionNum <= 15) return 4;
  if (questionNum <= 22) return 3;
  return 2;
}

function createRandomSeed(): number {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] || 1;
  }
  return ((Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0) || 1;
}

function hashIdWithSeed(id: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  // Murmur3 fmix32 avalanche so sequential IDs scatter uniformly across seeds
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function shuffleDeckWithSeed(
  deck: TossupQuestion[],
  seed: number,
  avoidFirstId?: string | null
): TossupQuestion[] {
  if (deck.length <= 1) return deck;
  const ordered = [...deck].sort((a, b) => {
    const ha = hashIdWithSeed(a.id, seed);
    const hb = hashIdWithSeed(b.id, seed);
    return ha !== hb ? ha - hb : a.id.localeCompare(b.id);
  });
  if (avoidFirstId && ordered.length > 1 && ordered[0].id === avoidFirstId) {
    const first = ordered.shift()!;
    ordered.push(first);
  }
  return ordered;
}

export const GameArena: React.FC<GameArenaProps> = ({
  subject,
  subjects,
  enrolledSubjects,
  activeSubjectId,
  onSelectSubjectId,
  onSaveEnrollments,
  onOpenEnrollModal,
  onUpdateSubjectClueStyle,
  questions,
  vaultQueueIds,
  onClearVaultQueue,
  profile,
  onUpdateProfile,
  onRecordQuestionOutcome,
  settings,
  onUpdateSettings,
}) => {
  const [gameMode, setGameMode] = useState<ArenaGameMode>(
    vaultQueueIds && vaultQueueIds.length > 0 ? 'vault-review' : 'race-to-5'
  );
  const [clueStyle, setClueStyle] = useState<ClueStyleMode>(() => {
    const saved = profile.subjectProgress?.[activeSubjectId]?.preferredClueStyle;
    return saved || settings.defaultClueStyle || 'pyramidal';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedGhostId, setSelectedGhostId] = useState<string>('solo');
  const [isOptionsOpen, setIsOptionsOpen] = useState<boolean>(false);

  // Onboarding picker state when no subjects are enrolled yet
  const [onboardingSelection, setOnboardingSelection] = useState<string[]>([]);

  // Round state for "Race to 5"
  const [roundQuestionNumber, setRoundQuestionNumber] = useState<number>(1);
  const [roundCorrectCount, setRoundCorrectCount] = useState<number>(0);
  const [roundPointsEarned, setRoundPointsEarned] = useState<number>(0);
  const [roundCapCelebration, setRoundCapCelebration] = useState<{
    questionsUsed: number;
    bonusStarsEarned: number;
    totalPoints: number;
  } | null>(null);

  // Random seed for deterministic per-session / per-round deck shuffling
  const [shuffleSeed, setShuffleSeed] = useState<number>(() =>
    createRandomSeed()
  );
  const [pinnedQuestionId, setPinnedQuestionId] = useState<string | null>(null);
  const avoidFirstIdRef = useRef<string | null>(null);

  // Explicit user-initiated "Next" streams immediately; page load / subject switch waits in 'ready'
  const autoStartNextRef = useRef<boolean>(false);

  useEffect(() => {
    if (vaultQueueIds && vaultQueueIds.length > 0) {
      setGameMode('vault-review');
      autoStartNextRef.current = false;
      setPinnedQuestionId(null);
      setShuffleSeed(createRandomSeed());
      setCurrentDeckIndex(0);
    }
  }, [vaultQueueIds]);

  // Sync per-subject preferred clue style & reset to calm 'ready' state on subject change
  useEffect(() => {
    const savedStyle =
      profile.subjectProgress?.[activeSubjectId]?.preferredClueStyle;
    if (savedStyle) {
      setClueStyle(savedStyle);
    }
    setSelectedCategory('ALL');
    autoStartNextRef.current = false;
    setPinnedQuestionId(null);
    avoidFirstIdRef.current = null;
    setShuffleSeed(createRandomSeed());
    setCurrentDeckIndex(0);
    setPhase('ready');
    stopTossupSpeech();
    voiceInput.stopListening();
  }, [activeSubjectId]);

  const activeDeck = useMemo(() => {
    let baseDeck: TossupQuestion[];

    if (gameMode === 'vault-review' && vaultQueueIds && vaultQueueIds.length > 0) {
      const vaultSet = new Set(vaultQueueIds);
      const matched = questions.filter((q) => vaultSet.has(q.id));
      baseDeck = matched.length > 0 ? matched : questions;
    } else {
      let bySubject: TossupQuestion[];
      if (activeSubjectId === 'ALL_ENROLLED') {
        const enrolledSet = new Set(profile.enrolledSubjectIds);
        bySubject =
          enrolledSet.size > 0
            ? questions.filter((q) => enrolledSet.has(q.subjectId))
            : questions;
      } else {
        bySubject = questions.filter((q) => q.subjectId === activeSubjectId);
      }

      const byCategory =
        selectedCategory === 'ALL'
          ? bySubject
          : bySubject.filter((q) => q.category === selectedCategory);
      baseDeck =
        byCategory.length > 0
          ? byCategory
          : bySubject.length > 0
          ? bySubject
          : questions;
    }

    return shuffleDeckWithSeed(baseDeck, shuffleSeed, avoidFirstIdRef.current);
  }, [
    questions,
    activeSubjectId,
    profile.enrolledSubjectIds,
    selectedCategory,
    gameMode,
    vaultQueueIds,
    shuffleSeed,
  ]);

  const [currentDeckIndex, setCurrentDeckIndex] = useState<number>(0);
  const indexedQuestion =
    activeDeck[currentDeckIndex % Math.max(1, activeDeck.length)] || questions[0];
  const currentQuestion =
    (pinnedQuestionId &&
      activeDeck.find((q) => q.id === pinnedQuestionId)) ||
    indexedQuestion;

  const parsedQuestion = useMemo(
    () => parseTossupQuestion(currentQuestion),
    [currentQuestion]
  );

  const activeTokens = useMemo(
    () => getActiveTokens(parsedQuestion, clueStyle),
    [parsedQuestion, clueStyle]
  );

  const ghostBot: GhostBotProfile = useMemo(
    () => GHOST_BOTS.find((b) => b.id === selectedGhostId) || GHOST_BOTS[0],
    [selectedGhostId]
  );

  const [phase, setPhase] = useState<QuestionPhase>('ready');
  const [visibleWordCount, setVisibleWordCount] = useState<number>(0);
  const [buzzWordIndex, setBuzzWordIndex] = useState<number | null>(null);
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [answerTimeRemaining, setAnswerTimeRemaining] = useState<number>(
    settings.answerTimerSeconds
  );
  const [verificationResult, setVerificationResult] =
    useState<AnswerVerificationResult | null>(null);
  const [pointsAwarded, setPointsAwarded] = useState<number>(0);
  const [xpSummaryText, setXpSummaryText] = useState<string | null>(null);
  const [ghostHasBuzzed, setGhostHasBuzzed] = useState<boolean>(false);
  const [ghostOutcomeMessage, setGhostOutcomeMessage] = useState<string | null>(
    null
  );
  const [isBountyOpen, setIsBountyOpen] = useState<boolean>(false);

  const lastActivityRef = useRef<number>(Date.now());
  const questionStartTimeRef = useRef<number>(Date.now());

  const ghostTargetWordIndex = useMemo(() => {
    if (ghostBot.id === 'solo') return null;
    if (Math.random() > ghostBot.buzzProbability) return null;
    const frac =
      ghostBot.minBuzzProgress +
      Math.random() * (ghostBot.maxBuzzProgress - ghostBot.minBuzzProgress);
    return Math.max(
      2,
      Math.min(
        activeTokens.length - 1,
        Math.floor(frac * activeTokens.length)
      )
    );
  }, [ghostBot, activeTokens]);

  const activeWordIdx = Math.min(
    activeTokens.length - 1,
    Math.max(0, (buzzWordIndex ?? visibleWordCount) - 1)
  );
  const currentTier: ClueTier =
    clueStyle === 'bronze-only'
      ? 'BRONZE'
      : activeTokens[activeWordIdx]?.tier || 'BRONZE';

  const resetToReady = useCallback(() => {
    voiceInput.stopListening();
    stopTossupSpeech();
    setPinnedQuestionId(null);
    setPhase('ready');
    setVisibleWordCount(0);
    setBuzzWordIndex(null);
    setUserAnswer('');
    setIsListeningVoice(false);
    setVoiceError(null);
    setVerificationResult(null);
    setPointsAwarded(0);
    setXpSummaryText(null);
    setGhostHasBuzzed(false);
    setGhostOutcomeMessage(null);
    setIsBountyOpen(false);
    setAnswerTimeRemaining(settings.answerTimerSeconds);
  }, [settings.answerTimerSeconds]);

  const startQuestionStream = useCallback(() => {
    voiceInput.stopListening();
    stopTossupSpeech();
    setPinnedQuestionId(currentQuestion.id);
    setPhase('streaming');
    setVisibleWordCount(1);
    setBuzzWordIndex(null);
    setUserAnswer('');
    setIsListeningVoice(false);
    setVoiceError(null);
    setVerificationResult(null);
    setPointsAwarded(0);
    setXpSummaryText(null);
    setGhostHasBuzzed(false);
    setGhostOutcomeMessage(null);
    setIsBountyOpen(false);
    setAnswerTimeRemaining(settings.answerTimerSeconds);
    questionStartTimeRef.current = Date.now();

    if (settings.enableTtsModerator) {
      const textToRead =
        clueStyle === 'bronze-only'
          ? parsedQuestion.bronzeCleanText
          : parsedQuestion.cleanText;
      speakTossupText(textToRead, settings.readingSpeedWpm, true);
    }
  }, [
    currentQuestion.id,
    settings.answerTimerSeconds,
    settings.enableTtsModerator,
    settings.readingSpeedWpm,
    clueStyle,
    parsedQuestion,
  ]);

  // On question change: only auto-stream if triggered explicitly via "Next"
  useEffect(() => {
    if (autoStartNextRef.current) {
      autoStartNextRef.current = false;
      startQuestionStream();
    } else {
      resetToReady();
    }
    return () => {
      voiceInput.stopListening();
      stopTossupSpeech();
    };
  }, [currentQuestion.id, clueStyle, shuffleSeed, startQuestionStream, resetToReady]);

  // Word-by-word streaming (pauses gently while Options panel is open)
  useEffect(() => {
    if (phase !== 'streaming' || isOptionsOpen) return;

    const msPerWord = Math.round(60000 / Math.max(80, settings.readingSpeedWpm));
    const timer = window.setInterval(() => {
      setVisibleWordCount((prev) => {
        const next = prev + 1;

        if (
          ghostTargetWordIndex !== null &&
          !ghostHasBuzzed &&
          next >= ghostTargetWordIndex
        ) {
          setGhostHasBuzzed(true);
          const ghostGetsItRight = Math.random() <= ghostBot.accuracy;

          if (ghostGetsItRight) {
            stopTossupSpeech();
            soundEngine.playGhostBuzz();
            setGhostOutcomeMessage(
              `${ghostBot.name} buzzed in and answered "${currentQuestion.answer}".`
            );
            setVerificationResult({
              isCorrect: false,
              matchType: 'incorrect',
              similarity: 0,
            });
            setPhase('judged');
            const elapsedSec =
              (Date.now() - questionStartTimeRef.current) / 1000;
            const xpNote = onRecordQuestionOutcome(
              currentQuestion,
              'ghost_sniped',
              currentTier,
              0,
              elapsedSec,
              gameMode === 'vault-review'
            );
            setXpSummaryText(xpNote);
            return activeTokens.length;
          } else {
            soundEngine.playGhostBuzz();
            setGhostOutcomeMessage(
              `${ghostBot.name} buzzed early and missed — it is still your turn.`
            );
          }
        }

        if (next >= activeTokens.length) {
          window.clearInterval(timer);
          return activeTokens.length;
        }
        return next;
      });
    }, msPerWord);

    return () => window.clearInterval(timer);
  }, [
    phase,
    isOptionsOpen,
    settings.readingSpeedWpm,
    activeTokens.length,
    ghostTargetWordIndex,
    ghostHasBuzzed,
    ghostBot,
    currentQuestion,
    currentTier,
    gameMode,
    onRecordQuestionOutcome,
  ]);

  const handleBuzz = useCallback(() => {
    if (phase !== 'streaming') return;
    stopTossupSpeech();
    soundEngine.playBuzzerThunk();
    setPhase('buzzed');
    setBuzzWordIndex(visibleWordCount);
    setAnswerTimeRemaining(settings.answerTimerSeconds);
    lastActivityRef.current = Date.now();

    const started = voiceInput.startListening({
      onTranscript: (transcript) => {
        lastActivityRef.current = Date.now();
        setUserAnswer(transcript);
      },
      onError: (err) => {
        setIsListeningVoice(false);
        setVoiceError(err);
      },
      onEnd: () => {
        setIsListeningVoice(false);
      },
    });
    setIsListeningVoice(started);
  }, [phase, visibleWordCount, settings.answerTimerSeconds]);

  const handleToggleVoiceMic = useCallback(() => {
    if (isListeningVoice) {
      voiceInput.stopListening();
      setIsListeningVoice(false);
    } else {
      setVoiceError(null);
      const started = voiceInput.startListening({
        onTranscript: (transcript) => {
          lastActivityRef.current = Date.now();
          setUserAnswer(transcript);
        },
        onError: (err) => {
          setIsListeningVoice(false);
          setVoiceError(err);
        },
        onEnd: () => {
          setIsListeningVoice(false);
        },
      });
      setIsListeningVoice(started);
    }
  }, [isListeningVoice]);

  const handlePass = useCallback(() => {
    if (phase !== 'streaming') return;
    stopTossupSpeech();
    voiceInput.stopListening();
    setIsListeningVoice(false);
    setVisibleWordCount(activeTokens.length);
    setVerificationResult({
      isCorrect: false,
      matchType: 'incorrect',
      similarity: 0,
      feedbackNote: 'Passed — added to your Review list.',
    });
    setPhase('judged');
    const elapsedSec = (Date.now() - questionStartTimeRef.current) / 1000;
    const xpNote = onRecordQuestionOutcome(
      currentQuestion,
      'passed',
      currentTier,
      0,
      elapsedSec,
      gameMode === 'vault-review'
    );
    setXpSummaryText(xpNote);
  }, [
    phase,
    activeTokens.length,
    onRecordQuestionOutcome,
    currentQuestion,
    currentTier,
    gameMode,
  ]);

  const handleSubmitAnswer = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (phase !== 'buzzed') return;

      voiceInput.stopListening();
      setIsListeningVoice(false);

      let result = verifyAnswerLocal(userAnswer, currentQuestion);

      if (
        !result.isCorrect &&
        result.similarity >= 0.45 &&
        settings.geminiApiKey.trim()
      ) {
        const llmRes = await verifyAnswerWithGemini(
          settings.geminiApiKey,
          userAnswer,
          currentQuestion
        );
        if (llmRes) {
          result = llmRes;
        }
      }

      setVerificationResult(result);
      setPhase('judged');
      setVisibleWordCount(activeTokens.length);

      if (result.isCorrect) {
        const pts = getPointsForTier(currentTier);
        setPointsAwarded(pts);
        soundEngine.playCorrectChime(currentTier);

        if (gameMode === 'race-to-5') {
          const nextCorrect = roundCorrectCount + 1;
          const nextRoundPoints = roundPointsEarned + pts;
          setRoundCorrectCount(nextCorrect);
          setRoundPointsEarned(nextRoundPoints);

          if (nextCorrect >= 5) {
            const stars = getBonusStarsForQuestionCount(roundQuestionNumber);
            soundEngine.playVictoryFanfare();
            setRoundCapCelebration({
              questionsUsed: roundQuestionNumber,
              bonusStarsEarned: stars,
              totalPoints: nextRoundPoints,
            });
            onUpdateProfile((prev) => {
              const bestQ =
                prev.stats.raceTo5BestQuestionCount === null
                  ? roundQuestionNumber
                  : Math.min(
                      prev.stats.raceTo5BestQuestionCount,
                      roundQuestionNumber
                    );
              const earnedSpeedBadge =
                roundQuestionNumber <= 8 &&
                !prev.earnedBadgeIds.includes('speed-cap-champion');
              return {
                ...prev,
                bonusStars: prev.bonusStars + stars,
                earnedBadgeIds: earnedSpeedBadge
                  ? [...prev.earnedBadgeIds, 'speed-cap-champion']
                  : prev.earnedBadgeIds,
                stats: {
                  ...prev.stats,
                  raceTo5BestQuestionCount: bestQ,
                  raceTo5CompletedCount: prev.stats.raceTo5CompletedCount + 1,
                },
              };
            });
          }
        }

        const elapsedSec = (Date.now() - questionStartTimeRef.current) / 1000;
        const xpNote = onRecordQuestionOutcome(
          currentQuestion,
          'correct',
          currentTier,
          pts,
          elapsedSec,
          gameMode === 'vault-review'
        );
        setXpSummaryText(xpNote);
      } else {
        soundEngine.playGentleMiss();
        const elapsedSec = (Date.now() - questionStartTimeRef.current) / 1000;
        const xpNote = onRecordQuestionOutcome(
          currentQuestion,
          'missed',
          currentTier,
          0,
          elapsedSec,
          gameMode === 'vault-review'
        );
        setXpSummaryText(xpNote);
        if (settings.autoOpenExplainerOnMiss) {
          setIsBountyOpen(true);
        }
      }
    },
    [
      phase,
      userAnswer,
      currentQuestion,
      settings.geminiApiKey,
      settings.autoOpenExplainerOnMiss,
      activeTokens.length,
      currentTier,
      gameMode,
      roundCorrectCount,
      roundPointsEarned,
      roundQuestionNumber,
      onUpdateProfile,
      onRecordQuestionOutcome,
    ]
  );

  useEffect(() => {
    if (phase !== 'buzzed') return;

    const interval = window.setInterval(() => {
      setAnswerTimeRemaining((prev) => {
        const msSinceInput = Date.now() - lastActivityRef.current;
        if (msSinceInput < 900 && prev < 1.8 && userAnswer.trim().length > 0) {
          return 1.8;
        }
        if (prev <= 0.1) {
          window.clearInterval(interval);
          handleSubmitAnswer();
          return 0;
        }
        return Math.max(0, prev - 0.1);
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase, userAnswer, handleSubmitAnswer]);

  const handleNextQuestion = useCallback(() => {
    let startingNewRound = false;
    if (gameMode === 'race-to-5') {
      if (roundQuestionNumber >= 30 || roundCorrectCount >= 5) {
        setRoundQuestionNumber(1);
        setRoundCorrectCount(0);
        setRoundPointsEarned(0);
        setRoundCapCelebration(null);
        startingNewRound = true;
      } else {
        setRoundQuestionNumber((prev) => prev + 1);
      }
    }
    autoStartNextRef.current = true;
    setPinnedQuestionId(null);
    if (startingNewRound || currentDeckIndex + 1 >= activeDeck.length) {
      avoidFirstIdRef.current = currentQuestion?.id ?? null;
      setShuffleSeed(createRandomSeed());
      setCurrentDeckIndex(0);
    } else {
      setCurrentDeckIndex((prev) => prev + 1);
    }
  }, [
    gameMode,
    roundQuestionNumber,
    roundCorrectCount,
    currentDeckIndex,
    activeDeck.length,
    currentQuestion?.id,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOptionsOpen) {
        setIsOptionsOpen(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (isInput || isOptionsOpen || enrolledSubjects.length === 0) return;

      if ((e.code === 'Space' || e.code === 'Enter') && phase === 'ready') {
        e.preventDefault();
        startQuestionStream();
      } else if (e.code === 'Space' && phase === 'streaming') {
        e.preventDefault();
        handleBuzz();
      } else if ((e.key === 'p' || e.key === 'P') && phase === 'streaming') {
        e.preventDefault();
        handlePass();
      } else if (
        e.code === 'Enter' &&
        phase === 'judged' &&
        !isBountyOpen &&
        !roundCapCelebration
      ) {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    isOptionsOpen,
    isBountyOpen,
    roundCapCelebration,
    enrolledSubjects.length,
    startQuestionStream,
    handleBuzz,
    handlePass,
    handleNextQuestion,
  ]);

  // First-time calm Subject Enrollment screen (no auto-starting questions!)
  if (enrolledSubjects.length === 0 && gameMode !== 'vault-review') {
    const toggleOnboarding = (id: string) => {
      setOnboardingSelection((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    };

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#2F5D50]">
              Welcome to PowerBot
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-stone-900">
              Choose your study subjects
            </h1>
            <p className="text-sm text-stone-500">
              Pick the 1–2+ subjects you want to specialize in. Each enrolled subject keeps its own XP, clue mode, and weekly standings.
            </p>
          </div>

          <SubjectPickerGrid
            subjects={subjects}
            questions={questions}
            selectedIds={onboardingSelection}
            onToggle={toggleOnboarding}
            profile={profile}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
            <span className="text-xs text-stone-400">
              You can add or change subjects anytime from Options.
            </span>
            <button
              type="button"
              disabled={onboardingSelection.length === 0}
              onClick={() => onSaveEnrollments(onboardingSelection)}
              className="rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-40"
            >
              Start studying
            </button>
          </div>
        </div>
      </div>
    );
  }

  const modeSummaryLabel =
    gameMode === 'vault-review'
      ? `Review (${vaultQueueIds?.length ?? 0})`
      : clueStyle === 'bronze-only'
      ? 'Quick Clues'
      : 'Pyramidal';

  const handleClueStyleChange = (nextStyle: ClueStyleMode) => {
    setClueStyle(nextStyle);
    onUpdateSettings({ ...settings, defaultClueStyle: nextStyle });
    if (activeSubjectId !== 'ALL_ENROLLED') {
      onUpdateSubjectClueStyle(activeSubjectId, nextStyle);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 sm:px-6 pt-7 sm:pt-11 pb-12">
      {/* Whisper-quiet Context Line & Single Options Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOptionsOpen(true)}
            className="font-medium text-stone-800 hover:text-[#2F5D50] transition"
          >
            {subject.name}
          </button>
          <span className="text-stone-300">·</span>
          <span>{modeSummaryLabel}</span>
          {selectedCategory !== 'ALL' && (
            <>
              <span className="text-stone-300">·</span>
              <span>{selectedCategory}</span>
            </>
          )}
          {ghostBot.id !== 'solo' && (
            <>
              <span className="text-stone-300">·</span>
              <span>vs {ghostBot.name}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          {gameMode === 'race-to-5' && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-stone-400">
                Q{roundQuestionNumber}/30
              </span>
              <div
                className="flex items-center gap-1"
                aria-label={`${roundCorrectCount} of 5 correct`}
              >
                {[1, 2, 3, 4, 5].map((pt) => (
                  <span
                    key={pt}
                    className={`h-2 w-2 rounded-full transition ${
                      pt <= roundCorrectCount ? 'bg-[#2F5D50]' : 'bg-stone-200'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRoundQuestionNumber(1);
                  setRoundCorrectCount(0);
                  setRoundPointsEarned(0);
                  setRoundCapCelebration(null);
                  autoStartNextRef.current = false;
                  avoidFirstIdRef.current = currentQuestion?.id ?? null;
                  setShuffleSeed(createRandomSeed());
                  setCurrentDeckIndex(0);
                  resetToReady();
                }}
                title="Reset round & shuffle"
                aria-label="Reset round and shuffle"
                className="rounded p-1 text-stone-400 transition hover:bg-stone-200/60 hover:text-stone-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsOptionsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-stone-500" />
            <span>Options</span>
          </button>
        </div>
      </div>

      {/* Editorial Reading Canvas */}
      <PyramidalReader
        subjectName={subject.name}
        question={currentQuestion}
        parsed={parsedQuestion}
        activeTokens={activeTokens}
        clueStyle={clueStyle}
        currentTier={currentTier}
        activeWordIndex={activeWordIdx}
        visibleWordCount={visibleWordCount}
        isReady={phase === 'ready'}
        isRevealed={phase === 'judged'}
        buzzIndex={buzzWordIndex}
        ghostBot={ghostBot}
        ghostHasBuzzed={ghostHasBuzzed}
        enableTts={settings.enableTtsModerator}
        onToggleTts={() => {
          const next = !settings.enableTtsModerator;
          onUpdateSettings({ ...settings, enableTtsModerator: next });
          if (!next) {
            stopTossupSpeech();
          }
        }}
      />

      {/* Start / Buzzer / Answer Controls */}
      <BuzzerControls
        phase={phase}
        currentTier={currentTier}
        question={currentQuestion}
        userAnswer={userAnswer}
        setUserAnswer={(val) => {
          lastActivityRef.current = Date.now();
          setUserAnswer(val);
        }}
        isListeningVoice={isListeningVoice}
        voiceError={voiceError}
        answerTimeRemaining={answerTimeRemaining}
        answerTimeTotal={settings.answerTimerSeconds}
        verificationResult={verificationResult}
        pointsAwarded={pointsAwarded}
        xpSummaryText={xpSummaryText}
        ghostOutcomeMessage={ghostOutcomeMessage}
        onStartQuestion={startQuestionStream}
        onBuzz={handleBuzz}
        onPass={handlePass}
        onSubmitAnswer={handleSubmitAnswer}
        onToggleVoiceMic={handleToggleVoiceMic}
        onOpenExplainer={() => setIsBountyOpen(true)}
        onNextQuestion={handleNextQuestion}
      />

      {/* Session Options Slide-Over */}
      {isOptionsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-stone-950/25 backdrop-blur-[2px]"
          onClick={() => setIsOptionsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l border-stone-200 bg-[#FAF9F6] p-6 shadow-xl"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <h2 className="font-serif text-xl font-medium text-stone-900">
                  Study Options
                </h2>
                <button
                  type="button"
                  onClick={() => setIsOptionsOpen(false)}
                  aria-label="Close options"
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200/60 hover:text-stone-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Enrolled Subject Switcher */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium uppercase tracking-[0.06em] text-stone-500">
                    Enrolled Subject
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOptionsOpen(false);
                      onOpenEnrollModal();
                    }}
                    className="text-xs font-medium text-[#2F5D50] hover:underline"
                  >
                    Manage subjects
                  </button>
                </div>
                <select
                  aria-label="Enrolled Subject"
                  value={activeSubjectId}
                  onChange={(e) => onSelectSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 focus:border-[#2F5D50] focus:outline-none"
                >
                  {enrolledSubjects.length > 1 && (
                    <option value="ALL_ENROLLED">
                      All Enrolled ({enrolledSubjects.length})
                    </option>
                  )}
                  {enrolledSubjects.map((subj) => (
                    <option key={subj.id} value={subj.id}>
                      {subj.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Clue Style */}
              <div className="space-y-2">
                <label className="block text-xs font-medium uppercase tracking-[0.06em] text-stone-500">
                  Clue Style
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => handleClueStyleChange('bronze-only')}
                    className={`rounded-lg py-2 text-xs font-medium transition ${
                      clueStyle === 'bronze-only'
                        ? 'bg-[#2F5D50] text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Quick Clues
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClueStyleChange('pyramidal')}
                    className={`rounded-lg py-2 text-xs font-medium transition ${
                      clueStyle === 'pyramidal'
                        ? 'bg-[#2F5D50] text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Pyramidal
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-stone-400">
                  {clueStyle === 'bronze-only'
                    ? 'Shows only the final accessible clue — saved per subject.'
                    : 'Progresses from harder early clues (Gold) to giveaway clues (Bronze).'}
                </p>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-[0.06em] text-stone-500">
                  Topic
                </label>
                <select
                  aria-label="Topic"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    autoStartNextRef.current = false;
                    setPinnedQuestionId(null);
                    avoidFirstIdRef.current = null;
                    setShuffleSeed(createRandomSeed());
                    setCurrentDeckIndex(0);
                    resetToReady();
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 focus:border-[#2F5D50] focus:outline-none"
                >
                  <option value="ALL">All Topics</option>
                  {subject.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Session Format */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-[0.06em] text-stone-500">
                  Session Mode
                </label>
                <select
                  aria-label="Game Mode"
                  value={gameMode}
                  onChange={(e) => {
                    const nextMode = e.target.value as ArenaGameMode;
                    setGameMode(nextMode);
                    if (nextMode !== 'vault-review') {
                      onClearVaultQueue();
                    }
                    autoStartNextRef.current = false;
                    resetToReady();
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 focus:border-[#2F5D50] focus:outline-none"
                >
                  <option value="race-to-5">Race to 5 (5-point round)</option>
                  <option value="free-play">Endless Practice</option>
                  {vaultQueueIds && vaultQueueIds.length > 0 && (
                    <option value="vault-review">
                      Review Queue ({vaultQueueIds.length})
                    </option>
                  )}
                </select>
              </div>

              {/* Practice Pace / Opponent */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-[0.06em] text-stone-500">
                  Practice Opponent
                </label>
                <select
                  aria-label="Opponent"
                  value={selectedGhostId}
                  onChange={(e) => setSelectedGhostId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 focus:border-[#2F5D50] focus:outline-none"
                >
                  {GHOST_BOTS.map((bot) => (
                    <option key={bot.id} value={bot.id}>
                      {bot.name} — {bot.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reading Speed */}
              <div className="space-y-2 border-t border-stone-200 pt-5">
                <div className="flex justify-between text-xs text-stone-600">
                  <span className="font-medium uppercase tracking-[0.06em] text-stone-500">
                    Reading Pace
                  </span>
                  <span className="font-mono text-stone-500">
                    {settings.readingSpeedWpm} WPM
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={260}
                  step={5}
                  value={settings.readingSpeedWpm}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      readingSpeedWpm: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#2F5D50]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOptionsOpen(false)}
              className="mt-8 w-full rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Learn More Drawer */}
      <BountyDrawer
        isOpen={isBountyOpen}
        onClose={() => setIsBountyOpen(false)}
        question={currentQuestion}
      />

      {/* Calm Round Completion Summary */}
      {roundCapCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/25 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-7 text-center shadow-xl space-y-6">
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#2F5D50]">
                Round complete
              </div>
              <h2 className="font-serif text-2xl font-medium text-stone-900">
                5 correct in {roundCapCelebration.questionsUsed} questions
              </h2>
              <p className="text-sm text-stone-500">
                {roundCapCelebration.questionsUsed <= 8
                  ? 'Sharp pacing — you reached 5 points early.'
                  : 'Steady round. Ready for the next set whenever you are.'}
              </p>
            </div>

            <div className="grid grid-cols-2 divide-x divide-stone-200 rounded-xl border border-stone-200 bg-[#FAF9F6] py-3.5">
              <div>
                <div className="text-[11px] text-stone-400">Bonus stars</div>
                <div className="mt-0.5 font-mono text-lg font-medium text-stone-900">
                  +{roundCapCelebration.bonusStarsEarned}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Points</div>
                <div className="mt-0.5 font-mono text-lg font-medium text-stone-900">
                  +{roundCapCelebration.totalPoints}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextQuestion}
              className="w-full rounded-xl bg-stone-900 py-3 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800"
            >
              Start next round
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
