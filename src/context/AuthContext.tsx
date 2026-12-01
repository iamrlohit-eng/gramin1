import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AuthSession, LoginRecordItem, ReportHistoryResponse } from '../types/dpr';
import { disconnectGmailGoogle, signInBasicWithGoogle } from '../lib/gmailWorkspace';

interface AuthConfig {
  supabaseConfigured: boolean;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  firebaseConfigured?: boolean;
  googleEnabled: boolean;
  googleMode?: 'firebase' | 'direct' | 'supabase' | 'disabled';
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
  const supabaseClientRef = useRef<SupabaseClient | null>(null);

  const applyServerSession = useCallback((nextSession: AuthSession, nextToken: string) => {
    setSession(nextSession);
    setToken(nextToken);
  }, []);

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

        // 2. Fetch public auth config & provider status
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
    try {
      const { idToken } = await signInBasicWithGoogle();
      const res = await fetch('/api/auth/firebase-session', {
        method: 'POST',
        headers: MUTATION_HEADERS,
        credentials: 'include',
        body: JSON.stringify({ idToken, termsAccepted }),
      });
      const data = (await res.json()) as {
        session?: AuthSession;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.session || !data.token) {
        return { error: data.error || 'Unable to verify Google sign-in session.' };
      }
      applyServerSession(data.session, data.token);
      return {};
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { cancelled: true };
      }
      if (code === 'auth/popup-blocked') {
        return {
          error: 'Popup window was blocked. Please allow popups for this site and try Google Sign-In again.',
        };
      }
      if (code === 'auth/unauthorized-domain') {
        return {
          error: `Domain ${window.location.hostname} must be added to Firebase Authentication -> Settings -> Authorized domains, or continue with Instant Guest Access / Email sign-in.`,
        };
      }
      return {
        error:
          err instanceof Error
            ? err.message
            : 'Google Sign-In could not be completed. Please try again.',
      };
    }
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
      await disconnectGmailGoogle().catch(() => undefined);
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
