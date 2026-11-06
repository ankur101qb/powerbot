import {
  ClueStyleMode,
  ClueTier,
  ParsedQuestion,
  ParsedWordToken,
  StructuredClues,
  TossupQuestion,
} from '../types/game';

/**
 * Converts structured { gold, silver, bronze } clues into a canonical tagged question string.
 */
export function buildQuestionStringFromClues(clues: StructuredClues): string {
  const parts: string[] = [];
  if (clues.gold && clues.gold.trim()) {
    parts.push(`${clues.gold.trim()} [GOLD]`);
  }
  if (clues.silver && clues.silver.trim()) {
    parts.push(`${clues.silver.trim()} [SILVER]`);
  }
  parts.push(`[BRONZE] ${clues.bronze.trim()}`);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Cleans a Bronze giveaway clue for Zembla-style "Quick Clue" mode
 * (e.g., turns "For 10 points, name this process..." into "Name this process...").
 */
function formatBronzeTextForQuickMode(bronzeRaw: string): string {
  const cleaned = bronzeRaw
    .replace(/^for\s+10\s+points,?\s*/i, '')
    .replace(/^ftp,?\s*/i, '')
    .trim();
  if (!cleaned) return bronzeRaw.trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Parses a tossup question into both:
 * 1. Full Pyramidal token stream (`tokens`: GOLD -> SILVER -> BRONZE)
 * 2. Zembla-style Quick Clue stream (`bronzeOnlyTokens`: only the accessible giveaway clue)
 */
export function parseTossupQuestion(questionObj: TossupQuestion): ParsedQuestion {
  const raw =
    questionObj.clues && questionObj.clues.bronze
      ? buildQuestionStringFromClues(questionObj.clues)
      : questionObj.question.trim();

  const hasTags = /\[(GOLD|SILVER|BRONZE)\]/i.test(raw);
  const rawTokens: { word: string; tier: ClueTier }[] = [];

  if (hasTags) {
    const parts = raw
      .split(/(\[(?:GOLD|SILVER|BRONZE)\])/gi)
      .map((p) => p.trim())
      .filter(Boolean);

    const startsWithTag = /^\[(?:GOLD|SILVER|BRONZE)\]$/i.test(parts[0] || '');

    if (startsWithTag) {
      let currentTier: ClueTier = 'GOLD';
      for (const part of parts) {
        const upper = part.toUpperCase();
        if (upper === '[GOLD]') {
          currentTier = 'GOLD';
        } else if (upper === '[SILVER]') {
          currentTier = 'SILVER';
        } else if (upper === '[BRONZE]') {
          currentTier = 'BRONZE';
        } else {
          const words = part.split(/\s+/).filter(Boolean);
          for (const w of words) {
            rawTokens.push({ word: w, tier: currentTier });
          }
        }
      }
    } else {
      let currentTier: ClueTier = 'GOLD';
      for (const part of parts) {
        const upper = part.toUpperCase();
        if (upper === '[GOLD]') {
          currentTier = 'SILVER';
        } else if (upper === '[SILVER]') {
          currentTier = 'SILVER';
        } else if (upper === '[BRONZE]') {
          currentTier = 'BRONZE';
        } else {
          const words = part.split(/\s+/).filter(Boolean);
          for (const w of words) {
            rawTokens.push({ word: w, tier: currentTier });
          }
        }
      }
    }
  } else {
    const words = raw.split(/\s+/).filter(Boolean);
    const total = words.length;
    words.forEach((w, idx) => {
      const ratio = (idx + 1) / Math.max(1, total);
      let tier: ClueTier = 'BRONZE';
      if (ratio <= 0.25) {
        tier = 'GOLD';
      } else if (ratio <= 0.7) {
        tier = 'SILVER';
      }
      rawTokens.push({ word: w, tier });
    });
  }

  const cleanText = rawTokens.map((t) => t.word).join(' ');
  const normClean = cleanText.toLowerCase();

  const defPhrases: string[] = [];
  if (questionObj.coreDefinition) {
    defPhrases.push(questionObj.coreDefinition.toLowerCase());
  } else {
    const for10Match = cleanText.match(/for 10 points,?\s*name this\s+(.+?)[.?!]?$/i);
    if (for10Match && for10Match[1]) {
      defPhrases.push(for10Match[1].toLowerCase());
    }
  }

  const triviaPhrases: string[] = (questionObj.triggerTrivia || []).map((t) =>
    t.toLowerCase()
  );
  if (triviaPhrases.length === 0) {
    const firstSentence = cleanText.split(/(?<=[.?!])\s+/)[0];
    if (firstSentence) {
      triviaPhrases.push(firstSentence.toLowerCase());
    }
  }

  let charCursor = 0;
  const tokenCharSpans = rawTokens.map((t) => {
    const start = charCursor;
    const end = start + t.word.length;
    charCursor = end + 1;
    return { start, end };
  });

  const defRanges: Array<{ start: number; end: number }> = [];
  for (const phrase of defPhrases) {
    const idx = normClean.indexOf(phrase);
    if (idx !== -1) {
      defRanges.push({ start: idx, end: idx + phrase.length });
    }
  }

  const triviaRanges: Array<{ start: number; end: number }> = [];
  for (const phrase of triviaPhrases) {
    const idx = normClean.indexOf(phrase);
    if (idx !== -1) {
      triviaRanges.push({ start: idx, end: idx + phrase.length });
    }
  }

  let goldEndIndex = 0;
  let silverEndIndex = 0;

  const tokens: ParsedWordToken[] = rawTokens.map((t, index) => {
    if (t.tier === 'GOLD') {
      goldEndIndex = index;
    }
    if (t.tier === 'GOLD' || t.tier === 'SILVER') {
      silverEndIndex = index;
    }

    const span = tokenCharSpans[index];
    const isCoreDefinition = defRanges.some(
      (r) => span.start < r.end && span.end > r.start
    );
    const isTriggerTrivia =
      !isCoreDefinition &&
      triviaRanges.some((r) => span.start < r.end && span.end > r.start);

    return {
      word: t.word,
      index,
      tier: t.tier,
      isCoreDefinition,
      isTriggerTrivia,
    };
  });

  // Extract Bronze-Only tokens for Zembla-style Quick Clue Mode
  const rawBronzeWords = rawTokens
    .filter((t) => t.tier === 'BRONZE')
    .map((t) => t.word)
    .join(' ');

  const bronzeCleanText = formatBronzeTextForQuickMode(
    rawBronzeWords || cleanText
  );

  const bronzeWordsList = bronzeCleanText.split(/\s+/).filter(Boolean);
  const bronzeOnlyTokens: ParsedWordToken[] = bronzeWordsList.map((w, idx) => ({
    word: w,
    index: idx,
    tier: 'BRONZE',
    isCoreDefinition: true,
    isTriggerTrivia: false,
  }));

  return {
    cleanText,
    tokens,
    bronzeOnlyTokens,
    bronzeCleanText,
    goldEndIndex,
    silverEndIndex,
  };
}

export function getActiveTokens(
  parsed: ParsedQuestion,
  clueStyle: ClueStyleMode
): ParsedWordToken[] {
  return clueStyle === 'bronze-only' && parsed.bronzeOnlyTokens.length > 0
    ? parsed.bronzeOnlyTokens
    : parsed.tokens;
}

export function getPointsForTier(tier: ClueTier): number {
  switch (tier) {
    case 'GOLD':
      return 30;
    case 'SILVER':
      return 20;
    case 'BRONZE':
      return 10;
  }
}
