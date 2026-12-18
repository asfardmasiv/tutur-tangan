import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Sparkles, Video } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ALL_BISINDO_LETTERS, BISINDO_GUIDES } from '../data/bisindoData';
import { useAuth } from '../contexts/AuthContext';
import type { BisindoLetter } from '../types';

export const GuidePage: React.FC = () => {
  const { lessons } = useAuth();
  const [selectedLetter, setSelectedLetter] = useState<BisindoLetter>('A');
  const [handFilter, setHandFilter] = useState<'all' | 1 | 2>('all');

  const activeGuide = BISINDO_GUIDES[selectedLetter];
  const practiceLesson =
    lessons.find((l) => l.target_letters.includes(selectedLetter)) ?? lessons[0];
  const filteredLetters = ALL_BISINDO_LETTERS.filter(
    (letter) => handFilter === 'all' || BISINDO_GUIDES[letter].hands === handFilter
  );
  const oneHandCount = ALL_BISINDO_LETTERS.filter((l) => BISINDO_GUIDES[l].hands === 1).length;
  const twoHandCount = ALL_BISINDO_LETTERS.filter((l) => BISINDO_GUIDES[l].hands === 2).length;

  return (
    <AppShell>
      {/* Contextual Back + Title */}
      <div className="flex flex-col gap-gutter-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-xs self-start font-label text-label-lg text-sky-text hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Peta Belajar</span>
        </Link>

        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Panduan Abjad BISINDO (A–Z Lengkap)
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Pelajari posisi jari untuk semua {ALL_BISINDO_LETTERS.length} huruf A–Z ({oneHandCount} huruf 1-tangan & {twoHandCount} huruf 2-tangan khas BISINDO) sebelum berlatih di kamera.
          </p>
        </div>
      </div>

      {/* Featured Active Letter Card */}
      <section
        aria-labelledby="featured-letter-title"
        className="p-gutter-lg rounded-xl bg-light-secondary-container border-2 border-sky-brand grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-gutter-lg items-center"
      >
        <div className="w-full max-w-[170px] mx-auto aspect-square rounded-lg bg-light-surface border-2 border-sky-brand overflow-hidden flex items-center justify-center p-2">
          <img
            src={activeGuide.image}
            alt={`Referensi isyarat BISINDO huruf ${activeGuide.letter}`}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-11 h-11 rounded-md bg-sky-brand border-2 border-sky-depth flex items-center justify-center font-display text-headline-md text-light-on-surface">
              {activeGuide.letter}
            </span>
            <h2
              id="featured-letter-title"
              className="font-headline text-headline-md text-light-on-secondary-container"
            >
              Cara Membuat Huruf {activeGuide.letter}
            </h2>
          </div>

          <ul className="flex flex-col gap-1.5 font-body text-body-md text-light-on-secondary-container">
            {activeGuide.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-1 shrink-0 text-sky-depth" />
                <span>{step}</span>
              </li>
            ))}
          </ul>

          <div className="pt-1 flex flex-wrap items-center gap-gutter-sm">
            <Link
              to={`/lesson/${practiceLesson.id}`}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
            >
              <Video className="w-4 h-4" />
              <span>Latih di Kamera</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Filter 1 Tangan vs 2 Tangan */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter jumlah tangan">
        <button
          type="button"
          role="tab"
          aria-selected={handFilter === 'all'}
          onClick={() => setHandFilter('all')}
          className={`px-3.5 py-1.5 rounded-full border-2 font-label text-xs transition-colors ${
            handFilter === 'all'
              ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
              : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
          }`}
        >
          Semua ({ALL_BISINDO_LETTERS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={handFilter === 1}
          onClick={() => setHandFilter(1)}
          className={`px-3.5 py-1.5 rounded-full border-2 font-label text-xs transition-colors ${
            handFilter === 1
              ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
              : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
          }`}
        >
          1 Tangan ({oneHandCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={handFilter === 2}
          onClick={() => setHandFilter(2)}
          className={`px-3.5 py-1.5 rounded-full border-2 font-label text-xs transition-colors ${
            handFilter === 2
              ? 'bg-light-secondary-container text-sky-text border-sky-brand'
              : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant hover:text-light-on-surface'
          }`}
        >
          2 Tangan ({twoHandCount})
        </button>
      </div>

      {/* 12 Letters Grid */}
      <section aria-label="Daftar huruf BISINDO" className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
        {filteredLetters.map((letter) => {
          const guide = BISINDO_GUIDES[letter];
          const isSelected = selectedLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`p-gutter-md rounded-xl border-2 border-b-4 flex flex-col items-center gap-gutter-sm text-center transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 relative ${
                isSelected
                  ? 'bg-sage-tint border-emerald-brand'
                  : 'bg-light-surface border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              {guide.hands === 2 && (
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-[10px]">
                  2 Tangan
                </span>
              )}
              {guide.isDynamic && (
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-[10px]">
                  Gerak
                </span>
              )}
              <div className="w-24 h-24 rounded-lg bg-light-surface border border-light-outline-variant p-1.5 flex items-center justify-center">
                <img
                  src={guide.image}
                  alt={`Huruf ${letter}`}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col items-center">
                <span className="font-display text-headline-md text-light-on-surface">
                  Huruf {letter}
                </span>
                <span className="font-body text-xs text-light-on-surface-variant line-clamp-2">
                  {guide.shortCue}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <div className="p-gutter-md rounded-xl bg-sage-tint border border-sage-green flex items-center gap-gutter-sm text-sage-text">
        <Sparkles className="w-5 h-5 shrink-0" />
        <p className="font-body text-body-md">
          Tips kamera: pastikan pencahayaan cukup terang dan posisikan tangan di tengah layar sekitar 40–60 cm dari webcam.
        </p>
      </div>
    </AppShell>
  );
};
