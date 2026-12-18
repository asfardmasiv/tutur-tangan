import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Star, X } from 'lucide-react';
import { CameraPractice } from '../components/CameraPractice';
import { LessonCompleteModal } from '../components/LessonCompleteModal';
import { MultipleChoiceQuestion } from '../components/MultipleChoiceQuestion';
import { useAuth } from '../contexts/AuthContext';
import { ALL_BISINDO_LETTERS } from '../data/bisindoData';
import type { BisindoLetter, LessonQuestion, SessionSummaryData } from '../types';

function buildOptions(target: BisindoLetter): BisindoLetter[] {
  const others = ALL_BISINDO_LETTERS.filter((l) => l !== target);
  const shuffledOthers = [...others].sort(() => Math.random() - 0.5).slice(0, 3);
  return [target, ...shuffledOthers].sort(() => Math.random() - 0.5);
}

function buildLessonQuestions(letters: BisindoLetter[]): LessonQuestion[] {
  const questions: LessonQuestion[] = [];
  letters.forEach((letter, idx) => {
    questions.push({
      id: `mc-${letter}-${idx}`,
      type: 'multiple-choice',
      targetLetter: letter,
      options: buildOptions(letter),
    });
    questions.push({
      id: `cam-${letter}-${idx}`,
      type: 'camera-practice',
      targetLetter: letter,
    });
  });

  return questions;
}

export const LessonPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lessons, profile, completeLesson } = useAuth();

  const lesson = useMemo(
    () => lessons.find((l) => l.id === id) ?? lessons[0],
    [lessons, id]
  );

  const isModeSantai = profile?.current_mood === 'lelah';
  const [attemptKey, setAttemptKey] = useState(0);

  const questions = useMemo(
    () => buildLessonQuestions(lesson.target_letters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson, attemptKey]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);
  const [summary, setSummary] = useState<SessionSummaryData | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  const currentQuestion = questions[currentIndex];
  const progressPercent = Math.round((currentIndex / questions.length) * 100);

  const finishLesson = async (finalCorrectCount: number) => {
    const durationSeconds = Math.max(15, Math.round((Date.now() - startTimeRef.current) / 1000));
    const accuracy = Math.round((finalCorrectCount / questions.length) * 100);
    const xpEarned = lesson.xp_reward;

    await completeLesson(lesson.id, xpEarned);

    setSummary({
      lesson,
      xpEarned,
      accuracy,
      durationSeconds,
      lettersPracticed: Array.from(new Set(questions.map((q) => q.targetLetter))),
    });
  };

  const advance = (wasCorrect: boolean) => {
    const nextCorrect = wasCorrect ? correctCount + 1 : correctCount;
    if (wasCorrect) {
      setCorrectCount(nextCorrect);
    } else if (!isModeSantai) {
      setHearts((h) => Math.max(1, h - 1));
    }

    if (currentIndex + 1 >= questions.length) {
      void finishLesson(nextCorrect);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleRetry = () => {
    setSummary(null);
    setCurrentIndex(0);
    setHearts(5);
    setCorrectCount(0);
    startTimeRef.current = Date.now();
    setAttemptKey((k) => k + 1);
  };

  if (summary) {
    return (
      <LessonCompleteModal
        summary={summary}
        onRetry={handleRetry}
        onBackToDashboard={() => navigate('/')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      {/* Top Bar: Close (X), Thick Green Progress Bar, Heart & XP Counter */}
      <header className="w-full max-w-5xl mx-auto px-gutter-md sm:px-gutter-lg pt-gutter-lg pb-gutter-md flex items-center gap-gutter-md">
        <Link
          to="/"
          aria-label="Kembali ke Dashboard"
          className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface text-light-on-surface-variant border-2 border-light-outline-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors shrink-0"
        >
          <X className="w-5 h-5" />
        </Link>

        {/* Thick Rounded Green Progress Bar */}
        <div
          className="flex-1 h-5 rounded-full bg-light-surface-container border-2 border-light-outline-variant overflow-hidden p-0.5"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres pelajaran ${progressPercent}%`}
        >
          <div
            className="h-full rounded-full bg-emerald-brand transition-all duration-progress-fill ease-progress-fill"
            style={{ width: `${Math.max(progressPercent, 8)}%` }}
          />
        </div>

        {/* Heart, Progress Count & XP Counter */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-light-surface-container border-2 border-light-outline-variant text-light-on-surface-variant font-label text-label-sm tabular-nums">
            <span>{currentIndex + 1}/{questions.length}</span>
          </div>

          <div className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-surface-container border-2 border-light-outline-variant text-light-on-surface font-label text-label-lg tabular-nums">
            <Heart className="w-4 h-4 fill-light-error text-light-error" />
            <span>{isModeSantai ? '∞' : hearts}</span>
          </div>

          <div className="hidden sm:inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-label-lg tabular-nums">
            <Star className="w-4 h-4 fill-amber-brand text-amber-text" />
            <span>{profile?.xp ?? 0} XP</span>
          </div>
        </div>
      </header>

      {/* Main Centered Question Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-col items-center justify-center">
        {currentQuestion.type === 'multiple-choice' ? (
          <MultipleChoiceQuestion
            key={currentQuestion.id}
            targetLetter={currentQuestion.targetLetter}
            options={currentQuestion.options ?? ALL_BISINDO_LETTERS.slice(0, 4)}
            onAnswer={(isCorrect) => advance(isCorrect)}
          />
        ) : (
          <CameraPractice
            key={currentQuestion.id}
            targetLetter={currentQuestion.targetLetter}
            onSuccess={() => advance(true)}
            onSkip={() => advance(false)}
          />
        )}
      </main>
    </div>
  );
};
