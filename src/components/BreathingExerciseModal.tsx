import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, Wind, X } from 'lucide-react';

interface BreathingExerciseModalProps {
  onClose: () => void;
}

interface BreathPhase {
  label: string;
  hint: string;
  duration: number;
  scaleClass: string;
}

const PHASES: BreathPhase[] = [
  {
    label: 'Tarik Napas',
    hint: 'Tarik napas pelan melalui hidung...',
    duration: 4,
    scaleClass: 'scale-125 bg-emerald-brand/30 border-emerald-brand',
  },
  {
    label: 'Tahan',
    hint: 'Tahan dengan rileks, lemaskan bahu...',
    duration: 4,
    scaleClass: 'scale-125 bg-sage-green/35 border-sage-green',
  },
  {
    label: 'Hembuskan',
    hint: 'Hembuskan perlahan lewat mulut...',
    duration: 4,
    scaleClass: 'scale-90 bg-light-secondary-container border-sky-brand',
  },
  {
    label: 'Tahan',
    hint: 'Rasakan ketenangan sejenak...',
    duration: 4,
    scaleClass: 'scale-90 bg-sage-tint border-sage-green',
  },
];

// 2 siklus penuh 4-4-4-4 = 32 detik (~30 detik)
const TOTAL_CYCLES = 2;
const CYCLE_SECONDS = PHASES.reduce((acc, p) => acc + p.duration, 0);
const TOTAL_SECONDS = TOTAL_CYCLES * CYCLE_SECONDS;

export const BreathingExerciseModal: React.FC<BreathingExerciseModalProps> = ({ onClose }) => {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running || finished) return;
    if (elapsed >= TOTAL_SECONDS) {
      setRunning(false);
      setFinished(true);
      return;
    }

    const timer = window.setTimeout(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [running, elapsed, finished]);

  const remainingTotal = Math.max(0, TOTAL_SECONDS - elapsed);
  const currentCycle = Math.min(TOTAL_CYCLES, Math.floor(elapsed / CYCLE_SECONDS) + 1);
  const secondInCycle = elapsed % CYCLE_SECONDS;

  let phaseIdx = 0;
  let phaseSecond = secondInCycle;
  let acc = 0;
  for (let i = 0; i < PHASES.length; i++) {
    if (secondInCycle < acc + PHASES[i].duration) {
      phaseIdx = i;
      phaseSecond = secondInCycle - acc;
      break;
    }
    acc += PHASES[i].duration;
  }

  const currentPhase = PHASES[phaseIdx];
  const phaseCountdown = currentPhase.duration - phaseSecond;

  const circleScaleClass = finished
    ? 'scale-100 bg-sage-tint border-emerald-brand'
    : running
      ? currentPhase.scaleClass
      : 'scale-100 bg-sage-tint border-sage-green';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="breathing-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-sage-tint/90 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-[460px] bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg sm:p-gutter-xl flex flex-col items-center text-center gap-gutter-md my-auto relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup latihan napas"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm">
          <Wind className="w-4 h-4" />
          <span>Latihan Napas Kotak (4-4-4-4)</span>
        </div>

        <header className="flex flex-col items-center gap-gutter-xs">
          <h2
            id="breathing-modal-title"
            className="font-headline text-headline-md text-light-on-surface text-balance"
          >
            Tenangkan Pikiran Sebelum Belajar
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            {finished
              ? 'Pikiran lebih rileks! Sekarang kamu siap belajar BISINDO dengan ritme santai.'
              : running
                ? currentPhase.hint
                : 'Ikuti irama lingkaran selama 32 detik (2 siklus) untuk meredakan rasa lelah.'}
          </p>
        </header>

        {/* Animated Breathing Circle */}
        <div className="w-48 h-48 flex items-center justify-center my-2" aria-live="polite">
          <div
            className={`w-36 h-36 rounded-full border-4 flex flex-col items-center justify-center transition-all duration-[3800ms] ease-in-out ${circleScaleClass}`}
          >
            {finished ? (
              <div className="flex flex-col items-center gap-1 text-sage-text">
                <CheckCircle2 className="w-9 h-9 text-emerald-brand" />
                <span className="font-headline text-title-md">Selesai</span>
              </div>
            ) : running ? (
              <div className="flex flex-col items-center gap-0.5 text-sage-text">
                <span className="font-headline text-title-md">{currentPhase.label}</span>
                <span className="font-display text-display-lg-mobile tabular-nums">
                  {phaseCountdown}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 text-sage-text">
                <Wind className="w-8 h-8" />
                <span className="font-label text-label-sm">4 · 4 · 4 · 4</span>
              </div>
            )}
          </div>
        </div>

        {/* Cycle & Remaining Time Pill */}
        <div className="flex items-center gap-gutter-sm text-xs font-label text-light-on-surface-variant tabular-nums">
          <span className="px-3 py-1 rounded-full bg-light-surface-container border border-light-outline-variant">
            Siklus {finished ? TOTAL_CYCLES : currentCycle} / {TOTAL_CYCLES}
          </span>
          <span className="px-3 py-1 rounded-full bg-light-surface-container border border-light-outline-variant">
            Sisa 00:{remainingTotal < 10 ? `0${remainingTotal}` : remainingTotal}
          </span>
        </div>

        {/* Action Buttons */}
        <footer className="w-full flex flex-col items-center gap-gutter-sm pt-gutter-xs">
          {finished ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
            >
              <Sparkles className="w-5 h-5" />
              <span>Lanjut Belajar Santai</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-sage-green text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
              >
                <Wind className="w-5 h-5" />
                <span>
                  {running
                    ? 'Jeda Latihan'
                    : elapsed > 0
                      ? 'Lanjutkan Napas'
                      : 'Mulai Latihan Napas (32 Detik)'}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1.5 transition-colors"
              >
                Lewati, langsung belajar
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
};
