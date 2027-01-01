'use client';

import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import i18n, { LANGUAGE_STORAGE_KEY } from '@/i18n';
import { api, setApiAccessToken } from '@/services/api';
import type { WhatsAppMode } from '@/services/shareOrder';
import { supabase } from '@/services/supabase';
import type { AppLanguage, UserProfile } from '@/types/api';

const PRINT_OFFSET_X_KEY = 'sri_nilaya_print_offset_x';
const PRINT_OFFSET_Y_KEY = 'sri_nilaya_print_offset_y';
const DEFAULT_PRINT_OFFSET_Y_MM = 5;
const THEME_STORAGE_KEY = 'sri_nilaya_theme';
const FONT_SIZE_STORAGE_KEY = 'sri_nilaya_font_size';
const WHATSAPP_MODE_STORAGE_KEY = 'sri_nilaya_whatsapp_mode';

export type AppTheme = 'light' | 'dark';
export type AppFontSize = 'low' | 'medium' | 'high' | 'xl';

const FONT_SIZE_PX: Record<AppFontSize, string> = {
  low: '14px',
  medium: '16px',
  high: '18px',
  xl: '20px',
};

interface AppContextValue {
  session: Session | null;
  userProfile: UserProfile | null;
  profileError: string | null;
  loadingAuth: boolean;
  loadingProfile: boolean;
  language: AppLanguage;
  theme: AppTheme;
  fontSize: AppFontSize;
  printOffsetXmm: number;
  printOffsetYmm: number;
  whatsappMode: WhatsAppMode;
  todayOrdersCount: number;
  setTodayOrdersCount: (count: number) => void;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  setTheme: (theme: AppTheme) => void;
  setFontSize: (size: AppFontSize) => void;
  setPrintOffsets: (x: number, y: number) => void;
  setWhatsappMode: (mode: WhatsAppMode) => void;
  refreshProfile: (accessToken?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [language, setLanguageState] = useState<AppLanguage>('te');
  const [theme, setThemeState] = useState<AppTheme>('light');
  const [fontSize, setFontSizeState] = useState<AppFontSize>('medium');
  const [printOffsetXmm, setPrintOffsetXmm] = useState(0);
  const [printOffsetYmm, setPrintOffsetYmm] = useState(DEFAULT_PRINT_OFFSET_Y_MM);
  const [whatsappMode, setWhatsappModeState] = useState<WhatsAppMode>('auto');
  const [todayOrdersCount, setTodayOrdersCount] = useState(0);
  const loadedTokenRef = useRef<string | null>(null);

  const applyLanguage = useCallback(async (lang: AppLanguage) => {
    setLanguageState(lang);
    await i18n.changeLanguage(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
  }, []);

  const refreshProfile = useCallback(
    async (accessToken?: string) => {
      if (accessToken) {
        setApiAccessToken(accessToken);
      }
      setLoadingProfile(true);
      setProfileError(null);
      try {
        const profile = await api.getMe(accessToken);
        setUserProfile(profile);
        if (profile.preferred_language === 'en' || profile.preferred_language === 'te') {
          await applyLanguage(profile.preferred_language);
        }
      } catch (err: unknown) {
        setUserProfile(null);
        setProfileError(err instanceof Error ? err.message : 'Failed to load user profile');
      } finally {
        setLoadingProfile(false);
      }
    },
    [applyLanguage]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      const savedLang =
        typeof window !== 'undefined' ? window.localStorage.getItem(LANGUAGE_STORAGE_KEY) : null;
      const savedTheme =
        typeof window !== 'undefined' ? window.localStorage.getItem(THEME_STORAGE_KEY) : null;
      const savedFont =
        typeof window !== 'undefined' ? window.localStorage.getItem(FONT_SIZE_STORAGE_KEY) : null;
      const savedX =
        typeof window !== 'undefined' ? window.localStorage.getItem(PRINT_OFFSET_X_KEY) : null;
      const savedY =
        typeof window !== 'undefined' ? window.localStorage.getItem(PRINT_OFFSET_Y_KEY) : null;
      const savedWaMode =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(WHATSAPP_MODE_STORAGE_KEY)
          : null;

      if (savedTheme === 'dark' || savedTheme === 'light') {
        setThemeState(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
      }

      if (savedFont === 'low' || savedFont === 'medium' || savedFont === 'high' || savedFont === 'xl') {
        setFontSizeState(savedFont);
        document.documentElement.style.fontSize = FONT_SIZE_PX[savedFont];
      } else {
        document.documentElement.style.fontSize = FONT_SIZE_PX.medium;
      }

      if (savedLang === 'en' || savedLang === 'te') {
        await applyLanguage(savedLang);
      } else {
        await applyLanguage('te');
      }
      if (savedX !== null) {
        const parsedX = Number(savedX);
        if (Number.isFinite(parsedX)) setPrintOffsetXmm(parsedX);
      }
      if (savedY !== null) {
        const parsedY = Number(savedY);
        if (Number.isFinite(parsedY)) setPrintOffsetYmm(parsedY);
      }
      if (savedWaMode === 'auto' || savedWaMode === 'web' || savedWaMode === 'app') {
        setWhatsappModeState(savedWaMode);
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      const token = data.session?.access_token ?? null;
      setApiAccessToken(token);
      setSession(data.session ?? null);
      if (token && loadedTokenRef.current !== token) {
        loadedTokenRef.current = token;
        await refreshProfile(token);
      }
      if (mounted) setLoadingAuth(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      const token = nextSession?.access_token ?? null;
      setApiAccessToken(token);
      setSession(nextSession);
      if (token) {
        if (loadedTokenRef.current !== token) {
          loadedTokenRef.current = token;
          await refreshProfile(token);
        }
      } else {
        loadedTokenRef.current = null;
        setUserProfile(null);
        setProfileError(null);
        setTodayOrdersCount(0);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [applyLanguage, refreshProfile]);

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      await applyLanguage(lang);
      if (session) {
        try {
          const updated = await api.updateLanguage(lang);
          setUserProfile(updated);
        } catch {
          // Keep local preference even if offline
        }
      }
    },
    [applyLanguage, session]
  );

  const setTheme = useCallback((nextTheme: AppTheme) => {
    setThemeState(nextTheme);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    }
  }, []);

  const setFontSize = useCallback((nextSize: AppFontSize) => {
    setFontSizeState(nextSize);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, nextSize);
      document.documentElement.style.fontSize = FONT_SIZE_PX[nextSize];
    }
  }, []);

  const setPrintOffsets = useCallback((x: number, y: number) => {
    setPrintOffsetXmm(x);
    setPrintOffsetYmm(y);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PRINT_OFFSET_X_KEY, String(x));
      window.localStorage.setItem(PRINT_OFFSET_Y_KEY, String(y));
    }
  }, []);

  const setWhatsappMode = useCallback((mode: WhatsAppMode) => {
    setWhatsappModeState(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WHATSAPP_MODE_STORAGE_KEY, mode);
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUserProfile(null);
    setProfileError(null);
    setTodayOrdersCount(0);
  }, []);

  return (
    <AppContext.Provider
      value={{
        session,
        userProfile,
        profileError,
        loadingAuth,
        loadingProfile,
        language,
        theme,
        fontSize,
        printOffsetXmm,
        printOffsetYmm,
        whatsappMode,
        todayOrdersCount,
        setTodayOrdersCount,
        setLanguage,
        setTheme,
        setFontSize,
        setPrintOffsets,
        setWhatsappMode,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
