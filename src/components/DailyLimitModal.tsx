import React from 'react';
import { Clock, Eye, Leaf, Timer, X } from 'lucide-react';

interface DailyLimitModalProps {
  screenTimeText: string;
  dailyLimitMinutes: number;
  sessionsCompletedToday: number;
  onStartBreak: () => void;
  onDismiss: () => void;
}

export const DailyLimitModal: React.FC<DailyLimitModalProps> = ({
  screenTimeText,
  dailyLimitMinutes,
  sessionsCompletedToday,
  onStartBreak,
  onDismiss,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-limit-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-sage-tint/90 backdrop-blur-md overflow-y-auto"
    >
      <div className="w-full max-w-[460px] bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg sm:p-gutter-xl flex flex-col items-center text-center gap-gutter-md my-auto relative">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pengingat batas harian"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-label-sm">
          <Leaf className="w-4 h-4" />
          <span>Pengingat Kesehatan Digital</span>
        </div>

        <div className="w-full max-w-[220px] aspect-video rounded-lg overflow-hidden bg-light-surface">
          <img
            src="/assets/illustrations/digital-break.svg"
            alt="Ilustrasi istirahat mata dan tangan"
            className="w-full h-full object-contain"
          />
        </div>

        <header className="flex flex-col items-center gap-gutter-xs">
          <h2
            id="daily-limit-modal-title"
            className="font-headline text-headline-md text-light-on-surface text-balance"
          >
            Batas Sehat Harian Tercapai 🌿
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Kamu sudah cukup belajar hari ini, sampai jumpa besok! Yuk istirahatkan matamu dan
            regangkan jari tangan agar tetap bugar.
          </p>
        </header>

        <div className="w-full grid grid-cols-2 gap-gutter-sm">
          <div className="p-3 rounded-lg bg-sage-tint/70 border border-sage-green/40 flex flex-col items-center gap-0.5 text-sage-text">
            <span className="inline-flex items-center gap-1 font-label text-xs">
              <Clock className="w-3.5 h-3.5" />
              <span>Waktu Layar</span>
            </span>
            <span className="font-headline text-title-md tabular-nums">{screenTimeText}</span>
            <span className="font-body text-[11px] opacity-80">Batas {dailyLimitMinutes} menit</span>
          </div>

          <div className="p-3 rounded-lg bg-sage-tint/70 border border-sage-green/40 flex flex-col items-center gap-0.5 text-sage-text">
            <span className="inline-flex items-center gap-1 font-label text-xs">
              <Eye className="w-3.5 h-3.5" />
              <span>Sesi Hari Ini</span>
            </span>
            <span className="font-headline text-title-md tabular-nums">
              {sessionsCompletedToday} Sesi
            </span>
            <span className="font-body text-[11px] opacity-80">Konsisten & sehat</span>
          </div>
        </div>

        <footer className="w-full flex flex-col items-center gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={onStartBreak}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
          >
            <Timer className="w-5 h-5" />
            <span>Mulai Istirahat 20 Detik</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-1.5 transition-colors"
          >
            Nanti Saja, Lanjut Sebentar
          </button>
        </footer>
      </div>
    </div>
  );
};
