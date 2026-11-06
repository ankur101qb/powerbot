import React, { useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { ParentSettings } from '../../types/game';
import { getCoachSupabaseClient } from '../../utils/supabaseClient';

interface CoachAuthGuardProps {
  settings: ParentSettings;
  children: React.ReactNode;
}

export const CoachAuthGuard: React.FC<CoachAuthGuardProps> = ({
  settings,
  children,
}) => {
  const [coachUser, setCoachUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    const client = getCoachSupabaseClient(settings);
    if (!client) {
      setCheckingSession(false);
      return;
    }

    let mounted = true;

    client.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const u = data?.user ?? null;
      // Ensure it's a real parent/coach email, not a synthetic kid avatar account
      if (u && !u.email?.endsWith('@explorer.powerbot.app')) {
        setCoachUser(u);
      } else {
        setCoachUser(null);
      }
      setCheckingSession(false);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const u = session?.user ?? null;
      if (u && !u.email?.endsWith('@explorer.powerbot.app')) {
        setCoachUser(u);
      } else {
        setCoachUser(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getCoachSupabaseClient(settings);
    if (!client) {
      setErrorMessage('Supabase client is not configured.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      if (authMode === 'signin') {
        const { data, error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        } else if (data?.user) {
          setCoachUser(data.user);
        }
      } else {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        } else if (data?.user) {
          setCoachUser(data.user);
          setInfoMessage('Coach account created and signed in!');
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Authentication failed.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const client = getCoachSupabaseClient(settings);
    if (client) {
      await client.auth.signOut();
    }
    setCoachUser(null);
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="mt-3 text-xs font-bold">
          Verifying Supabase Coach Session...
        </p>
      </div>
    );
  }

  // Protected Route Gate: Require Parent / Coach Supabase Auth
  if (!coachUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400 border border-amber-400/30">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                Protected Route • Supabase Auth
              </span>
              <h1 className="font-display text-xl font-extrabold text-white">
                Parent / Coach Corner
              </h1>
              <p className="text-xs text-slate-400">
                Sign in to manage Question Banks, AI generators, and settings.
              </p>
            </div>
          </div>

          {/* Toggle Sign In / Sign Up */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                authMode === 'signin'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Coach Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                authMode === 'signup'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Coach Account</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Parent / Coach Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Password (min 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs font-bold text-rose-200">
                {errorMessage}
              </div>
            )}

            {infoMessage && (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                <span>{infoMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : authMode === 'signin' ? (
                <span>Unlock Parent / Coach Studio</span>
              ) : (
                <span>Create Coach Account & Unlock</span>
              )}
            </button>
          </form>

          <p className="text-center text-[11px] text-slate-500">
            Your child’s Explorer Avatar remains signed in separately for gameplay and leaderboards.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Authenticated Coach Session Banner */}
      <div className="mx-auto max-w-4xl px-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-300 font-bold">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Coach Authenticated: {coachUser.email}</span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 font-bold text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock Coach Corner</span>
          </button>
        </div>
      </div>

      {children}
    </div>
  );
};
