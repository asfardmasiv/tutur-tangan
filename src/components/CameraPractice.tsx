import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Hand,
  HelpCircle,
  Loader2,
  PlayCircle,
  X,
} from 'lucide-react';
import { BISINDO_GUIDES } from '../data/bisindoData';
import type { BisindoLetter } from '../types';
import { classifyBisindoHands, HAND_CONNECTIONS } from '../utils/bisindoClassifier';
import { DynamicGestureTracker } from '../utils/motionGestureTracker';
import { playSuccessChime } from '../utils/soundEffects';

interface CameraPracticeProps {
  targetLetter: BisindoLetter;
  onSuccess: () => void;
  onSkip: () => void;
}

const HOLD_DURATION_MS = 1500;
const GRACE_MS = 350;

export const CameraPractice: React.FC<CameraPracticeProps> = ({
  targetLetter,
  onSuccess,
  onSkip,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState(0);
  const [detectedLetter, setDetectedLetter] = useState<BisindoLetter | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);

  const targetLetterRef = useRef<BisindoLetter>(targetLetter);
  const holdAccumRef = useRef(0);
  const lastMatchTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastTimestampMsRef = useRef(0);
  const confirmedRef = useRef(false);
  const motionTrackerRef = useRef(new DynamicGestureTracker());

  const guide = BISINDO_GUIDES[targetLetter];

  useEffect(() => {
    targetLetterRef.current = targetLetter;
    holdAccumRef.current = 0;
    lastMatchTimeRef.current = 0;
    confirmedRef.current = false;
    motionTrackerRef.current.reset();
    setHoldProgress(0);
    setConfirmed(false);
    setDetectedLetter(null);
  }, [targetLetter]);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;

    async function createLandmarker(vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>) {
      const modelAssetPath =
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

      return await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.3,
        minHandPresenceConfidence: 0.3,
        minTrackingConfidence: 0.3,
      });
    }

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

        const handLandmarker = await createLandmarker(vision);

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
                // Strictly monotonically increasing integer timestamp for MediaPipe VIDEO mode
                const ts = Math.max(Math.floor(performance.now()), lastTimestampMsRef.current + 1);
                lastTimestampMsRef.current = ts;

                const results = landmarker.detectForVideo(video, ts);
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                let matchedTarget = false;
                let bestPrediction: BisindoLetter | null = null;
                const currentTarget = targetLetterRef.current;
                const detectedHandsCount = results.landmarks ? results.landmarks.length : 0;
                const hasHand = detectedHandsCount > 0;
                setHandsCount(detectedHandsCount);

                const isDynamicTarget = currentTarget === 'J' || currentTarget === 'Z';
                const dynamicPred = isDynamicTarget
                  ? motionTrackerRef.current.update(
                      results.landmarks ?? [],
                      now,
                      currentTarget === 'J',
                      currentTarget === 'Z'
                    )
                  : null;

                if (dynamicPred) {
                  bestPrediction = dynamicPred;
                  if (dynamicPred === currentTarget) {
                    matchedTarget = true;
                  }
                }

                if (hasHand) {
                  // Untuk target gerak dinamis (J & Z), jangan fallback ke pose statis I/L agar user tidak bingung saat memulai gerakan
                  if (!bestPrediction && !isDynamicTarget) {
                    const pred = classifyBisindoHands(results.landmarks);
                    if (pred) {
                      bestPrediction = pred;
                      if (pred === currentTarget) {
                        matchedTarget = true;
                      }
                    }
                  }

                  for (const handLandmarks of results.landmarks) {
                    const w = canvas.width;
                    const h = canvas.height;

                    ctx.strokeStyle = matchedTarget ? '#58CC02' : '#1CB0F6';
                    ctx.lineWidth = 4;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';

                    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
                      const p1 = handLandmarks[startIdx];
                      const p2 = handLandmarks[endIdx];
                      ctx.beginPath();
                      ctx.moveTo((1 - p1.x) * w, p1.y * h);
                      ctx.lineTo((1 - p2.x) * w, p2.y * h);
                      ctx.stroke();
                    }

                    for (let i = 0; i < handLandmarks.length; i++) {
                      const pt = handLandmarks[i];
                      const x = (1 - pt.x) * w;
                      const y = pt.y * h;
                      const isTip = i === 0 || i === 4 || i === 8 || i === 12 || i === 16 || i === 20;

                      ctx.beginPath();
                      ctx.arc(x, y, isTip ? 7 : 5, 0, Math.PI * 2);
                      ctx.fillStyle = isTip ? '#58CC02' : '#FFFFFF';
                      ctx.fill();
                      ctx.lineWidth = 2.5;
                      ctx.strokeStyle = isTip ? '#FFFFFF' : '#1CB0F6';
                      ctx.stroke();
                    }
                  }
                }

                // Gambar jejak lintasan gerak bercahaya saat target J atau Z
                if (isDynamicTarget) {
                  const trail = motionTrackerRef.current.getActiveTrail(currentTarget);
                  if (trail.length >= 2) {
                    const w = canvas.width;
                    const h = canvas.height;
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo((1 - trail[0].x) * w, trail[0].y * h);
                    for (let i = 1; i < trail.length; i++) {
                      ctx.lineTo((1 - trail[i].x) * w, trail[i].y * h);
                    }
                    ctx.strokeStyle = matchedTarget ? '#58CC02' : '#1CB0F6';
                    ctx.lineWidth = 7;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.stroke();
                    ctx.restore();
                  }
                }

                setDetectedLetter(bestPrediction);

                if (!confirmedRef.current) {
                  const dt = lastFrameTimeRef.current
                    ? Math.min(now - lastFrameTimeRef.current, 150)
                    : 33;
                  if (matchedTarget) {
                    holdAccumRef.current = Math.min(HOLD_DURATION_MS, holdAccumRef.current + dt);
                    lastMatchTimeRef.current = now;
                  } else if (now - lastMatchTimeRef.current > GRACE_MS) {
                    holdAccumRef.current = Math.max(0, holdAccumRef.current - dt * 1.5);
                  }

                  const pct = Math.round((holdAccumRef.current / HOLD_DURATION_MS) * 100);
                  setHoldProgress(pct);

                  if (holdAccumRef.current >= HOLD_DURATION_MS) {
                    confirmedRef.current = true;
                    setConfirmed(true);
                    setHoldProgress(100);
                    playSuccessChime();
                  }
                }
              } catch {
                // Keep render loop alive if a single frame fails
              }
            }
          }

          lastFrameTimeRef.current = now;
          rafRef.current = requestAnimationFrame(renderLoop);
        };

        rafRef.current = requestAnimationFrame(renderLoop);
      } catch (err) {
        if (!active) return;
        setStatus('error');
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan akses webcam di browsermu untuk latihan praktik realtime.'
            : 'Kamera atau model deteksi tangan tidak dapat dimuat. Pastikan webcam terhubung dan koneksi internet aktif.';
        setErrorMessage(msg);
      }
    }

    void setupCameraAndMediaPipe();

    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const isMatchingNow = detectedLetter === targetLetter;

  return (
    <div className="w-full flex flex-col items-center gap-gutter-lg">
      <div className="w-full flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-md bg-light-secondary-container border-2 border-sky-brand border-b-4 flex items-center justify-center shrink-0">
            <span className="font-display text-display-lg text-sky-text">{targetLetter}</span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm uppercase tracking-wider text-emerald-text">
                Praktik Kamera Realtime
              </span>
              {guide.hands === 2 && (
                <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-sky-text border border-sky-brand font-label text-xs">
                  2 Tangan
                </span>
              )}
              {guide.isDynamic && (
                <span className="px-2 py-0.5 rounded-full bg-light-tertiary-container text-amber-text border border-amber-depth font-label text-xs">
                  Gerak Dinamis
                </span>
              )}
            </div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Peragakan huruf: [{targetLetter}]
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowHintModal(true)}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-md bg-light-secondary-container text-light-on-secondary-container border-2 border-sky-brand border-b-4 font-label text-label-lg transition-transform duration-button-press hover:brightness-95 active:translate-y-0.5 active:border-b-2"
        >
          <PlayCircle className="w-5 h-5" />
          <span>Lihat Contoh</span>
        </button>
      </div>

      <div
        className={`w-full aspect-[3/4] sm:aspect-video rounded-xl border-4 overflow-hidden relative bg-light-surface-container transition-colors ${
          confirmed || isMatchingNow
            ? 'border-emerald-brand ring-4 ring-sage-tint'
            : 'border-light-outline-variant'
        }`}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full h-full object-cover -scale-x-100"
        />

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {status === 'loading' && (
          <div className="absolute inset-0 bg-light-surface/90 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="w-10 h-10 text-emerald-brand animate-spin" />
            <p className="font-title text-title-md text-light-on-surface">
              Menyalakan kamera & memuat MediaPipe HandLandmarker...
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Deteksi berjalan 100% lokal di browsermu untuk menjaga privasi.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 bg-light-surface/95 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <span className="w-14 h-14 rounded-full bg-red-50 border-2 border-light-error flex items-center justify-center text-light-error">
              <CameraOff className="w-7 h-7" />
            </span>
            <div className="max-w-md flex flex-col gap-1">
              <h2 className="font-headline text-title-lg text-light-on-surface">
                Kamera Tidak Tersedia
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {errorMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={onSkip}
              className="px-gutter-lg py-2.5 rounded-md bg-light-secondary-container text-light-on-secondary-container border-2 border-sky-brand border-b-4 font-label text-label-lg"
            >
              Lewati Latihan Kamera Ini
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 inline-flex items-center gap-1.5 sm:gap-gutter-sm px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-light-surface/95 border-2 border-emerald-brand text-sage-text font-label text-xs sm:text-label-sm">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-brand animate-pulse" />
            <Camera className="w-3.5 h-3.5" />
            <span>Kamera Aktif</span>
          </div>
        )}

        {status === 'ready' && (
          <div
            className={`absolute bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:bottom-4 sm:right-4 inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-gutter-xs px-3 py-1.5 sm:px-3.5 rounded-full border font-label text-xs sm:text-label-sm text-center sm:text-left tabular-nums ${
              isMatchingNow || confirmed
                ? 'bg-sage-tint/95 border-sage-green text-sage-text'
                : handsCount > 0
                  ? 'bg-light-secondary-container/95 border-sky-brand text-sky-text'
                  : 'bg-light-surface/95 border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            <Hand className="w-4 h-4 shrink-0" />
            <span>
              {confirmed
                ? `Huruf ${targetLetter} Cocok!`
                : guide.hands === 2 && handsCount === 1
                  ? '1/2 tangan terdeteksi — angkat kedua tanganmu'
                  : detectedLetter
                    ? `Terdeteksi: Huruf ${detectedLetter}`
                    : handsCount > 0
                      ? guide.isDynamic
                        ? targetLetter === 'J'
                          ? 'Ayunkan kelingking turun & melengkung membentuk J'
                          : 'Gambar pola zig-zag Z dengan telunjuk di udara'
                        : guide.hands === 2
                          ? `2 tangan terdeteksi — bentuk huruf ${targetLetter}`
                          : `Tangan terdeteksi — bentuk huruf ${targetLetter}`
                      : guide.hands === 2
                        ? 'Arahkan kedua tangan ke kamera'
                        : 'Arahkan tangan ke kamera'}
            </span>
          </div>
        )}
      </div>

      <div className="w-full flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span
            className={`font-title text-title-md flex items-center gap-gutter-xs ${
              confirmed || isMatchingNow ? 'text-emerald-text' : 'text-light-on-surface-variant'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            {confirmed
              ? 'Benar! +10 XP — Pose berhasil dikonfirmasi'
              : isMatchingNow
                ? 'Bagus! Tahan pose selama 1.5 detik...'
                : `Petunjuk: ${guide.shortCue}`}
          </span>
          <span className="font-label text-label-lg text-emerald-text tabular-nums">
            {holdProgress}%
          </span>
        </div>

        <div
          className="w-full h-4 rounded-full bg-light-surface-container border-2 border-light-outline-variant overflow-hidden"
          role="progressbar"
          aria-valuenow={holdProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Tahan pose ${holdProgress} persen`}
        >
          <div
            className="h-full rounded-full bg-emerald-brand transition-all duration-100 ease-out"
            style={{ width: `${holdProgress}%` }}
          />
        </div>
      </div>

      {confirmed && (
        <div className="w-full p-gutter-md rounded-xl bg-sage-tint border-2 border-emerald-brand text-sage-text flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <CheckCircle2 className="w-7 h-7 text-emerald-text shrink-0" />
            <div className="flex flex-col">
              <span className="font-headline text-title-lg">Benar! +10 XP</span>
              <span className="font-body text-body-md">
                Gestur huruf {targetLetter} kamu sangat jelas dan akurat.
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="w-full flex items-center justify-between gap-gutter-md pt-gutter-sm border-t-2 border-light-outline-variant">
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-md bg-light-surface text-light-on-surface-variant border-2 border-light-outline-variant border-b-4 font-label text-label-lg transition-transform duration-button-press hover:bg-light-surface-container active:translate-y-0.5 active:border-b-2"
        >
          Lewati
        </button>

        <button
          type="button"
          disabled={!confirmed}
          onClick={onSuccess}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg tracking-wide transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Lanjut
        </button>
      </div>

      {showHintModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hint-modal-title"
          className="fixed inset-0 z-50 bg-light-on-surface/40 backdrop-blur-sm flex items-center justify-center p-gutter-lg"
        >
          <div className="w-full max-w-md bg-light-surface rounded-xl border-2 border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-sky-text" />
                <h2 id="hint-modal-title" className="font-headline text-headline-md text-light-on-surface">
                  Contoh Huruf {targetLetter}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowHintModal(false)}
                aria-label="Tutup panduan"
                className="w-9 h-9 rounded-full border-2 border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="w-full bg-sage-tint rounded-xl p-4 flex items-center justify-center">
              <img
                src={guide.image}
                alt={`Contoh isyarat BISINDO huruf ${targetLetter}`}
                className="w-48 h-48 object-contain"
              />
            </div>

            <ul className="flex flex-col gap-1.5 font-body text-body-md text-light-on-surface">
              {guide.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-label text-emerald-text">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => setShowHintModal(false)}
              className="w-full py-3 rounded-md bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-lg"
            >
              Mengerti, Lanjut Praktik
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
