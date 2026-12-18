import React, { useState } from 'react';
import { Leaf, Wind } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { MoodType } from '../types';
import { BreathingExerciseModal } from './BreathingExerciseModal';

const MOOD_OPTIONS: {
  id: MoodType;
  label: string;
  emoji: string;
  affirmation: string;
}[] = [
  {
    id: 'semangat',
    label: 'Semangat',
    emoji: '😊',
    affirmation: 'Energi bagus! Nikmati latihanmu hari ini dan tetap jaga postur tangan yang nyaman.',
  },
  {
    id: 'biasa',
    label: 'Biasa Saja',
    emoji: '😌',
    affirmation: 'Ritme yang pas. Mari berlatih beberapa isyarat ringan tanpa terburu-buru.',
  },
  {
    id: 'lelah',
    label: 'Lelah',
    emoji: '😴',
    affirmation: 'Tidak apa-apa belajar pelan hari ini, kesehatanmu tetap nomor satu.',
  },
];

export const MoodCheckIn: React.FC = () => {
  const { profile, updateMood } = useAuth();
  const [showBreathingModal, setShowBreathingModal] = useState(false);
  const selectedMood = profile?.current_mood ?? null;
  const activeOption = MOOD_OPTIONS.find((m) => m.id === selectedMood);

  const handleSelectMood = (mood: MoodType) => {
    void updateMood(mood);
    if (mood === 'lelah') {
      setShowBreathingModal(true);
    }
  };

  return (
    <section
      aria-labelledby="mood-checkin-title"
      className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h1 id="mood-checkin-title" className="font-headline text-headline-md text-sage-text">
            Bagaimana kondisimu hari ini?
          </h1>
          <p className="font-body text-body-md text-sage-text">
            {activeOption
              ? activeOption.affirmation
              : 'Pilih suasana hatimu agar Tutur Tangan menyesuaikan intensitas latihan hari ini.'}
          </p>
        </div>

        {selectedMood === 'lelah' && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface text-sage-text border border-sage-green font-label text-label-sm shrink-0">
            <Leaf className="w-3.5 h-3.5" />
            Mode Santai Aktif
          </span>
        )}
      </div>

      <div
        className="flex flex-wrap items-center gap-gutter-sm"
        role="radiogroup"
        aria-label="Pilih kondisi hari ini"
      >
        {MOOD_OPTIONS.map((option) => {
          const isSelected = selectedMood === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelectMood(option.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-full border-2 border-b-4 font-label text-label-lg transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 ${
                isSelected
                  ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                  : 'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              <span aria-hidden="true">{option.emoji}</span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {selectedMood === 'lelah' && (
        <div className="p-gutter-md rounded-lg bg-light-surface border border-sage-green flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm text-sage-text">
            <Wind className="w-5 h-5 shrink-0" />
            <span className="font-body text-body-md">
              Butuh jeda sebentar sebelum mulai? Coba napas kotak 4-4-4-4.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowBreathingModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sage-tint text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm transition-transform duration-button-press hover:brightness-95 active:translate-y-0.5 active:border-b-2 shrink-0"
          >
            <Wind className="w-4 h-4" />
            <span>Latihan Napas</span>
          </button>
        </div>
      )}

      {showBreathingModal && (
        <BreathingExerciseModal onClose={() => setShowBreathingModal(false)} />
      )}
    </section>
  );
};
