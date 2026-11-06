export type ClueTier = 'GOLD' | 'SILVER' | 'BRONZE';

/**
 * 'bronze-only' = Zembla-style beginner mode (streams only the final giveaway clue)
 * 'pyramidal'   = Classic Quiz Bowl mode (streams Gold -> Silver -> Bronze)
 */
export type ClueStyleMode = 'bronze-only' | 'pyramidal';

export type DiagramType =
  | 'cell'
  | 'tectonics'
  | 'atom'
  | 'solar-system'
  | 'water-cycle'
  | 'photosynthesis'
  | 'rock-cycle'
  | 'circuit'
  | 'dna'
  | 'general';

export interface QuestionExplainer {
  summary: string;
  funFact?: string;
  diagramType?: DiagramType;
  videoTitle: string;
  videoChannel: string;
  videoSearchQuery: string;
  videoEmbedId?: string;
}

export interface StructuredClues {
  gold?: string;
  silver?: string;
  bronze: string;
}

export interface TossupQuestion {
  id: string;
  subjectId: string;
  category: string;
  question: string;
  clues?: StructuredClues;
  answer: string;
  acceptable?: string[];
  coreDefinition?: string;
  triggerTrivia?: string[];
  explainer?: QuestionExplainer;
  isCustom?: boolean;
}

export interface PowerBotQuestionBank {
  schemaVersion: '1.0';
  bankId: string;
  title: string;
  description?: string;
  author?: string;
  subject: {
    id: string;
    name: string;
    shortName?: string;
    icon?: string;
    categories: string[];
  };
  questions: Array<{
    id?: string;
    category: string;
    answer: string;
    acceptable?: string[];
    clues?: StructuredClues;
    question?: string;
    coreDefinition?: string;
    triggerTrivia?: string[];
    explainer?: {
      summary: string;
      funFact?: string;
      videoTitle?: string;
      videoChannel?: string;
      videoSearchQuery?: string;
    };
  }>;
}

export interface SubjectPack {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  accentColor: string;
  categories: string[];
}

export interface ParsedWordToken {
  word: string;
  index: number;
  tier: ClueTier;
  isCoreDefinition: boolean;
  isTriggerTrivia: boolean;
}

export interface ParsedQuestion {
  cleanText: string;
  tokens: ParsedWordToken[];
  bronzeOnlyTokens: ParsedWordToken[];
  bronzeCleanText: string;
  goldEndIndex: number;
  silverEndIndex: number;
}

export interface GhostBotProfile {
  id: string;
  name: string;
  title: string;
  avatarEmoji: string;
  specialty: string;
  description: string;
  color: string;
  minBuzzProgress: number;
  maxBuzzProgress: number;
  buzzProbability: number;
  accuracy: number;
}

export interface VaultEntry {
  questionId: string;
  subjectId: string;
  category: string;
  reason: 'missed' | 'passed' | 'ghost_sniped';
  addedAt: number;
  nextReviewAt: number;
  reviewCount: number;
  lastOutcome?: 'missed' | 'mastered';
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  requirementText: string;
}

export interface LabItemDefinition {
  id: string;
  name: string;
  category: 'history' | 'science' | 'geography' | 'trophy';
  costPoints: number;
  requiredStars?: number;
  emoji: string;
  description: string;
  funFact: string;
  position: { x: number; y: number };
}

export type ScholarRank =
  | 'Rookie Explorer'
  | 'Clue Detective'
  | 'Quiz Master'
  | 'Grand Champion';

export interface PlayerProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  avatarBg: string;
  emojiPasscode: string;
  isRegistered: boolean;
  totalPoints: number;
  spentPoints: number;
  bonusStars: number;
  /** Math Academy / Zembla Hybrid XP */
  totalXp: number;
  dailyXpGoal: number;
  todayDateKey: string;
  todayXp: number;
  currentWeekKey: string;
  weeklyXp: number;
  weeklyStudySeconds: number;
  weeklyQuestionsCorrect: number;
  weeklyQuestionsPlayed: number;
  unlockedLabItemIds: string[];
  earnedBadgeIds: string[];
  stats: {
    questionsPlayed: number;
    questionsCorrect: number;
    goldBuzzes: number;
    silverBuzzes: number;
    bronzeBuzzes: number;
    currentStreak: number;
    bestStreak: number;
    consecutiveMisses: number;
    consecutiveGoldBuzzes: number;
    categoryStreaks: Record<string, number>;
    raceTo5BestQuestionCount: number | null;
    raceTo5CompletedCount: number;
  };
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  avatarEmoji: string;
  avatarBg: string;
  weeklyXp: number;
  totalXp: number;
  weeklyStudySeconds: number;
  weeklyAccuracyPct: number;
  bestStreak: number;
  isBot?: boolean;
  isCurrentUser?: boolean;
}

export interface ParentSettings {
  readingSpeedWpm: number;
  defaultClueStyle: ClueStyleMode;
  enableTtsModerator: boolean;
  enableSoundEffects: boolean;
  answerTimerSeconds: number;
  geminiApiKey: string;
  autoOpenExplainerOnMiss: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export interface AnswerVerificationResult {
  isCorrect: boolean;
  matchType: 'exact' | 'alias' | 'fuzzy' | 'llm' | 'incorrect';
  similarity: number;
  feedbackNote?: string;
}
