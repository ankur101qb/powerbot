import { AnswerVerificationResult, TossupQuestion } from '../types/game';

/**
 * Strips common conversational prefixes ("what is", "who is", "a", "an", "the"),
 * punctuation, and normalizes whitespace.
 */
export function normalizeAnswerString(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/^(what is|what are|who is|who was|it is|i think it is|my answer is)\s+/i, '')
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Simple phonetic skeleton for kid-friendly spelling tolerance
 * (e.g., "ph" -> "f", "ch" -> "k", drops silent duplicate letters, normalizes vowels).
 */
function phoneticSkeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/ch/g, 'k')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/x/g, 'ks')
    .replace(/y/g, 'i')
    .replace(/([a-z])\1+/g, '$1');
}

/**
 * Standard Levenshtein edit distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }
  return dp[m][n];
}

export function stringSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(a, b);
  return (maxLen - dist) / maxLen;
}

const GENERIC_SUFFIX_WORDS = new Set([
  'zone',
  'rock',
  'rocks',
  'wave',
  'waves',
  'layer',
  'process',
  'system',
  'effect',
  'theory',
  'law',
  'force',
  'planet',
  'river',
  'volcano',
  'tissue',
  'cell',
  'cells',
  'acid',
  'gas',
]);

/**
 * Evaluates a player's spoken or typed guess against the question's canonical answer
 * and acceptable list using:
 * 1. Exact & Canonical Alias matching
 * 2. Core-term / stem matching (e.g., "subduction" for "subduction zone", "Darwin" for "Charles Darwin")
 * 3. Levenshtein & Phonetic distance matching (e.g., "metamorfic" for "metamorphic", "mitochondria" for "mitochondrion")
 */
export function verifyAnswerLocal(
  userRawInput: string,
  question: TossupQuestion
): AnswerVerificationResult {
  const normUser = normalizeAnswerString(userRawInput);
  if (!normUser || normUser.length < 2) {
    return {
      isCorrect: false,
      matchType: 'incorrect',
      similarity: 0,
    };
  }

  const candidates = [
    question.answer,
    ...(question.acceptable || []),
  ].map(normalizeAnswerString);

  // Also add stripped core keywords (e.g. "subduction zone" -> "subduction", "Charles Darwin" -> "darwin")
  const expandedCandidates = new Set<string>(candidates);
  for (const cand of candidates) {
    const parts = cand.split(' ');
    if (parts.length === 2 && GENERIC_SUFFIX_WORDS.has(parts[1])) {
      expandedCandidates.add(parts[0]);
    }
    // For 2-word famous scientist names (e.g., "charles darwin", "isaac newton", "marie curie"), accept last name
    if (parts.length === 2 && parts[1].length >= 4 && !GENERIC_SUFFIX_WORDS.has(parts[1])) {
      expandedCandidates.add(parts[1]);
    }
    // Singular / plural variations (-s, -es, -ion/-ia)
    if (cand.endsWith('s') && cand.length > 4) {
      expandedCandidates.add(cand.slice(0, -1));
    }
    if (cand.endsWith('ion')) {
      expandedCandidates.add(cand.slice(0, -3) + 'ia');
    }
  }

  const allTargets = Array.from(expandedCandidates);

  // Stage 1: Exact or alias match
  for (const target of allTargets) {
    if (normUser === target) {
      const isCanonical = normUser === normalizeAnswerString(question.answer);
      return {
        isCorrect: true,
        matchType: isCanonical ? 'exact' : 'alias',
        similarity: 1,
      };
    }
    // Check if the user's answer contains the target word as a full word (e.g. "it is photosynthesis")
    if (target.length >= 4 && normUser.includes(target)) {
      return {
        isCorrect: true,
        matchType: 'alias',
        similarity: 0.96,
      };
    }
  }

  // Stage 2: Fuzzy Levenshtein + Phonetic similarity
  let bestSimilarity = 0;
  for (const target of allTargets) {
    const rawSim = stringSimilarity(normUser, target);
    const phonSim = stringSimilarity(
      phoneticSkeleton(normUser),
      phoneticSkeleton(target)
    );
    const combinedSim = Math.max(rawSim, phonSim * 0.97);
    if (combinedSim > bestSimilarity) {
      bestSimilarity = combinedSim;
    }
  }

  // Threshold: 0.75 for words >= 5 chars allows 1-2 typos or phonetic kids' spellings
  const threshold = normUser.length >= 6 ? 0.74 : 0.80;
  if (bestSimilarity >= threshold) {
    return {
      isCorrect: true,
      matchType: 'fuzzy',
      similarity: bestSimilarity,
      feedbackNote: `Accepted fuzzy match! Official spelling: "${question.answer}"`,
    };
  }

  return {
    isCorrect: false,
    matchType: 'incorrect',
    similarity: bestSimilarity,
  };
}
