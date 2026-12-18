import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Hand,
  HelpCircle,
  Leaf,
  Loader2,
  RotateCcw,
  SkipForward,
  Sparkles,
  Timer,
  Type,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { DigitalBreakModal } from '../components/DigitalBreakModal';
import { ALL_BISINDO_LETTERS, BISINDO_GUIDES } from '../data/bisindoData';
import type { BisindoLetter } from '../types';
import { classifyBisindoHands, HAND_CONNECTIONS } from '../utils/bisindoClassifier';
import { DynamicGestureTracker } from '../utils/motionGestureTracker';
import { playGentleComplete, playSuccessChime } from '../utils/soundEffects';

type PracticeMode = 'mirror' | 'spell';

interface PracticeWord {
  word: string;
  letters: BisindoLetter[];
  meaning: string;
}

const PRACTICE_WORDS: PracticeWord[] = [
  { word: 'HALO', letters: ['H', 'A', 'L', 'O'], meaning: 'Sapaan ramah sehari-hari' },
  { word: 'SALAM', letters: ['S', 'A', 'L', 'A', 'M'], meaning: 'Sapaan hangat penuh damai' },
  { word: 'JAYA', letters: ['J', 'A', 'Y', 'A'], meaning: 'Berhasil & membanggakan' },
  { word: 'ZONA', letters: ['Z', 'O', 'N', 'A'], meaning: 'Ruang nyaman & tenang' },
  { word: 'BAIK', letters: ['B', 'A', 'I', 'K'], meaning: 'Kabar baik & positif' },
  { word: 'KITA', letters: ['K', 'I', 'T', 'A'], meaning: 'Kebersamaan inklusif' },
  { word: 'RASA', letters: ['R', 'A', 'S', 'A'], meaning: 'Mengenali perasaan diri' },
  { word: 'PAGI', letters: ['P', 'A', 'G', 'I'], meaning: 'Awal hari yang segar' },
];

const SPELL_HOLD_MS = 1200;
const MIRROR_CONFIRM_MS = 550;
const GRACE_MS = 350;

export const PracticePage: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);

  const [mode, setMode] = useState<PracticeMode>('mirror');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState(0);
  const [detectedLetter, setDetectedLetter] = useState<BisindoLetter | null>(null);

  // Cermin Bebas state
  const [triedLetters, setTriedLetters] = useState<BisindoLetter[]>([]);
  const [previewLetter, setPreviewLetter] = useState<BisindoLetter | null>(null);

  // Eja Kata Santai state
  const [wordIndex, setWordIndex] = useState(0);
  const [letterIndex, setLetterIndex] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const [wordCompleted, setWordCompleted] = useState(false);
  const [showBreakModal, setShowBreakModal] = useState(false);

  const currentWord = PRACTICE_WORDS[wordIndex];
  const targetSpellLetter: BisindoLetter =
    currentWord.letters[Math.min(letterIndex, currentWord.letters.length - 1)];

  // Refs synced for rAF loop so camera never restarts when switching modes or words
  const modeRef = useRef<PracticeMode>(mode);
  const targetSpellLetterRef = useRef<BisindoLetter>(targetSpellLetter);
  const wordCompletedRef = useRef(wordCompleted);
  const letterIndexRef = useRef(letterIndex);
  const wordLengthRef = useRef(currentWord.letters.length);

  const holdAccumRef = useRef(0);
  const lastMatchTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastTimestampMsRef = useRef(0);
  const mirrorStableLetterRef = useRef<BisindoLetter | null>(null);
  const mirrorStableMsRef = useRef(0);
  const advancingRef = useRef(false);
  const motionTrackerRef = useRef(new DynamicGestureTracker());

  useEffect(() => {
    modeRef.current = mode;
    holdAccumRef.current = 0;
    lastMatchTimeRef.current = 0;
    motionTrackerRef.current.reset();
    setHoldProgress(0);
  }, [mode]);

  useEffect(() => {
    targetSpellLetterRef.current = targetSpellLetter;
    wordCompletedRef.current = wordCompleted;
    letterIndexRef.current = letterIndex;
    wordLengthRef.current = currentWord.letters.length;
    holdAccumRef.current = 0;
    lastMatchTimeRef.current = 0;
    advancingRef.current = false;
    motionTrackerRef.current.reset();
    setHoldProgress(0);
  }, [targetSpellLetter, wordCompleted, letterIndex, currentWord.letters.length]);

  const selectWord = (idx: number) => {
    setWordIndex(idx);
    setLetterIndex(0);
    setWordCompleted(false);
    setHoldProgress(0);
    holdAccumRef.current = 0;
    advancingRef.current = false;
  };

  const handleNextWord = () => {
    selectWord((wordIndex + 1) % PRACTICE_WORDS.length);
  };

  const handleSkipSpellLetter = () => {
    if (wordCompleted) return;
    if (letterIndex + 1 >= currentWord.letters.length) {
      setWordCompleted(true);
      setHoldProgress(100);
    } else {
      setLetterIndex((prev) => prev + 1);
    }
  };

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;

    async function setupCameraAndMediaPipe() {
      setStatus('loading');
      setErrorMessage(null);

      try {
        const isMobilePortrait = window.innerWidth < 640;
        stream = await navigator.mediaDevices.getUserMedia({
          video: isMobilePortrait
            ? { width: { ideal: 720 }, height: { ideal: 960 }, facingMode: 'user' }
            : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
        );

        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.3,
          minHandPresenceConfidence: 0.3,
          minTrackingConfidence: 0.3,
        });

        if (!active) {
          handLandmarker.close();
          return;
        }

        landmarkerRef.current = handLandmarker;
        setStatus('ready');

        const renderLoop = (now: number) => {
          if (!active) return;

          const video = videoRef.current;
          const canvas = canvasRef.current;
          const landmarker = landmarkerRef.current;

          if (
            video &&
            canvas &&
            landmarker &&
            video.readyState >= 2 &&
            video.videoWidth > 0 &&
            video.currentTime !== lastVideoTimeRef.current
          ) {
            lastVideoTimeRef.current = video.currentTime;

            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }

            const ctx = canvas.getContext('2d');
            if (ctx) {
              try {
                const ts = Math.max(Math.floor(performance.now()), lastTimestampMsRef.current + 1);
                lastTimestampMsRef.current = ts;

                const results = landmarker.detectForVideo(video, ts);
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                const detectedHandsCount = results.landmarks ? results.landmarks.length : 0;
                const hasHand = detectedHandsCount > 0;
                setHandsCount(detectedHandsCount);

                let bestPrediction: BisindoLetter | null = null;
                let matchedSpell = false;
                const activeMode = modeRef.current;
                const currentTarget = targetSpellLetterRef.current;

                const allowDynamicJ = activeMode === 'mirror' || currentTarget === 'J';
                const allowDynamicZ = activeMode === 'mirror' || currentTarget === 'Z';
                const isSpellDynamic =
                  activeMode === 'spell' && (currentTarget === 'J' || currentTarget === 'Z');
                const dynamicPred =
                  allowDynamicJ || allowDynamicZ
                    ? motionTrackerRef.current.update(
                        results.landmarks ?? [],
                        now,
                        allowDynamicJ,
                        allowDynamicZ,
                        activeMode === 'mirror'
                      )
                    : null;

                if (dynamicPred) {
                  bestPrediction = dynamicPred;
                  if (activeMode === 'spell' && dynamicPred === currentTarget) {
                    matchedSpell = true;
                  }
                }

                if (hasHand) {
                  if (!bestPrediction && !isSpellDynamic) {
                    const pred = classifyBisindoHands(results.landmarks);
                    if (pred) {
                      bestPrediction = pred;
                      if (activeMode === 'spell' && pred === currentTarget) {
                        matchedSpell = true;
                      }
                    }
                  }

                  const highlightGreen =
                    activeMode === 'mirror' ? Boolean(bestPrediction) : bestPrediction === currentTarget;

                  for (const handLandmarks of results.landmarks) {
                    ctx.lineWidth = 3;
                    ctx.strokeStyle = highlightGreen ? '#58CC02' : '#1CB0F6';
                    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
                      const a = handLandmarks[startIdx];
                      const b = handLandmarks[endIdx];
                      ctx.beginPath();
                      ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
                      ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
                      ctx.stroke();
                    }

                    for (const pt of handLandmarks) {
                      ctx.beginPath();
                      ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4.5, 0, Math.PI * 2);
                      ctx.fillStyle = highlightGreen ? '#58CC02' : '#FFC800';
                      ctx.fill();
                      ctx.lineWidth = 1.5;
                      ctx.strokeStyle = '#FFFFFF';
                      ctx.stroke();
                    }
                  }
                }

                // Gambar jejak lintasan gerak saat menggambar J atau Z
                const showTrail =
                  (activeMode === 'spell' && (currentTarget === 'J' || currentTarget === 'Z')) ||
                  (activeMode === 'mirror' && Boolean(dynamicPred));
                if (showTrail) {
                  const preferTrail =
                    currentTarget === 'J' || currentTarget === 'Z' ? currentTarget : dynamicPred ?? undefined;
                  const trail = motionTrackerRef.current.getActiveTrail(preferTrail);
                  if (trail.length >= 2) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(trail[0].x * canvas.width, trail[0].y * canvas.height);
                    for (let i = 1; i < trail.length; i++) {
                      ctx.lineTo(trail[i].x * canvas.width, trail[i].y * canvas.height);
                    }
                    ctx.strokeStyle = matchedSpell || dynamicPred ? '#58CC02' : '#1CB0F6';
                    ctx.lineWidth = 6;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.stroke();
                    ctx.restore();
                  }
                }

                setDetectedLetter(bestPrediction);

                const dt = lastFrameTimeRef.current > 0 ? Math.min(now - lastFrameTimeRef.current, 120) : 16;
                lastFrameTimeRef.current = now;

                if (activeMode === 'mirror') {
                  if (bestPrediction) {
                    if (mirrorStableLetterRef.current === bestPrediction) {
                      mirrorStableMsRef.current += dt;
                      if (mirrorStableMsRef.current >= MIRROR_CONFIRM_MS) {
                        const confirmedChar = bestPrediction;
                        setTriedLetters((prev) =>
                          prev.includes(confirmedChar) ? prev : [...prev, confirmedChar]
                        );
                      }
                    } else {
                      mirrorStableLetterRef.current = bestPrediction;
                      mirrorStableMsRef.current = 0;
                    }
                  } else {
                    mirrorStableLetterRef.current = null;
                    mirrorStableMsRef.current = 0;
                  }
                } else if (!wordCompletedRef.current && !advancingRef.current) {
                  if (matchedSpell) {
                    lastMatchTimeRef.current = now;
                    holdAccumRef.current = Math.min(SPELL_HOLD_MS, holdAccumRef.current + dt);
                    const pct = Math.min(100, Math.round((holdAccumRef.current / SPELL_HOLD_MS) * 100));
                    setHoldProgress(pct);

                    if (holdAccumRef.current >= SPELL_HOLD_MS) {
                      advancingRef.current = true;
                      holdAccumRef.current = 0;
                      setHoldProgress(100);
                      const nextIdx = letterIndexRef.current + 1;
                      if (nextIdx >= wordLengthRef.current) {
                        playGentleComplete();
                      } else {
                        playSuccessChime();
                      }
                      window.setTimeout(() => {
                        if (!active) return;
                        if (nextIdx >= wordLengthRef.current) {
                          setWordCompleted(true);
                        } else {
                          setLetterIndex(nextIdx);
                        }
                        advancingRef.current = false;
                      }, 320);
                    }
                  } else if (now - lastMatchTimeRef.current > GRACE_MS) {
                    if (holdAccumRef.current > 0) {
                      holdAccumRef.current = Math.max(0, holdAccumRef.current - dt * 1.5);
                      setHoldProgress(Math.round((holdAccumRef.current / SPELL_HOLD_MS) * 100));
                    }
                  }
                }
              } catch (detectErr) {
                console.warn('MediaPipe frame skipped:', detectErr);
              }
            }
          }

          rafRef.current = window.requestAnimationFrame(renderLoop);
        };

        rafRef.current = window.requestAnimationFrame(renderLoop);
      } catch (err) {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Kamera tidak dapat diakses. Pastikan izin kamera di browser aktif.';
        setErrorMessage(msg);
        setStatus('error');
      }
    }

    setupCameraAndMediaPipe();

    return () => {
      active = false;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return (
    <AppShell>
      {/* Header Banner */}
      <section className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-light-surface text-sage-text border border-sage-green font-label text-label-sm">
              <Leaf className="w-3.5 h-3.5" />
              <span>Latihan Tanpa Tekanan</span>
            </span>
            <h1 className="font-headline text-headline-md text-sage-text">
              Ruang Latihan Bebas
            </h1>
            <p className="font-body text-body-md text-sage-text/90">
              Berlatih isyarat kamera sesukamu tanpa batas waktu, tanpa nyawa, dan tanpa penalti.
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-gutter-sm p-1.5 rounded-lg bg-light-surface border-2 border-light-outline-variant">
          <button
            type="button"
            onClick={() => setMode('mirror')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md font-label text-label-lg transition-colors ${
              mode === 'mirror'
                ? 'bg-emerald-brand text-light-on-surface border-2 border-emerald-depth'
                : 'text-light-on-surface-variant hover:bg-light-surface-container border-2 border-transparent'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Cermin Bebas</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('spell')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-md font-label text-label-lg transition-colors ${
              mode === 'spell'
                ? 'bg-emerald-brand text-light-on-surface border-2 border-emerald-depth'
                : 'text-light-on-surface-variant hover:bg-light-surface-container border-2 border-transparent'
            }`}
          >
            <Type className="w-4 h-4" />
            <span>Eja Kata Santai</span>
          </button>
        </div>
      </section>

      {/* Mode-Specific Top Panel */}
      {mode === 'spell' && (
        <section className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm uppercase tracking-wider text-sage-text">
                Eja Kata Bahasa Indonesia
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Arti: <strong>{currentWord.meaning}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PRACTICE_WORDS.map((item, idx) => (
                <button
                  key={item.word}
                  type="button"
                  onClick={() => selectWord(idx)}
                  className={`px-3 py-1 rounded-full font-label text-xs border-2 transition-colors ${
                    idx === wordIndex
                      ? 'bg-light-secondary-container border-sky-brand text-sky-text'
                      : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {item.word}
                </button>
              ))}
            </div>
          </div>

          {/* Letter Tiles */}
          <div className="flex items-center justify-center gap-gutter-sm sm:gap-gutter-md py-2">
            {currentWord.letters.map((letter, idx) => {
              const isDone = wordCompleted || idx < letterIndex;
              const isActive = !wordCompleted && idx === letterIndex;
              return (
                <div
                  key={`${currentWord.word}-${idx}`}
                  className={`w-14 h-16 sm:w-16 sm:h-20 rounded-xl border-2 border-b-4 flex flex-col items-center justify-center transition-all ${
                    isDone
                      ? 'bg-emerald-brand border-emerald-depth text-light-on-surface'
                      : isActive
                        ? 'bg-light-secondary-container border-sky-brand ring-4 ring-sky-brand/25 text-sky-text scale-105'
                        : 'bg-light-surface-container border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="font-display text-headline-md leading-none">{letter}</span>
                  {isDone && <Check className="w-4 h-4 mt-0.5" strokeWidth={3} />}
                </div>
              );
            })}
          </div>

          {wordCompleted ? (
            <div className="p-gutter-md rounded-lg bg-sage-tint border-2 border-sage-green flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm text-sage-text">
                <CheckCircle2 className="w-6 h-6 text-emerald-brand shrink-0" />
                <span className="font-headline text-title-md">
                  Hebat! Kamu berhasil mengeja kata &ldquo;{currentWord.word}&rdquo;!
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBreakModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-light-surface text-sage-text border-2 border-sage-green border-b-4 font-label text-label-sm"
                >
                  <Timer className="w-4 h-4" />
                  <span>Jeda 20d</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextWord}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-sm"
                >
                  <span>Kata Berikutnya</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-label text-light-on-surface-variant">
                <span>
                  Peragakan huruf <strong className="text-sky-text">{targetSpellLetter}</strong> —{' '}
                  {BISINDO_GUIDES[targetSpellLetter].shortCue}
                </span>
                <span className="tabular-nums text-emerald-text">{holdProgress}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-light-surface-container border border-light-outline-variant overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-brand transition-all duration-100"
                  style={{ width: `${holdProgress}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewLetter(targetSpellLetter)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Lihat Contoh Huruf {targetSpellLetter}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipSpellLetter}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface border border-light-outline-variant font-label text-xs"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Lewati huruf ini</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Shared Live Webcam Feed */}
      <section className="rounded-xl overflow-hidden border-2 border-light-outline-variant bg-neutral-900 relative aspect-[3/4] sm:aspect-video w-full">
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1] pointer-events-none"
        />

        {/* Top-left camera status pill */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 rounded-full bg-light-surface/95 text-sage-text border border-sage-green font-label text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-brand animate-pulse" />
            <Camera className="w-3.5 h-3.5" />
            <span>{status === 'ready' ? 'Kamera Aktif' : 'Menyiapkan Kamera...'}</span>
          </span>
        </div>

        {/* Bottom-right live prediction badge */}
        {status === 'ready' && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:bottom-3 sm:right-3 flex justify-center sm:justify-end">
            <span
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-full border font-label text-xs sm:text-label-sm text-center sm:text-left ${
                detectedLetter
                  ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                  : 'bg-light-surface/95 text-light-on-surface-variant border-light-outline-variant'
              }`}
            >
              <Hand className="w-4 h-4 shrink-0" />
              <span>
                {mode === 'spell' &&
                !wordCompleted &&
                BISINDO_GUIDES[targetSpellLetter].hands === 2 &&
                handsCount === 1
                  ? '1/2 tangan terdeteksi — angkat kedua tanganmu'
                  : detectedLetter
                    ? `Terdeteksi: Huruf ${detectedLetter}`
                    : handsCount > 0
                      ? mode === 'spell' && !wordCompleted && targetSpellLetter === 'J'
                        ? 'Ayunkan kelingking turun & melengkung membentuk J'
                        : mode === 'spell' && !wordCompleted && targetSpellLetter === 'Z'
                          ? 'Gambar pola zig-zag Z dengan telunjuk di udara'
                          : 'Tangan terdeteksi — bentuk 26 huruf aktif (A–Z Lengkap!)'
                      : mode === 'spell' &&
                          !wordCompleted &&
                          BISINDO_GUIDES[targetSpellLetter].hands === 2
                        ? 'Arahkan kedua tangan ke kamera'
                        : 'Arahkan tangan ke kamera'}
              </span>
            </span>
          </div>
        )}

        {/* Loading overlay */}
        {status === 'loading' && (
          <div className="absolute inset-0 bg-sage-tint/95 flex flex-col items-center justify-center gap-gutter-sm p-gutter-lg text-center">
            <Loader2 className="w-10 h-10 text-emerald-brand animate-spin" />
            <p className="font-headline text-title-md text-sage-text">
              Menyiapkan kamera & deteksi tangan MediaPipe...
            </p>
            <p className="font-body text-body-md text-sage-text/80">
              Semua diproses langsung di browsermu secara privat.
            </p>
          </div>
        )}

        {/* Error overlay */}
        {status === 'error' && (
          <div className="absolute inset-0 bg-light-surface flex flex-col items-center justify-center gap-gutter-sm p-gutter-lg text-center">
            <CameraOff className="w-10 h-10 text-light-error" />
            <p className="font-headline text-title-md text-light-on-surface">
              Kamera Tidak Dapat Diakses
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {errorMessage}
            </p>
          </div>
        )}
      </section>

      {/* Cermin Bebas Letter Checklist & Reference */}
      {mode === 'mirror' && (
        <section className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline text-title-md text-light-on-surface">
                Pemanasan {ALL_BISINDO_LETTERS.length} Huruf A–Z Lengkap ({triedLetters.length}/{ALL_BISINDO_LETTERS.length})
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Peragakan huruf apa saja di depan kamera, atau klik kartu huruf untuk melihat contohnya.
              </p>
            </div>
            {triedLetters.length > 0 && (
              <button
                type="button"
                onClick={() => setTriedLetters([])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface border border-light-outline-variant font-label text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm">
            {ALL_BISINDO_LETTERS.map((letter) => {
              const isTried = triedLetters.includes(letter);
              const isLive = detectedLetter === letter;
              const guide = BISINDO_GUIDES[letter];
              const isTwoHands = guide.hands === 2;
              const isDynamic = Boolean(guide.isDynamic);
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setPreviewLetter(letter)}
                  className={`p-3 rounded-lg border-2 border-b-4 flex flex-col items-center gap-1 transition-all relative ${
                    isLive
                      ? 'bg-emerald-brand border-emerald-depth text-light-on-surface scale-105'
                      : isTried
                        ? 'bg-sage-tint border-sage-green text-sage-text'
                        : 'bg-light-surface-container border-light-outline-variant text-light-on-surface hover:bg-light-surface'
                  }`}
                >
                  {isTwoHands && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-[9px] leading-none">
                      2 Tangan
                    </span>
                  )}
                  {isDynamic && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-[9px] leading-none">
                      Gerak
                    </span>
                  )}
                  <span className="font-display text-headline-md leading-none">{letter}</span>
                  <span className="font-label text-[11px] inline-flex items-center gap-0.5">
                    {isTried ? (
                      <>
                        <Check className="w-3 h-3" strokeWidth={3} />
                        <span>Bisa</span>
                      </>
                    ) : (
                      <span>Contoh</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Letter Reference Preview Modal */}
      {previewLetter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="practice-hint-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/40 backdrop-blur-sm"
          onClick={() => setPreviewLetter(null)}
        >
          <div
            className="w-full max-w-sm bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg flex flex-col items-center text-center gap-gutter-md relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewLetter(null)}
              aria-label="Tutup contoh"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 id="practice-hint-title" className="font-headline text-headline-md text-light-on-surface">
              Contoh Huruf {previewLetter}
            </h3>

            <div className="w-44 h-44 rounded-xl bg-sage-tint border-2 border-sage-green p-4 flex items-center justify-center">
              <img
                src={BISINDO_GUIDES[previewLetter].image}
                alt={`Referensi isyarat BISINDO huruf ${previewLetter}`}
                className="w-full h-full object-contain"
              />
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant">
              {BISINDO_GUIDES[previewLetter].tip}
            </p>

            <button
              type="button"
              onClick={() => setPreviewLetter(null)}
              className="w-full py-2.5 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {showBreakModal && (
        <DigitalBreakModal
          onClose={() => setShowBreakModal(false)}
          subtitle="Keren! Kamu baru saja mengeja kata dengan bahasa isyarat. Yuk istirahatkan mata & jarimu 20 detik."
        />
      )}
    </AppShell>
  );
};
