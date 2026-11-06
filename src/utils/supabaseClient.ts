import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  LeaderboardEntry,
  ParentSettings,
  PlayerProfile,
  TossupQuestion,
} from '../types/game';
import { getCurrentWeekKey } from './xpEngine';

const DEFAULT_SUPABASE_URL = 'https://hjahhvxrursaichuybau.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_a2WGn6ZLFRRJTBLbPw-c0w_Ay3SKHRT';

let kidSupabaseClient: SupabaseClient | null = null;
let coachSupabaseClient: SupabaseClient | null = null;
let cachedConfigSig = '';

function resolveSupabaseCredentials(settings?: ParentSettings): {
  url: string;
  key: string;
} {
  const envUrl =
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_SUPABASE_URL || '';
  const envKey =
    (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_SUPABASE_ANON_KEY || '';

  const url = (settings?.supabaseUrl || envUrl || DEFAULT_SUPABASE_URL).trim();
  const key = (
    settings?.supabaseAnonKey ||
    envKey ||
    DEFAULT_SUPABASE_PUBLISHABLE_KEY
  ).trim();

  return { url, key };
}

/**
 * Primary Supabase client for Kid Avatar sessions & Leaderboard reads/writes.
 */
export function getSupabaseClient(
  settings?: ParentSettings
): SupabaseClient | null {
  const { url, key } = resolveSupabaseCredentials(settings);
  if (!url || !key || url.includes('your-project-id')) return null;

  const sig = `${url}::${key}`;
  if (kidSupabaseClient && cachedConfigSig === sig) {
    return kidSupabaseClient;
  }

  try {
    kidSupabaseClient = createClient(url, key, {
      auth: {
        storageKey: 'powerbot_kid_auth_token',
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    coachSupabaseClient = createClient(url, key, {
      auth: {
        storageKey: 'powerbot_coach_auth_token',
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    cachedConfigSig = sig;
    return kidSupabaseClient;
  } catch {
    return null;
  }
}

/**
 * Dedicated Supabase client for Parent / Coach Auth on protected routes (`/coach`).
 * Uses an isolated storageKey so a Parent signing in to manage the Question Bank
 * never overwrites the Kid's active Avatar session on the same device!
 */
export function getCoachSupabaseClient(
  settings?: ParentSettings
): SupabaseClient | null {
  getSupabaseClient(settings);
  return coachSupabaseClient;
}

export function isSupabaseConfigured(settings?: ParentSettings): boolean {
  return getSupabaseClient(settings) !== null;
}

/**
 * Converts a Kid's Nickname + 4-Emoji Passcode into deterministic Supabase Auth credentials.
 */
function buildKidAuthCredentials(nickname: string, emojiPasscode: string) {
  const slug = nickname
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/^_+|_+$/g, '');
  const safeSlug = slug.length >= 2 ? slug : `explorer_${slug}`;
  const email = `${safeSlug}@explorer.powerbot.app`;
  const password = `PB-Emoji-${emojiPasscode || '🚀🌈⚡🦖'}-Auth#2026`;
  return { email, password };
}

/**
 * Registers or signs in a Kid Avatar using real Supabase Auth (`auth.users`)
 * and upserts their `public.kid_profiles` row protected by `(select auth.uid()) = user_id` RLS.
 */
export async function registerAndSyncKidAvatarSupabase(
  profile: PlayerProfile,
  settings?: ParentSettings
): Promise<{
  ok: boolean;
  userId?: string;
  error?: string;
}> {
  const client = getSupabaseClient(settings);
  if (!client) {
    return { ok: false, error: 'Supabase client not configured.' };
  }

  const { email, password } = buildKidAuthCredentials(
    profile.name,
    profile.emojiPasscode
  );

  try {
    // 1. Check if already signed in as this kid
    const { data: sessionData } = await client.auth.getSession();
    let user: User | null = sessionData?.session?.user ?? null;

    if (!user || user.email?.toLowerCase() !== email.toLowerCase()) {
      // Try signing in first
      const signInRes = await client.auth.signInWithPassword({
        email,
        password,
      });

      if (signInRes.data?.user) {
        user = signInRes.data.user;
      } else {
        // Not registered yet -> Sign up new Kid Avatar account
        const signUpRes = await client.auth.signUp({
          email,
          password,
        });
        if (signUpRes.error) {
          return {
            ok: false,
            error: signUpRes.error.message.includes('Invalid login')
              ? 'That nickname is already taken with a different Emoji Passcode!'
              : signUpRes.error.message,
          };
        }
        user = signUpRes.data?.user ?? null;
      }
    }

    if (!user) {
      return { ok: false, error: 'Could not establish Kid Auth session.' };
    }

    const weekKey = getCurrentWeekKey();
    const weeklyXp = profile.currentWeekKey === weekKey ? profile.weeklyXp : 0;
    const weeklySeconds =
      profile.currentWeekKey === weekKey ? profile.weeklyStudySeconds : 0;
    const weeklyCorrect =
      profile.currentWeekKey === weekKey ? profile.weeklyQuestionsCorrect : 0;
    const weeklyPlayed =
      profile.currentWeekKey === weekKey ? profile.weeklyQuestionsPlayed : 0;

    // 2. Upsert row in `public.kid_profiles` where RLS enforces `(select auth.uid()) = user_id`
    const { error: upsertErr } = await client.from('kid_profiles').upsert(
      {
        user_id: user.id,
        nickname: profile.name.trim(),
        avatar_emoji: profile.avatarEmoji,
        avatar_bg: profile.avatarBg,
        total_xp: profile.totalXp,
        total_points: profile.totalPoints,
        current_week_key: weekKey,
        weekly_xp: weeklyXp,
        weekly_study_seconds: weeklySeconds,
        weekly_questions_correct: weeklyCorrect,
        weekly_questions_played: weeklyPlayed,
        best_streak: profile.stats.bestStreak,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (upsertErr) {
      return { ok: false, error: upsertErr.message };
    }

    return { ok: true, userId: user.id };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'Failed to sync Kid Avatar.',
    };
  }
}

export async function syncProfileToSupabase(
  profile: PlayerProfile,
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  if (!profile.isRegistered) {
    return { ok: false, error: 'Profile not registered' };
  }
  return registerAndSyncKidAvatarSupabase(profile, settings);
}

/**
 * Signs in a returning Kid via Supabase Auth (`Nickname` + `4-Emoji Passcode`)
 * and loads their cloud profile.
 */
export async function loginWithAvatarPasscodeSupabase(
  nickname: string,
  emojiPasscode: string,
  settings?: ParentSettings
): Promise<{
  ok: boolean;
  cloudProfile?: Partial<PlayerProfile>;
  error?: string;
}> {
  const client = getSupabaseClient(settings);
  if (!client) {
    return { ok: false, error: 'Cloud database not connected.' };
  }

  const { email, password } = buildKidAuthCredentials(nickname, emojiPasscode);

  try {
    const { data: authData, error: authErr } =
      await client.auth.signInWithPassword({
        email,
        password,
      });

    if (authErr || !authData?.user) {
      return {
        ok: false,
        error:
          'Nickname or 4-Emoji Passcode did not match! Check your emojis or create a new Avatar.',
      };
    }

    const { data, error } = await client
      .from('kid_profiles')
      .select('*')
      .eq('user_id', authData.user.id)
      .maybeSingle();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message || 'Profile row not found for this Explorer.',
      };
    }

    return {
      ok: true,
      cloudProfile: {
        id: data.id,
        name: data.nickname,
        avatarEmoji: data.avatar_emoji || '🦊',
        avatarBg: data.avatar_bg || 'from-amber-400 to-orange-500',
        emojiPasscode,
        isRegistered: true,
        totalXp: Number(data.total_xp || 0),
        totalPoints: Number(data.total_points || 0),
        currentWeekKey: data.current_week_key || getCurrentWeekKey(),
        weeklyXp: Number(data.weekly_xp || 0),
        weeklyStudySeconds: Number(data.weekly_study_seconds || 0),
        weeklyQuestionsCorrect: Number(data.weekly_questions_correct || 0),
        weeklyQuestionsPlayed: Number(data.weekly_questions_played || 0),
      },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'Failed to sign in.',
    };
  }
}

/**
 * Fetches the Weekly XP Leaderboard from Supabase.
 */
export async function fetchWeeklyLeaderboard(
  currentProfile: PlayerProfile,
  localProfiles: PlayerProfile[],
  settings?: ParentSettings
): Promise<{ entries: LeaderboardEntry[]; isLiveCloud: boolean }> {
  const weekKey = getCurrentWeekKey();
  const client = getSupabaseClient(settings);

  const mapByNickname = new Map<string, LeaderboardEntry>();

  for (const p of [currentProfile, ...localProfiles]) {
    const isThisWeek = p.currentWeekKey === weekKey;
    const wXp = isThisWeek ? p.weeklyXp : 0;
    const wSec = isThisWeek ? p.weeklyStudySeconds : 0;
    const wCorr = isThisWeek ? p.weeklyQuestionsCorrect : 0;
    const wPlay = isThisWeek ? p.weeklyQuestionsPlayed : 0;
    const acc = wPlay > 0 ? Math.round((wCorr / wPlay) * 100) : 100;

    mapByNickname.set(p.name.toLowerCase(), {
      id: p.id,
      nickname: p.name,
      avatarEmoji: p.avatarEmoji,
      avatarBg: p.avatarBg,
      weeklyXp: wXp,
      totalXp: p.totalXp,
      weeklyStudySeconds: wSec,
      weeklyAccuracyPct: acc,
      bestStreak: p.stats.bestStreak,
      isCurrentUser: p.name.toLowerCase() === currentProfile.name.toLowerCase(),
    });
  }

  let isLiveCloud = false;

  if (client) {
    try {
      const { data, error } = await client
        .from('kid_profiles')
        .select('*')
        .eq('current_week_key', weekKey)
        .order('weekly_xp', { ascending: false })
        .limit(50);

      if (!error && Array.isArray(data)) {
        isLiveCloud = true;
        for (const row of data) {
          const wPlay = Number(row.weekly_questions_played || 0);
          const wCorr = Number(row.weekly_questions_correct || 0);
          const acc = wPlay > 0 ? Math.round((wCorr / wPlay) * 100) : 100;
          const key = String(row.nickname || '').toLowerCase();
          const isMe = key === currentProfile.name.toLowerCase();

          mapByNickname.set(key, {
            id: String(row.id),
            nickname: String(row.nickname),
            avatarEmoji: String(row.avatar_emoji || '🦊'),
            avatarBg: String(row.avatar_bg || 'from-amber-400 to-orange-500'),
            weeklyXp: isMe
              ? Math.max(Number(row.weekly_xp || 0), currentProfile.weeklyXp)
              : Number(row.weekly_xp || 0),
            totalXp: Number(row.total_xp || 0),
            weeklyStudySeconds: Number(row.weekly_study_seconds || 0),
            weeklyAccuracyPct: acc,
            bestStreak: Number(row.best_streak || 0),
            isCurrentUser: isMe,
          });
        }
      }
    } catch {
      // fallback
    }
  }

  const entries = Array.from(mapByNickname.values()).sort(
    (a, b) => b.weeklyXp - a.weeklyXp
  );

  return { entries, isLiveCloud };
}

// ============================================================================
// Parent / Coach Auth & Cloud Question Bank Sync
// ============================================================================

export async function fetchCloudCustomQuestions(
  settings?: ParentSettings
): Promise<TossupQuestion[]> {
  const client = getSupabaseClient(settings);
  if (!client) return [];

  try {
    const { data, error } = await client
      .from('custom_questions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return [];

    return data.map((row) => ({
      id: String(row.id),
      subjectId: String(row.subject_id),
      category: String(row.category),
      question: String(row.question),
      clues: row.clues || undefined,
      answer: String(row.answer),
      acceptable: Array.isArray(row.acceptable)
        ? row.acceptable.map(String)
        : [],
      explainer: row.explainer || undefined,
      isCustom: true,
    }));
  } catch {
    return [];
  }
}

export async function syncCustomQuestionsToSupabase(
  questions: TossupQuestion[],
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient || questions.length === 0) {
    return { ok: false };
  }

  const { data: sessionData } = await coachClient.auth.getSession();
  const coachUser = sessionData?.session?.user;
  if (!coachUser) {
    return { ok: false, error: 'Coach not signed in.' };
  }

  const rows = questions.map((q) => ({
    id: q.id,
    created_by: coachUser.id,
    subject_id: q.subjectId,
    category: q.category,
    question: q.question,
    clues: q.clues || null,
    answer: q.answer,
    acceptable: q.acceptable || [],
    explainer: q.explainer || null,
  }));

  const { error } = await coachClient
    .from('custom_questions')
    .upsert(rows, { onConflict: 'id' });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function deleteCustomQuestionFromSupabase(
  questionId: string,
  settings?: ParentSettings
): Promise<void> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return;
  await coachClient.from('custom_questions').delete().eq('id', questionId);
}

export const WEEKLY_PACE_BOTS: LeaderboardEntry[] = [
  {
    id: 'pace-athena',
    nickname: 'Athena_Owl',
    avatarEmoji: '🦉',
    avatarBg: 'from-purple-500 to-indigo-600',
    weeklyXp: 260,
    totalXp: 1420,
    weeklyStudySeconds: 2100,
    weeklyAccuracyPct: 92,
    bestStreak: 14,
    isBot: true,
  },
  {
    id: 'pace-leo',
    nickname: 'Leo_Bolt',
    avatarEmoji: '⚡',
    avatarBg: 'from-cyan-400 to-blue-600',
    weeklyXp: 185,
    totalXp: 890,
    weeklyStudySeconds: 1560,
    weeklyAccuracyPct: 86,
    bestStreak: 9,
    isBot: true,
  },
  {
    id: 'pace-maya',
    nickname: 'Maya_Fox',
    avatarEmoji: '🦊',
    avatarBg: 'from-amber-400 to-orange-500',
    weeklyXp: 120,
    totalXp: 540,
    weeklyStudySeconds: 1080,
    weeklyAccuracyPct: 82,
    bestStreak: 7,
    isBot: true,
  },
  {
    id: 'pace-pip',
    nickname: 'Pip_Sprout',
    avatarEmoji: '🐣',
    avatarBg: 'from-emerald-400 to-teal-600',
    weeklyXp: 55,
    totalXp: 210,
    weeklyStudySeconds: 600,
    weeklyAccuracyPct: 78,
    bestStreak: 4,
    isBot: true,
  },
];
