import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Gamepad2,
  Hand,
  HeartHandshake,
  HelpCircle,
  Leaf,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Video,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { DigitalBreakModal } from '../components/DigitalBreakModal';
import { useAuth } from '../contexts/AuthContext';
import { ALL_BISINDO_LETTERS, BISINDO_GUIDES, UNIT_1_LETTERS } from '../data/bisindoData';
import type { BisindoLetter } from '../types';
import {
  playCardFlip,
  playGentleComplete,
  playSoftError,
  playSuccessChime,
} from '../utils/soundEffects';

type GamePhase = 'lobby' | 'playing';
type DifficultyMode = 'calm' | 'focus';
type LetterPoolMode = 'learned' | 'all';

interface MemoryCard {
  id: string;
  letter: BisindoLetter;
  kind: 'sign' | 'letter';
}

const MINDFUL_AFFIRMATIONS: string[] = [
  'Belajar tidak harus terburu-buru. Setiap langkah kecil yang tenang tetap membawamu maju. 🌿',
  'Mengistirahatkan tangan dari kamera sambil bermain adalah bentuk sayang pada dirimu sendiri. ✨',
  'Otak menyerap bahasa baru paling baik saat hati terasa rileks dan bebas dari rasa takut salah. 🍃',
  'Konsistensi yang lembut jauh lebih kuat daripada memaksakan diri hingga lelah. Kamu hebat hari ini! 💚',
  'Setiap isyarat yang kamu ingat adalah jembatan komunikasi baru yang inklusif dan penuh empati. 🤲',
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const HowToPlayVisual: React.FC = () => (
  <div className="flex flex-col gap-gutter-md">
    {/* Visual Pair Example */}
    <div className="p-gutter-md rounded-xl bg-sage-tint/70 border border-sage-green flex items-center justify-center gap-3 sm:gap-5">
      {/* Mini Sign Card */}
      <div className="w-24 h-28 rounded-lg bg-light-surface border-2 border-b-4 border-sage-green p-2 flex flex-col items-center justify-between shadow-sm">
        <span className="px-2 py-0.5 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-[9px]">
          Isyarat
        </span>
        <img
          src="/assets/signs/C.svg"
          alt="Contoh kartu gambar isyarat huruf C"
          className="w-12 h-12 object-contain"
        />
        <span className="font-label text-[9px] text-light-on-surface-variant">Gambar tangan</span>
      </div>

      <div className="flex flex-col items-center gap-1 text-emerald-text">
        <span className="w-9 h-9 rounded-full bg-light-surface border-2 border-emerald-brand flex items-center justify-center">
          <ArrowLeftRight className="w-4 h-4" />
        </span>
        <span className="font-label text-[11px]">Cocok!</span>
      </div>

      {/* Mini Letter Card */}
      <div className="w-24 h-28 rounded-lg bg-light-secondary-container/60 border-2 border-b-4 border-sky-brand p-2 flex flex-col items-center justify-between shadow-sm">
        <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-[9px]">
          Huruf
        </span>
        <span className="font-display text-headline-lg leading-none text-emerald-text">C</span>
        <span className="font-label text-[9px] text-light-on-surface-variant">1 Tangan</span>
      </div>
    </div>

    {/* 3 Concise Steps */}
    <ol className="grid sm:grid-cols-3 gap-gutter-sm">
      <li className="p-3 rounded-lg bg-light-surface-container border border-light-outline-variant flex flex-col gap-1">
        <span className="font-label text-xs text-emerald-text">1. Buka 2 Kartu</span>
        <p className="font-body text-xs text-light-on-surface-variant">
          Ketuk dua kartu tertutup untuk melihat isi di baliknya.
        </p>
      </li>
      <li className="p-3 rounded-lg bg-light-surface-container border border-light-outline-variant flex flex-col gap-1">
        <span className="font-label text-xs text-emerald-text">2. Cari Pasangannya</span>
        <p className="font-body text-xs text-light-on-surface-variant">
          Pasangkan <strong>ilustrasi tangan</strong> dengan <strong>huruf BISINDO</strong> yang tepat.
        </p>
      </li>
      <li className="p-3 rounded-lg bg-light-surface-container border border-light-outline-variant flex flex-col gap-1">
        <span className="font-label text-xs text-emerald-text">3. Bermain Tanpa Stres</span>
        <p className="font-body text-xs text-light-on-surface-variant">
          Tanpa waktu mundur & tanpa nyawa. Selesaikan ronde untuk <strong>+10 XP</strong>!
        </p>
      </li>
    </ol>
  </div>
);

export const MiniGamePage: React.FC = () => {
  const { profile, lessons, progress, awardBonusXp } = useAuth();
  const isModeSantai = profile?.current_mood === 'lelah';

  const [gamePhase, setGamePhase] = useState<GamePhase>('lobby');
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() =>
    isModeSantai ? 'calm' : 'focus'
  );
  const [poolMode, setPoolMode] = useState<LetterPoolMode>('learned');

  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [roundLetters, setRoundLetters] = useState<BisindoLetter[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedLetters, setMatchedLetters] = useState<BisindoLetter[]>([]);
  const [moves, setMoves] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [lastMatchedLetter, setLastMatchedLetter] = useState<BisindoLetter | null>(null);
  const [affirmationIndex, setAffirmationIndex] = useState(0);
  const [xpAwardedThisRound, setXpAwardedThisRound] = useState(false);
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [showHowToModal, setShowHowToModal] = useState(false);
  const [showBreakModal, setShowBreakModal] = useState(false);

  const flipTimeoutRef = useRef<number | null>(null);

  // Kumpulkan huruf-huruf yang sudah dipelajari user dari modul yang selesai
  const learnedLetters = useMemo<BisindoLetter[]>(() => {
    const completedIds = new Set(
      progress.filter((p) => p.is_completed).map((p) => p.lesson_id)
    );
    const set = new Set<BisindoLetter>();
    for (const lesson of lessons) {
      if (completedIds.has(lesson.id)) {
        for (const letter of lesson.target_letters) {
          set.add(letter);
        }
      }
    }
    return Array.from(set);
  }, [lessons, progress]);

  const totalPairs = difficulty === 'calm' ? 4 : 6;
  const bonusXpAmount = 10;

  const dealNewRound = useCallback(
    (nextDifficulty: DifficultyMode = difficulty, nextPool: LetterPoolMode = poolMode) => {
      if (flipTimeoutRef.current !== null) {
        window.clearTimeout(flipTimeoutRef.current);
        flipTimeoutRef.current = null;
      }

      const pairCount = nextDifficulty === 'calm' ? 4 : 6;
      let candidatePool: BisindoLetter[] = [];

      if (nextPool === 'learned') {
        const combined = new Set<BisindoLetter>(learnedLetters);
        if (combined.size < pairCount) {
          for (const fallbackLetter of UNIT_1_LETTERS) {
            combined.add(fallbackLetter);
            if (combined.size >= pairCount) break;
          }
        }
        candidatePool = Array.from(combined);
      } else {
        candidatePool = [...ALL_BISINDO_LETTERS];
      }

      const chosenLetters = shuffleArray(candidatePool).slice(0, pairCount);
      const deck: MemoryCard[] = [];

      for (const letter of chosenLetters) {
        deck.push({ id: `${letter}-sign`, letter, kind: 'sign' });
        deck.push({ id: `${letter}-letter`, letter, kind: 'letter' });
      }

      setRoundLetters(chosenLetters);
      setCards(shuffleArray(deck));
      setFlippedIds([]);
      setMatchedLetters([]);
      setMoves(0);
      setIsChecking(false);
      setLastMatchedLetter(null);
      setXpAwardedThisRound(false);
      setAffirmationIndex((prev) => (prev + 1) % MINDFUL_AFFIRMATIONS.length);
    },
    [difficulty, poolMode, learnedLetters]
  );

  useEffect(() => {
    return () => {
      if (flipTimeoutRef.current !== null) {
        window.clearTimeout(flipTimeoutRef.current);
      }
    };
  }, []);

  const handleStartGame = () => {
    playCardFlip();
    dealNewRound(difficulty, poolMode);
    setGamePhase('playing');
  };

  const handleReturnToLobby = () => {
    if (flipTimeoutRef.current !== null) {
      window.clearTimeout(flipTimeoutRef.current);
      flipTimeoutRef.current = null;
    }
    setIsChecking(false);
    setFlippedIds([]);
    setGamePhase('lobby');
  };

  const isRoundComplete =
    gamePhase === 'playing' && cards.length > 0 && matchedLetters.length === totalPairs;

  // Berikan apresiasi XP lembut saat satu ronde selesai
  useEffect(() => {
    if (isRoundComplete && !xpAwardedThisRound) {
      setXpAwardedThisRound(true);
      setRoundsCompleted((prev) => prev + 1);
      playGentleComplete();
      void awardBonusXp(bonusXpAmount);
    }
  }, [isRoundComplete, xpAwardedThisRound, awardBonusXp]);

  const handleCardClick = (card: MemoryCard) => {
    if (isChecking) return;
    if (matchedLetters.includes(card.letter)) return;
    if (flippedIds.includes(card.id)) return;
    if (flippedIds.length >= 2) return;

    playCardFlip();
    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((prev) => prev + 1);
      const firstCard = cards.find((c) => c.id === nextFlipped[0]);
      const secondCard = card;

      if (firstCard && firstCard.letter === secondCard.letter) {
        window.setTimeout(() => {
          playSuccessChime();
        }, 110);
        setMatchedLetters((prev) =>
          prev.includes(secondCard.letter) ? prev : [...prev, secondCard.letter]
        );
        setLastMatchedLetter(secondCard.letter);
        setFlippedIds([]);
      } else {
        setIsChecking(true);
        window.setTimeout(() => {
          playSoftError();
        }, 160);
        flipTimeoutRef.current = window.setTimeout(() => {
          setFlippedIds([]);
          setIsChecking(false);
          flipTimeoutRef.current = null;
        }, 900);
      }
    }
  };

  return (
    <AppShell>
      {gamePhase === 'lobby' ? (
        /* ==================== LOBBY / INTRO SCREEN ==================== */
        <>
          <section className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface text-sage-text border border-sage-green font-label text-label-sm">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Mindful Mini Game</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface/80 text-sage-text border border-sage-green/60 font-label text-xs">
                  <Leaf className="w-3 h-3" />
                  <span>Bebas Lelah Kamera</span>
                </span>
              </div>

              {roundsCompleted > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-brand" />
                  <span>{roundsCompleted} Ronde Selesai</span>
                </span>
              )}
            </div>

            <h1 className="font-headline text-headline-md text-sage-text">
              Kartu Memori Isyarat
            </h1>
            <p className="font-body text-body-md text-sage-text/90">
              Istirahatkan tangan & bahumu dari depan webcam sambil melatih ingatan visual bentuk tangan BISINDO dengan ritme yang tenang.
            </p>
          </section>

          {/* How to Play + Comfort Settings Card */}
          <section className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-light-on-surface">
                Cara Bermain
              </h2>
              <HowToPlayVisual />
            </div>

            <div className="pt-gutter-md border-t-2 border-light-outline-variant flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Pilih Ritme Permainan
                  </span>
                  {isModeSantai && (
                    <span className="font-label text-xs text-sage-text">
                      🌿 Mode Santai merekomendasikan 4 Pasang
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setDifficulty('calm')}
                    className={`p-3 rounded-lg border-2 border-b-4 flex flex-col items-start gap-1 text-left transition-colors ${
                      difficulty === 'calm'
                        ? 'bg-sage-tint border-emerald-brand text-sage-text'
                        : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                      <Leaf className="w-4 h-4 text-emerald-text" />
                      <span>Mode Tenang</span>
                    </span>
                    <span className="font-body text-xs">4 Pasang (8 Kartu) · Ringan & cepat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDifficulty('focus')}
                    className={`p-3 rounded-lg border-2 border-b-4 flex flex-col items-start gap-1 text-left transition-colors ${
                      difficulty === 'focus'
                        ? 'bg-sage-tint border-emerald-brand text-sage-text'
                        : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                      <Sparkles className="w-4 h-4 text-emerald-text" />
                      <span>Mode Fokus</span>
                    </span>
                    <span className="font-body text-xs">6 Pasang (12 Kartu) · Latih memori visual</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm text-light-on-surface">
                  Sumber Kartu Huruf
                </span>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setPoolMode('learned')}
                    className={`py-2.5 px-3 rounded-lg border-2 font-label text-xs sm:text-label-sm transition-colors ${
                      poolMode === 'learned'
                        ? 'bg-light-secondary-container text-sky-text border-sky-brand'
                        : 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface'
                    }`}
                  >
                    Huruf Dipelajari ({learnedLetters.length >= 4 ? `${learnedLetters.length} Huruf` : 'Unit 1'})
                  </button>

                  <button
                    type="button"
                    onClick={() => setPoolMode('all')}
                    className={`py-2.5 px-3 rounded-lg border-2 font-label text-xs sm:text-label-sm transition-colors ${
                      poolMode === 'all'
                        ? 'bg-light-secondary-container text-sky-text border-sky-brand'
                        : 'bg-light-surface-container text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface'
                    }`}
                  >
                    Acak Semua A–Z (26 Huruf)
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartGame}
                className="w-full py-3.5 px-gutter-lg rounded-lg bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg inline-flex items-center justify-center gap-2 transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Mulai Bermain</span>
              </button>
            </div>
          </section>
        </>
      ) : (
        /* ==================== COMPACT PLAYING SCREEN ==================== */
        <div className="flex flex-col gap-gutter-md">
          {/* Compact Single-Row Top Bar so cards fit in 1 screen without scrolling */}
          <section className="px-gutter-md py-2.5 rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReturnToLobby}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-surface-container hover:bg-sage-tint/60 text-light-on-surface border border-light-outline-variant font-label text-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Mode</span>
              </button>

              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sage-tint text-sage-text border border-sage-green font-label text-xs">
                {difficulty === 'calm' ? 'Tenang · 4 Pasang' : 'Fokus · 6 Pasang'}
              </span>
            </div>

            <div className="flex items-center gap-3 font-label text-xs sm:text-label-sm tabular-nums">
              <span className="text-light-on-surface">
                Cocok: <strong className="text-emerald-text">{matchedLetters.length}</strong>/{totalPairs}
              </span>
              <span className="text-light-on-surface-variant">Langkah: {moves}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHowToModal(true)}
                aria-label="Lihat cara bermain"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs hover:brightness-95"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cara Main</span>
              </button>

              <button
                type="button"
                onClick={() => dealNewRound(difficulty, poolMode)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-surface-container hover:bg-light-surface text-light-on-surface border border-light-outline-variant font-label text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Acak</span>
              </button>
            </div>
          </section>

          {/* Round Complete Celebration OR Slim Guidance Bar */}
          {isRoundComplete ? (
            <section
              role="status"
              aria-live="polite"
              className="p-gutter-md rounded-xl bg-sage-tint border-2 border-emerald-brand flex flex-col gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-light-surface border-2 border-emerald-brand flex items-center justify-center text-emerald-brand shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </span>
                  <div className="flex flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-headline text-title-md text-sage-text">
                        Semua Pasangan Ditemukan!
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-xs">
                        <Star className="w-3 h-3 fill-amber-brand" />
                        <span>+{bonusXpAmount} XP</span>
                      </span>
                    </div>
                    <span className="font-body text-xs text-sage-text/90">
                      Selesai dalam <strong>{moves} langkah</strong> ({roundLetters.join(', ')}).
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-light-surface border border-sage-green flex items-start gap-2">
                <HeartHandshake className="w-4 h-4 text-emerald-text shrink-0 mt-0.5" />
                <p className="font-body text-xs sm:text-body-md text-sage-text">
                  {MINDFUL_AFFIRMATIONS[affirmationIndex]}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => dealNewRound(difficulty, poolMode)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-xs sm:text-label-sm transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Main Ronde Baru</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowBreakModal(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-xs sm:text-label-sm"
                >
                  <Timer className="w-4 h-4" />
                  <span>Jeda Mata 20d</span>
                </button>

                <Link
                  to="/practice"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-secondary-container text-sky-text border-2 border-sky-brand border-b-4 font-label text-xs sm:text-label-sm"
                >
                  <Video className="w-4 h-4" />
                  <span>Coba di Kamera</span>
                </Link>
              </div>
            </section>
          ) : (
            <div
              role="status"
              className="px-3.5 py-2 rounded-lg bg-sage-tint/80 border border-sage-green flex items-center gap-2.5 text-sage-text min-h-[44px]"
            >
              {lastMatchedLetter ? (
                <>
                  <span className="w-7 h-7 rounded-md bg-light-surface border border-sage-green flex items-center justify-center font-display text-title-md text-emerald-text shrink-0">
                    {lastMatchedLetter}
                  </span>
                  <p className="font-body text-xs text-sage-text line-clamp-1">
                    <strong className="text-emerald-text">Huruf {lastMatchedLetter} Cocok!</strong> —{' '}
                    {BISINDO_GUIDES[lastMatchedLetter].shortCue}
                  </p>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-text shrink-0" />
                  <p className="font-body text-xs text-sage-text">
                    Ketuk 2 kartu untuk mencocokkan <strong>gambar isyarat tangan</strong> dengan{' '}
                    <strong>hurufnya</strong>.
                  </p>
                </>
              )}
            </div>
          )}

          {/* Compact Memory Match Card Grid (fits 1 laptop screen without vertical scroll) */}
          <section aria-label="Papan kartu memori BISINDO">
            <div
              className={`grid gap-2.5 sm:gap-3 ${
                difficulty === 'calm'
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-3 sm:grid-cols-4'
              }`}
            >
              {cards.map((card, index) => {
                const isMatched = matchedLetters.includes(card.letter);
                const isFlipped = isMatched || flippedIds.includes(card.id);
                const guide = BISINDO_GUIDES[card.letter];

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleCardClick(card)}
                    disabled={isMatched || isFlipped || isChecking}
                    aria-label={
                      isFlipped
                        ? card.kind === 'sign'
                          ? `Kartu ilustrasi isyarat huruf ${card.letter}`
                          : `Kartu huruf ${card.letter}`
                        : `Buka kartu tertutup nomor ${index + 1}`
                    }
                    className={`h-32 sm:h-36 rounded-xl border-2 border-b-4 p-2 sm:p-2.5 flex flex-col items-center justify-between text-center transition-all duration-200 relative select-none ${
                      isMatched
                        ? 'bg-sage-tint border-emerald-brand text-sage-text cursor-default'
                        : isFlipped
                          ? card.kind === 'sign'
                            ? 'bg-light-surface border-sky-brand ring-2 ring-sky-brand/25 text-light-on-surface'
                            : 'bg-light-secondary-container/60 border-sky-brand ring-2 ring-sky-brand/25 text-light-on-surface'
                          : 'bg-light-surface-container hover:bg-sage-tint/50 border-light-outline-variant hover:border-sage-green text-light-on-surface-variant active:translate-y-0.5 active:border-b-2 cursor-pointer'
                    }`}
                  >
                    {isFlipped ? (
                      <>
                        <div className="w-full flex items-center justify-between gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-full font-label text-[9px] border leading-none ${
                              card.kind === 'sign'
                                ? 'bg-sage-tint text-sage-text border-sage-green'
                                : 'bg-light-secondary-container text-sky-text border-sky-brand'
                            }`}
                          >
                            {card.kind === 'sign' ? 'Isyarat' : 'Huruf'}
                          </span>

                          {isMatched ? (
                            <span className="w-4 h-4 rounded-full bg-emerald-brand text-light-on-surface flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          ) : guide.hands === 2 ? (
                            <span className="px-1 py-0.5 rounded-full bg-light-surface text-sky-text border border-sky-brand font-label text-[8px] leading-none">
                              2T
                            </span>
                          ) : null}
                        </div>

                        {card.kind === 'sign' ? (
                          <div className="flex-1 w-full flex items-center justify-center min-h-0">
                            <img
                              src={guide.image}
                              alt="Ilustrasi isyarat BISINDO"
                              className="w-16 h-16 sm:w-[72px] sm:h-[72px] object-contain"
                              draggable={false}
                            />
                          </div>
                        ) : (
                          <div className="flex-1 w-full flex flex-col items-center justify-center">
                            <span className="font-display text-headline-lg sm:text-display-md leading-none text-emerald-text">
                              {card.letter}
                            </span>
                            <span className="font-label text-[9px] text-light-on-surface-variant mt-0.5">
                              {guide.isDynamic
                                ? 'Gerak Dinamis'
                                : guide.hands === 2
                                  ? '2 Tangan'
                                  : '1 Tangan'}
                            </span>
                          </div>
                        )}

                        <span className="font-label text-[9px] text-light-on-surface-variant leading-none">
                          {isMatched
                            ? `Huruf ${card.letter}`
                            : card.kind === 'sign'
                              ? 'Cari hurufnya'
                              : 'Cari gambarnya'}
                        </span>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5">
                        <span className="w-10 h-10 rounded-xl bg-light-surface border-2 border-light-outline-variant flex items-center justify-center text-sage-text shadow-sm">
                          <Hand className="w-5 h-5" />
                        </span>
                        <span className="font-label text-[11px] text-light-on-surface-variant">
                          Kartu #{index + 1}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* In-Game "Cara Bermain" Modal */}
      {showHowToModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="howto-minigame-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/40 backdrop-blur-sm"
          onClick={() => setShowHowToModal(false)}
        >
          <div
            className="w-full max-w-lg bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="howto-minigame-title" className="font-headline text-title-lg text-light-on-surface">
                Cara Bermain Kartu Memori
              </h3>
              <button
                type="button"
                onClick={() => setShowHowToModal(false)}
                aria-label="Tutup petunjuk"
                className="w-8 h-8 rounded-full bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <HowToPlayVisual />

            <button
              type="button"
              onClick={() => setShowHowToModal(false)}
              className="w-full py-2.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg"
            >
              Lanjut Bermain
            </button>
          </div>
        </div>
      )}

      {showBreakModal && (
        <DigitalBreakModal
          onClose={() => setShowBreakModal(false)}
          subtitle="Permainan memori yang tenang selesai! Yuk segarkan mata & bahumu selama 20 detik."
        />
      )}
    </AppShell>
  );
};
