import { AnswerVerificationResult, TossupQuestion } from '../types/game';
import { buildQuestionStringFromClues } from './questionParser';

/**
 * Generates a ready-to-copy prompt for any LLM (or uses Gemini API directly)
 * to create 5 elementary-scaled questions in the standardized PowerBotQuestionBank format
 * for ANY subject (History, Geography, Science, Literature, etc.).
 */
export function buildPacketGeneratorPrompt(
  topic: string,
  category: string,
  subjectName: string = 'General Knowledge',
  gradeLevel: string = '4th Grade Elementary'
): string {
  return `You are an expert ${gradeLevel} quiz bowl and academic bee writer for "${subjectName}".

Generate 5 questions about the topic: "${topic}" (Category: "${category}").

Each question MUST include 3 structured clues ("gold", "silver", "bronze") so it works in BOTH full pyramidal mode and beginner Bronze-only (Zembla) mode:
- "gold": An interesting early clue for advanced players (30 pts).
- "silver": A medium supporting clue that narrows it down (20 pts).
- "bronze": A clear, friendly giveaway clue starting with "Name this..." that a 4th grader can answer on its own (10 pts).

Return ONLY a valid JSON array matching this exact schema:
[
  {
    "category": "${category}",
    "answer": "Canonical Answer",
    "acceptable": ["Short Name", "Common Alias"],
    "clues": {
      "gold": "Early challenging lead-in sentence.",
      "silver": "Intermediate supporting clue sentence.",
      "bronze": "Name this accessible giveaway clue for a 4th grader."
    },
    "explainer": {
      "summary": "2-sentence kid-friendly explanation!",
      "funFact": "A memorable fun fact!",
      "videoTitle": "Suggested educational video title",
      "videoChannel": "Educational Channel",
      "videoSearchQuery": "${topic} for kids"
    }
  }
]`;
}

export async function generateQuestionsWithGemini(
  apiKey: string,
  topic: string,
  category: string,
  subjectId: string,
  subjectName: string = 'General Knowledge'
): Promise<TossupQuestion[]> {
  const prompt = buildPacketGeneratorPrompt(topic, category, subjectName);

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey.trim()
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  const parsed = JSON.parse(rawText);
  const arr = Array.isArray(parsed) ? parsed : [parsed];

  return arr.map((item, idx) => {
    const clues = item.clues
      ? {
          gold: item.clues.gold ? String(item.clues.gold) : undefined,
          silver: item.clues.silver ? String(item.clues.silver) : undefined,
          bronze: String(item.clues.bronze || item.question || ''),
        }
      : undefined;

    const questionStr = clues
      ? buildQuestionStringFromClues(clues)
      : String(item.question || '');

    return {
      id: `ai-${Date.now()}-${idx}`,
      subjectId,
      category: item.category || category || 'General',
      question: questionStr,
      clues,
      answer: String(item.answer || ''),
      acceptable: Array.isArray(item.acceptable)
        ? item.acceptable.map(String)
        : [],
      coreDefinition: clues?.bronze || item.coreDefinition,
      triggerTrivia: clues?.silver ? [clues.silver] : undefined,
      explainer: item.explainer
        ? {
            summary: String(item.explainer.summary || ''),
            funFact: item.explainer.funFact
              ? String(item.explainer.funFact)
              : undefined,
            diagramType: 'general',
            videoTitle: String(
              item.explainer.videoTitle || `Learn about ${item.answer}`
            ),
            videoChannel: String(item.explainer.videoChannel || 'Educational Video'),
            videoSearchQuery: String(
              item.explainer.videoSearchQuery || `${item.answer} for kids`
            ),
          }
        : undefined,
      isCustom: true,
    };
  });
}

export async function verifyAnswerWithGemini(
  apiKey: string,
  userGuess: string,
  question: TossupQuestion
): Promise<AnswerVerificationResult | null> {
  if (!apiKey.trim()) return null;
  try {
    const prompt = `You are a friendly 4th-grade academic quiz judge.
Question: "${question.question}"
Official Answer: "${question.answer}"
Acceptable Aliases: ${JSON.stringify(question.acceptable || [])}
Student's Spoken/Typed Guess: "${userGuess}"

Should this 4th grader's answer be accepted as correct (accounting for phonetic speech-to-text transcription errors, singular/plural, or close synonyms)?
Respond ONLY in JSON: {"isCorrect": boolean, "reason": "short helpful note"}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) return null;
    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    if (typeof parsed.isCorrect === 'boolean') {
      return {
        isCorrect: parsed.isCorrect,
        matchType: parsed.isCorrect ? 'llm' : 'incorrect',
        similarity: parsed.isCorrect ? 0.85 : 0.3,
        feedbackNote: parsed.reason ? `Judge Note: ${parsed.reason}` : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}
