import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_LESSONS } from '../data/bisindoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Lesson, MoodType, Profile, UserProgress } from '../types';

export interface WellnessSettings {
  breakReminder: boolean;
  gentleVisuals: boolean;
  soundEnabled: boolean;
  dailyLimitMinutes: number;
  avatarId: string;
}

export const MAX_REST_DAYS_PER_WEEK = 2;

interface AuthContextValue {
  user: { id: string; email: string } | null;
  profile: Profile | null;
  lessons: Lesson[];
  progress: UserProgress[];
  loading: boolean;
  isDemoMode: boolean;
  sessionsCompletedToday: number;
  wellnessSettings: WellnessSettings;
  screenTimeSecondsToday: number;
  dailyLimitMinutes: number;
  isDailyLimitReached: boolean;
  restDaysThisWeek: string[];
  restDaysUsedThisWeek: number;
  restDaysRemaining: number;
  isRestDayToday: boolean;
  moodHistory: Record<string, MoodType>;
  toggleRestDayToday: () => void;
  updateUsername: (username: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signInDemo: (username?: string) => void;
  signOut: () => Promise<void>;
  updateMood: (mood: MoodType) => Promise<void>;
  updateWellnessSettings: (patch: Partial<WellnessSettings>) => void;
  completeLesson: (lessonId: string, xpEarned: number) => Promise<void>;
  awardBonusXp: (xpEarned: number) => Promise<void>;
  recordDigitalBreak: () => void;
  refreshData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER_KEY = 'isyaratku_demo_user';
const DEMO_PROFILE_KEY = 'isyaratku_demo_profile';
const DEMO_PROGRESS_KEY = 'isyaratku_demo_progress';
const SESSIONS_TODAY_KEY = 'isyaratku_sessions_today';
const WELLNESS_SETTINGS_KEY = 'isyaratku_wellness_settings';
const SCREEN_TIME_KEY = 'isyaratku_screen_time';
const REST_DAYS_KEY = 'isyaratku_rest_days';
const MOOD_HISTORY_KEY = 'isyaratku_mood_history';

function loadMoodHistory(): Record<string, MoodType> {
  try {
    const raw = localStorage.getItem(MOOD_HISTORY_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, MoodType>;
  } catch {
    return {};
  }
}

function saveMoodHistory(history: Record<string, MoodType>): void {
  try {
    localStorage.setItem(MOOD_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // ignore storage errors
  }
}

function getWeekKey(): string {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  return monday.toISOString().slice(0, 10);
}

function loadScreenTimeToday(): number {
  try {
    const raw = localStorage.getItem(SCREEN_TIME_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date: string; seconds: number };
    return parsed.date === getTodayKey() ? parsed.seconds : 0;
  } catch {
    return 0;
  }
}

function saveScreenTimeToday(seconds: number): void {
  try {
    localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify({ date: getTodayKey(), seconds }));
  } catch {
    // ignore storage errors
  }
}

function loadRestDaysThisWeek(): string[] {
  try {
    const raw = localStorage.getItem(REST_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { week: string; dates: string[] };
    return parsed.week === getWeekKey() && Array.isArray(parsed.dates) ? parsed.dates : [];
  } catch {
    return [];
  }
}

function saveRestDaysThisWeek(dates: string[]): void {
  try {
    localStorage.setItem(REST_DAYS_KEY, JSON.stringify({ week: getWeekKey(), dates }));
  } catch {
    // ignore storage errors
  }
}

function loadWellnessSettings(): WellnessSettings {
  try {
    const raw = localStorage.getItem(WELLNESS_SETTINGS_KEY);
    if (!raw) {
      return {
        breakReminder: true,
        gentleVisuals: false,
        soundEnabled: true,
        dailyLimitMinutes: 15,
        avatarId: 'leaf',
      };
    }
    const parsed = JSON.parse(raw) as Partial<WellnessSettings>;
    return {
      breakReminder: parsed.breakReminder ?? true,
      gentleVisuals: parsed.gentleVisuals ?? false,
      soundEnabled: parsed.soundEnabled ?? true,
      dailyLimitMinutes: parsed.dailyLimitMinutes ?? 15,
      avatarId: parsed.avatarId ?? 'leaf',
    };
  } catch {
    return {
      breakReminder: true,
      gentleVisuals: false,
      soundEnabled: true,
      dailyLimitMinutes: 15,
      avatarId: 'leaf',
    };
  }
}

function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayKey(): string {
  return getLocalDateKey(new Date());
}

function daysBetweenDateKeys(olderKey: string, newerKey: string): number {
  const [oy, om, od] = olderKey.split('-').map(Number);
  const [ny, nm, nd] = newerKey.split('-').map(Number);
  const olderUtc = Date.UTC(oy, om - 1, od);
  const newerUtc = Date.UTC(ny, nm - 1, nd);
  return Math.round((newerUtc - olderUtc) / (1000 * 60 * 60 * 24));
}

function getLastStreakDateKey(userId: string): string {
  return `isyaratku_last_streak_date_${userId}`;
}

function loadSessionsToday(): number {
  try {
    const raw = localStorage.getItem(SESSIONS_TODAY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date: string; count: number };
    return parsed.date === getTodayKey() ? parsed.count : 0;
  } catch {
    return 0;
  }
}

function saveSessionsToday(count: number): void {
  try {
    localStorage.setItem(SESSIONS_TODAY_KEY, JSON.stringify({ date: getTodayKey(), count }));
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>(DEFAULT_LESSONS);
  const [progress, setProgress] = useState<UserProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);
  const [sessionsCompletedToday, setSessionsCompletedToday] = useState<number>(() => loadSessionsToday());
  const [wellnessSettings, setWellnessSettings] = useState<WellnessSettings>(() => loadWellnessSettings());
  const [screenTimeSecondsToday, setScreenTimeSecondsToday] = useState<number>(() => loadScreenTimeToday());
  const [restDaysThisWeek, setRestDaysThisWeek] = useState<string[]>(() => loadRestDaysThisWeek());
  const [moodHistory, setMoodHistory] = useState<Record<string, MoodType>>(() => loadMoodHistory());

  const isModeSantai = profile?.current_mood === 'lelah';
  const dailyLimitMinutes = wellnessSettings.dailyLimitMinutes;
  const isDailyLimitReached =
    Math.floor(screenTimeSecondsToday / 60) >= dailyLimitMinutes ||
    (isModeSantai && sessionsCompletedToday >= 1);

  const todayKey = getTodayKey();
  const isRestDayToday = restDaysThisWeek.includes(todayKey);
  const restDaysUsedThisWeek = restDaysThisWeek.length;
  const restDaysRemaining = Math.max(0, MAX_REST_DAYS_PER_WEEK - restDaysUsedThisWeek);

  // Track active screen time while user is logged in and tab is visible
  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setScreenTimeSecondsToday((prev) => {
        const next = prev + 1;
        if (next % 5 === 0) {
          saveScreenTimeToday(next);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [user]);

  const toggleRestDayToday = useCallback(() => {
    const today = getTodayKey();
    setRestDaysThisWeek((prev) => {
      let next: string[];
      if (prev.includes(today)) {
        next = prev.filter((d) => d !== today);
      } else {
        if (prev.length >= MAX_REST_DAYS_PER_WEEK) return prev;
        next = [...prev, today];
      }
      saveRestDaysThisWeek(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const shouldSoften = wellnessSettings.gentleVisuals;
    document.documentElement.classList.toggle('gentle-visuals', shouldSoften);
  }, [wellnessSettings.gentleVisuals]);

  const updateWellnessSettings = useCallback((patch: Partial<WellnessSettings>) => {
    setWellnessSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(WELLNESS_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const loadDemoState = useCallback(() => {
    try {
      const savedUser = localStorage.getItem(DEMO_USER_KEY);
      const savedProfile = localStorage.getItem(DEMO_PROFILE_KEY);
      const savedProgress = localStorage.getItem(DEMO_PROGRESS_KEY);
      if (savedUser && savedProfile) {
        setUser(JSON.parse(savedUser));
        setProfile(JSON.parse(savedProfile));
        setProgress(savedProgress ? JSON.parse(savedProgress) : []);
        setIsDemoMode(true);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const fetchSupabaseData = useCallback(async (userId: string, email: string) => {
    if (!supabase) return;
    setIsDemoMode(false);

    // Fetch or create profile
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!profileError && profileData) {
      setProfile(profileData as Profile);
    } else {
      const fallbackUsername = email.split('@')[0] || 'Pelajar';
      const newProfile: Profile = {
        id: userId,
        username: fallbackUsername,
        xp: 0,
        streak: 1,
        current_mood: null,
        created_at: new Date().toISOString(),
      };
      await supabase.from('profiles').upsert(newProfile);
      setProfile(newProfile);
    }

    // Fetch lessons
    const { data: lessonsData } = await supabase
      .from('lessons')
      .select('*')
      .order('order_index', { ascending: true });

    if (lessonsData && lessonsData.length > 0) {
      const merged = (lessonsData as Lesson[]).map((l) => {
        const def = DEFAULT_LESSONS.find((d) => d.order_index === l.order_index);
        return { ...l, subtitle: def?.subtitle };
      });
      setLessons(merged);
    } else {
      setLessons(DEFAULT_LESSONS);
    }

    // Fetch user progress
    const { data: progressData } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId);

    if (progressData) {
      setProgress(progressData as UserProgress[]);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) return;
    if (isDemoMode || !supabase) {
      loadDemoState();
    } else {
      await fetchSupabaseData(user.id, user.email);
    }
  }, [user, isDemoMode, loadDemoState, fetchSupabaseData]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (supabase && isSupabaseConfigured) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session?.user) {
          const authUser = {
            id: data.session.user.id,
            email: data.session.user.email ?? '',
          };
          setUser(authUser);
          await fetchSupabaseData(authUser.id, authUser.email);
        } else if (mounted) {
          // Check if user opted into demo mode previously
          loadDemoState();
        }
      } else {
        loadDemoState();
      }
      if (mounted) setLoading(false);
    }

    init();

    if (supabase && isSupabaseConfigured) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          const authUser = { id: session.user.id, email: session.user.email ?? '' };
          setUser(authUser);
          void fetchSupabaseData(authUser.id, authUser.email);
        } else {
          // Only clear if not in demo mode
          const hasDemo = Boolean(localStorage.getItem(DEMO_USER_KEY));
          if (!hasDemo) {
            setUser(null);
            setProfile(null);
            setProgress([]);
          }
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [fetchSupabaseData, loadDemoState]);

  const signInDemo = useCallback((username = 'Nadia Putri') => {
    const demoUser = { id: 'demo-user-isyaratku', email: 'nadia@tuturtangan.id' };
    const existingProfileRaw = localStorage.getItem(DEMO_PROFILE_KEY);
    const demoProfile: Profile = existingProfileRaw
      ? JSON.parse(existingProfileRaw)
      : {
          id: demoUser.id,
          username,
          xp: 40,
          streak: 3,
          current_mood: null,
          created_at: new Date().toISOString(),
          digital_breaks_count: 2,
        };
    const existingProgressRaw = localStorage.getItem(DEMO_PROGRESS_KEY);
    const demoProgress: UserProgress[] = existingProgressRaw ? JSON.parse(existingProgressRaw) : [];

    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
    localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(demoProfile));
    localStorage.setItem(DEMO_PROGRESS_KEY, JSON.stringify(demoProgress));

    setIsDemoMode(true);
    setUser(demoUser);
    setProfile(demoProfile);
    setLessons(DEFAULT_LESSONS);
    setProgress(demoProgress);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      if (!supabase || !isSupabaseConfigured) {
        const displayName = email.split('@')[0] || 'Pelajar';
        signInDemo(displayName);
        return { error: null };
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return { error: error.message };
      }
      if (data.user) {
        localStorage.removeItem(DEMO_USER_KEY);
        const authUser = { id: data.user.id, email: data.user.email ?? email };
        setUser(authUser);
        await fetchSupabaseData(authUser.id, authUser.email);
      }
      return { error: null };
    },
    [fetchSupabaseData, signInDemo]
  );

  const signUp = useCallback(
    async (email: string, password: string, username: string): Promise<{ error: string | null }> => {
      if (!supabase || !isSupabaseConfigured) {
        signInDemo(username || email.split('@')[0] || 'Pelajar');
        return { error: null };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username },
        },
      });
      if (error) {
        return { error: error.message };
      }
      if (data.user && data.session) {
        localStorage.removeItem(DEMO_USER_KEY);
        const authUser = { id: data.user.id, email: data.user.email ?? email };
        setUser(authUser);
        await fetchSupabaseData(authUser.id, authUser.email);
      }
      return { error: null };
    },
    [fetchSupabaseData, signInDemo]
  );

  const signOut = useCallback(async () => {
    localStorage.removeItem(DEMO_USER_KEY);
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setProgress([]);
  }, [isDemoMode]);

  const updateMood = useCallback(
    async (mood: MoodType) => {
      if (!profile) return;
      const updated: Profile = { ...profile, current_mood: mood };
      setProfile(updated);

      const today = getTodayKey();
      setMoodHistory((prev) => {
        const next = { ...prev, [today]: mood };
        saveMoodHistory(next);
        return next;
      });

      if (isDemoMode || !supabase) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(updated));
        return;
      }

      await supabase.from('profiles').update({ current_mood: mood }).eq('id', profile.id);
    },
    [profile, isDemoMode]
  );

  const updateUsername = useCallback(
    async (username: string) => {
      const cleaned = username.trim();
      if (!profile || !cleaned) return;
      const updated: Profile = { ...profile, username: cleaned };
      setProfile(updated);

      if (isDemoMode || !supabase) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(updated));
        return;
      }

      await supabase.from('profiles').update({ username: cleaned }).eq('id', profile.id);
    },
    [profile, isDemoMode]
  );

  const completeLesson = useCallback(
    async (lessonId: string, xpEarned: number) => {
      if (!profile || !user) return;

      const today = getTodayKey();
      let lastStreakDate: string | null = null;
      try {
        lastStreakDate = localStorage.getItem(getLastStreakDateKey(user.id));
      } catch {
        // ignore storage errors
      }

      // Fallback: derive last active date from previous completed_at timestamps in Supabase progress
      if (!lastStreakDate) {
        const previousDates = progress
          .filter((p) => p.is_completed && p.completed_at)
          .map((p) => getLocalDateKey(new Date(p.completed_at!)))
          .sort();
        if (previousDates.length > 0) {
          lastStreakDate = previousDates[previousDates.length - 1];
        }
      }

      let nextStreak = profile.streak || 1;
      if (lastStreakDate !== today) {
        if (!lastStreakDate) {
          nextStreak = Math.max(1, profile.streak || 1);
        } else {
          const gap = daysBetweenDateKeys(lastStreakDate, today);
          if (gap === 1) {
            nextStreak = (profile.streak || 0) + 1;
          } else if (gap > 1) {
            // Check if missed days in between are covered by Hari Istirahat (rest days)
            let coveredByRest = true;
            for (let offset = 1; offset < gap; offset++) {
              const [y, m, d] = lastStreakDate.split('-').map(Number);
              const missedDate = new Date(y, m - 1, d + offset);
              const missedKey = getLocalDateKey(missedDate);
              if (!restDaysThisWeek.includes(missedKey)) {
                coveredByRest = false;
                break;
              }
            }
            nextStreak = coveredByRest ? (profile.streak || 0) + 1 : 1;
          }
        }
        try {
          localStorage.setItem(getLastStreakDateKey(user.id), today);
        } catch {
          // ignore storage errors
        }
      }

      const updatedProfile: Profile = {
        ...profile,
        xp: profile.xp + xpEarned,
        streak: nextStreak,
      };
      setProfile(updatedProfile);

      const nextCount = sessionsCompletedToday + 1;
      setSessionsCompletedToday(nextCount);
      saveSessionsToday(nextCount);

      const now = new Date().toISOString();
      const existing = progress.find((p) => p.lesson_id === lessonId);
      const nextProgress: UserProgress[] = existing
        ? progress.map((p) =>
            p.lesson_id === lessonId ? { ...p, is_completed: true, completed_at: now } : p
          )
        : [
            ...progress,
            {
              id: `prog-${lessonId}`,
              user_id: user.id,
              lesson_id: lessonId,
              is_completed: true,
              completed_at: now,
            },
          ];
      setProgress(nextProgress);

      if (isDemoMode || !supabase) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(updatedProfile));
        localStorage.setItem(DEMO_PROGRESS_KEY, JSON.stringify(nextProgress));
        return;
      }

      await Promise.all([
        supabase
          .from('profiles')
          .update({ xp: updatedProfile.xp, streak: updatedProfile.streak })
          .eq('id', profile.id),
        supabase.from('user_progress').upsert(
          {
            user_id: user.id,
            lesson_id: lessonId,
            is_completed: true,
            completed_at: now,
          },
          { onConflict: 'user_id,lesson_id' }
        ),
      ]);
    },
    [profile, user, progress, isDemoMode, sessionsCompletedToday, restDaysThisWeek]
  );

  const awardBonusXp = useCallback(
    async (xpEarned: number) => {
      if (!profile || xpEarned <= 0) return;
      const updatedProfile: Profile = {
        ...profile,
        xp: (profile.xp || 0) + xpEarned,
      };
      setProfile(updatedProfile);

      if (isDemoMode || !supabase) {
        localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(updatedProfile));
        return;
      }

      await supabase.from('profiles').update({ xp: updatedProfile.xp }).eq('id', profile.id);
    },
    [profile, isDemoMode]
  );

  const recordDigitalBreak = useCallback(() => {
    if (!profile) return;
    const updated: Profile = {
      ...profile,
      digital_breaks_count: (profile.digital_breaks_count ?? 0) + 1,
    };
    setProfile(updated);
    if (isDemoMode || !supabase) {
      localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(updated));
    }
  }, [profile, isDemoMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        lessons,
        progress,
        loading,
        isDemoMode,
        sessionsCompletedToday,
        wellnessSettings,
        screenTimeSecondsToday,
        dailyLimitMinutes,
        isDailyLimitReached,
        restDaysThisWeek,
        restDaysUsedThisWeek,
        restDaysRemaining,
        isRestDayToday,
        moodHistory,
        toggleRestDayToday,
        updateUsername,
        signIn,
        signUp,
        signInDemo,
        signOut,
        updateMood,
        updateWellnessSettings,
        completeLesson,
        awardBonusXp,
        recordDigitalBreak,
        refreshData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
