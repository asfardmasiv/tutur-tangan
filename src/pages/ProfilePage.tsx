import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Leaf,
  Lock,
  Pencil,
  Sparkles,
  Star,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { MAX_REST_DAYS_PER_WEEK, useAuth } from '../contexts/AuthContext';
import { ALL_BISINDO_LETTERS, BISINDO_GUIDES } from '../data/bisindoData';
import type { BisindoLetter, MoodType } from '../types';
import { playSuccessChime } from '../utils/soundEffects';

type CheckoutFeeling = 'tenang' | 'puas' | 'istirahat';

interface CheckoutEntry {
  feeling: CheckoutFeeling;
  date: string;
  lessonTitle?: string;
}

const CHECKOUT_META: Record<CheckoutFeeling, { emoji: string; label: string }> = {
  tenang: { emoji: '😌', label: 'Lebih Tenang' },
  puas: { emoji: '😊', label: 'Puas' },
  istirahat: { emoji: '🌿', label: 'Butuh Istirahat' },
};

function loadCheckoutHistory(): CheckoutEntry[] {
  try {
    const rawHist = window.localStorage.getItem('tuturtangan_checkout_history');
    if (rawHist) {
      const parsed = JSON.parse(rawHist) as CheckoutEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const rawLast = window.localStorage.getItem('tuturtangan_last_checkout');
    if (rawLast) {
      const parsed = JSON.parse(rawLast) as CheckoutEntry;
      if (parsed && parsed.feeling) return [parsed];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

const AVATAR_OPTIONS = [
  { id: 'leaf', emoji: '🌿', label: 'Daun Tenang', bg: 'bg-sage-tint border-sage-green' },
  { id: 'sunflower', emoji: '🌻', label: 'Bunga Ceria', bg: 'bg-light-tertiary-container border-amber-depth' },
  { id: 'butterfly', emoji: '🦋', label: 'Kupu-kupu', bg: 'bg-light-secondary-container border-sky-brand' },
  { id: 'panda', emoji: '🐼', label: 'Panda Santai', bg: 'bg-light-surface-container border-light-outline-variant' },
  { id: 'fox', emoji: '🦊', label: 'Rubah Ramah', bg: 'bg-orange-50 border-amber-brand' },
  { id: 'sparkle', emoji: '✨', label: 'Bintang Fokus', bg: 'bg-emerald-brand/15 border-emerald-brand' },
];

const LIMIT_OPTIONS = [5, 10, 15, 20] as const;

interface RankMilestone {
  id: string;
  emoji: string;
  title: string;
  minLetters: number;
  desc: string;
}

function getRankMilestones(totalLetters: number): RankMilestone[] {
  return [
    { id: 'new', emoji: '🌱', title: 'Baru Nyemplung', minLetters: 0, desc: 'Baru mulai kenalan pelan-pelan' },
    { id: 'click', emoji: '✨', title: 'Mulai Nyambung', minLetters: 6, desc: 'Udah mulai klik sama gestur dasar' },
    { id: 'pro', emoji: '🔥', title: 'Jagoan Isyarat', minLetters: 12, desc: '1 & 2 tangan BISINDO udah aman' },
    { id: 'suhu', emoji: '🌟', title: 'Suhu Isyarat', minLetters: 18, desc: 'Dikit lagi tamat seluruh abjad!' },
    {
      id: 'sepuh',
      emoji: '👑',
      title: 'Sepuh Tutur Tangan',
      minLetters: totalLetters,
      desc: 'Tamat semua abjad dengan ritme sehat',
    },
  ];
}

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const MOOD_EMOJI: Record<MoodType, { emoji: string; label: string }> = {
  semangat: { emoji: '😊', label: 'Semangat' },
  biasa: { emoji: '😌', label: 'Biasa' },
  lelah: { emoji: '😴', label: 'Lelah' },
};

function getCurrentWeekDates(): { dateKey: string; dayLabel: string; isToday: boolean; isFuture: boolean }[] {
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const day = now.getDay();
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);

  return DAY_LABELS.map((dayLabel, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dateKey = d.toISOString().slice(0, 10);
    return {
      dateKey,
      dayLabel,
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    };
  });
}

export const ProfilePage: React.FC = () => {
  const {
    profile,
    user,
    lessons,
    progress,
    wellnessSettings,
    updateWellnessSettings,
    updateUsername,
    screenTimeSecondsToday,
    dailyLimitMinutes,
    isDailyLimitReached,
    restDaysThisWeek,
    restDaysRemaining,
    isRestDayToday,
    moodHistory,
  } = useAuth();

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [showRanks, setShowRanks] = useState(false);
  const [draftName, setDraftName] = useState(profile?.username ?? '');
  const [savingName, setSavingName] = useState(false);

  const screenTimeMinutes = Math.floor(screenTimeSecondsToday / 60);
  const activeAvatar =
    AVATAR_OPTIONS.find((a) => a.id === wellnessSettings.avatarId) ?? AVATAR_OPTIONS[0];

  const notifySaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2400);
  };

  // Compute mastered letters from completed lessons
  const masteredLetters = useMemo(() => {
    const completedLessonIds = new Set(
      progress.filter((p) => p.is_completed).map((p) => p.lesson_id)
    );
    const set = new Set<BisindoLetter>();
    lessons.forEach((lesson) => {
      if (completedLessonIds.has(lesson.id)) {
        lesson.target_letters.forEach((letter) => set.add(letter));
      }
    });
    return set;
  }, [lessons, progress]);

  // Completed dates for 7-day calendar
  const completedDates = useMemo(() => {
    const set = new Set<string>();
    progress.forEach((p) => {
      if (p.is_completed && p.completed_at) {
        set.add(p.completed_at.slice(0, 10));
      }
    });
    return set;
  }, [progress]);

  const weekDays = useMemo(() => getCurrentWeekDates(), []);
  const checkoutHistory = useMemo(() => loadCheckoutHistory(), []);
  const latestCheckout = checkoutHistory[0] ?? null;

  const rankMilestones = useMemo(() => getRankMilestones(ALL_BISINDO_LETTERS.length), []);
  const currentRankIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < rankMilestones.length; i++) {
      if (masteredLetters.size >= rankMilestones[i].minLetters) {
        idx = i;
      }
    }
    return idx;
  }, [masteredLetters.size, rankMilestones]);
  const currentRank = rankMilestones[currentRankIndex];
  const nextRank = rankMilestones[currentRankIndex + 1] ?? null;
  const lettersToNextRank = nextRank ? Math.max(0, nextRank.minLetters - masteredLetters.size) : 0;

  // Build dynamic wellness insight message
  const wellnessInsight = useMemo(() => {
    if (isRestDayToday) {
      return 'Hari ini tercatat sebagai Hari Istirahat 🌿. Mengambil jeda menjaga semangat belajarmu tetap panjang!';
    }
    if (isDailyLimitReached) {
      return 'Kamu sudah mencapai batas layar sehat hari ini. Waktunya istirahatkan mata & jari tanganmu.';
    }
    if (profile?.current_mood === 'lelah') {
      return 'Kamu sedang memilih ritme santai hari ini. Tidak perlu terburu-buru, kesehatanmu tetap nomor satu.';
    }
    if ((profile?.digital_breaks_count ?? 0) > 0) {
      return `Ritme belajarmu seimbang — kamu sudah mengambil ${profile?.digital_breaks_count} kali Jeda Digital untuk menjaga mata & tangan.`;
    }
    return 'Ritme belajarmu sehat! Jangan lupa ambil Jeda Digital 20 detik setelah selesai berlatih kamera.';
  }, [isRestDayToday, isDailyLimitReached, profile?.current_mood, profile?.digital_breaks_count]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    setSavingName(true);
    try {
      await updateUsername(draftName.trim());
      setEditingProfile(false);
      notifySaved('Profil berhasil diperbarui');
    } finally {
      setSavingName(false);
    }
  };

  const handleSelectAvatar = (avatarId: string) => {
    updateWellnessSettings({ avatarId });
    notifySaved('Avatar diperbarui');
  };

  const handleSelectLimit = (minutes: number) => {
    updateWellnessSettings({ dailyLimitMinutes: minutes });
    notifySaved(`Batas layar harian diatur ke ${minutes} menit`);
  };

  const toggleBreakReminder = () => {
    const next = !wellnessSettings.breakReminder;
    updateWellnessSettings({ breakReminder: next });
    notifySaved(next ? 'Pengingat Jeda Digital 20 Detik aktif' : 'Pengingat Jeda Digital dimatikan');
  };

  const toggleGentleVisuals = () => {
    const next = !wellnessSettings.gentleVisuals;
    updateWellnessSettings({ gentleVisuals: next });
    notifySaved(next ? 'Umpan Balik Visual Lembut aktif' : 'Umpan Balik Visual Lembut dimatikan');
  };

  const toggleSoundEnabled = () => {
    const next = !wellnessSettings.soundEnabled;
    updateWellnessSettings({ soundEnabled: next });
    if (next) {
      window.setTimeout(() => playSuccessChime(), 50);
    }
    notifySaved(next ? 'Efek Suara Lembut aktif' : 'Efek Suara Lembut dimatikan');
  };

  return (
    <AppShell>
      {/* Floating / Inline Saved Notice */}
      {savedNotice && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg bg-sage-tint text-sage-text border-2 border-sage-green font-label text-label-sm flex items-center gap-2 self-end"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* 1. Personalizable Learner Identity Card */}
      <section
        aria-labelledby="profile-name"
        className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => {
                setDraftName(profile?.username ?? '');
                setEditingProfile((v) => !v);
              }}
              aria-label="Ubah avatar dan profil"
              className={`w-16 h-16 rounded-full border-4 flex items-center justify-center text-3xl shrink-0 transition-transform hover:scale-105 ${activeAvatar.bg}`}
            >
              <span aria-hidden="true">{activeAvatar.emoji}</span>
            </button>
            <div className="flex flex-col gap-gutter-xs">
              <h1 id="profile-name" className="font-headline text-headline-md text-sage-text">
                {profile?.username ?? 'Pelajar Tutur Tangan'}
              </h1>
              <p className="font-body text-body-md text-sage-text/90">
                {user?.email ?? 'pelajar@tuturtangan.id'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowRanks((v) => !v)}
                  title="Klik untuk melihat semua pangkat Tutur Tangan"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface text-sage-text border-2 border-sage-green font-label text-label-sm hover:bg-light-surface-container transition-colors"
                >
                  <span aria-hidden="true">{currentRank.emoji}</span>
                  <span>{currentRank.title}</span>
                  <span className="text-sage-text/70 font-body text-xs">
                    · {masteredLetters.size}/{ALL_BISINDO_LETTERS.length} Huruf
                  </span>
                </button>
                {nextRank && (
                  <span className="font-body text-xs text-sage-text/80">
                    {lettersToNextRank} huruf lagi menuju {nextRank.emoji} {nextRank.title}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDraftName(profile?.username ?? '');
              setEditingProfile((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
          >
            <Pencil className="w-4 h-4" />
            <span>{editingProfile ? 'Tutup' : 'Edit Profil'}</span>
          </button>
        </div>

        {/* Compact Rank Ladder Drawer (Toggle on Badge Click) */}
        {showRanks && (
          <div className="pt-gutter-md border-t-2 border-sage-green/30 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs uppercase tracking-wider text-sage-text">
                Jenjang Pangkat Tutur Tangan
              </span>
              <button
                type="button"
                onClick={() => setShowRanks(false)}
                className="font-label text-xs text-sage-text/80 hover:text-sage-text"
              >
                Tutup
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {rankMilestones.map((rank, idx) => {
                const unlocked = masteredLetters.size >= rank.minLetters;
                const isCurrent = idx === currentRankIndex;
                return (
                  <div
                    key={rank.id}
                    className={`p-2.5 rounded-lg border-2 flex flex-col gap-1 ${
                      isCurrent
                        ? 'bg-emerald-brand/20 border-emerald-depth text-sage-text'
                        : unlocked
                          ? 'bg-light-surface border-sage-green/60 text-sage-text'
                          : 'bg-light-surface/60 border-light-outline-variant text-light-on-surface-variant opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-lg" aria-hidden="true">
                        {rank.emoji}
                      </span>
                      <span className="font-label text-[10px] tabular-nums">
                        {rank.minLetters}+ huruf
                      </span>
                    </div>
                    <span className="font-label text-xs leading-tight">{rank.title}</span>
                    <span className="font-body text-[10px] leading-snug opacity-85">{rank.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Inline Edit Name & Avatar Picker */}
        {editingProfile && (
          <div className="pt-gutter-md border-t-2 border-sage-green/30 flex flex-col gap-gutter-md">
            <form onSubmit={handleSaveName} className="flex flex-wrap items-end gap-gutter-sm">
              <label className="flex-1 min-w-[200px] flex flex-col gap-1">
                <span className="font-label text-xs uppercase tracking-wide text-sage-text">
                  Nama Panggilan
                </span>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={32}
                  placeholder="Masukkan nama panggilan"
                  className="px-3.5 py-2.5 rounded-md bg-light-surface border-2 border-sage-green font-body text-body-md text-light-on-surface focus:outline-none focus:border-emerald-depth"
                />
              </label>
              <button
                type="submit"
                disabled={savingName || !draftName.trim()}
                className="px-4 py-2.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-sm disabled:opacity-60"
              >
                {savingName ? 'Menyimpan...' : 'Simpan Nama'}
              </button>
            </form>

            <div className="flex flex-col gap-2">
              <span className="font-label text-xs uppercase tracking-wide text-sage-text">
                Pilih Avatar Santai
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_OPTIONS.map((opt) => {
                  const selected = opt.id === activeAvatar.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectAvatar(opt.id)}
                      title={opt.label}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 font-label text-xs transition-all ${
                        selected
                          ? 'bg-emerald-brand text-light-on-surface border-emerald-depth scale-105'
                          : 'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      <span className="text-base" aria-hidden="true">
                        {opt.emoji}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Stats Summary Grid */}
      <section
        aria-label="Statistik belajar dan kesehatan"
        className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm items-stretch"
      >
        <article className="p-gutter-md rounded-lg bg-light-surface border-2 border-light-outline-variant flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-amber-text">
            <Flame className="w-4 h-4 fill-amber-brand" />
            <span className="font-label text-xs uppercase tracking-wide">Streak</span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
            {profile?.streak ?? 1} Hari
          </span>
          <span className="font-body text-xs text-light-on-surface-variant">
            {isRestDayToday ? 'Istirahat 🌿' : `${restDaysRemaining}/${MAX_REST_DAYS_PER_WEEK} jatah 🌿`}
          </span>
        </article>

        <article className="p-gutter-md rounded-lg bg-light-surface border-2 border-light-outline-variant flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-amber-text">
            <Star className="w-4 h-4 fill-amber-brand" />
            <span className="font-label text-xs uppercase tracking-wide">Total XP</span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
            {profile?.xp ?? 0} XP
          </span>
          <span className="font-body text-xs text-light-on-surface-variant">A–Z Lengkap BISINDO</span>
        </article>

        <article className="p-gutter-md rounded-lg bg-light-surface border-2 border-light-outline-variant flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-sky-text">
            <Leaf className="w-4 h-4" />
            <span className="font-label text-xs uppercase tracking-wide">Jeda</span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
            {profile?.digital_breaks_count ?? 0} Kali
          </span>
          <span className="font-body text-xs text-light-on-surface-variant">Istirahat 20d</span>
        </article>

        <article className="p-gutter-md rounded-lg bg-light-surface border-2 border-light-outline-variant flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-sage-text">
            <Clock className="w-4 h-4" />
            <span className="font-label text-xs uppercase tracking-wide">Layar</span>
          </div>
          <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
            {screenTimeMinutes}/{dailyLimitMinutes}m
          </span>
          <span className="font-body text-xs text-light-on-surface-variant">Batas harian</span>
        </article>
      </section>

      {/* 3. Kalender Keseimbangan 7 Hari */}
      <section
        aria-labelledby="mindful-calendar-title"
        className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-10 h-10 rounded-md bg-sage-tint border border-sage-green flex items-center justify-center text-sage-text shrink-0">
              <CalendarHeart className="w-5 h-5" />
            </span>
            <div className="flex flex-col">
              <h2 id="mindful-calendar-title" className="font-headline text-title-lg text-light-on-surface">
                Kalender Keseimbangan Minggu Ini
              </h2>
              <span className="font-body text-xs text-light-on-surface-variant">
                Rekam jejak mood, belajar, dan Hari Istirahat 🌿
              </span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((d) => {
            const isRest = restDaysThisWeek.includes(d.dateKey);
            const mood = moodHistory[d.dateKey] ?? (d.isToday ? profile?.current_mood ?? undefined : undefined);
            const didPractice = completedDates.has(d.dateKey);

            let badgeContent: React.ReactNode = (
              <span className="w-2 h-2 rounded-full bg-light-outline-variant" />
            );
            let subLabel = d.isFuture ? '—' : 'Tenang';
            let boxClass = 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant';

            if (isRest) {
              badgeContent = <span className="text-lg">🌿</span>;
              subLabel = 'Istirahat';
              boxClass = 'bg-sage-tint border-sage-green text-sage-text';
            } else if (mood) {
              badgeContent = <span className="text-lg">{MOOD_EMOJI[mood].emoji}</span>;
              subLabel = MOOD_EMOJI[mood].label;
              boxClass = 'bg-sage-tint/70 border-sage-green/70 text-sage-text';
            } else if (didPractice) {
              badgeContent = <Check className="w-5 h-5 text-emerald-text" strokeWidth={3} />;
              subLabel = 'Belajar';
              boxClass = 'bg-emerald-brand/20 border-emerald-brand text-emerald-text';
            }

            return (
              <div
                key={d.dateKey}
                className={`p-2 rounded-lg border-2 flex flex-col items-center justify-between gap-1.5 text-center ${boxClass} ${
                  d.isToday ? 'ring-2 ring-sky-brand ring-offset-1' : ''
                }`}
              >
                <span className="font-label text-[11px] uppercase">{d.dayLabel}</span>
                <div className="h-7 flex items-center justify-center">{badgeContent}</div>
                <span className="font-body text-[10px] leading-tight truncate w-full">
                  {subLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="p-gutter-md rounded-lg bg-sage-tint/80 border border-sage-green/50 flex items-start gap-gutter-sm text-sage-text">
          <Sparkles className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="font-body text-body-md">{wellnessInsight}</p>
        </div>

        {/* Jurnal Ketenangan: Check-in vs Mindful Check-out */}
        <div className="p-gutter-md rounded-lg bg-light-surface-container border-2 border-light-outline-variant flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-xs uppercase tracking-wider text-sage-text">
              Jurnal Ketenangan · Sebelum vs Sesudah Belajar
            </span>
            {checkoutHistory.length > 0 && (
              <span className="font-body text-xs text-light-on-surface-variant">
                {checkoutHistory.length} refleksi tercatat
              </span>
            )}
          </div>
          {latestCheckout ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface border border-light-outline-variant font-body text-xs text-light-on-surface">
                <span>Check-in hari ini:</span>
                <strong>
                  {profile?.current_mood
                    ? `${MOOD_EMOJI[profile.current_mood].emoji} ${MOOD_EMOJI[profile.current_mood].label}`
                    : 'Belum dipilih'}
                </strong>
              </span>
              <span className="text-light-on-surface-variant text-xs">→</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage-tint border border-sage-green font-label text-xs text-sage-text">
                <span>Sesudah sesi:</span>
                <span>
                  {CHECKOUT_META[latestCheckout.feeling].emoji}{' '}
                  {CHECKOUT_META[latestCheckout.feeling].label}
                </span>
              </span>
              {checkoutHistory.slice(1, 4).map((entry, idx) => (
                <span
                  key={`${entry.date}-${idx}`}
                  title={entry.lessonTitle ?? 'Sesi belajar'}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface border border-light-outline-variant font-body text-[11px] text-light-on-surface-variant"
                >
                  <span>{CHECKOUT_META[entry.feeling].emoji}</span>
                  <span>{CHECKOUT_META[entry.feeling].label}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="font-body text-xs text-light-on-surface-variant">
              Selesaikan satu sesi belajar lalu pilih refleksi <strong>Mindful Check-out</strong> untuk melihat perkembangan rasa tenangmu di sini.
            </p>
          )}
        </div>
      </section>

      {/* 4. Galeri Koleksi Huruf BISINDO */}
      <section
        aria-labelledby="letter-gallery-title"
        className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <h2 id="letter-gallery-title" className="font-headline text-title-lg text-light-on-surface">
              Koleksi Huruf BISINDO ({masteredLetters.size}/{ALL_BISINDO_LETTERS.length})
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant">
              Selesaikan modul Unit 1–7 untuk membuka semua 26 koleksi kartu isyarat A–Z!
            </p>
          </div>
          <Link
            to="/practice"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs hover:brightness-95"
          >
            <span>Latih di Kamera</span>
          </Link>
        </header>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {ALL_BISINDO_LETTERS.map((letter) => {
            const isMastered = masteredLetters.has(letter);
            const guide = BISINDO_GUIDES[letter];
            return (
              <Link
                key={letter}
                to="/practice"
                title={`Huruf ${letter}${guide.hands === 2 ? ' (2 Tangan)' : ''} — ${isMastered ? 'Sudah dikuasai' : 'Belum selesai'}`}
                className={`p-2.5 rounded-xl border-2 border-b-4 flex flex-col items-center gap-1.5 transition-transform hover:-translate-y-0.5 relative ${
                  isMastered
                    ? 'bg-sage-tint/70 border-sage-green text-sage-text'
                    : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant opacity-75'
                }`}
              >
                {guide.hands === 2 && (
                  <span className="absolute top-1.5 left-1.5 px-1 py-0.5 rounded bg-light-secondary-container text-sky-text border border-sky-brand/60 font-label text-[8px] leading-none">
                    2T
                  </span>
                )}
                {guide.isDynamic && (
                  <span className="absolute top-1.5 left-1.5 px-1 py-0.5 rounded bg-light-tertiary-container text-amber-text border border-amber-depth/60 font-label text-[8px] leading-none">
                    Gerak
                  </span>
                )}
                <span
                  className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center ${
                    isMastered
                      ? 'bg-emerald-brand text-light-on-surface'
                      : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {isMastered ? (
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  ) : (
                    <Lock className="w-2.5 h-2.5" />
                  )}
                </span>
                <div className="w-11 h-11 rounded-lg bg-light-surface border border-light-outline-variant p-1 flex items-center justify-center mt-1">
                  <img
                    src={guide.image}
                    alt={`Kartu isyarat huruf ${letter}`}
                    className={`w-full h-full object-contain ${isMastered ? '' : 'grayscale opacity-60'}`}
                  />
                </div>
                <span className="font-headline text-title-md leading-none">{letter}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Pengaturan Kesehatan Digital (Compact & Actionable) */}
      <section
        aria-labelledby="wellness-settings-title"
        className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <header className="flex flex-col gap-gutter-xs">
          <h2 id="wellness-settings-title" className="font-headline text-title-lg text-light-on-surface">
            Pengaturan Kesehatan Digital
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Atur batas waktu layar dan kenyamanan visual sesuai kondisimu.
          </p>
        </header>

        <div className="flex flex-col divide-y-2 divide-light-outline-variant">
          {/* Custom Daily Screen Limit */}
          <div className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Batas Waktu Layar Harian
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Pengingat lembut muncul saat durasi belajar harianmu mencapai batas ini.
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {LIMIT_OPTIONS.map((mins) => {
                const active = dailyLimitMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectLimit(mins)}
                    className={`px-3 py-1.5 rounded-md border-2 font-label text-xs tabular-nums transition-colors ${
                      active
                        ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                        : 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
                    }`}
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gentle Visuals */}
          <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Umpan Balik Visual Lembut
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Gunakan warna sage yang tenang dan minim distraksi saat mata lelah.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wellnessSettings.gentleVisuals}
              onClick={toggleGentleVisuals}
              className={`w-14 h-8 rounded-full border-2 p-0.5 flex items-center transition-colors shrink-0 ${
                wellnessSettings.gentleVisuals
                  ? 'bg-emerald-brand border-emerald-depth justify-end'
                  : 'bg-light-surface-container border-light-outline-variant justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-light-surface border border-light-outline-variant" />
            </button>
          </div>

          {/* Soft Sound Effects */}
          <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Efek Suara Lembut
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Bunyi lonceng halus saat huruf terdeteksi, kuis benar, dan Jeda 20 detik selesai.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wellnessSettings.soundEnabled}
              onClick={toggleSoundEnabled}
              className={`w-14 h-8 rounded-full border-2 p-0.5 flex items-center transition-colors shrink-0 ${
                wellnessSettings.soundEnabled
                  ? 'bg-emerald-brand border-emerald-depth justify-end'
                  : 'bg-light-surface-container border-light-outline-variant justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-light-surface border border-light-outline-variant" />
            </button>
          </div>

          {/* Digital Break Reminder */}
          <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Pengingat Jeda Digital 20 Detik
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Tampilkan ajakan istirahat mata & peregangan tangan setelah menyelesaikan sesi.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wellnessSettings.breakReminder}
              onClick={toggleBreakReminder}
              className={`w-14 h-8 rounded-full border-2 p-0.5 flex items-center transition-colors shrink-0 ${
                wellnessSettings.breakReminder
                  ? 'bg-emerald-brand border-emerald-depth justify-end'
                  : 'bg-light-surface-container border-light-outline-variant justify-start'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-light-surface border border-light-outline-variant" />
            </button>
          </div>
        </div>
      </section>
    </AppShell>
  );
};
