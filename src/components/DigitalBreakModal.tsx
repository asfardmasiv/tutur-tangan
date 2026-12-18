import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Hand, Sparkles, Star } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { playGentleComplete } from '../utils/soundEffects';

interface DigitalBreakModalProps {
  xpBadgeText?: string;
  subtitle?: string;
  onClose: () => void;
}

const TOTAL_SECONDS = 20;
const CIRCUMFERENCE = 2 * Math.PI * 52; // 326.73

export const DigitalBreakModal: React.FC<DigitalBreakModalProps> = ({
  xpBadgeText,
  subtitle = 'Alihkan pandanganmu dari layar sejauh 6 meter (aturan 20-20-20) dan regangkan jari-jari serta pergelangan tanganmu sebentar.',
  onClose,
}) => {
  const { recordDigitalBreak } = useAuth();
  const [remaining, setRemaining] = useState(TOTAL_SECONDS);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      setRunning(false);
      setFinished(true);
      recordDigitalBreak();
      playGentleComplete();
      return;
    }

    const timer = window.setTimeout(() => {
      setRemaining((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [running, remaining, recordDigitalBreak]);

  const progress = (TOTAL_SECONDS - remaining) / TOTAL_SECONDS;
  const dashOffset = CIRCUMFERENCE * progress;
  const formattedTime = `00:${remaining < 10 ? `0${remaining}` : remaining}`;

  const handleStart = () => {
    if (running || finished) return;
    setRunning(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-break-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-sage-tint/90 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-[480px] bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg sm:p-gutter-xl flex flex-col items-center text-center gap-gutter-md my-auto">
        {/* Top Celebratory Gentle Badge */}
        {xpBadgeText && (
          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-lg">
            <Star className="w-4 h-4 fill-amber-brand text-amber-text" />
            <span>{xpBadgeText}</span>
          </div>
        )}

        {/* Calming Illustration */}
        <div className="w-full max-w-[260px] aspect-video rounded-lg overflow-hidden bg-light-surface">
          <img
            src="/assets/illustrations/digital-break.svg"
            alt="Ilustrasi istirahat mata dan peregangan tangan"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Title & Friendly Instructions */}
        <header className="flex flex-col items-center gap-gutter-xs">
          <h2
            id="digital-break-title"
            className="font-headline text-headline-md text-light-on-surface text-balance"
          >
            Waktunya Jeda Digital (20 Detik)
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            {subtitle}
          </p>
        </header>

        {/* Mini Wellness Steps */}
        <div className="w-full grid grid-cols-2 gap-gutter-sm text-left">
          <div className="p-2.5 rounded-md bg-sage-tint/70 border border-sage-green/40 flex items-center gap-2 text-sage-text">
            <Eye className="w-4 h-4 shrink-0" />
            <span className="font-body text-xs">Tatap objek jauh (6m)</span>
          </div>
          <div className="p-2.5 rounded-md bg-sage-tint/70 border border-sage-green/40 flex items-center gap-2 text-sage-text">
            <Hand className="w-4 h-4 shrink-0" />
            <span className="font-body text-xs">Regangkan jari & tangan</span>
          </div>
        </div>

        {/* Large Circular Calming Countdown Timer (00:20) */}
        <div className="relative w-36 h-36 flex items-center justify-center" aria-live="polite">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#E8F5E9" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#4CAF50"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {finished ? (
              <div className="flex flex-col items-center gap-0.5 text-sage-text">
                <CheckCircle2 className="w-8 h-8 text-emerald-brand" />
                <span className="font-headline text-title-md">Selesai</span>
              </div>
            ) : (
              <span className="font-display text-display-lg-mobile text-sage-text tabular-nums">
                {formattedTime}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Buttons */}
        <footer className="w-full flex flex-col items-center gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            disabled={running || finished}
            onClick={handleStart}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-sage-green text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-70 disabled:cursor-default"
          >
            <Sparkles className="w-5 h-5" />
            <span>
              {finished
                ? 'Istirahat Selesai! Mata & Tangan Segar'
                : running
                  ? 'Sedang Beristirahat...'
                  : 'Mulai Istirahat 20 Detik'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1.5 transition-colors"
          >
            Kembali ke Dashboard
          </button>
        </footer>
      </div>
    </div>
  );
};
