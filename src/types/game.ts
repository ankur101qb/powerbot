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
  articleTitle?: string;
  articleUrl?: string;
  videoTitle: string;
  videoChannel: string;
  videoSearchQuery: string;
  videoUrl?: string;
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
  createdByEmail?: string;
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
      articleTitle?: string;
      articleUrl?: string;
      videoTitle?: string;
      videoChannel?: string;
      videoSearchQuery?: string;
      videoUrl?: string;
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

export interface TopicBrushupRecord {
  questionId: string;
  subjectId: string;
  category: string;
  answer: string;
  missCount: number;
  lastMissedAt: number;
  clearedAt?: number;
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
  category: 'history' | 'science' | 'geography' | 'arts' | 'literature' | 'trophy';
  costPoints: number;
  requiredStars?: number;
  emoji: string;
  description: string;
  funFact: string;
  position: { x: number; y: number };
}

export type ScholarRank =
  | 'Beginner'
  | 'Reader'
  | 'Scholar'
  | 'Polymath';

export interface SubjectProgress {
  subjectId: string;
  isEnrolled: boolean;
  preferredClueStyle: ClueStyleMode;
  totalPoints: number;
  totalXp: number;
  todayDateKey: string;
  todayXp: number;
  currentWeekKey: string;
  weeklyXp: number;
  weeklyStudySeconds: number;
  weeklyQuestionsCorrect: number;
  weeklyQuestionsPlayed: number;
  questionsPlayed: number;
  questionsCorrect: number;
  currentStreak: number;
  bestStreak: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  avatarBg: string;
  emojiPasscode: string;
  isRegistered: boolean;
  /** Subject enrollments (Zembla-style tracks under a single unified student profile) */
  enrolledSubjectIds: string[];
  activeSubjectId: string;
  subjectProgress: Record<string, SubjectProgress>;
  totalPoints: number;
  spentPoints: number;
  bonusStars: number;
  /** Math Academy / Zembla Hybrid XP (Overall sum across subjects) */
  totalXp: number;
  dailyXpGoal: number;
  todayDateKey: string;
  todayXp: number;
  /** Local YYYY-MM-DD -> total XP earned that day (used for 7-day chart, 30-day total & day streak) */
  dailyXpHistory: Record<string, number>;
  dayStreak: number;
  bestDayStreak: number;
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
  monthlyXp?: number;
  totalXp: number;
  dayStreak?: number;
  weeklyStudySeconds: number;
  weeklyQuestionsPlayed?: number;
  weeklyQuestionsCorrect?: number;
  weeklyAccuracyPct: number;
  bestStreak: number;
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

export type CoachRole = 'admin' | 'coach';

export interface CoachRosterMember {
  email: string;
  role: CoachRole;
  displayName: string;
  invitedBy?: string;
  createdAt?: string;
}

export interface ProgramSettings {
  programName: string;
  defaultReadingSpeedWpm: number;
  defaultAnswerTimerSeconds: number;
  defaultClueStyle: ClueStyleMode;
  showPaceBots: boolean;
  requireJoinCode: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CoachStudentSubjectRow {
  subjectId: string;
  isEnrolled: boolean;
  preferredClueStyle: ClueStyleMode;
  weeklyXp: number;
  totalXp: number;
  weeklyStudySeconds: number;
  weeklyQuestionsCorrect: number;
  weeklyQuestionsPlayed: number;
  bestStreak: number;
}

export interface CoachStudentRecord {
  id: string;
  userId: string;
  nickname: string;
  avatarEmoji: string;
  avatarBg: string;
  totalXp: number;
  totalPoints: number;
  currentWeekKey: string;
  weeklyXp: number;
  weeklyStudySeconds: number;
  weeklyQuestionsCorrect: number;
  weeklyQuestionsPlayed: number;
  bestStreak: number;
  updatedAt: string;
  subjects: CoachStudentSubjectRow[];
}
