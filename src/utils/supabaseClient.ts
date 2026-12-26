import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { normalizeLegacySubjectId } from '../data/starterSciencePack';
import {
  ClueStyleMode,
  CoachRole,
  CoachRosterMember,
  CoachStudentRecord,
  CoachStudentSubjectRow,
  LeaderboardEntry,
  ParentSettings,
  PlayerProfile,
  ProgramSettings,
  SubjectProgress,
  TossupQuestion,
} from '../types/game';
import {
  calculateDayStreak,
  calculateXpWindowTotals,
  getCurrentWeekKey,
  getDateKeyOffset,
  getTodayDateKey,
} from './xpEngine';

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
    const todayKey = getTodayDateKey();
    const weeklyXp = profile.currentWeekKey === weekKey ? profile.weeklyXp : 0;
    const weeklySeconds =
      profile.currentWeekKey === weekKey ? profile.weeklyStudySeconds : 0;
    const weeklyCorrect =
      profile.currentWeekKey === weekKey ? profile.weeklyQuestionsCorrect : 0;
    const weeklyPlayed =
      profile.currentWeekKey === weekKey ? profile.weeklyQuestionsPlayed : 0;

    const mergedDailyHistory: Record<string, number> = {
      ...(profile.dailyXpHistory || {}),
    };
    if (profile.todayDateKey === todayKey && profile.todayXp > 0) {
      mergedDailyHistory[todayKey] = Math.max(
        mergedDailyHistory[todayKey] || 0,
        profile.todayXp
      );
    }
    const streakInfo = calculateDayStreak(mergedDailyHistory);
    const windowTotals = calculateXpWindowTotals({
      ...profile,
      dailyXpHistory: mergedDailyHistory,
    });

    // 2. Upsert row in `public.kid_profiles` where RLS enforces `(select auth.uid()) = user_id`
    const { data: upsertedProfile, error: upsertErr } = await client
      .from('kid_profiles')
      .upsert(
        {
          user_id: user.id,
          nickname: profile.name.trim(),
          avatar_emoji: profile.avatarEmoji,
          avatar_bg: profile.avatarBg,
          total_xp: profile.totalXp,
          total_points: profile.totalPoints,
          current_week_key: weekKey,
          weekly_xp: weeklyXp,
          monthly_xp: windowTotals.last30DaysXp,
          day_streak: streakInfo.currentStreak,
          best_day_streak: Math.max(
            profile.bestDayStreak || 0,
            streakInfo.longestStreak
          ),
          weekly_study_seconds: weeklySeconds,
          weekly_questions_correct: weeklyCorrect,
          weekly_questions_played: weeklyPlayed,
          best_streak: profile.stats.bestStreak,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('id')
      .single();

    if (upsertErr) {
      return { ok: false, error: upsertErr.message };
    }

    // 2b. Sync recent daily XP ledger rows into `public.kid_daily_xp`
    if (upsertedProfile?.id) {
      const cutoffKey = getDateKeyOffset(35);
      const dailyRows = Object.entries(mergedDailyHistory)
        .filter(([dateKey, xp]) => dateKey >= cutoffKey && xp > 0)
        .map(([dateKey, xp]) => ({
          user_id: user.id,
          profile_id: upsertedProfile.id,
          date_key: dateKey,
          xp: Math.round(xp),
          updated_at: new Date().toISOString(),
        }));

      if (dailyRows.length > 0) {
        await client
          .from('kid_daily_xp')
          .upsert(dailyRows, { onConflict: 'user_id,date_key' });
      }
    }

    // 3. Upsert per-subject enrollments & progress rows into `public.kid_subject_progress`
    if (upsertedProfile?.id && profile.subjectProgress) {
      const subjectRows = Object.values(profile.subjectProgress).map((sp) => {
        const spThisWeek = sp.currentWeekKey === weekKey;
        return {
          user_id: user.id,
          profile_id: upsertedProfile.id,
          subject_id: sp.subjectId,
          is_enrolled: sp.isEnrolled,
          preferred_clue_style: sp.preferredClueStyle || 'pyramidal',
          total_xp: sp.totalXp,
          total_points: sp.totalPoints,
          current_week_key: weekKey,
          weekly_xp: spThisWeek ? sp.weeklyXp : 0,
          weekly_study_seconds: spThisWeek ? sp.weeklyStudySeconds : 0,
          weekly_questions_correct: spThisWeek ? sp.weeklyQuestionsCorrect : 0,
          weekly_questions_played: spThisWeek ? sp.weeklyQuestionsPlayed : 0,
          best_streak: sp.bestStreak,
          updated_at: new Date().toISOString(),
        };
      });

      if (subjectRows.length > 0) {
        await client
          .from('kid_subject_progress')
          .upsert(subjectRows, { onConflict: 'user_id,subject_id' });
      }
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
        error: error?.message || 'Profile row not found.',
      };
    }

    // Load per-subject enrollments & progress rows + recent daily XP history
    const sixtyDaysAgo = getDateKeyOffset(60);
    const [{ data: subjectRows }, { data: dailyRows }] = await Promise.all([
      client
        .from('kid_subject_progress')
        .select('*')
        .eq('user_id', authData.user.id),
      client
        .from('kid_daily_xp')
        .select('date_key, xp')
        .eq('user_id', authData.user.id)
        .gte('date_key', sixtyDaysAgo),
    ]);

    const dailyXpHistory: Record<string, number> = {};
    if (Array.isArray(dailyRows)) {
      for (const row of dailyRows) {
        const key = String(row.date_key || '').slice(0, 10);
        const xp = Number(row.xp || 0);
        if (key && xp > 0) {
          dailyXpHistory[key] = xp;
        }
      }
    }

    const subjectProgress: Record<string, SubjectProgress> = {};
    const enrolledSubjectIds: string[] = [];
    const todayKey = getTodayDateKey();
    const weekKey = getCurrentWeekKey();
    const streakInfo = calculateDayStreak(dailyXpHistory);

    if (Array.isArray(subjectRows)) {
      for (const row of subjectRows) {
        const subjId = normalizeLegacySubjectId(String(row.subject_id));
        const isEnrolled = Boolean(row.is_enrolled);
        if (isEnrolled) enrolledSubjectIds.push(subjId);
        subjectProgress[subjId] = {
          subjectId: subjId,
          isEnrolled,
          preferredClueStyle:
            (row.preferred_clue_style as ClueStyleMode) || 'pyramidal',
          totalXp: Number(row.total_xp || 0),
          totalPoints: Number(row.total_points || 0),
          todayDateKey: todayKey,
          todayXp: 0,
          currentWeekKey: row.current_week_key || weekKey,
          weeklyXp: Number(row.weekly_xp || 0),
          weeklyStudySeconds: Number(row.weekly_study_seconds || 0),
          weeklyQuestionsCorrect: Number(row.weekly_questions_correct || 0),
          weeklyQuestionsPlayed: Number(row.weekly_questions_played || 0),
          questionsPlayed: Number(row.weekly_questions_played || 0),
          questionsCorrect: Number(row.weekly_questions_correct || 0),
          currentStreak: 0,
          bestStreak: Number(row.best_streak || 0),
        };
      }
    }

    return {
      ok: true,
      cloudProfile: {
        id: data.id,
        name: data.nickname,
        avatarEmoji: data.avatar_emoji || '🦉',
        avatarBg: data.avatar_bg || 'from-stone-200 to-stone-300',
        emojiPasscode,
        isRegistered: true,
        enrolledSubjectIds,
        activeSubjectId: enrolledSubjectIds[0] || '',
        subjectProgress,
        totalXp: Number(data.total_xp || 0),
        totalPoints: Number(data.total_points || 0),
        todayDateKey: todayKey,
        todayXp: dailyXpHistory[todayKey] || 0,
        dailyXpHistory,
        dayStreak: Math.max(Number(data.day_streak || 0), streakInfo.currentStreak),
        bestDayStreak: Math.max(
          Number(data.best_day_streak || 0),
          streakInfo.longestStreak
        ),
        currentWeekKey: data.current_week_key || weekKey,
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
 * Fetches the currently signed-in kid's last 60 days of daily XP from Supabase
 * so the 7-day bar chart, 30-day total, and day streak stay synced across devices.
 */
export async function fetchKidDailyXpHistorySupabase(
  settings?: ParentSettings
): Promise<Record<string, number>> {
  const client = getSupabaseClient(settings);
  if (!client) return {};

  try {
    const { data: sessionData } = await client.auth.getSession();
    const userId = sessionData?.session?.user?.id;
    if (!userId) return {};

    const sixtyDaysAgo = getDateKeyOffset(60);
    const { data, error } = await client
      .from('kid_daily_xp')
      .select('date_key, xp')
      .eq('user_id', userId)
      .gte('date_key', sixtyDaysAgo);

    if (error || !Array.isArray(data)) return {};

    const map: Record<string, number> = {};
    for (const row of data) {
      const key = String(row.date_key || '').slice(0, 10);
      const xp = Number(row.xp || 0);
      if (key && xp > 0) {
        map[key] = xp;
      }
    }
    return map;
  } catch {
    return {};
  }
}

/**
 * Fetches the Weekly XP Leaderboard from Supabase — either Overall or scoped to a single Subject.
 * Only includes real student profiles (no fictional bots).
 */
export async function fetchWeeklyLeaderboard(
  currentProfile: PlayerProfile,
  localProfiles: PlayerProfile[],
  settings?: ParentSettings,
  subjectScope: string = 'OVERALL'
): Promise<{ entries: LeaderboardEntry[]; isLiveCloud: boolean }> {
  const weekKey = getCurrentWeekKey();
  const client = getSupabaseClient(settings);

  const mapByNickname = new Map<string, LeaderboardEntry>();
  const isOverall = subjectScope === 'OVERALL';

  for (const p of [currentProfile, ...localProfiles]) {
    const isMe = p.name.toLowerCase() === currentProfile.name.toLowerCase();
    const pStreak = calculateDayStreak(p.dailyXpHistory).currentStreak;
    const pTotals = calculateXpWindowTotals(p);

    if (isOverall) {
      const isThisWeek = p.currentWeekKey === weekKey;
      const wXp = isThisWeek ? p.weeklyXp : 0;
      const wSec = isThisWeek ? p.weeklyStudySeconds : 0;
      const wCorr = isThisWeek ? p.weeklyQuestionsCorrect : 0;
      const wPlay = isThisWeek ? p.weeklyQuestionsPlayed : 0;
      const acc = wPlay > 0 ? Math.round((wCorr / wPlay) * 100) : 0;

      mapByNickname.set(p.name.toLowerCase(), {
        id: p.id,
        nickname: p.name,
        avatarEmoji: p.avatarEmoji,
        avatarBg: p.avatarBg,
        weeklyXp: wXp,
        monthlyXp: pTotals.last30DaysXp,
        totalXp: p.totalXp,
        dayStreak: Math.max(p.dayStreak || 0, pStreak),
        weeklyStudySeconds: wSec,
        weeklyQuestionsPlayed: wPlay,
        weeklyQuestionsCorrect: wCorr,
        weeklyAccuracyPct: acc,
        bestStreak: p.stats.bestStreak,
        isCurrentUser: isMe,
      });
    } else {
      const sp = p.subjectProgress?.[subjectScope];
      const isEnrolled = p.enrolledSubjectIds?.includes(subjectScope);
      if (!sp && !isEnrolled && !isMe) continue;

      const isThisWeek = sp?.currentWeekKey === weekKey;
      const wXp = isThisWeek ? sp?.weeklyXp || 0 : 0;
      const wSec = isThisWeek ? sp?.weeklyStudySeconds || 0 : 0;
      const wCorr = isThisWeek ? sp?.weeklyQuestionsCorrect || 0 : 0;
      const wPlay = isThisWeek ? sp?.weeklyQuestionsPlayed || 0 : 0;
      const acc = wPlay > 0 ? Math.round((wCorr / wPlay) * 100) : 0;

      mapByNickname.set(p.name.toLowerCase(), {
        id: p.id,
        nickname: p.name,
        avatarEmoji: p.avatarEmoji,
        avatarBg: p.avatarBg,
        weeklyXp: wXp,
        totalXp: sp?.totalXp || 0,
        dayStreak: Math.max(p.dayStreak || 0, pStreak),
        weeklyStudySeconds: wSec,
        weeklyQuestionsPlayed: wPlay,
        weeklyQuestionsCorrect: wCorr,
        weeklyAccuracyPct: acc,
        bestStreak: sp?.bestStreak || 0,
        isCurrentUser: isMe,
      });
    }
  }

  let isLiveCloud = false;

  if (client) {
    try {
      if (isOverall) {
        const { data, error } = await client
          .from('kid_profiles')
          .select('*')
          .order('weekly_xp', { ascending: false })
          .limit(50);

        if (!error && Array.isArray(data)) {
          isLiveCloud = true;
          const myStreak = calculateDayStreak(currentProfile.dailyXpHistory).currentStreak;
          const myTotals = calculateXpWindowTotals(currentProfile);

          for (const row of data) {
            const isThisWeek = row.current_week_key === weekKey;
            const wPlay = isThisWeek ? Number(row.weekly_questions_played || 0) : 0;
            const wCorr = isThisWeek ? Number(row.weekly_questions_correct || 0) : 0;
            const key = String(row.nickname || '').toLowerCase();
            const isMe = key === currentProfile.name.toLowerCase();
            const rowWeeklyXp = isThisWeek ? Number(row.weekly_xp || 0) : 0;
            const rowStudySec = isThisWeek ? Number(row.weekly_study_seconds || 0) : 0;
            const finalPlay = isMe
              ? Math.max(wPlay, currentProfile.weeklyQuestionsPlayed)
              : wPlay;
            const finalCorr = isMe
              ? Math.max(wCorr, currentProfile.weeklyQuestionsCorrect)
              : wCorr;
            const acc =
              finalPlay > 0 ? Math.round((finalCorr / finalPlay) * 100) : 0;

            mapByNickname.set(key, {
              id: String(row.id),
              nickname: String(row.nickname),
              avatarEmoji: String(row.avatar_emoji || '🦉'),
              avatarBg: String(row.avatar_bg || 'from-stone-200 to-stone-300'),
              weeklyXp: isMe
                ? Math.max(rowWeeklyXp, currentProfile.currentWeekKey === weekKey ? currentProfile.weeklyXp : 0)
                : rowWeeklyXp,
              monthlyXp: isMe
                ? Math.max(Number(row.monthly_xp || 0), myTotals.last30DaysXp)
                : Number(row.monthly_xp || 0),
              totalXp: isMe
                ? Math.max(Number(row.total_xp || 0), currentProfile.totalXp)
                : Number(row.total_xp || 0),
              dayStreak: isMe
                ? Math.max(Number(row.day_streak || 0), myStreak)
                : Number(row.day_streak || 0),
              weeklyStudySeconds: isMe
                ? Math.max(rowStudySec, currentProfile.weeklyStudySeconds)
                : rowStudySec,
              weeklyQuestionsPlayed: finalPlay,
              weeklyQuestionsCorrect: finalCorr,
              weeklyAccuracyPct: acc,
              bestStreak: isMe
                ? Math.max(Number(row.best_streak || 0), currentProfile.stats.bestStreak)
                : Number(row.best_streak || 0),
              isCurrentUser: isMe,
            });
          }
        }
      } else {
        const { data, error } = await client
          .from('kid_subject_progress')
          .select(
            'id, subject_id, current_week_key, weekly_xp, total_xp, weekly_study_seconds, weekly_questions_correct, weekly_questions_played, best_streak, kid_profiles(nickname, avatar_emoji, avatar_bg, day_streak)'
          )
          .eq('subject_id', subjectScope)
          .order('weekly_xp', { ascending: false })
          .limit(50);

        if (!error && Array.isArray(data)) {
          isLiveCloud = true;
          const mySubjWeekly =
            currentProfile.subjectProgress?.[subjectScope]?.currentWeekKey ===
            weekKey
              ? currentProfile.subjectProgress?.[subjectScope]?.weeklyXp || 0
              : 0;

          for (const row of data) {
            const profileJoin = Array.isArray(row.kid_profiles)
              ? row.kid_profiles[0]
              : row.kid_profiles;
            if (!profileJoin?.nickname) continue;

            const isThisWeek = row.current_week_key === weekKey;
            const wPlay = isThisWeek ? Number(row.weekly_questions_played || 0) : 0;
            const wCorr = isThisWeek ? Number(row.weekly_questions_correct || 0) : 0;
            const acc = wPlay > 0 ? Math.round((wCorr / wPlay) * 100) : 0;
            const key = String(profileJoin.nickname).toLowerCase();
            const isMe = key === currentProfile.name.toLowerCase();
            const rowWeeklyXp = isThisWeek ? Number(row.weekly_xp || 0) : 0;

            mapByNickname.set(key, {
              id: String(row.id),
              nickname: String(profileJoin.nickname),
              avatarEmoji: String(profileJoin.avatar_emoji || '🦉'),
              avatarBg: String(
                profileJoin.avatar_bg || 'from-stone-200 to-stone-300'
              ),
              weeklyXp: isMe ? Math.max(rowWeeklyXp, mySubjWeekly) : rowWeeklyXp,
              totalXp: Number(row.total_xp || 0),
              dayStreak: Number(profileJoin.day_streak || 0),
              weeklyStudySeconds: isThisWeek
                ? Number(row.weekly_study_seconds || 0)
                : 0,
              weeklyQuestionsPlayed: wPlay,
              weeklyQuestionsCorrect: wCorr,
              weeklyAccuracyPct: acc,
              bestStreak: Number(row.best_streak || 0),
              isCurrentUser: isMe,
            });
          }
        }
      }
    } catch {
      // fallback to local entries
    }
  }

  const entries = Array.from(mapByNickname.values()).sort(
    (a, b) =>
      b.weeklyXp - a.weeklyXp ||
      b.totalXp - a.totalXp ||
      b.weeklyAccuracyPct - a.weeklyAccuracyPct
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
      subjectId: normalizeLegacySubjectId(
        String(row.subject_id),
        String(row.category || '')
      ),
      category: String(row.category),
      question: String(row.question),
      clues: row.clues || undefined,
      answer: String(row.answer),
      acceptable: Array.isArray(row.acceptable)
        ? row.acceptable.map(String)
        : [],
      explainer: row.explainer || undefined,
      isCustom: true,
      createdByEmail: row.created_by_email ? String(row.created_by_email) : undefined,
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
    created_by_email: coachUser.email || null,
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

// ============================================================================
// School Team RBAC (Admin / Coach Allowlist), Global Program Settings & Roster
// ============================================================================

export const DEFAULT_PROGRAM_SETTINGS: ProgramSettings = {
  programName: 'School Quiz Team',
  defaultReadingSpeedWpm: 165,
  defaultAnswerTimerSeconds: 7,
  defaultClueStyle: 'pyramidal',
  showPaceBots: false,
  requireJoinCode: false,
};

export async function fetchProgramSettings(
  settings?: ParentSettings
): Promise<ProgramSettings> {
  const client = getSupabaseClient(settings);
  if (!client) return DEFAULT_PROGRAM_SETTINGS;

  try {
    const { data, error } = await client
      .from('program_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) return DEFAULT_PROGRAM_SETTINGS;

    return {
      programName: String(data.program_name || 'School Quiz Team'),
      defaultReadingSpeedWpm: Number(data.default_reading_speed_wpm || 165),
      defaultAnswerTimerSeconds: Number(data.default_answer_timer_seconds || 7),
      defaultClueStyle:
        data.default_clue_style === 'bronze-only' ? 'bronze-only' : 'pyramidal',
      showPaceBots: Boolean(data.show_pace_bots ?? true),
      requireJoinCode: Boolean(data.require_join_code ?? false),
      updatedBy: data.updated_by ? String(data.updated_by) : undefined,
      updatedAt: data.updated_at ? String(data.updated_at) : undefined,
    };
  } catch {
    return DEFAULT_PROGRAM_SETTINGS;
  }
}

export async function fetchAdminJoinCode(
  settings?: ParentSettings
): Promise<string> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return '';

  try {
    const { data } = await coachClient
      .from('program_admin_config')
      .select('join_code')
      .eq('id', 1)
      .maybeSingle();
    return data?.join_code ? String(data.join_code) : '';
  } catch {
    return '';
  }
}

export async function updateProgramSettingsSupabase(
  next: ProgramSettings,
  joinCode: string | undefined,
  updatedByEmail: string,
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) {
    return { ok: false, error: 'Coach client not configured.' };
  }

  const now = new Date().toISOString();
  const { error } = await coachClient.from('program_settings').upsert(
    {
      id: 1,
      program_name: next.programName.trim() || 'School Quiz Team',
      default_reading_speed_wpm: next.defaultReadingSpeedWpm,
      default_answer_timer_seconds: next.defaultAnswerTimerSeconds,
      default_clue_style: next.defaultClueStyle,
      show_pace_bots: next.showPaceBots,
      require_join_code: next.requireJoinCode,
      updated_by: updatedByEmail,
      updated_at: now,
    },
    { onConflict: 'id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  if (joinCode !== undefined) {
    const { error: secretErr } = await coachClient
      .from('program_admin_config')
      .upsert(
        {
          id: 1,
          join_code: joinCode.trim(),
          updated_by: updatedByEmail,
          updated_at: now,
        },
        { onConflict: 'id' }
      );
    if (secretErr) {
      return { ok: false, error: secretErr.message };
    }
  }

  return { ok: true };
}

export async function verifySchoolJoinCodeSupabase(
  candidate: string,
  settings?: ParentSettings
): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return true;

  try {
    const { data, error } = await client.rpc('verify_school_join_code', {
      candidate: candidate.trim(),
    });
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

export async function fetchCoachMembership(
  email: string,
  settings?: ParentSettings
): Promise<{
  approved: boolean;
  role?: CoachRole;
  displayName?: string;
}> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient || !email) return { approved: false };

  try {
    const { data, error } = await coachClient
      .from('coach_roster')
      .select('email, role, display_name')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (error || !data) return { approved: false };

    return {
      approved: true,
      role: data.role === 'admin' ? 'admin' : 'coach',
      displayName: data.display_name ? String(data.display_name) : '',
    };
  } catch {
    return { approved: false };
  }
}

export async function fetchCoachRoster(
  settings?: ParentSettings
): Promise<CoachRosterMember[]> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return [];

  try {
    const { data, error } = await coachClient
      .from('coach_roster')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data)) return [];

    return data.map((row) => ({
      email: String(row.email),
      role: row.role === 'admin' ? 'admin' : 'coach',
      displayName: String(row.display_name || ''),
      invitedBy: row.invited_by ? String(row.invited_by) : undefined,
      createdAt: row.created_at ? String(row.created_at) : undefined,
    }));
  } catch {
    return [];
  }
}

export async function inviteCoachSupabase(
  email: string,
  displayName: string,
  invitedBy: string,
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return { ok: false, error: 'Coach client not configured.' };

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const { error } = await coachClient.from('coach_roster').upsert(
    {
      email: cleanEmail,
      role: 'coach',
      display_name: displayName.trim() || cleanEmail.split('@')[0],
      invited_by: invitedBy,
    },
    { onConflict: 'email' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function removeCoachSupabase(
  email: string,
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return { ok: false, error: 'Coach client not configured.' };

  const { error } = await coachClient
    .from('coach_roster')
    .delete()
    .eq('email', email.trim().toLowerCase());

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchAllSchoolStudents(
  settings?: ParentSettings
): Promise<CoachStudentRecord[]> {
  const coachClient = getCoachSupabaseClient(settings);
  const client = coachClient || getSupabaseClient(settings);
  if (!client) return [];

  try {
    const weekKey = getCurrentWeekKey();
    const [{ data: profiles, error: profErr }, { data: subjRows }] =
      await Promise.all([
        client
          .from('kid_profiles')
          .select('*')
          .order('weekly_xp', { ascending: false }),
        client.from('kid_subject_progress').select('*'),
      ]);

    if (profErr || !Array.isArray(profiles)) return [];

    const subjectsByProfile = new Map<string, CoachStudentSubjectRow[]>();
    if (Array.isArray(subjRows)) {
      for (const row of subjRows) {
        const pid = String(row.profile_id);
        const isThisWeek = row.current_week_key === weekKey;
        const list = subjectsByProfile.get(pid) || [];
        list.push({
          subjectId: normalizeLegacySubjectId(String(row.subject_id)),
          isEnrolled: Boolean(row.is_enrolled),
          preferredClueStyle:
            row.preferred_clue_style === 'bronze-only'
              ? 'bronze-only'
              : 'pyramidal',
          weeklyXp: isThisWeek ? Number(row.weekly_xp || 0) : 0,
          totalXp: Number(row.total_xp || 0),
          weeklyStudySeconds: isThisWeek
            ? Number(row.weekly_study_seconds || 0)
            : 0,
          weeklyQuestionsCorrect: isThisWeek
            ? Number(row.weekly_questions_correct || 0)
            : 0,
          weeklyQuestionsPlayed: isThisWeek
            ? Number(row.weekly_questions_played || 0)
            : 0,
          bestStreak: Number(row.best_streak || 0),
        });
        subjectsByProfile.set(pid, list);
      }
    }

    return profiles.map((p) => {
      const isThisWeek = p.current_week_key === weekKey;
      const pid = String(p.id);
      return {
        id: pid,
        userId: String(p.user_id),
        nickname: String(p.nickname),
        avatarEmoji: String(p.avatar_emoji || '🦉'),
        avatarBg: String(p.avatar_bg || 'from-stone-200 to-stone-300'),
        totalXp: Number(p.total_xp || 0),
        totalPoints: Number(p.total_points || 0),
        currentWeekKey: String(p.current_week_key || weekKey),
        weeklyXp: isThisWeek ? Number(p.weekly_xp || 0) : 0,
        weeklyStudySeconds: isThisWeek
          ? Number(p.weekly_study_seconds || 0)
          : 0,
        weeklyQuestionsCorrect: isThisWeek
          ? Number(p.weekly_questions_correct || 0)
          : 0,
        weeklyQuestionsPlayed: isThisWeek
          ? Number(p.weekly_questions_played || 0)
          : 0,
        bestStreak: Number(p.best_streak || 0),
        updatedAt: String(p.updated_at || p.created_at || ''),
        subjects: subjectsByProfile.get(pid) || [],
      };
    });
  } catch {
    return [];
  }
}

export async function deleteStudentProfileAdminSupabase(
  profileId: string,
  settings?: ParentSettings
): Promise<{ ok: boolean; error?: string }> {
  const coachClient = getCoachSupabaseClient(settings);
  if (!coachClient) return { ok: false, error: 'Coach client not configured.' };

  const { error } = await coachClient
    .from('kid_profiles')
    .delete()
    .eq('id', profileId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
