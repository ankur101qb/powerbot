import React, { useState } from 'react';
import {
  CheckCircle2,
  Dices,
  KeyRound,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ParentSettings, PlayerProfile } from '../../types/game';
import { DEFAULT_PLAYER_PROFILE } from '../../utils/storage';
import {
  isSupabaseConfigured,
  loginWithAvatarPasscodeSupabase,
  syncProfileToSupabase,
} from '../../utils/supabaseClient';
import { getCurrentWeekKey, getTodayDateKey } from '../../utils/xpEngine';

interface AvatarAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: PlayerProfile;
  savedRoster: PlayerProfile[];
  settings: ParentSettings;
  onSelectProfile: (profile: PlayerProfile) => void;
}

const AVATAR_EMOJIS = [
  '🦊',
  '🐼',
  '🦁',
  '🦉',
  '🐬',
  '🦄',
  '🦖',
  '🚀',
  '⚡',
  '🌟',
  '🐉',
  '🐙',
  '🦋',
  '🐯',
  '🐨',
  '🤖',
];

const AVATAR_BACKGROUNDS = [
  { label: 'Sunset', value: 'from-amber-400 to-orange-500' },
  { label: 'Ocean', value: 'from-cyan-400 to-blue-600' },
  { label: 'Emerald', value: 'from-emerald-400 to-teal-600' },
  { label: 'Galaxy', value: 'from-purple-500 to-indigo-600' },
  { label: 'Supernova', value: 'from-rose-400 to-pink-600' },
];

const PASSCODE_EMOJIS = ['🍕', '🚀', '🌈', '⚡', '🦖', '💎', '🎸', '🍦'];

const ADJECTIVES = [
  'Cosmic',
  'Swift',
  'Clever',
  'Nova',
  'Golden',
  'Quantum',
  'Starlight',
  'Turbo',
  'Brave',
  'Solar',
];
const NOUNS = [
  'Fox',
  'Falcon',
  'Panda',
  'Voyager',
  'Comet',
  'Owl',
  'Dragon',
  'Dolphin',
  'Phoenix',
  'Explorer',
];

export const AvatarAuthModal: React.FC<AvatarAuthModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  savedRoster,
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
    currentProfile.avatarEmoji || '🦊'
  );
  const [selectedBg, setSelectedBg] = useState<string>(
    currentProfile.avatarBg || AVATAR_BACKGROUNDS[0].value
  );
  const [passcodeSeq, setPasscodeSeq] = useState<string[]>(['🚀', '🌈', '⚡', '🦖']);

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
        text: 'Pick a nickname with at least 2 characters!',
      });
      return;
    }
    if (passcodeSeq.length !== 4) {
      setStatusMessage({
        type: 'error',
        text: 'Tap 4 emojis to set your Secret Passcode!',
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    const isUpdatingCurrent =
      currentProfile.isRegistered &&
      currentProfile.name.toLowerCase() === cleanName.toLowerCase();

    const baseProfile: PlayerProfile = isUpdatingCurrent
      ? currentProfile
      : {
          ...DEFAULT_PLAYER_PROFILE,
          id: `kid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          todayDateKey: getTodayDateKey(),
          currentWeekKey: getCurrentWeekKey(),
          // Preserve any XP/points earned as a guest before signing up!
          totalPoints: !currentProfile.isRegistered
            ? currentProfile.totalPoints
            : 0,
          totalXp: !currentProfile.isRegistered ? currentProfile.totalXp : 0,
          todayXp: !currentProfile.isRegistered ? currentProfile.todayXp : 0,
          weeklyXp: !currentProfile.isRegistered ? currentProfile.weeklyXp : 0,
          weeklyStudySeconds: !currentProfile.isRegistered
            ? currentProfile.weeklyStudySeconds
            : 0,
        };

    const newProfile: PlayerProfile = {
      ...baseProfile,
      name: cleanName,
      avatarEmoji: selectedEmoji,
      avatarBg: selectedBg,
      emojiPasscode: passcodeSeq.join(''),
      isRegistered: true,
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

    // 1. Check local roster first
    const localMatch = savedRoster.find(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (localMatch && (!localMatch.emojiPasscode || localMatch.emojiPasscode === code)) {
      onSelectProfile(localMatch);
      onClose();
      return;
    }

    // 2. Check Supabase cloud
    setIsLoading(true);
    setStatusMessage(null);
    const res = await loginWithAvatarPasscodeSupabase(cleanName, code, settings);
    setIsLoading(false);

    if (!res.ok || !res.cloudProfile) {
      setStatusMessage({
        type: 'error',
        text: res.error || 'Could not find that Explorer profile.',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-xl font-extrabold text-white">
              Explorer Avatar & Profile
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setStatusMessage(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'signup'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Create / Customize Avatar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setStatusMessage(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Switch Explorer</span>
          </button>
        </div>

        {mode === 'signup' ? (
          <form onSubmit={handleSaveNewAvatar} className="space-y-4">
            {/* Live Avatar Preview */}
            <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950 p-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${selectedBg} text-4xl shadow-lg`}
              >
                {selectedEmoji}
              </div>
              <div className="flex-1 space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Explorer Nickname (No real name needed!)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g., CosmicFox42"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={rollRandomNickname}
                    title="Roll Fun Nickname"
                    className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-slate-700"
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Pick Avatar Emoji */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                1. Choose Your Avatar
              </label>
              <div className="grid grid-cols-8 gap-1.5">
                {AVATAR_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`flex h-10 items-center justify-center rounded-xl border text-xl transition ${
                      selectedEmoji === emoji
                        ? 'border-amber-400 bg-amber-400/20 scale-105'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Pick Color Theme */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                2. Avatar Color Badge
              </label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.value}
                    type="button"
                    onClick={() => setSelectedBg(bg.value)}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      selectedBg === bg.value
                        ? 'border-white bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400'
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full bg-gradient-to-br ${bg.value}`}
                    />
                    <span>{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Emoji Secret Passcode */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                  <span>3. Secret 4-Emoji Passcode (for logging in anywhere)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPasscodeSeq([])}
                  className="text-[11px] font-bold text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 py-1">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="flex h-10 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-xl"
                  >
                    {passcodeSeq[slot] || '•'}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-8 gap-1.5 pt-1">
                {PASSCODE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleTapEmojiForSignup(em)}
                    className="flex h-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-lg hover:border-amber-400/50 active:scale-95"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {statusMessage && (
              <div
                className={`rounded-xl border p-3 text-xs font-bold ${
                  statusMessage.type === 'success'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-amber-400 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              {isLoading ? 'Saving Explorer...' : 'Save Avatar & Join Leaderboard!'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Saved Profiles on This Device */}
            {savedRoster.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-400">
                  Saved Explorers on This Device (Click to Switch):
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {savedRoster.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProfile(p);
                        onClose();
                      }}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        p.name.toLowerCase() ===
                        currentProfile.name.toLowerCase()
                          ? 'border-amber-400 bg-slate-800/90'
                          : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${p.avatarBg} text-2xl`}
                      >
                        {p.avatarEmoji}
                      </div>
                      <div>
                        <div className="font-display text-sm font-bold text-white">
                          {p.name}
                        </div>
                        <div className="text-xs font-semibold text-amber-300">
                          {p.weeklyXp} Weekly XP • {p.totalPoints} pts
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Cloud / Passcode Sign-In */}
            <form
              onSubmit={handleCloudLogin}
              className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-4"
            >
              <div className="text-xs font-bold text-slate-300">
                Sign In with Nickname & 4-Emoji Passcode:
              </div>
              <input
                type="text"
                required
                value={loginNickname}
                onChange={(e) => setLoginNickname(e.target.value)}
                placeholder="Your Explorer Nickname..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
              />

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Tap your 4-Emoji Passcode:</span>
                <button
                  type="button"
                  onClick={() => setLoginPasscodeSeq([])}
                  className="hover:text-white"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center justify-center gap-2">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="flex h-10 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-xl"
                  >
                    {loginPasscodeSeq[slot] || '•'}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-8 gap-1.5">
                {PASSCODE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleTapEmojiForLogin(em)}
                    className="flex h-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-lg hover:border-amber-400/50"
                  >
                    {em}
                  </button>
                ))}
              </div>

              {statusMessage && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-xs font-bold text-rose-200">
                  {statusMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-amber-400 py-2.5 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                {isLoading ? 'Loading Explorer...' : 'Load Explorer Profile'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
