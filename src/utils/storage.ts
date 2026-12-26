import {
  DEFAULT_SUBJECT_PACKS,
  LEGACY_SUBJECT_IDS,
  normalizeLegacySubjectId,
  STARTER_QUESTIONS,
} from '../data/starterSciencePack';
import {
  ClueStyleMode,
  ParentSettings,
  PlayerProfile,
  PowerBotQuestionBank,
  SubjectPack,
  SubjectProgress,
  TossupQuestion,
  VaultEntry,
} from '../types/game';
import { buildQuestionStringFromClues } from './questionParser';
import { getCurrentWeekKey, getTodayDateKey } from './xpEngine';

const STORAGE_KEYS = {
  PROFILE: 'powerbot_profile_v1',
  ROSTER: 'powerbot_profile_roster_v1',
  QUESTIONS: 'powerbot_custom_questions_v1',
  SUBJECTS: 'powerbot_subjects_v1',
  VAULT: 'powerbot_mystery_vault_v1',
  SETTINGS: 'powerbot_parent_settings_v1',
};

export function createDefaultSubjectProgress(
  subjectId: string,
  isEnrolled: boolean = true,
  preferredClueStyle: ClueStyleMode = 'pyramidal'
): SubjectProgress {
  return {
    subjectId,
    isEnrolled,
    preferredClueStyle,
    totalPoints: 0,
    totalXp: 0,
    todayDateKey: getTodayDateKey(),
    todayXp: 0,
    currentWeekKey: getCurrentWeekKey(),
    weeklyXp: 0,
    weeklyStudySeconds: 0,
    weeklyQuestionsCorrect: 0,
    weeklyQuestionsPlayed: 0,
    questionsPlayed: 0,
    questionsCorrect: 0,
    currentStreak: 0,
    bestStreak: 0,
  };
}

export const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  id: 'local-default',
  name: 'Guest',
  avatarEmoji: '🦉',
  avatarBg: 'from-stone-200 to-stone-300',
  emojiPasscode: '🚀🌈⚡🦖',
  isRegistered: false,
  enrolledSubjectIds: [],
  activeSubjectId: '',
  subjectProgress: {},
  totalPoints: 0,
  spentPoints: 0,
  bonusStars: 0,
  totalXp: 0,
  dailyXpGoal: 50,
  todayDateKey: getTodayDateKey(),
  todayXp: 0,
  currentWeekKey: getCurrentWeekKey(),
  weeklyXp: 0,
  weeklyStudySeconds: 0,
  weeklyQuestionsCorrect: 0,
  weeklyQuestionsPlayed: 0,
  unlockedLabItemIds: ['compound-microscope'],
  earnedBadgeIds: [],
  stats: {
    questionsPlayed: 0,
    questionsCorrect: 0,
    goldBuzzes: 0,
    silverBuzzes: 0,
    bronzeBuzzes: 0,
    currentStreak: 0,
    bestStreak: 0,
    consecutiveMisses: 0,
    consecutiveGoldBuzzes: 0,
    categoryStreaks: {},
    raceTo5BestQuestionCount: null,
    raceTo5CompletedCount: 0,
  },
};

export const DEFAULT_PARENT_SETTINGS: ParentSettings = {
  readingSpeedWpm: 165,
  defaultClueStyle: 'pyramidal',
  enableTtsModerator: false,
  enableSoundEffects: true,
  answerTimerSeconds: 7,
  geminiApiKey: '',
  autoOpenExplainerOnMiss: false,
  supabaseUrl: '',
  supabaseAnonKey: '',
};

export function normalizeProfileTimeWindows(profile: PlayerProfile): PlayerProfile {
  const today = getTodayDateKey();
  const week = getCurrentWeekKey();
  let next: PlayerProfile = {
    ...profile,
    enrolledSubjectIds: Array.from(
      new Set(
        (profile.enrolledSubjectIds || []).map((id) =>
          normalizeLegacySubjectId(id)
        )
      )
    ),
    activeSubjectId: profile.activeSubjectId
      ? normalizeLegacySubjectId(profile.activeSubjectId)
      : '',
    subjectProgress: {},
  };

  if (next.todayDateKey !== today) {
    next.todayDateKey = today;
    next.todayXp = 0;
  }
  if (next.currentWeekKey !== week) {
    next.currentWeekKey = week;
    next.weeklyXp = 0;
    next.weeklyStudySeconds = 0;
    next.weeklyQuestionsCorrect = 0;
    next.weeklyQuestionsPlayed = 0;
  }

  const rawProgress = profile.subjectProgress || {};
  const normalizedProgress: Record<string, SubjectProgress> = {};
  for (const [rawId, prog] of Object.entries(rawProgress)) {
    const canonicalId = normalizeLegacySubjectId(rawId);
    const base = createDefaultSubjectProgress(
      canonicalId,
      prog.isEnrolled ?? next.enrolledSubjectIds.includes(canonicalId),
      prog.preferredClueStyle || 'pyramidal'
    );
    const merged: SubjectProgress = {
      ...base,
      ...prog,
      subjectId: canonicalId,
    };
    if (merged.todayDateKey !== today) {
      merged.todayDateKey = today;
      merged.todayXp = 0;
    }
    if (merged.currentWeekKey !== week) {
      merged.currentWeekKey = week;
      merged.weeklyXp = 0;
      merged.weeklyStudySeconds = 0;
      merged.weeklyQuestionsCorrect = 0;
      merged.weeklyQuestionsPlayed = 0;
    }
    normalizedProgress[canonicalId] = merged;
  }

  for (const enrolledId of next.enrolledSubjectIds) {
    if (!normalizedProgress[enrolledId]) {
      normalizedProgress[enrolledId] = createDefaultSubjectProgress(
        enrolledId,
        true
      );
    } else {
      normalizedProgress[enrolledId].isEnrolled = true;
    }
  }

  next.subjectProgress = normalizedProgress;
  return next;
}

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) return DEFAULT_PLAYER_PROFILE;
    const parsed = JSON.parse(raw);
    const merged: PlayerProfile = {
      ...DEFAULT_PLAYER_PROFILE,
      ...parsed,
      stats: {
        ...DEFAULT_PLAYER_PROFILE.stats,
        ...(parsed.stats || {}),
      },
    };
    return normalizeProfileTimeWindows(merged);
  } catch {
    return DEFAULT_PLAYER_PROFILE;
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    if (profile.isRegistered) {
      saveProfileToRoster(profile);
    }
  } catch {
    // ignore quota errors
  }
}

export function loadProfileRoster(): PlayerProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROSTER);
    if (!raw) return [];
    const list: PlayerProfile[] = JSON.parse(raw);
    return list.map((p) =>
      normalizeProfileTimeWindows({
        ...DEFAULT_PLAYER_PROFILE,
        ...p,
        stats: { ...DEFAULT_PLAYER_PROFILE.stats, ...(p.stats || {}) },
      })
    );
  } catch {
    return [];
  }
}

export function saveProfileToRoster(profile: PlayerProfile): PlayerProfile[] {
  try {
    const current = loadProfileRoster();
    const idx = current.findIndex(
      (p) => p.name.toLowerCase() === profile.name.toLowerCase()
    );
    let updated: PlayerProfile[];
    if (idx >= 0) {
      updated = [...current];
      updated[idx] = profile;
    } else {
      updated = [profile, ...current];
    }
    localStorage.setItem(STORAGE_KEYS.ROSTER, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function loadSubjectPacks(): SubjectPack[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    if (!raw) return DEFAULT_SUBJECT_PACKS;
    const custom: SubjectPack[] = JSON.parse(raw);
    const merged = [...DEFAULT_SUBJECT_PACKS];
    for (const pack of custom) {
      if (LEGACY_SUBJECT_IDS.has(pack.id)) continue;
      const existingIdx = merged.findIndex((p) => p.id === pack.id);
      if (existingIdx >= 0) {
        const mergedCats = Array.from(
          new Set([...merged[existingIdx].categories, ...(pack.categories || [])])
        );
        merged[existingIdx] = {
          ...merged[existingIdx],
          categories: mergedCats,
        };
      } else {
        merged.push(pack);
      }
    }
    return merged;
  } catch {
    return DEFAULT_SUBJECT_PACKS;
  }
}

export function saveSubjectPacks(packs: SubjectPack[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(packs));
  } catch {
    // ignore
  }
}

export function loadCustomQuestions(): TossupQuestion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    if (!raw) return [];
    const parsed: TossupQuestion[] = JSON.parse(raw);
    return parsed.map((q) => ({
      ...q,
      subjectId: normalizeLegacySubjectId(q.subjectId, q.category),
    }));
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: TossupQuestion[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
  } catch {
    // ignore
  }
}

export function getAllQuestions(): TossupQuestion[] {
  const custom = loadCustomQuestions();
  return [...STARTER_QUESTIONS, ...custom];
}

export function loadVaultEntries(): VaultEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VAULT);
    if (!raw) return [];
    const parsed: VaultEntry[] = JSON.parse(raw);
    return parsed.map((e) => ({
      ...e,
      subjectId: normalizeLegacySubjectId(e.subjectId, e.category),
    }));
  } catch {
    return [];
  }
}

export function saveVaultEntries(entries: VaultEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function addQuestionToVault(
  entries: VaultEntry[],
  question: TossupQuestion,
  reason: 'missed' | 'passed' | 'ghost_sniped'
): VaultEntry[] {
  const now = Date.now();
  const hours24 = 24 * 60 * 60 * 1000;
  const existingIdx = entries.findIndex((e) => e.questionId === question.id);

  if (existingIdx >= 0) {
    const updated = [...entries];
    updated[existingIdx] = {
      ...updated[existingIdx],
      reason,
      nextReviewAt: now + hours24,
      lastOutcome: 'missed',
    };
    saveVaultEntries(updated);
    return updated;
  }

  const nextEntry: VaultEntry = {
    questionId: question.id,
    subjectId: question.subjectId,
    category: question.category,
    reason,
    addedAt: now,
    nextReviewAt: now + hours24,
    reviewCount: 0,
    lastOutcome: 'missed',
  };
  const updated = [nextEntry, ...entries];
  saveVaultEntries(updated);
  return updated;
}

export function markVaultQuestionMastered(
  entries: VaultEntry[],
  questionId: string
): VaultEntry[] {
  const now = Date.now();
  const hours48 = 48 * 60 * 60 * 1000;
  const updated = entries
    .map((e) => {
      if (e.questionId !== questionId) return e;
      return {
        ...e,
        reviewCount: e.reviewCount + 1,
        nextReviewAt: now + hours48 * Math.max(1, e.reviewCount + 1),
        lastOutcome: 'mastered' as const,
      };
    })
    .filter((e) => e.reviewCount < 2);

  saveVaultEntries(updated);
  return updated;
}

export function loadParentSettings(): ParentSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_PARENT_SETTINGS;
    return { ...DEFAULT_PARENT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PARENT_SETTINGS;
  }
}

export function saveParentSettings(settings: ParentSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

/**
 * Simple RFC-4180 compatible CSV row parser for Coach CSV Question Bank uploads.
 * Expected headers: category,answer,acceptable,gold,silver,bronze,summary
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }
  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }
  return rows;
}

export interface ImportedBankResult {
  questions: TossupQuestion[];
  subjectPack?: SubjectPack;
  bankTitle?: string;
}

/**
 * Universal Question Bank Importer supporting:
 * 1. Official `PowerBotQuestionBank` v1.0 JSON schema (with `subject` + `questions[]`)
 * 2. JSON array or single JSON object (with either `clues: { gold, silver, bronze }` or `question: "...[GOLD]..."`)
 * 3. CSV spreadsheet files (`category,answer,acceptable,gold,silver,bronze,summary`)
 */
export function parseQuestionBankPayload(
  rawText: string,
  defaultSubjectId: string,
  filename?: string
): ImportedBankResult {
  let cleaned = rawText.trim();

  // Strip markdown code fences if present
  const codeBlockMatch = cleaned.match(/```(?:json|csv)?\s*([\s\S]*?)```/i);
  if (codeBlockMatch && codeBlockMatch[1]) {
    cleaned = codeBlockMatch[1].trim();
  }

  // Check if CSV format (either filename ends with .csv or starts with header row)
  const looksLikeCsv =
    filename?.toLowerCase().endsWith('.csv') ||
    (!cleaned.startsWith('{') &&
      !cleaned.startsWith('[') &&
      cleaned.includes(',') &&
      cleaned.split('\n').length >= 2);

  if (looksLikeCsv) {
    const rows = parseCsvRows(cleaned);
    if (rows.length < 2) {
      throw new Error('CSV file must have a header row and at least one question row.');
    }
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const idxCat = headers.findIndex((h) => h.includes('cat'));
    const idxAns = headers.findIndex((h) => h.includes('ans'));
    const idxAcc = headers.findIndex((h) => h.includes('accept') || h.includes('alias'));
    const idxGold = headers.findIndex((h) => h.includes('gold') || h.includes('lead'));
    const idxSilver = headers.findIndex((h) => h.includes('silver') || h.includes('mid'));
    const idxBronze = headers.findIndex((h) => h.includes('bronze') || h.includes('giveaway') || h.includes('question'));
    const idxSummary = headers.findIndex((h) => h.includes('summary') || h.includes('explain'));

    if (idxAns === -1 || idxBronze === -1) {
      throw new Error(
        'CSV must include at least "answer" and "bronze" (or "question") columns.'
      );
    }

    const questions: TossupQuestion[] = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const answer = row[idxAns] || '';
      const bronze = row[idxBronze] || '';
      if (!answer || !bronze) continue;

      const gold = idxGold >= 0 ? row[idxGold] : '';
      const silver = idxSilver >= 0 ? row[idxSilver] : '';
      const category = idxCat >= 0 && row[idxCat] ? row[idxCat] : 'General';
      const acceptable =
        idxAcc >= 0 && row[idxAcc]
          ? row[idxAcc].split(/[;|]/).map((s) => s.trim()).filter(Boolean)
          : [];
      const summary = idxSummary >= 0 ? row[idxSummary] : '';

      const clues = { gold, silver, bronze };
      const questionStr =
        gold || silver ? buildQuestionStringFromClues(clues) : bronze;

      questions.push({
        id: `csv-${Date.now()}-${r}`,
        subjectId: defaultSubjectId,
        category,
        question: questionStr,
        clues,
        answer,
        acceptable,
        explainer: summary
          ? {
              summary,
              diagramType: 'general',
              videoTitle: `Learn more about ${answer}`,
              videoChannel: 'Educational Video',
              videoSearchQuery: `${answer} explained for kids`,
            }
          : undefined,
        isCustom: true,
      });
    }

    return { questions };
  }

  // Otherwise parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      'Invalid JSON format. Please upload a valid PowerBot Question Bank (.json) or CSV spreadsheet (.csv).'
    );
  }

  let subjectPack: SubjectPack | undefined;
  let bankTitle: string | undefined;
  let rawQuestionList: unknown[] = [];
  let targetSubjectId = defaultSubjectId;

  if (
    parsed &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    'questions' in (parsed as Record<string, unknown>) &&
    Array.isArray((parsed as Record<string, unknown>).questions)
  ) {
    // Standardized `PowerBotQuestionBank` v1.0 envelope!
    const bank = parsed as PowerBotQuestionBank;
    bankTitle = bank.title;
    rawQuestionList = bank.questions;

    if (bank.subject && bank.subject.id && bank.subject.name) {
      targetSubjectId = bank.subject.id;
      subjectPack = {
        id: bank.subject.id,
        name: bank.subject.name,
        shortName: bank.subject.shortName || bank.subject.name.slice(0, 16),
        description: bank.description || bank.title || bank.subject.name,
        icon: bank.subject.icon || '📚',
        accentColor: 'amber',
        categories:
          Array.isArray(bank.subject.categories) && bank.subject.categories.length > 0
            ? bank.subject.categories
            : ['General'],
      };
    }
  } else {
    rawQuestionList = Array.isArray(parsed) ? parsed : [parsed];
  }

  const questions: TossupQuestion[] = [];

  rawQuestionList.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = rawItem as Record<string, unknown>;
    const answerText = String(item.answer || '').trim();

    let cluesObj: TossupQuestion['clues'] | undefined;
    let questionText = String(item.question || '').trim();

    if (item.clues && typeof item.clues === 'object') {
      const c = item.clues as Record<string, unknown>;
      const bronze = String(c.bronze || '').trim();
      const silver = c.silver ? String(c.silver).trim() : undefined;
      const gold = c.gold ? String(c.gold).trim() : undefined;
      if (bronze) {
        cluesObj = { gold, silver, bronze };
        if (!questionText) {
          questionText = buildQuestionStringFromClues(cluesObj);
        }
      }
    }

    if (!questionText || !answerText) {
      throw new Error(
        `Question #${idx + 1} must include an "answer" and either "clues.bronze" or "question".`
      );
    }

    questions.push({
      id: item.id
        ? String(item.id)
        : `custom-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId: String(item.subjectId || targetSubjectId),
      category: String(item.category || 'General'),
      question: questionText,
      clues: cluesObj,
      answer: answerText,
      acceptable: Array.isArray(item.acceptable)
        ? item.acceptable.map(String)
        : [],
      coreDefinition: item.coreDefinition
        ? String(item.coreDefinition)
        : undefined,
      triggerTrivia: Array.isArray(item.triggerTrivia)
        ? item.triggerTrivia.map(String)
        : undefined,
      explainer:
        item.explainer && typeof item.explainer === 'object'
          ? {
              summary: String(
                (item.explainer as Record<string, unknown>).summary ||
                  `Key concept: ${answerText}`
              ),
              funFact: (item.explainer as Record<string, unknown>).funFact
                ? String((item.explainer as Record<string, unknown>).funFact)
                : undefined,
              diagramType: 'general',
              videoTitle: String(
                (item.explainer as Record<string, unknown>).videoTitle ||
                  `Learn more: ${answerText}`
              ),
              videoChannel: String(
                (item.explainer as Record<string, unknown>).videoChannel ||
                  'Educational Video'
              ),
              videoSearchQuery: String(
                (item.explainer as Record<string, unknown>).videoSearchQuery ||
                  `${answerText} for kids`
              ),
            }
          : undefined,
      isCustom: true,
    });
  });

  return {
    questions,
    subjectPack,
    bankTitle,
  };
}

/**
 * Backwards-compatible helper that returns just the parsed TossupQuestion[] array.
 */
export function parseImportedQuestionPayload(
  rawText: string,
  defaultSubjectId: string
): TossupQuestion[] {
  return parseQuestionBankPayload(rawText, defaultSubjectId).questions;
}

/**
 * Generates a downloadable `PowerBotQuestionBank` v1.0 JSON string from a subject and its questions.
 */
export function exportQuestionBankJson(
  subject: SubjectPack,
  questions: TossupQuestion[]
): string {
  const bank: PowerBotQuestionBank = {
    schemaVersion: '1.0',
    bankId: `${subject.id}-bank`,
    title: `${subject.name} Question Bank`,
    description: subject.description,
    subject: {
      id: subject.id,
      name: subject.name,
      shortName: subject.shortName,
      icon: subject.icon,
      categories: subject.categories,
    },
    questions: questions.map((q) => ({
      id: q.id,
      category: q.category,
      answer: q.answer,
      acceptable: q.acceptable,
      clues: q.clues,
      question: q.question,
      coreDefinition: q.coreDefinition,
      triggerTrivia: q.triggerTrivia,
      explainer: q.explainer
        ? {
            summary: q.explainer.summary,
            funFact: q.explainer.funFact,
            videoTitle: q.explainer.videoTitle,
            videoChannel: q.explainer.videoChannel,
            videoSearchQuery: q.explainer.videoSearchQuery,
          }
        : undefined,
    })),
  };
  return JSON.stringify(bank, null, 2);
}

export const SAMPLE_QUESTION_BANK_JSON = `{
  "schemaVersion": "1.0",
  "bankId": "world-history-sample",
  "title": "World History & Geography Starter Bank",
  "subject": {
    "id": "history-geo-bee",
    "name": "History & Geography",
    "icon": "🌍",
    "categories": ["Ancient History", "World Geography", "U.S. Civics"]
  },
  "questions": [
    {
      "category": "Ancient History",
      "answer": "Great Wall of China",
      "acceptable": ["Great Wall", "The Great Wall"],
      "clues": {
        "gold": "Emperor Qin Shi Huang connected earlier earthen ramparts to begin this massive fortification against northern nomadic invasions.",
        "silver": "Later rebuilt with brick and stone watchtowers during the Ming Dynasty, it winds for over 13,000 miles across mountains and deserts.",
        "bronze": "Name this ancient Chinese landmark and longest human-made structure in the world."
      },
      "explainer": {
        "summary": "Built over centuries by Chinese dynasties, the Great Wall protected northern borders and Silk Road trade routes.",
        "funFact": "Sticky rice mortar was mixed with slaked lime to glue the Ming Dynasty stone bricks together so tightly that weeds still cannot grow between them!"
      }
    }
  ]
}`;

export const SAMPLE_QUESTION_BANK_CSV = `category,answer,acceptable,gold,silver,bronze,summary
World Geography,Mount Everest,Everest|Chomolungma,Surveyed in 1856 as Peak XV and named in Tibetan as Chomolungma.,Located in the Mahalangur Himal sub-range on the border between Nepal and Tibet.,Name this tallest mountain on Earth above sea level at 29032 feet.,Mount Everest sits in the Himalayas and continues to grow a few millimeters taller each year due to colliding tectonic plates.
Visual Arts,Mona Lisa,The Mona Lisa|La Gioconda,Painted on a poplar wood panel using the smoky blending technique known as sfumato.,Millions of visitors view this portrait behind glass at the Louvre Museum in Paris.,Name this famous Renaissance portrait with an enigmatic smile painted by Leonardo da Vinci.,Leonardo da Vinci painted the Mona Lisa in Florence in the early 1500s using soft shadow transitions called sfumato.`;
