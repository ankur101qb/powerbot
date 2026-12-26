import React, { useState } from 'react';
import { Check, Dices, X } from 'lucide-react';
import { ParentSettings, PlayerProfile, SubjectPack } from '../../types/game';
import {
  createDefaultSubjectProgress,
  DEFAULT_PLAYER_PROFILE,
} from '../../utils/storage';
import {
  isSupabaseConfigured,
  loginWithAvatarPasscodeSupabase,
  syncProfileToSupabase,
  verifySchoolJoinCodeSupabase,
} from '../../utils/supabaseClient';
import { getCurrentWeekKey, getTodayDateKey } from '../../utils/xpEngine';

interface AvatarAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: PlayerProfile;
  savedRoster: PlayerProfile[];
  subjects: SubjectPack[];
  requireJoinCode: boolean;
  programName: string;
  settings: ParentSettings;
  onSelectProfile: (profile: PlayerProfile) => void;
}

const AVATAR_EMOJIS = [
  '🦉',
  '🦊',
  '🐼',
  '🦁',
  '🐬',
  '🦋',
  '🐢',
  '🌿',
  '🎨',
  '🎻',
  '📚',
  '🧭',
  '🏛️',
  '🌍',
  '⭐',
  '🪁',
];

const AVATAR_BACKGROUNDS = [
  { label: 'Stone', value: 'from-stone-200 to-stone-300' },
  { label: 'Sage', value: 'from-emerald-100 to-teal-200' },
  { label: 'Sand', value: 'from-amber-100 to-orange-200' },
  { label: 'Mist', value: 'from-sky-100 to-slate-200' },
  { label: 'Blush', value: 'from-rose-100 to-stone-200' },
];

const PASSCODE_EMOJIS = ['🍕', '🚀', '🌈', '⚡', '🦖', '💎', '🎸', '🍦'];

const ADJECTIVES = [
  'Curious',
  'Clever',
  'Quiet',
  'Swift',
  'Bright',
  'Steady',
  'Silver',
  'Golden',
  'Calm',
  'Kind',
];
const NOUNS = [
  'Owl',
  'Fox',
  'Finch',
  'Heron',
  'Otter',
  'Panda',
  'Falcon',
  'Badger',
  'Robin',
  'Sparrow',
];

export const AvatarAuthModal: React.FC<AvatarAuthModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  savedRoster,
  subjects,
  requireJoinCode,
  programName,
  settings,
  onSelectProfile,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>(
    currentProfile.isRegistered ? 'login' : 'signup'
  );

  // Sign-Up / Edit State
  const [nickname, setNickname] = useState<string>(
    currentProfile.isRegistered ? currentProfile.name : ''
  );
  const [selectedEmoji, setSelectedEmoji] = useState<string>(
    currentProfile.avatarEmoji || '🦉'
  );
  const [selectedBg, setSelectedBg] = useState<string>(
    currentProfile.avatarBg || AVATAR_BACKGROUNDS[0].value
  );
  const [passcodeSeq, setPasscodeSeq] = useState<string[]>([
    '🚀',
    '🌈',
    '⚡',
    '🦖',
  ]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
    currentProfile.enrolledSubjectIds.length > 0
      ? currentProfile.enrolledSubjectIds
      : ['history']
  );
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');

  // Login State
  const [loginNickname, setLoginNickname] = useState<string>('');
  const [loginPasscodeSeq, setLoginPasscodeSeq] = useState<string[]>([]);

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const rollRandomNickname = () => {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 89);
    setNickname(`${adj}${noun}${num}`);
  };

  const handleTapEmojiForSignup = (emoji: string) => {
    setPasscodeSeq((prev) => {
      if (prev.length >= 4) return [emoji];
      return [...prev, emoji];
    });
  };

  const handleTapEmojiForLogin = (emoji: string) => {
    setLoginPasscodeSeq((prev) => {
      if (prev.length >= 4) return [emoji];
      return [...prev, emoji];
    });
  };

  const handleSaveNewAvatar = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    if (cleanName.length < 2) {
      setStatusMessage({
        type: 'error',
        text: 'Pick a nickname with at least 2 characters.',
      });
      return;
    }
    if (passcodeSeq.length !== 4) {
      setStatusMessage({
        type: 'error',
        text: 'Choose 4 emojis for your passcode.',
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    const isUpdatingCurrent =
      currentProfile.isRegistered &&
      currentProfile.name.toLowerCase() === cleanName.toLowerCase();

    if (!isUpdatingCurrent && requireJoinCode && isSupabaseConfigured(settings)) {
      const validCode = await verifySchoolJoinCodeSupabase(
        joinCodeInput,
        settings
      );
      if (!validCode) {
        setIsLoading(false);
        setStatusMessage({
          type: 'error',
          text: 'Incorrect school join code. Please check with your coach.',
        });
        return;
      }
    }

    const baseProfile: PlayerProfile = isUpdatingCurrent
      ? currentProfile
      : {
          ...DEFAULT_PLAYER_PROFILE,
          id: `kid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          todayDateKey: getTodayDateKey(),
          currentWeekKey: getCurrentWeekKey(),
          totalPoints: !currentProfile.isRegistered
            ? currentProfile.totalPoints
            : 0,
          totalXp: !currentProfile.isRegistered ? currentProfile.totalXp : 0,
          todayXp: !currentProfile.isRegistered ? currentProfile.todayXp : 0,
          dailyXpHistory: !currentProfile.isRegistered
            ? currentProfile.dailyXpHistory || {}
            : {},
          dayStreak: !currentProfile.isRegistered ? currentProfile.dayStreak || 0 : 0,
          bestDayStreak: !currentProfile.isRegistered
            ? currentProfile.bestDayStreak || 0
            : 0,
          weeklyXp: !currentProfile.isRegistered ? currentProfile.weeklyXp : 0,
          weeklyStudySeconds: !currentProfile.isRegistered
            ? currentProfile.weeklyStudySeconds
            : 0,
          subjectProgress: !currentProfile.isRegistered
            ? currentProfile.subjectProgress
            : {},
        };

    const nextSubjectProgress = { ...(baseProfile.subjectProgress || {}) };
    const finalEnrolled =
      selectedSubjectIds.length > 0
        ? selectedSubjectIds
        : baseProfile.enrolledSubjectIds;
    for (const id of Object.keys(nextSubjectProgress)) {
      nextSubjectProgress[id] = {
        ...nextSubjectProgress[id],
        isEnrolled: finalEnrolled.includes(id),
      };
    }
    for (const id of finalEnrolled) {
      if (!nextSubjectProgress[id]) {
        nextSubjectProgress[id] = createDefaultSubjectProgress(id, true);
      } else {
        nextSubjectProgress[id] = {
          ...nextSubjectProgress[id],
          isEnrolled: true,
        };
      }
    }

    const newProfile: PlayerProfile = {
      ...baseProfile,
      name: cleanName,
      avatarEmoji: selectedEmoji,
      avatarBg: selectedBg,
      emojiPasscode: passcodeSeq.join(''),
      isRegistered: true,
      enrolledSubjectIds: finalEnrolled,
      activeSubjectId:
        baseProfile.activeSubjectId &&
        finalEnrolled.includes(baseProfile.activeSubjectId)
          ? baseProfile.activeSubjectId
          : finalEnrolled[0] || '',
      subjectProgress: nextSubjectProgress,
    };

    if (isSupabaseConfigured(settings)) {
      const syncRes = await syncProfileToSupabase(newProfile, settings);
      if (!syncRes.ok && syncRes.error) {
        setIsLoading(false);
        setStatusMessage({
          type: 'error',
          text: syncRes.error,
        });
        return;
      }
    }

    onSelectProfile(newProfile);
    setIsLoading(false);
    onClose();
  };

  const handleCloudLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginNickname.trim();
    if (!cleanName) return;

    const code = loginPasscodeSeq.join('');

    const localMatch = savedRoster.find(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (
      localMatch &&
      (!localMatch.emojiPasscode || localMatch.emojiPasscode === code)
    ) {
      onSelectProfile(localMatch);
      onClose();
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);
    const res = await loginWithAvatarPasscodeSupabase(cleanName, code, settings);
    setIsLoading(false);

    if (!res.ok || !res.cloudProfile) {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Could not find that profile.',
      });
      return;
    }

    const merged: PlayerProfile = {
      ...DEFAULT_PLAYER_PROFILE,
      ...res.cloudProfile,
      isRegistered: true,
    };
    onSelectProfile(merged);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/25 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-3.5">
          <h2 className="font-serif text-xl font-medium text-stone-900">
            Player Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-[#FAF9F6] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setStatusMessage(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === 'signup'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Create / Edit
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setStatusMessage(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === 'login'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Switch Profile
          </button>
        </div>

        {mode === 'signup' ? (
          <form onSubmit={handleSaveNewAvatar} className="space-y-4">
            {/* Avatar Preview + Nickname */}
            <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${selectedBg} text-2xl`}
              >
                {selectedEmoji}
              </div>
              <div className="flex-1 space-y-1">
                <label className="block text-xs text-stone-500">
                  Nickname (no real name needed)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g., CleverOwl42"
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={rollRandomNickname}
                    title="Suggest a nickname"
                    aria-label="Suggest a nickname"
                    className="rounded-lg border border-stone-200 bg-white px-2.5 text-stone-500 transition hover:border-stone-300 hover:text-stone-800"
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Avatar Picker */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-600">
                Avatar
              </label>
              <div className="grid grid-cols-8 gap-1.5">
                {AVATAR_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`flex h-9 items-center justify-center rounded-lg border text-lg transition ${
                      selectedEmoji === emoji
                        ? 'border-[#2F5D50] bg-[#EEF4F1]'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-stone-300'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Background Tint */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-600">
                Backdrop
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.value}
                    type="button"
                    onClick={() => setSelectedBg(bg.value)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                      selectedBg === bg.value
                        ? 'border-stone-900 bg-stone-900 text-[#FAF9F6]'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${bg.value} border border-black/10`}
                    />
                    <span>{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Enrolled Subjects */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-stone-600">
                Enrolled subjects
              </label>
              <div className="flex flex-wrap gap-1.5">
                {subjects.map((subj) => {
                  const active = selectedSubjectIds.includes(subj.id);
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() =>
                        setSelectedSubjectIds((prev) =>
                          prev.includes(subj.id)
                            ? prev.filter((id) => id !== subj.id)
                            : [...prev, subj.id]
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition ${
                        active
                          ? 'border-[#2F5D50] bg-[#EEF4F1] font-medium text-[#2F5D50]'
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{subj.shortName || subj.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional School Join Code (only for brand-new student profiles when enabled by Admin) */}
            {requireJoinCode &&
              !(
                currentProfile.isRegistered &&
                currentProfile.name.toLowerCase() ===
                  nickname.trim().toLowerCase()
              ) && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-stone-600">
                    School join code ({programName})
                  </label>
                  <input
                    type="text"
                    required
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="Enter code from your coach..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 font-mono text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

            {/* 4-Emoji Passcode */}
            <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-600">
                  4-emoji passcode (to sign in on another device)
                </label>
                <button
                  type="button"
                  onClick={() => setPasscodeSeq([])}
                  className="text-[11px] text-stone-400 hover:text-stone-700"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center justify-center gap-2">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="flex h-10 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-lg text-stone-400"
                  >
                    {passcodeSeq[slot] || '·'}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {PASSCODE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleTapEmojiForSignup(em)}
                    className="flex h-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-base transition hover:border-stone-400"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {statusMessage && (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  statusMessage.type === 'success'
                    ? 'border-[#2F5D50]/25 bg-[#EEF4F1] text-[#2F5D50]'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Saved Profiles on This Device */}
            {savedRoster.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs text-stone-500">On this device</div>
                <div className="divide-y divide-stone-200/80 overflow-hidden rounded-xl border border-stone-200 bg-white">
                  {savedRoster.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProfile(p);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-[#FAF9F6] ${
                        p.name.toLowerCase() ===
                        currentProfile.name.toLowerCase()
                          ? 'bg-[#EEF4F1]/60'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${p.avatarBg} text-base`}
                        >
                          {p.avatarEmoji}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-stone-900">
                            {p.name}
                          </div>
                          <div className="font-mono text-[11px] text-stone-400">
                            {p.weeklyXp} weekly XP · {p.totalPoints} pts
                          </div>
                        </div>
                      </div>
                      {p.name.toLowerCase() ===
                        currentProfile.name.toLowerCase() && (
                        <span className="text-[11px] font-medium text-[#2F5D50]">
                          Active
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Cloud / Passcode Sign-In */}
            <form
              onSubmit={handleCloudLogin}
              className="space-y-3 rounded-xl border border-stone-200 bg-[#FAF9F6] p-4"
            >
              <div className="text-xs font-medium text-stone-700">
                Sign in with nickname &amp; passcode
              </div>
              <input
                type="text"
                required
                value={loginNickname}
                onChange={(e) => setLoginNickname(e.target.value)}
                placeholder="Nickname..."
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#2F5D50] focus:outline-none"
              />

              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>4-emoji passcode</span>
                <button
                  type="button"
                  onClick={() => setLoginPasscodeSeq([])}
                  className="hover:text-stone-800"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center justify-center gap-2">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="flex h-10 w-11 items-center justify-center rounded-lg border border-stone-200 bg-white text-lg text-stone-400"
                  >
                    {loginPasscodeSeq[slot] || '·'}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {PASSCODE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleTapEmojiForLogin(em)}
                    className="flex h-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-base hover:border-stone-400"
                  >
                    {em}
                  </button>
                ))}
              </div>

              {statusMessage && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                  {statusMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-stone-900 py-2.5 text-xs font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-50"
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
