import React, { useState } from 'react';
import { CheckCircle2, Flame, Leaf, Sparkles, Star, Timer } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { SessionSummaryData } from '../types';
import { DigitalBreakModal } from './DigitalBreakModal';

interface LessonCompleteModalProps {
  summary: SessionSummaryData;
  onRetry: () => void;
  onBackToDashboard: () => void;
}

type CheckoutFeeling = 'tenang' | 'puas' | 'istirahat';

const CHECKOUT_OPTIONS: {
  id: CheckoutFeeling;
  emoji: string;
  label: string;
  affirmation: string;
}[] = [
  {
    id: 'tenang',
    emoji: '😌',
    label: 'Lebih Tenang',
    affirmation: 'Senang mendengarnya! Ritme belajar yang tenang membantu ingatan isyarat bertahan lebih lama.',
  },
  {
    id: 'puas',
    emoji: '😊',
    label: 'Puas',
    affirmation: 'Keren! Rayakan progres kecilmu hari ini, lalu istirahatkan mata & tanganmu sejenak.',
  },
  {
    id: 'istirahat',
    emoji: '🌿',
    label: 'Butuh Istirahat',
    affirmation: 'Terima kasih sudah mendengarkan tubuhmu. Yuk langsung ambil Jeda Digital 20 detik sekarang!',
  },
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}d`;
  return `${mins}m ${secs}d`;
}

export const LessonCompleteModal: React.FC<LessonCompleteModalProps> = ({
  summary,
  onRetry,
  onBackToDashboard,
}) => {
  const { profile, sessionsCompletedToday, wellnessSettings } = useAuth();
  const isTantanganUnit1 =
    summary.lesson.order_index === 4 ||
    /tantangan|evaluasi/i.test(summary.lesson.title);

  const [step, setStep] = useState<'summary' | 'digital-break'>(() =>
    isTantanganUnit1 && wellnessSettings.breakReminder ? 'digital-break' : 'summary'
  );
  const [checkoutFeeling, setCheckoutFeeling] = useState<CheckoutFeeling | null>(null);

  const handleSelectCheckout = (feeling: CheckoutFeeling) => {
    setCheckoutFeeling(feeling);
    const entry = {
      feeling,
      date: new Date().toISOString(),
      lessonTitle: summary.lesson.title,
    };
    try {
      window.localStorage.setItem('tuturtangan_last_checkout', JSON.stringify(entry));
      const rawHist = window.localStorage.getItem('tuturtangan_checkout_history');
      const prevHist = rawHist ? (JSON.parse(rawHist) as typeof entry[]) : [];
      const nextHist = [entry, ...prevHist].slice(0, 10);
      window.localStorage.setItem('tuturtangan_checkout_history', JSON.stringify(nextHist));
    } catch {
      // ignore storage errors
    }
  };

  const selectedCheckout = CHECKOUT_OPTIONS.find((opt) => opt.id === checkoutFeeling);

  const isModeSantai = profile?.current_mood === 'lelah';
  const dailyTarget = isModeSantai ? 1 : 3;

  if (step === 'digital-break') {
    return (
      <DigitalBreakModal
        xpBadgeText={
          isTantanganUnit1
            ? `+${summary.xpEarned} XP · ${summary.lesson.title} Selesai!`
            : `+${summary.xpEarned} XP Selesai!`
        }
        subtitle={
          isTantanganUnit1
            ? `Hebat! Kamu baru saja menyelesaikan ${summary.lesson.title}. Alihkan pandangan sejauh 6 meter (20-20-20) dan regangkan jari-jari tanganmu selama 20 detik.`
            : undefined
        }
        onClose={onBackToDashboard}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      {/* Top Status Header */}
      <header className="w-full max-w-5xl mx-auto px-gutter-lg pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-md">
        {isModeSantai ? (
          <span className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm">
            <Leaf className="w-4 h-4" />
            <span>Mode Santai Aktif</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm">
            <span>Unit 1 Selesai</span>
          </span>
        )}

        <div className="flex-1 max-w-md h-4 rounded-full bg-light-surface-container border-2 border-light-outline-variant overflow-hidden p-0.5">
          <div className="h-full w-full rounded-full bg-emerald-brand" />
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <div className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-label-lg tabular-nums">
            <Flame className="w-4 h-4 fill-amber-brand text-amber-text" />
            <span>{profile?.streak ?? 1}</span>
          </div>

          <div className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-label-lg tabular-nums">
            <Star className="w-4 h-4 fill-amber-brand text-amber-text" />
            <span>{profile?.xp ?? 0} XP</span>
          </div>
        </div>
      </header>

      {/* Main Centered Summary Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-gutter-lg py-gutter-md flex flex-col items-center justify-center text-center gap-gutter-lg">
        {/* Celebratory Illustration */}
        <div className="w-full max-w-[300px] aspect-video rounded-xl overflow-hidden bg-light-surface">
          <img
            src="/assets/illustrations/session-complete.svg"
            alt="Ilustrasi perayaan sesi belajar BISINDO selesai"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Title & Encouraging Copy */}
        <div className="flex flex-col items-center gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
            Sesi {summary.lesson.title} Selesai!
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
            Kerja bagus, {profile?.username ?? 'Pelajar'}! Kamu berlatih dengan ritme yang tenang dan konsisten.
          </p>
        </div>

        {/* 3 Summary Metric Cards */}
        <section
          aria-label="Ringkasan hasil latihan"
          className="w-full grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch"
        >
          <article className="p-gutter-md rounded-xl bg-light-tertiary-container border-2 border-amber-depth flex flex-col items-center justify-center gap-gutter-xs">
            <span className="font-label text-label-sm uppercase tracking-wider text-amber-text">
              Poin Didapat
            </span>
            <div className="flex items-center gap-gutter-xs text-amber-text">
              <Star className="w-5 h-5 fill-amber-brand" />
              <span className="font-headline text-headline-md tabular-nums">
                +{summary.xpEarned} XP
              </span>
            </div>
          </article>

          <article className="p-gutter-md rounded-xl bg-sage-tint border-2 border-sage-green flex flex-col items-center justify-center gap-gutter-xs">
            <span className="font-label text-label-sm uppercase tracking-wider text-sage-text">
              Akurasi Isyarat
            </span>
            <div className="flex items-center gap-gutter-xs text-sage-text">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-headline text-headline-md tabular-nums">
                {summary.accuracy}%
              </span>
            </div>
          </article>

          <article className="p-gutter-md rounded-xl bg-light-secondary-container border-2 border-sky-brand flex flex-col items-center justify-center gap-gutter-xs">
            <span className="font-label text-label-sm uppercase tracking-wider text-sky-text">
              Durasi Santai
            </span>
            <div className="flex items-center gap-gutter-xs text-sky-text">
              <Timer className="w-5 h-5" />
              <span className="font-headline text-headline-md tabular-nums">
                {formatDuration(summary.durationSeconds)}
              </span>
            </div>
          </article>
        </section>

        {/* Mastered Letters Recap */}
        <div className="w-full p-gutter-md rounded-xl bg-light-surface-container border-2 border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-title text-title-md text-light-on-surface">
            Huruf yang Dilatih:
          </span>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {summary.lettersPracticed.map((letter) => (
              <span
                key={letter}
                className="w-10 h-10 rounded-md bg-emerald-brand border-2 border-emerald-depth flex items-center justify-center font-headline text-title-lg text-light-on-surface"
              >
                {letter}
              </span>
            ))}
          </div>
        </div>

        {/* Mindful Check-out 1 Klik */}
        <section
          aria-label="Refleksi singkat setelah berlatih"
          className="w-full p-gutter-md rounded-xl bg-sage-tint border border-sage-green flex flex-col gap-gutter-sm text-left"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-gutter-xs text-sage-text">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="font-title text-title-md">
                Bagaimana perasaanmu setelah berlatih?
              </span>
            </div>
            <span className="font-label text-xs text-sage-text/80">
              Target Harian: {Math.min(sessionsCompletedToday, dailyTarget)}/{dailyTarget} Sesi
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {CHECKOUT_OPTIONS.map((opt) => {
              const active = checkoutFeeling === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectCheckout(opt.id)}
                  className={`px-2.5 py-2 rounded-lg border-2 font-label text-xs flex items-center justify-center gap-1.5 transition-all ${
                    active
                      ? 'bg-emerald-brand text-light-on-surface border-emerald-depth scale-[1.02]'
                      : 'bg-light-surface text-sage-text border-sage-green/50 hover:border-sage-green'
                  }`}
                >
                  <span className="text-base" aria-hidden="true">
                    {opt.emoji}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {selectedCheckout && (
            <p className="font-body text-xs text-sage-text leading-relaxed pt-0.5">
              {selectedCheckout.affirmation}
            </p>
          )}
        </section>
      </main>

      {/* Bottom Footer Bar */}
      <footer className="w-full border-t-2 border-light-outline-variant bg-light-surface">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-md bg-light-surface text-light-on-surface-variant border-2 border-light-outline-variant border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
          >
            Ulangi Sesi
          </button>

          {wellnessSettings.breakReminder ? (
            <button
              type="button"
              onClick={() => setStep('digital-break')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
            >
              Lanjut ke Jeda Digital (20 Detik)
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
            >
              Kembali ke Dashboard
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
