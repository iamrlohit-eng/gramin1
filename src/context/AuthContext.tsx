import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AuthSession, LoginRecordItem, ReportHistoryResponse } from '../types/dpr';

interface AuthConfig {
  supabaseConfigured: boolean;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  googleEnabled: boolean;
  googleMode?: 'direct' | 'supabase' | 'disabled';
  emailEnabled: boolean;
}

interface AuthContextValue {
  session: AuthSession | null;
  token: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  supabaseConfigured: boolean;
  hasAcceptedTerms: boolean;
  signInAsGuest: (termsAccepted?: boolean) => Promise<void>;
  signInWithGoogle: (termsAccepted?: boolean) => Promise<{ error?: string; cancelled?: boolean }>;
  signInWithEmail: (
    email: string,
    password: string,
    mode: 'signin' | 'signup',
    termsAccepted?: boolean
  ) => Promise<{ error?: string; info?: string }>;
  acceptTerms: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  fetchLoginHistory: () => Promise<LoginRecordItem[]>;
  fetchReportHistory: () => Promise<ReportHistoryResponse | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const MUTATION_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'GraminArthaApp',
};

function isTrustedPopupOrigin(origin: string): boolean {
  if (typeof window !== 'undefined' && origin === window.location.origin) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    if (parsed.hostname.endsWith('.run.app')) {
      return parsed.protocol === 'https:';
    }
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean>(false);
  const authConfigRef = useRef<AuthConfig>({
    supabaseConfigured: false,
    supabaseUrl: null,
    supabasePublishableKey: null,
    googleEnabled: false,
    googleMode: 'disabled',
    emailEnabled: true,
  });
  const prefetchedGoogleUrlRef = useRef<string | null>(null);
  const supabaseClientRef = useRef<SupabaseClient | null>(null);

  const applyServerSession = useCallback((nextSession: AuthSession, nextToken: string) => {
    setSession(nextSession);
    setToken(nextToken);
  }, []);

  const exchangeSupabaseToken = useCallback(
    async (
      accessToken: string,
      termsAccepted = false
    ): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch('/api/auth/supabase-session', {
        method: 'POST',
        headers: MUTATION_HEADERS,
        credentials: 'include',
        body: JSON.stringify({ access_token: accessToken, termsAccepted }),
      });
      const data = (await res.json()) as {
        session?: AuthSession;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.session || !data.token) {
        return { ok: false, error: data.error || 'Unable to verify Google login session.' };
      }
      applyServerSession(data.session, data.token);
      return { ok: true };
    },
    [applyServerSession]
  );

  const redeemGoogleTicket = useCallback(
    async (ticket: string, termsAccepted = false): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch('/api/auth/google/complete', {
        method: 'POST',
        headers: MUTATION_HEADERS,
        credentials: 'include',
        body: JSON.stringify({ ticket, termsAccepted }),
      });
      const data = (await res.json()) as {
        session?: AuthSession;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.session || !data.token) {
        return { ok: false, error: data.error || 'Unable to complete Google sign-in.' };
      }
      applyServerSession(data.session, data.token);
      return { ok: true };
    },
    [applyServerSession]
  );

  useEffect(() => {
    let active = true;

    const bootstrapAuth = async () => {
      try {
        // 1. Check existing server-verified HttpOnly session
        const meRes = await fetch('/api/auth/me', { credentials: 'include' });
        if (meRes.ok && active) {
          const meData = (await meRes.json()) as {
            authenticated: boolean;
            session: AuthSession;
            token: string;
          };
          if (meData.authenticated && meData.session) {
            applyServerSession(meData.session, meData.token);
          }
        }

        // 2. Fetch public Supabase config & provider status
        const cfgRes = await fetch('/api/auth/config');
        if (cfgRes.ok && active) {
          const cfg = (await cfgRes.json()) as AuthConfig;
          authConfigRef.current = cfg;
          setSupabaseConfigured(cfg.supabaseConfigured);

          if (cfg.supabaseConfigured && cfg.supabaseUrl && cfg.supabasePublishableKey) {
            supabaseClientRef.current = createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
              auth: {
                flowType: 'implicit',
                detectSessionInUrl: false,
                persistSession: false,
              },
            });
          }

          if (cfg.googleEnabled) {
            const callbackUrl = `${window.location.origin}/auth/callback`;
            const urlRes = await fetch(
              `/api/auth/google/url?redirectTo=${encodeURIComponent(callbackUrl)}`,
              { credentials: 'include' }
            );
            if (urlRes.ok && active) {
              const urlData = (await urlRes.json()) as { url?: string };
              prefetchedGoogleUrlRef.current = urlData.url || null;
            }
          }
        }
      } catch {
        // Ignore network errors on initial hydration
      } finally {
        if (active) {
          setIsAuthLoading(false);
        }
      }
    };

    bootstrapAuth();

    return () => {
      active = false;
    };
  }, [applyServerSession]);

  const signInAsGuest = async (termsAccepted = false) => {
    const res = await fetch('/api/auth/guest', {
      method: 'POST',
      headers: MUTATION_HEADERS,
      credentials: 'include',
      body: JSON.stringify({ termsAccepted }),
    });
    if (!res.ok) {
      throw new Error('Unable to start guest session');
    }
    const data = (await res.json()) as { session: AuthSession; token: string };
    applyServerSession(data.session, data.token);
  };

  const signInWithGoogle = async (
    termsAccepted = false
  ): Promise<{ error?: string; cancelled?: boolean }> => {
    const callbackUrl = `${window.location.origin}/auth/callback`;
    let authUrl = prefetchedGoogleUrlRef.current || '';

    if (!authUrl) {
      const urlRes = await fetch(
        `/api/auth/google/url?redirectTo=${encodeURIComponent(callbackUrl)}`,
        { credentials: 'include', cache: 'no-store' }
      );
      const urlData = (await urlRes.json()) as { url?: string; error?: string };
      if (!urlRes.ok || !urlData.url) {
        return {
          error:
            urlData.error ||
            'Google Sign-In is not enabled yet. Check your Google OAuth credentials in Settings -> Secrets or Supabase Authentication -> Providers -> Google.',
        };
      }
      authUrl = urlData.url;
    } else {
      // Clear single-use signed state URL after consuming it (do NOT fetch a replacement while popup is in-flight,
      // otherwise the new response overwrites the OAuth state cookie before /auth/callback completes)
      prefetchedGoogleUrlRef.current = null;
    }

    const popup = window.open(
      authUrl,
      'graminartha_google_oauth',
      'width=520,height=680,menubar=no,toolbar=no'
    );

    if (!popup) {
      return {
        error: 'Popup window was blocked. Please allow popups for this site and try Google Sign-In again.',
      };
    }

    const warmNextGoogleUrl = () => {
      void fetch(`/api/auth/google/url?redirectTo=${encodeURIComponent(callbackUrl)}`, {
        credentials: 'include',
        cache: 'no-store',
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { url?: string } | null) => {
          if (d?.url) prefetchedGoogleUrlRef.current = d.url;
        })
        .catch(() => undefined);
    };

    return new Promise((resolve) => {
      let settled = false;

      const cleanup = () => {
        window.removeEventListener('message', handleMessage);
        window.clearInterval(pollTimer);
      };

      const handleMessage = async (event: MessageEvent) => {
        if (!isTrustedPopupOrigin(event.origin)) return;
        const payload = event.data as
          | { type?: string; access_token?: string; ticket?: string; error?: string }
          | undefined;
        if (!payload?.type) return;

        if (payload.type === 'SUPABASE_OAUTH_ERROR') {
          settled = true;
          cleanup();
          warmNextGoogleUrl();
          resolve({ error: payload.error || 'Google authentication was cancelled or failed.' });
          return;
        }

        if (payload.type === 'SUPABASE_OAUTH_SUCCESS') {
          settled = true;
          cleanup();
          if (payload.ticket) {
            const completed = await redeemGoogleTicket(payload.ticket, termsAccepted);
            if (!completed.ok) {
              warmNextGoogleUrl();
              resolve({ error: completed.error });
              return;
            }
            resolve({});
            return;
          }
          if (payload.access_token) {
            const exchanged = await exchangeSupabaseToken(payload.access_token, termsAccepted);
            if (!exchanged.ok) {
              warmNextGoogleUrl();
              resolve({ error: exchanged.error });
              return;
            }
            resolve({});
            return;
          }
          warmNextGoogleUrl();
          resolve({ error: 'Google sign-in completed without a verification token.' });
        }
      };

      window.addEventListener('message', handleMessage);

      const pollTimer = window.setInterval(() => {
        if (popup.closed && !settled) {
          settled = true;
          cleanup();
          warmNextGoogleUrl();
          resolve({ cancelled: true });
        }
      }, 400);
    });
  };

  const signInWithEmail = async (
    email: string,
    password: string,
    mode: 'signin' | 'signup',
    termsAccepted = false
  ): Promise<{ error?: string; info?: string }> => {
    const res = await fetch('/api/auth/email', {
      method: 'POST',
      headers: MUTATION_HEADERS,
      credentials: 'include',
      body: JSON.stringify({ email, password, mode, termsAccepted }),
    });
    const data = (await res.json()) as {
      session?: AuthSession;
      token?: string;
      confirmationRequired?: boolean;
      message?: string;
      error?: string;
    };
    if (res.ok && data.confirmationRequired) {
      return {
        info:
          data.message ||
          'Confirmation email sent to your Gmail. Please confirm your email, then sign in.',
      };
    }
    if (!res.ok || !data.session || !data.token) {
      return { error: data.error || 'Authentication failed' };
    }
    applyServerSession(data.session, data.token);
    return {};
  };

  const acceptTerms = async (): Promise<{ ok: boolean; error?: string }> => {
    const headers: Record<string, string> = { ...MUTATION_HEADERS };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    try {
      const res = await fetch('/api/auth/accept-terms', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ accepted: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        session?: AuthSession;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.session || !data.token) {
        return { ok: false, error: data.error || 'Unable to record consent.' };
      }
      applyServerSession(data.session, data.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while saving consent.' };
    }
  };

  const signOut = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: MUTATION_HEADERS,
        credentials: 'include',
      });
      if (supabaseClientRef.current) {
        await supabaseClientRef.current.auth.signOut();
      }
    } finally {
      setSession(null);
      setToken(null);
    }
  };

  const fetchLoginHistory = async (): Promise<LoginRecordItem[]> => {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch('/api/auth/login-history', {
      headers,
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { records?: LoginRecordItem[] };
    return data.records || [];
  };

  const fetchReportHistory = useCallback(async (): Promise<ReportHistoryResponse | null> => {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    try {
      const res = await fetch('/api/v1/reports/history', {
        headers,
        credentials: 'include',
      });
      if (!res.ok) return null;
      return (await res.json()) as ReportHistoryResponse;
    } catch {
      return null;
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        session,
        token,
        isAuthenticated: Boolean(session),
        isAuthLoading,
        supabaseConfigured,
        hasAcceptedTerms: Boolean(session?.termsAccepted),
        signInAsGuest,
        signInWithGoogle,
        signInWithEmail,
        acceptTerms,
        signOut,
        fetchLoginHistory,
        fetchReportHistory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
