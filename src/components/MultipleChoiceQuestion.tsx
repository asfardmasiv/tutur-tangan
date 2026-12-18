import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { BISINDO_GUIDES } from '../data/bisindoData';
import type { BisindoLetter } from '../types';
import { playSoftError, playSuccessChime } from '../utils/soundEffects';

interface MultipleChoiceQuestionProps {
  targetLetter: BisindoLetter;
  options: BisindoLetter[];
  onAnswer: (isCorrect: boolean) => void;
}

export const MultipleChoiceQuestion: React.FC<MultipleChoiceQuestionProps> = ({
  targetLetter,
  options,
  onAnswer,
}) => {
  const [selected, setSelected] = useState<BisindoLetter | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const guide = BISINDO_GUIDES[targetLetter];
  const isCorrect = selected === targetLetter;

  const handleCheck = () => {
    if (!selected || submitted) return;
    setSubmitted(true);
    if (selected === targetLetter) {
      playSuccessChime();
    } else {
      playSoftError();
    }
  };

  const handleContinue = () => {
    onAnswer(isCorrect);
  };

  return (
    <div className="w-full flex flex-col items-center gap-gutter-lg">
      {/* Header Prompt */}
      <div className="w-full flex flex-col gap-gutter-xs text-center sm:text-left">
        <span className="font-label text-label-sm uppercase tracking-wider text-sky-text">
          Pilihan Ganda Visual
        </span>
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Huruf BISINDO apakah yang diperagakan gambar ini?
        </h1>
      </div>

      {/* Sign Illustration Card */}
      <div className="w-full max-w-sm rounded-xl bg-sage-tint/70 border-2 border-light-outline-variant p-gutter-lg flex flex-col items-center gap-gutter-md">
        <div className="w-52 h-52 rounded-xl bg-light-surface border-2 border-sage-green/40 p-3 flex items-center justify-center">
          <img
            src={guide.image}
            alt="Ilustrasi isyarat tangan BISINDO"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="inline-flex items-center gap-1.5 text-sage-text font-body text-body-md text-center">
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>{guide.shortCue}</span>
        </div>
      </div>

      {/* 4 Letter Options Grid */}
      <div className="w-full max-w-lg grid grid-cols-2 gap-gutter-md">
        {options.map((letter) => {
          const isSelected = selected === letter;
          const isRightAnswer = submitted && letter === targetLetter;
          const isWrongChoice = submitted && isSelected && letter !== targetLetter;

          let cardClass =
            'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container';

          if (isRightAnswer) {
            cardClass = 'bg-sage-tint text-sage-text border-emerald-brand';
          } else if (isWrongChoice) {
            cardClass = 'bg-red-50 text-light-error border-light-error';
          } else if (isSelected) {
            cardClass =
              'bg-light-secondary-container text-light-on-secondary-container border-sky-brand';
          }

          return (
            <button
              key={letter}
              type="button"
              disabled={submitted}
              onClick={() => setSelected(letter)}
              className={`py-5 px-gutter-lg rounded-xl border-2 border-b-4 font-display text-headline-lg transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 disabled:cursor-default ${cardClass}`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {submitted && (
        <div
          className={`w-full max-w-lg p-gutter-md rounded-xl border-2 flex items-center gap-gutter-sm ${
            isCorrect
              ? 'bg-sage-tint border-emerald-brand text-sage-text'
              : 'bg-red-50 border-light-error text-light-error'
          }`}
        >
          {isCorrect ? (
            <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-text" />
          ) : (
            <XCircle className="w-6 h-6 shrink-0 text-light-error" />
          )}
          <div className="flex flex-col">
            <span className="font-headline text-title-md">
              {isCorrect ? 'Benar! +10 XP' : `Belum tepat — jawaban benar adalah huruf ${targetLetter}`}
            </span>
            <span className="font-body text-body-md opacity-90">{guide.tip}</span>
          </div>
        </div>
      )}

      {/* Action Button */}
      <div className="w-full max-w-lg flex justify-end pt-gutter-sm">
        {!submitted ? (
          <button
            type="button"
            disabled={!selected}
            onClick={handleCheck}
            className="w-full sm:w-auto inline-flex items-center justify-center px-gutter-xl py-3.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Periksa Jawaban
          </button>
        ) : (
          <button
            type="button"
            onClick={handleContinue}
            className="w-full sm:w-auto inline-flex items-center justify-center px-gutter-xl py-3.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
          >
            Lanjut
          </button>
        )}
      </div>
    </div>
  );
};
