import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  Eye,
  Flame,
  Gamepad2,
  GraduationCap,
  Leaf,
  LogOut,
  ShieldCheck,
  Star,
  Timer,
  User,
  Video,
  Volume2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { MAX_REST_DAYS_PER_WEEK, useAuth } from '../contexts/AuthContext';
import { BreathingExerciseModal } from './BreathingExerciseModal';
import { DailyLimitModal } from './DailyLimitModal';
import { DigitalBreakModal } from './DigitalBreakModal';

const LIMIT_POPUP_SEEN_KEY = 'isyaratku_limit_popup_seen';
const LIMIT_BANNER_DISMISSED_KEY = 'isyaratku_limit_banner_dismissed';

function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function hasSeenLimitPopupToday(limitMinutes: number): boolean {
  try {
    const raw = localStorage.getItem(LIMIT_POPUP_SEEN_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { date: string; limit: number };
    return parsed.date === getLocalTodayKey() && parsed.limit === limitMinutes;
  } catch {
    return false;
  }
}

function markLimitPopupSeenToday(limitMinutes: number): void {
  try {
    localStorage.setItem(
      LIMIT_POPUP_SEEN_KEY,
      JSON.stringify({ date: getLocalTodayKey(), limit: limitMinutes })
    );
  } catch {
    // ignore storage errors
  }
}

function isBannerDismissedToday(limitMinutes: number): boolean {
  try {
    const raw = localStorage.getItem(LIMIT_BANNER_DISMISSED_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { date: string; limit: number };
    return parsed.date === getLocalTodayKey() && parsed.limit === limitMinutes;
  } catch {
    return false;
  }
}

function markBannerDismissedToday(limitMinutes: number): void {
  try {
    localStorage.setItem(
      LIMIT_BANNER_DISMISSED_KEY,
      JSON.stringify({ date: getLocalTodayKey(), limit: limitMinutes })
    );
  } catch {
    // ignore storage errors
  }
}

function formatScreenTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} dtk`;
  return `${mins} mnt ${secs < 10 ? `0${secs}` : secs} dtk`;
}

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    profile,
    sessionsCompletedToday,
    screenTimeSecondsToday,
    dailyLimitMinutes,
    isDailyLimitReached,
    restDaysRemaining,
    isRestDayToday,
    toggleRestDayToday,
    signOut,
    isDemoMode,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [showBreathingModal, setShowBreathingModal] = useState(false);
  const [showLimitPopup, setShowLimitPopup] = useState(false);
  const [limitBannerDismissed, setLimitBannerDismissed] = useState(() =>
    isBannerDismissedToday(dailyLimitMinutes)
  );

  useEffect(() => {
    setLimitBannerDismissed(isBannerDismissedToday(dailyLimitMinutes));
  }, [dailyLimitMinutes]);

  const handleDismissBanner = () => {
    markBannerDismissedToday(dailyLimitMinutes);
    setLimitBannerDismissed(true);
  };

  // Trigger gentle pop-up once per day when daily healthy limit is reached
  useEffect(() => {
    if (isDailyLimitReached && !hasSeenLimitPopupToday(dailyLimitMinutes)) {
      setShowLimitPopup(true);
    }
  }, [isDailyLimitReached, dailyLimitMinutes]);

  const handleDismissLimitPopup = () => {
    markLimitPopupSeenToday(dailyLimitMinutes);
    setShowLimitPopup(false);
  };

  const handleStartBreakFromLimitPopup = () => {
    markLimitPopupSeenToday(dailyLimitMinutes);
    setShowLimitPopup(false);
    setShowBreakModal(true);
  };

  const isModeSantai = profile?.current_mood === 'lelah';
  const dailyTarget = isModeSantai ? 1 : 3;
  const progressPercent = Math.min(100, Math.round((sessionsCompletedToday / dailyTarget) * 100));
  const screenTimePercent = Math.min(
    100,
    Math.round((screenTimeSecondsToday / (dailyLimitMinutes * 60)) * 100)
  );

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Belajar', mobileLabel: 'Belajar', icon: GraduationCap, active: location.pathname === '/' },
    {
      to: '/practice',
      label: 'Latihan',
      mobileLabel: 'Latihan',
      icon: Video,
      active: location.pathname === '/practice',
    },
    {
      to: '/translate',
      label: 'Live Suara',
      mobileLabel: 'Suara',
      icon: Volume2,
      active: location.pathname === '/translate',
    },
    { to: '/guide', label: 'Panduan', mobileLabel: 'Panduan', icon: BookOpen, active: location.pathname === '/guide' },
    {
      to: '/minigame',
      label: 'Mini Game',
      mobileLabel: 'Game',
      icon: Gamepad2,
      active: location.pathname === '/minigame',
    },
    { to: '/profile', label: 'Profil', mobileLabel: 'Profil', icon: User, active: location.pathname === '/profile' },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-[248px_1fr_320px] bg-light-surface pb-20 lg:pb-0">
      {/* Left Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen overflow-y-auto border-r-2 border-light-outline-variant bg-light-surface p-gutter-lg flex-col justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-lg">
          <Link
            to="/"
            className="flex items-center gap-gutter-sm px-gutter-sm py-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-brand"
          >
            <img
              src="/assets/brand/logo-icon.png"
              alt="Logo Tutur Tangan"
              className="w-11 h-11 rounded-md bg-light-surface object-contain shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-headline text-title-lg leading-none">
                <span className="text-light-on-surface">tutur </span>
                <span className="text-emerald-brand">tangan</span>
              </span>
              <span className="font-label text-[10px] uppercase tracking-wider text-sage-text">
                Belajar Bahasa Isyarat
              </span>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="flex flex-col gap-gutter-sm">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex items-center gap-gutter-md px-gutter-md py-3 rounded-md border-2 font-label text-label-lg transition-colors ${
                    item.active
                      ? 'bg-light-secondary-container border-sky-brand text-light-on-secondary-container'
                      : 'bg-light-surface border-transparent hover:bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={2.3} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t-2 border-light-outline-variant">
          {isDemoMode && (
            <div className="px-3 py-2 rounded-md bg-light-surface-container border border-light-outline-variant text-xs font-body text-light-on-surface-variant">
              Mode Demo Lokal Aktif
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-gutter-md px-gutter-md py-3 rounded-md bg-light-surface hover:bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface border-2 border-transparent font-label text-label-lg transition-colors"
          >
            <LogOut className="w-5 h-5" strokeWidth={2.3} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Center Main Area */}
      <main className="flex flex-col min-w-0 bg-light-surface">
        {/* Top Status Bar */}
        <header className="sticky top-0 z-10 bg-light-surface/95 backdrop-blur-sm border-b-2 border-light-outline-variant px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <Link to="/" className="flex lg:hidden items-center gap-2 mr-1">
              <img
                src="/assets/brand/logo-icon.png"
                alt="Logo Tutur Tangan"
                className="w-9 h-9 rounded-md bg-light-surface object-contain"
              />
              <span className="font-headline text-title-md">
                <span className="text-light-on-surface">tutur </span>
                <span className="text-emerald-brand">tangan</span>
              </span>
            </Link>

            {isModeSantai ? (
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm"
              >
                <Leaf className="w-4 h-4" />
                <span>Mode Santai Aktif</span>
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm">
                <span>Halo, {profile?.username ?? 'Pelajar'}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm">
            {/* Streak / Hari Istirahat */}
            {isRestDayToday ? (
              <div
                className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm tabular-nums"
                aria-label={`Hari Istirahat aktif, streak ${profile?.streak ?? 1} hari tetap aman`}
              >
                <Leaf className="w-4 h-4" />
                <span>Istirahat · {profile?.streak ?? 1}</span>
              </div>
            ) : (
              <div
                className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-label-lg tabular-nums"
                aria-label={`Streak ${profile?.streak ?? 1} hari`}
              >
                <Flame className="w-4 h-4 fill-amber-brand text-amber-text" />
                <span>{profile?.streak ?? 1}</span>
              </div>
            )}

            {/* Total XP */}
            <div
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-label-lg tabular-nums"
              aria-label={`Total ${profile?.xp ?? 0} XP`}
            >
              <Star className="w-4 h-4 fill-amber-brand text-amber-text" />
              <span>{profile?.xp ?? 0} XP</span>
            </div>
          </div>
        </header>

        <div className="flex-1 px-gutter-md lg:px-gutter-lg py-gutter-lg max-w-2xl w-full mx-auto flex flex-col gap-gutter-lg">
          {/* Gentle Screen-Time & Daily Session Limit Reminder */}
          {isDailyLimitReached && !limitBannerDismissed && (
            <section
              role="status"
              aria-label="Pengingat batas belajar harian"
              className="p-gutter-md rounded-xl bg-sage-tint border-2 border-sage-green flex flex-col gap-gutter-sm relative"
            >
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Tutup pengingat"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-light-surface/80 text-sage-text hover:bg-light-surface flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-start gap-gutter-sm pr-8">
                <span className="w-10 h-10 rounded-md bg-light-surface border border-sage-green flex items-center justify-center text-sage-text shrink-0">
                  <Clock className="w-5 h-5" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-title-md text-sage-text">
                    Kamu sudah cukup belajar hari ini, sampai jumpa besok! 🌿
                  </h2>
                  <p className="font-body text-body-md text-sage-text/90">
                    Waktu layar hari ini: <strong>{formatScreenTime(screenTimeSecondsToday)}</strong> ({sessionsCompletedToday} sesi). Mengistirahatkan mata & pikiran adalah bagian dari belajar yang sehat.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm pl-12">
                <button
                  type="button"
                  onClick={() => setShowBreakModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
                >
                  <Timer className="w-4 h-4" />
                  <span>Istirahat 20 Detik</span>
                </button>
                <button
                  type="button"
                  onClick={handleDismissBanner}
                  className="font-label text-label-sm text-sage-text/80 hover:text-sage-text px-2 py-1"
                >
                  Tutup pesan
                </button>
              </div>
            </section>
          )}

          {children}
        </div>
      </main>

      {/* Right Sidebar (Wellness & Daily Goal) */}
      <aside className="border-t-2 lg:border-t-0 lg:border-l-2 border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col gap-gutter-lg">
        {/* Target Harian Card */}
        <article className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-lg text-light-on-surface">Target Harian</h2>
              <span className="font-label text-label-sm text-sage-text">
                {isModeSantai ? 'Mode Santai: 1 Sesi Singkat' : `Target Reguler: ${dailyTarget} Sesi`}
              </span>
            </div>
            <span className="w-10 h-10 rounded-md bg-light-tertiary-container border border-amber-depth flex items-center justify-center text-amber-text shrink-0">
              <Zap className="w-5 h-5 fill-amber-brand" />
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant tabular-nums">
              <span>Progres Hari Ini</span>
              <span className="text-emerald-text">
                {Math.min(sessionsCompletedToday, dailyTarget)} / {dailyTarget} Sesi
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-light-surface-container border border-light-outline-variant overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-brand transition-all duration-progress-fill ease-progress-fill"
                style={{ width: `${Math.max(progressPercent, sessionsCompletedToday > 0 ? 15 : 6)}%` }}
              />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {isModeSantai
                ? 'Satu sesi singkat cukup untuk menjaga konsistensi tanpa membebani pikiranmu.'
                : 'Belajar bertahap setiap hari membantu memori otot tanganmu berkembang alami.'}
            </p>
          </div>

          {/* Waktu Layar Hari Ini */}
          <div className="pt-gutter-md border-t-2 border-light-outline-variant flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sage-text" />
                <span>Waktu Layar</span>
              </span>
              <span className={isDailyLimitReached ? 'text-sage-text font-semibold' : 'text-light-on-surface'}>
                {formatScreenTime(screenTimeSecondsToday)} / {dailyLimitMinutes} mnt
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-light-surface-container border border-light-outline-variant overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-progress-fill ease-progress-fill ${
                  isDailyLimitReached ? 'bg-sage-green' : 'bg-sky-brand'
                }`}
                style={{ width: `${Math.max(screenTimePercent, screenTimeSecondsToday > 0 ? 6 : 2)}%` }}
              />
            </div>
            <p className="font-body text-xs text-light-on-surface-variant">
              {isDailyLimitReached
                ? 'Batas sehat harian tercapai. Yuk istirahatkan matamu!'
                : `Pengingat lembut aktif setelah ${dailyLimitMinutes} menit belajar.`}
            </p>
          </div>
        </article>

        {/* Streak Ramah Mental (Hari Istirahat) Card */}
        <article className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-lg text-light-on-surface">
                Streak Ramah Mental
              </h2>
              <span className="font-label text-label-sm text-sage-text">
                {isRestDayToday
                  ? 'Hari Istirahat Aktif 🌿'
                  : `${restDaysRemaining}/${MAX_REST_DAYS_PER_WEEK} Hari Istirahat tersisa`}
              </span>
            </div>
            <span className="w-10 h-10 rounded-md bg-sage-tint border border-sage-green flex items-center justify-center text-sage-text shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
          </header>

          <p className="font-body text-body-md text-light-on-surface-variant">
            Tidak sempat belajar hari ini? Catat sebagai <strong>Hari Istirahat 🌿</strong> agar streak {profile?.streak ?? 1} harimu tetap aman tanpa rasa bersalah.
          </p>

          <div className="flex items-center gap-2">
            {Array.from({ length: MAX_REST_DAYS_PER_WEEK }).map((_, idx) => {
              const available = idx < restDaysRemaining;
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-label text-xs ${
                    available
                      ? 'bg-sage-tint text-sage-text border-sage-green'
                      : 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant line-through'
                  }`}
                >
                  <Leaf className="w-3.5 h-3.5" />
                  <span>{available ? 'Siap dipakai' : 'Terpakai'}</span>
                </span>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!isRestDayToday && restDaysRemaining === 0}
            onClick={toggleRestDayToday}
            className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-md border-2 border-b-4 font-label text-label-sm transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 disabled:opacity-60 disabled:cursor-not-allowed ${
              isRestDayToday
                ? 'bg-sage-tint text-sage-text border-sage-green hover:brightness-95'
                : 'bg-light-surface text-sage-text border-sage-green hover:bg-sage-tint/60'
            }`}
          >
            <Leaf className="w-4 h-4" />
            <span>
              {isRestDayToday
                ? 'Hari Istirahat Aktif (Batalkan)'
                : restDaysRemaining > 0
                  ? 'Ambil Hari Istirahat Hari Ini'
                  : 'Jatah Minggu Ini Habis'}
            </span>
          </button>
        </article>

        {/* Pojok Relaksasi Card */}
        <article className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-md">
          <header className="flex items-center gap-gutter-sm">
            <span className="w-10 h-10 rounded-md bg-light-surface border border-sage-green flex items-center justify-center text-sage-text shrink-0">
              <Eye className="w-5 h-5" />
            </span>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-lg text-sage-text leading-tight">
                Pojok Relaksasi
              </h2>
              <span className="font-label text-xs text-sage-text/80">
                Jaga mata, tangan & pikiran
              </span>
            </div>
          </header>

          <p className="font-body text-body-md text-sage-text">
            Terapkan aturan <strong>20-20-20</strong> atau tarik napas kotak <strong>4-4-4-4</strong> kapan saja saat mulai lelah menatap layar.
          </p>

          <div className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowBreathingModal(true)}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm whitespace-nowrap transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <Wind className="w-4 h-4 shrink-0" />
              <span>Latihan Napas</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBreakModal(true)}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm whitespace-nowrap transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>Jeda Mata 20 Detik</span>
            </button>

            {location.pathname !== '/minigame' && (
              <Link
                to="/minigame"
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm whitespace-nowrap transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
              >
                <Gamepad2 className="w-4 h-4 shrink-0" />
                <span>Kartu Memori Santai</span>
              </Link>
            )}
          </div>
        </article>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-light-surface border-t-2 border-light-outline-variant px-1.5 py-1.5 grid grid-cols-6 gap-0.5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-md font-label text-[10px] sm:text-xs ${
                item.active
                  ? 'bg-light-secondary-container text-sky-text'
                  : 'text-light-on-surface-variant'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="truncate max-w-full">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Gentle Daily Screen-Time Limit Pop-up */}
      {showLimitPopup && (
        <DailyLimitModal
          screenTimeText={formatScreenTime(screenTimeSecondsToday)}
          dailyLimitMinutes={dailyLimitMinutes}
          sessionsCompletedToday={sessionsCompletedToday}
          onStartBreak={handleStartBreakFromLimitPopup}
          onDismiss={handleDismissLimitPopup}
        />
      )}

      {/* Standalone Breathing Exercise Modal triggered from sidebar */}
      {showBreathingModal && (
        <BreathingExerciseModal onClose={() => setShowBreathingModal(false)} />
      )}

      {/* Standalone Digital Break Modal triggered from sidebar */}
      {showBreakModal && (
        <DigitalBreakModal
          onClose={() => setShowBreakModal(false)}
          subtitle="Istirahat sejenak di sela belajar sangat baik untuk mata & sendi jarimu."
        />
      )}
    </div>
  );
};
