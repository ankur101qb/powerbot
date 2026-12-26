import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { CoachRole, ParentSettings } from '../../types/game';
import {
  fetchCoachMembership,
  getCoachSupabaseClient,
} from '../../utils/supabaseClient';

export interface VerifiedCoachSession {
  email: string;
  role: CoachRole;
  displayName: string;
}

interface CoachAuthGuardProps {
  settings: ParentSettings;
  children: (session: VerifiedCoachSession) => React.ReactNode;
}

export const CoachAuthGuard: React.FC<CoachAuthGuardProps> = ({
  settings,
  children,
}) => {
  const [coachSession, setCoachSession] = useState<VerifiedCoachSession | null>(
    null
  );
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const verifyRosterAccess = useCallback(
    async (userEmail: string | undefined): Promise<VerifiedCoachSession | null> => {
      if (!userEmail || userEmail.endsWith('@explorer.powerbot.app')) {
        return null;
      }
      const membership = await fetchCoachMembership(userEmail, settings);
      if (!membership.approved || !membership.role) {
        return null;
      }
      return {
        email: userEmail.toLowerCase(),
        role: membership.role,
        displayName: membership.displayName || userEmail.split('@')[0],
      };
    },
    [settings]
  );

  useEffect(() => {
    const client = getCoachSupabaseClient(settings);
    if (!client) {
      setCheckingSession(false);
      return;
    }

    let mounted = true;

    client.auth.getUser().then(async ({ data }) => {
      if (!mounted) return;
      const verified = await verifyRosterAccess(data?.user?.email);
      if (!mounted) return;
      if (!verified && data?.user) {
        await client.auth.signOut();
      }
      setCoachSession(verified);
      setCheckingSession(false);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (!session?.user) {
        setCoachSession(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [settings, verifyRosterAccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getCoachSupabaseClient(settings);
    if (!client) {
      setErrorMessage('Cloud authentication is not configured.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      let signedInEmail: string | undefined;

      if (authMode === 'signin') {
        const { data, error } = await client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        signedInEmail = data?.user?.email;
      } else {
        const { data, error } = await client.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        signedInEmail = data?.user?.email;
      }

      const verified = await verifyRosterAccess(signedInEmail);
      if (!verified) {
        await client.auth.signOut();
        setCoachSession(null);
        setErrorMessage(
          'This email is not on the invited coach list. Ask your program admin to invite your email first.'
        );
        return;
      }

      setCoachSession(verified);
      if (authMode === 'signup') {
        setInfoMessage('Coach invite activated.');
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
    setCoachSession(null);
  };

  if (checkingSession) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-stone-400">
        <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
        <p className="mt-3 text-xs">Checking coach session...</p>
      </div>
    );
  }

  if (!coachSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-6">
          <div className="space-y-1">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400">
              Invite-Only Access
            </div>
            <h1 className="font-serif text-2xl font-medium text-stone-900">
              Coach Studio
            </h1>
            <p className="text-sm text-stone-500">
              For invited parent coaches and program admins to review student progress and contribute questions.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-[#FAF9F6] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setErrorMessage(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                authMode === 'signin'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Sign in
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setErrorMessage(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-medium transition ${
                authMode === 'signup'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Activate invite
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600">
                Invited email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coach@example.com"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-600">
                {authMode === 'signup' ? 'Choose a password' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#2F5D50] focus:bg-white focus:outline-none"
              />
            </div>

            {errorMessage && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-700">
                {errorMessage}
              </div>
            )}

            {infoMessage && (
              <div className="rounded-xl border border-[#2F5D50]/25 bg-[#EEF4F1] p-3 text-xs text-[#2F5D50]">
                {infoMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-stone-800 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : authMode === 'signin' ? (
                <span>Sign in</span>
              ) : (
                <span>Activate coach account</span>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-stone-400">
            Student profiles stay signed in separately on this device.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Quiet Coach Session Header */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <span>{coachSession.email}</span>
            <span className="text-stone-300">·</span>
            <span className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-[#2F5D50]">
              {coachSession.role === 'admin' ? 'Admin' : 'Coach'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 text-stone-500 transition hover:text-stone-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {children(coachSession)}
    </div>
  );
};
