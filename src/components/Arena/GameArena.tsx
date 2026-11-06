import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Layers, RotateCcw, Sparkles } from 'lucide-react';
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
import { BountyDrawer } from './BountyDrawer';
import { BuzzerControls, QuestionPhase } from './BuzzerControls';
import { ClueHeatGauge } from './ClueHeatGauge';
import { PyramidalReader } from './PyramidalReader';

export type ArenaGameMode = 'race-to-5' | 'free-play' | 'vault-review';

interface GameArenaProps {
  subject: SubjectPack;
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

export const GameArena: React.FC<GameArenaProps> = ({
  subject,
  questions,
  vaultQueueIds,
  onClearVaultQueue,
  onUpdateProfile,
  onRecordQuestionOutcome,
  settings,
  onUpdateSettings,
}) => {
  const [gameMode, setGameMode] = useState<ArenaGameMode>(
    vaultQueueIds && vaultQueueIds.length > 0 ? 'vault-review' : 'race-to-5'
  );
  const [clueStyle, setClueStyle] = useState<ClueStyleMode>(
    settings.defaultClueStyle || 'pyramidal'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedGhostId, setSelectedGhostId] = useState<string>('solo');

  // Round state for "Race to 5"
  const [roundQuestionNumber, setRoundQuestionNumber] = useState<number>(1);
  const [roundCorrectCount, setRoundCorrectCount] = useState<number>(0);
  const [roundPointsEarned, setRoundPointsEarned] = useState<number>(0);
  const [roundCapCelebration, setRoundCapCelebration] = useState<{
    questionsUsed: number;
    bonusStarsEarned: number;
    totalPoints: number;
  } | null>(null);

  useEffect(() => {
    if (vaultQueueIds && vaultQueueIds.length > 0) {
      setGameMode('vault-review');
      setCurrentDeckIndex(0);
    }
  }, [vaultQueueIds]);

  useEffect(() => {
    setSelectedCategory('ALL');
    setCurrentDeckIndex(0);
  }, [subject.id]);

  const activeDeck = useMemo(() => {
    if (gameMode === 'vault-review' && vaultQueueIds && vaultQueueIds.length > 0) {
      const vaultSet = new Set(vaultQueueIds);
      const matched = questions.filter((q) => vaultSet.has(q.id));
      if (matched.length > 0) return matched;
    }
    const bySubject = questions.filter((q) => q.subjectId === subject.id);
    const byCategory =
      selectedCategory === 'ALL'
        ? bySubject
        : bySubject.filter((q) => q.category === selectedCategory);
    return byCategory.length > 0 ? byCategory : bySubject;
  }, [questions, subject.id, selectedCategory, gameMode, vaultQueueIds]);

  const [currentDeckIndex, setCurrentDeckIndex] = useState<number>(0);
  const currentQuestion =
    activeDeck[currentDeckIndex % Math.max(1, activeDeck.length)] || questions[0];

  const parsedQuestion = useMemo(
    () => parseTossupQuestion(currentQuestion),
    [currentQuestion]
  );

  // Tokens depend on whether the user chose Quick Clues (Zembla / Bronze-only) or Pyramidal
  const activeTokens = useMemo(
    () => getActiveTokens(parsedQuestion, clueStyle),
    [parsedQuestion, clueStyle]
  );

  const ghostBot: GhostBotProfile = useMemo(
    () => GHOST_BOTS.find((b) => b.id === selectedGhostId) || GHOST_BOTS[0],
    [selectedGhostId]
  );

  const [phase, setPhase] = useState<QuestionPhase>('streaming');
  const [visibleWordCount, setVisibleWordCount] = useState<number>(1);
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

  const startQuestionStream = useCallback(() => {
    voiceInput.stopListening();
    stopTossupSpeech();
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
    settings.answerTimerSeconds,
    settings.enableTtsModerator,
    settings.readingSpeedWpm,
    clueStyle,
    parsedQuestion,
  ]);

  useEffect(() => {
    startQuestionStream();
    return () => {
      voiceInput.stopListening();
      stopTossupSpeech();
    };
  }, [startQuestionStream]);

  // Word-by-word streaming
  useEffect(() => {
    if (phase !== 'streaming') return;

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
              `${ghostBot.avatarEmoji} ${ghostBot.name} buzzed in and answered "${currentQuestion.answer}"!`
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
              `${ghostBot.avatarEmoji} ${ghostBot.name} buzzed early and missed! Your turn!`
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
    settings.readingSpeedWpm,
    activeTokens.length,
    ghostTargetWordIndex,
    ghostHasBuzzed,
    ghostBot,
    currentQuestion,
    currentTier,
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
      feedbackNote: 'Passed — saved to your Review tab for later practice.',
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

        if (currentTier === 'GOLD') {
          confetti({
            particleCount: 45,
            spread: 60,
            origin: { y: 0.65 },
          });
        }

        if (gameMode === 'race-to-5') {
          const nextCorrect = roundCorrectCount + 1;
          const nextRoundPoints = roundPointsEarned + pts;
          setRoundCorrectCount(nextCorrect);
          setRoundPointsEarned(nextRoundPoints);

          if (nextCorrect >= 5) {
            const stars = getBonusStarsForQuestionCount(roundQuestionNumber);
            soundEngine.playVictoryFanfare();
            confetti({
              particleCount: 90,
              spread: 85,
              origin: { y: 0.5 },
            });
            setRoundCapCelebration({
              questionsUsed: roundQuestionNumber,
              bonusStarsEarned: stars,
              totalPoints: nextRoundPoints,
            });
            onUpdateProfile((prev) => {
              const bestQ =
                prev.stats.raceTo5BestQuestionCount === null
                  ? roundQuestionNumber
                  : Math.min(prev.stats.raceTo5BestQuestionCount, roundQuestionNumber);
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
    if (gameMode === 'race-to-5') {
      if (roundQuestionNumber >= 30 || roundCorrectCount >= 5) {
        setRoundQuestionNumber(1);
        setRoundCorrectCount(0);
        setRoundPointsEarned(0);
        setRoundCapCelebration(null);
      } else {
        setRoundQuestionNumber((prev) => prev + 1);
      }
    }
    setCurrentDeckIndex((prev) => prev + 1);
  }, [gameMode, roundQuestionNumber, roundCorrectCount]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (isInput) return;

      if (e.code === 'Space' && phase === 'streaming') {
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
    isBountyOpen,
    roundCapCelebration,
    handleBuzz,
    handlePass,
    handleNextQuestion,
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      {/* Clean, Single-Row Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-800/90 bg-slate-900/80 px-4 py-2.5">
        {/* Left: Clue Style Toggle (Quick Clues / Zembla vs Full Pyramidal) */}
        <div className="flex items-center gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setClueStyle('bronze-only');
              onUpdateSettings({ ...settings, defaultClueStyle: 'bronze-only' });
            }}
            title="Zembla-style Beginner Mode: Only asks the final giveaway clue"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              clueStyle === 'bronze-only'
                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Quick Clues (Easy)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setClueStyle('pyramidal');
              onUpdateSettings({ ...settings, defaultClueStyle: 'pyramidal' });
            }}
            title="Full Quiz Bowl Mode: Streams hard Gold clues -> Silver -> Bronze giveaway"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              clueStyle === 'pyramidal'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Pyramidal (Full)</span>
          </button>
        </div>

        {/* Middle: Category, Mode & Ghost Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentDeckIndex(0);
            }}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {subject.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Opponent"
            value={selectedGhostId}
            onChange={(e) => setSelectedGhostId(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 focus:border-amber-400 focus:outline-none"
          >
            {GHOST_BOTS.map((bot) => (
              <option key={bot.id} value={bot.id}>
                {bot.avatarEmoji} {bot.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Game Mode"
            value={gameMode}
            onChange={(e) => {
              const nextMode = e.target.value as ArenaGameMode;
              setGameMode(nextMode);
              if (nextMode !== 'vault-review') {
                onClearVaultQueue();
              }
            }}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="race-to-5">🏁 Race to 5</option>
            <option value="free-play">♾️ Endless Practice</option>
            {vaultQueueIds && vaultQueueIds.length > 0 && (
              <option value="vault-review">
                🔄 Review ({vaultQueueIds.length})
              </option>
            )}
          </select>
        </div>

        {/* Right: Compact Race-to-5 Dots */}
        {gameMode === 'race-to-5' && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-400">
              Q{roundQuestionNumber}/30
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((pt) => (
                <span
                  key={pt}
                  className={`h-3.5 w-3.5 rounded-full border transition ${
                    pt <= roundCorrectCount
                      ? 'border-amber-300 bg-amber-400'
                      : 'border-slate-700 bg-slate-950'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={() => {
                setRoundQuestionNumber(1);
                setRoundCorrectCount(0);
                setRoundPointsEarned(0);
                setRoundCapCelebration(null);
                setCurrentDeckIndex((prev) => prev + 1);
              }}
              title="Reset Round"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Compact Clue Progress Bar */}
      <ClueHeatGauge
        clueStyle={clueStyle}
        currentWordIndex={activeWordIdx}
        totalWords={activeTokens.length}
        goldEndIndex={parsedQuestion.goldEndIndex}
        silverEndIndex={parsedQuestion.silverEndIndex}
        currentTier={currentTier}
        ghostBot={ghostBot}
        ghostHasBuzzed={ghostHasBuzzed}
      />

      {/* Main Reader Card */}
      <PyramidalReader
        question={currentQuestion}
        parsed={parsedQuestion}
        activeTokens={activeTokens}
        clueStyle={clueStyle}
        visibleWordCount={visibleWordCount}
        isRevealed={phase === 'judged'}
        buzzIndex={buzzWordIndex}
        enableTts={settings.enableTtsModerator}
        onToggleTts={() => {
          const next = !settings.enableTtsModerator;
          onUpdateSettings({ ...settings, enableTtsModerator: next });
          if (!next) {
            stopTossupSpeech();
          }
        }}
      />

      {/* Buzzer & Answer Controls */}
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
        onBuzz={handleBuzz}
        onPass={handlePass}
        onSubmitAnswer={handleSubmitAnswer}
        onToggleVoiceMic={handleToggleVoiceMic}
        onOpenExplainer={() => setIsBountyOpen(true)}
        onNextQuestion={handleNextQuestion}
      />

      {/* Learn More Drawer */}
      <BountyDrawer
        isOpen={isBountyOpen}
        onClose={() => setIsBountyOpen(false)}
        question={currentQuestion}
      />

      {/* Race to 5 Victory Modal */}
      {roundCapCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-amber-400 bg-slate-900 p-6 text-center shadow-2xl space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 text-3xl text-slate-950">
              🏆
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-2xl font-extrabold text-white">
                5 Points Reached in {roundCapCelebration.questionsUsed} Questions!
              </h2>
              <p className="text-sm text-slate-300">
                {roundCapCelebration.questionsUsed <= 8
                  ? 'Incredible speed! You earned the maximum 5-Star bonus!'
                  : 'Great round! Keep practicing to cap out even earlier.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4">
              <div>
                <div className="text-xs text-slate-400">Bonus Stars</div>
                <div className="font-display text-2xl font-extrabold text-yellow-400">
                  +{roundCapCelebration.bonusStarsEarned} ★
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Points Earned</div>
                <div className="font-display text-2xl font-extrabold text-amber-400">
                  +{roundCapCelebration.totalPoints} pts
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setRoundCapCelebration(null);
                setRoundQuestionNumber(1);
                setRoundCorrectCount(0);
                setRoundPointsEarned(0);
                setCurrentDeckIndex((prev) => prev + 1);
              }}
              className="w-full rounded-xl bg-amber-400 py-3 font-display text-base font-extrabold text-slate-950 hover:bg-amber-300"
            >
              Play Another Round
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
