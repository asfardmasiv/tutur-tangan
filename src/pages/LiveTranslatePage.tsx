import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Delete,
  Hand,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Space,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BISINDO_GUIDES } from '../data/bisindoData';
import type { BisindoLetter } from '../types';
import { classifyBisindoHands, HAND_CONNECTIONS } from '../utils/bisindoClassifier';
import { DynamicGestureTracker } from '../utils/motionGestureTracker';
import { playSuccessChime } from '../utils/soundEffects';

const TYPE_HOLD_MS = 1100;
const COOLDOWN_MS = 950;
const GRACE_MS = 320;

const QUICK_DICTIONARY: string[] = [
  'HALO',
  'SAYA',
  'KAMU',
  'KITA',
  'SALAM',
  'APA KABAR',
  'BAIK',
  'SEHAT',
  'TENANG',
  'SENANG',
  'SEMANGAT',
  'TERIMA KASIH',
  'SAMA SAMA',
  'TOLONG',
  'MAAF',
  'PERMISI',
  'IYA',
  'TIDAK',
  'SIAP',
  'ISTIRAHAT',
  'BELAJAR',
  'BAHASA ISYARAT',
  'BISINDO',
  'TUTUR TANGAN',
  'TEMAN',
  'PAGI',
  'SIANG',
  'MALAM',
];

const STARTER_CHIPS: string[] = ['HALO', 'SAYA', 'APA KABAR', 'BAIK', 'TERIMA KASIH'];

/** Pelafalan ejaan abjad Bahasa Indonesia agar TTS id-ID mengeja huruf tunggal dengan jelas */
const LETTER_PHONETIC_ID: Record<BisindoLetter, string> = {
  A: 'a',
  B: 'be',
  C: 'ce',
  D: 'de',
  E: 'e',
  F: 'ef',
  G: 'ge',
  H: 'ha',
  I: 'i',
  J: 'je',
  K: 'ka',
  L: 'el',
  M: 'em',
  N: 'en',
  O: 'o',
  P: 'pe',
  Q: 'ki',
  R: 'er',
  S: 'es',
  T: 'te',
  U: 'u',
  V: 've',
  W: 'we',
  X: 'eks',
  Y: 'ye',
  Z: 'zet',
};

export const LiveTranslatePage: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [handsCount, setHandsCount] = useState(0);
  const [detectedLetter, setDetectedLetter] = useState<BisindoLetter | null>(null);
  const [candidateLetter, setCandidateLetter] = useState<BisindoLetter | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isCooldown, setIsCooldown] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [transcript, setTranscript] = useState<string>('');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [lastTypedLetter, setLastTypedLetter] = useState<BisindoLetter | null>(null);
  const [speechSupported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  const idVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const autoSpeakRef = useRef<boolean>(autoSpeak);
  const isPausedRef = useRef<boolean>(isPaused);

  // Refs untuk loop kamera realtime
  const holdLetterRef = useRef<BisindoLetter | null>(null);
  const holdAccumRef = useRef<number>(0);
  const lastMatchTimeRef = useRef<number>(0);
  const cooldownUntilRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTimestampMsRef = useRef<number>(0);
  const motionTrackerRef = useRef(new DynamicGestureTracker());

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    isPausedRef.current = isPaused;
    if (isPaused) {
      holdLetterRef.current = null;
      holdAccumRef.current = 0;
      setHoldProgress(0);
      setCandidateLetter(null);
    }
  }, [isPaused]);

  // Pilih suara Bahasa Indonesia terbaik yang tersedia di perangkat
  useEffect(() => {
    if (!speechSupported) return;

    const pickIndonesianVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('id'));
      const preferred =
        idVoices.find((v) => v.name.toLowerCase().includes('google')) ??
        idVoices.find((v) => v.name.toLowerCase().includes('gadis')) ??
        idVoices.find((v) => v.name.toLowerCase().includes('ardi')) ??
        idVoices[0] ??
        null;

      idVoiceRef.current = preferred;
    };

    pickIndonesianVoice();
    window.speechSynthesis.addEventListener('voiceschanged', pickIndonesianVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', pickIndonesianVoice);
      window.speechSynthesis.cancel();
    };
  }, [speechSupported]);

  const speakIndonesian = useCallback(
    (rawText: string, rate = 0.95) => {
      if (!speechSupported) return;
      const cleaned = rawText.trim();
      if (!cleaned) return;

      try {
        window.speechSynthesis.cancel();
        // Gunakan huruf kecil agar mesin TTS membaca sebagai kata Bahasa Indonesia alami (bukan mengeja singkatan)
        const utterance = new SpeechSynthesisUtterance(cleaned.toLowerCase());
        utterance.lang = 'id-ID';
        if (idVoiceRef.current) {
          utterance.voice = idVoiceRef.current;
        }
        utterance.rate = rate;
        utterance.pitch = 1.0;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [speechSupported]
  );

  // Kata terakhir yang sedang dieja (untuk saran kata cepat)
  const currentPrefix = useMemo(() => {
    if (!transcript || transcript.endsWith(' ')) return '';
    const parts = transcript.split(' ');
    return parts[parts.length - 1] ?? '';
  }, [transcript]);

  const suggestedWords = useMemo(() => {
    if (!currentPrefix) return STARTER_CHIPS;
    const upper = currentPrefix.toUpperCase();
    const matches = QUICK_DICTIONARY.filter(
      (w) => w.startsWith(upper) && w !== upper
    ).slice(0, 5);
    return matches;
  }, [currentPrefix]);

  const handleAppendLetterFromCamera = useCallback(
    (letter: BisindoLetter) => {
      setTranscript((prev) => prev + letter);
      setLastTypedLetter(letter);
      if (autoSpeakRef.current) {
        speakIndonesian(LETTER_PHONETIC_ID[letter], 1.02);
      } else {
        playSuccessChime();
      }
    },
    [speakIndonesian]
  );

  const appendCallbackRef = useRef(handleAppendLetterFromCamera);
  useEffect(() => {
    appendCallbackRef.current = handleAppendLetterFromCamera;
  }, [handleAppendLetterFromCamera]);

  const handleAddSpace = () => {
    if (!transcript || transcript.endsWith(' ')) return;
    const words = transcript.trim().split(/\s+/);
    const lastWord = words[words.length - 1];
    setTranscript((prev) => `${prev} `);
    if (autoSpeak && lastWord && lastWord.length >= 2) {
      speakIndonesian(lastWord, 0.95);
    }
  };

  const handleApplySuggestion = (word: string) => {
    setTranscript((prev) => {
      if (!prev || prev.endsWith(' ')) {
        return `${prev}${word} `;
      }
      const lastSpaceIdx = prev.lastIndexOf(' ');
      const prefixSentence = lastSpaceIdx >= 0 ? prev.slice(0, lastSpaceIdx + 1) : '';
      return `${prefixSentence}${word} `;
    });
    if (autoSpeak) {
      speakIndonesian(word, 0.95);
    }
  };

  const handleBackspace = () => {
    setTranscript((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setTranscript('');
    setLastTypedLetter(null);
  };

  const handleSpeakFullTranscript = () => {
    if (!transcript.trim()) return;
    speakIndonesian(transcript, 0.94);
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

                const dt =
                  lastFrameTimeRef.current > 0
                    ? Math.min(now - lastFrameTimeRef.current, 120)
                    : 16;
                lastFrameTimeRef.current = now;

                const inCooldown = now < cooldownUntilRef.current;
                setIsCooldown(inCooldown);

                let bestPrediction: BisindoLetter | null = null;

                if (!isPausedRef.current) {
                  // 1. Cek huruf gerak dinamis J & Z (mode ketat agar pose diam I tidak salah terbaca J)
                  const dynamicPred = motionTrackerRef.current.update(
                    results.landmarks ?? [],
                    now,
                    true,
                    true,
                    true
                  );

                  if (dynamicPred) {
                    bestPrediction = dynamicPred;
                  } else if (hasHand) {
                    bestPrediction = classifyBisindoHands(results.landmarks);
                  }
                }

                // Gambar kerangka tangan MediaPipe
                if (hasHand) {
                  const strokeColor = inCooldown
                    ? '#89A894'
                    : bestPrediction
                      ? '#58CC02'
                      : '#1CB0F6';

                  for (const handLandmarks of results.landmarks) {
                    ctx.lineWidth = 3;
                    ctx.strokeStyle = strokeColor;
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
                      ctx.fillStyle = bestPrediction && !inCooldown ? '#58CC02' : '#FFC800';
                      ctx.fill();
                      ctx.lineWidth = 1.5;
                      ctx.strokeStyle = '#FFFFFF';
                      ctx.stroke();
                    }
                  }
                }

                // Gambar jejak lintasan gerak bila J atau Z terdeteksi
                if (bestPrediction === 'J' || bestPrediction === 'Z') {
                  const trail = motionTrackerRef.current.getActiveTrail(bestPrediction);
                  if (trail.length >= 2) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(trail[0].x * canvas.width, trail[0].y * canvas.height);
                    for (let i = 1; i < trail.length; i++) {
                      ctx.lineTo(trail[i].x * canvas.width, trail[i].y * canvas.height);
                    }
                    ctx.strokeStyle = '#58CC02';
                    ctx.lineWidth = 6;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.stroke();
                    ctx.restore();
                  }
                }

                setDetectedLetter(bestPrediction);

                // Logika Hold-to-Type + Cooldown anti-gagap
                if (isPausedRef.current || inCooldown) {
                  holdAccumRef.current = 0;
                  setHoldProgress(0);
                } else if (bestPrediction) {
                  if (holdLetterRef.current === bestPrediction) {
                    lastMatchTimeRef.current = now;
                    holdAccumRef.current = Math.min(TYPE_HOLD_MS, holdAccumRef.current + dt);
                  } else {
                    holdLetterRef.current = bestPrediction;
                    lastMatchTimeRef.current = now;
                    holdAccumRef.current = dt;
                    setCandidateLetter(bestPrediction);
                  }

                  const pct = Math.round((holdAccumRef.current / TYPE_HOLD_MS) * 100);
                  setHoldProgress(pct);

                  if (holdAccumRef.current >= TYPE_HOLD_MS) {
                    const committedLetter = bestPrediction;
                    holdAccumRef.current = 0;
                    holdLetterRef.current = null;
                    setHoldProgress(0);
                    setCandidateLetter(null);
                    motionTrackerRef.current.reset();
                    cooldownUntilRef.current = now + COOLDOWN_MS;
                    setIsCooldown(true);
                    appendCallbackRef.current(committedLetter);
                  }
                } else if (now - lastMatchTimeRef.current > GRACE_MS) {
                  if (holdAccumRef.current > 0) {
                    holdAccumRef.current = Math.max(0, holdAccumRef.current - dt * 1.8);
                    setHoldProgress(Math.round((holdAccumRef.current / TYPE_HOLD_MS) * 100));
                    if (holdAccumRef.current === 0) {
                      holdLetterRef.current = null;
                      setCandidateLetter(null);
                    }
                  }
                }
              } catch {
                // Pertahankan loop jika 1 frame gagal
              }
            }
          }

          rafRef.current = window.requestAnimationFrame(renderLoop);
        };

        rafRef.current = window.requestAnimationFrame(renderLoop);
      } catch (err) {
        if (!active) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan akses webcam di browsermu untuk menerjemahkan isyarat.'
            : 'Kamera tidak dapat diakses. Pastikan webcam terhubung dan izin kamera aktif.';
        setErrorMessage(msg);
        setStatus('error');
      }
    }

    void setupCameraAndMediaPipe();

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
      <section className="p-gutter-lg rounded-xl bg-sage-tint border-2 border-light-outline-variant flex flex-col gap-gutter-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface text-sage-text border border-sage-green font-label text-label-sm">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Jembatan Komunikasi Inklusif</span>
          </span>

          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 font-label text-xs transition-colors ${
              autoSpeak
                ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoSpeak ? 'Suara Otomatis: Aktif' : 'Suara Otomatis: Manual'}</span>
          </button>
        </div>

        <h1 className="font-headline text-headline-md text-sage-text">
          Live Translate Isyarat ke Suara
        </h1>
        <p className="font-body text-body-md text-sage-text/90">
          Tahan isyarat huruf BISINDO (A–Z) selama ~1 detik untuk mengetik kalimat, lalu dengarkan pelafalan suara Bahasa Indonesia secara langsung.
        </p>
      </section>

      {/* Transcript & Speech Box (Placed right above camera for seamless live feedback) */}
      <section
        aria-label="Hasil terjemahan kalimat dan kontrol suara"
        className="p-gutter-lg rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-gutter-md"
      >
        {/* Display Area */}
        <div
          className={`min-h-[76px] p-gutter-md rounded-xl border-2 flex items-center justify-between gap-gutter-sm transition-colors ${
            isSpeaking
              ? 'bg-sage-tint border-emerald-brand ring-2 ring-emerald-brand/25'
              : 'bg-light-surface-container border-light-outline-variant'
          }`}
        >
          {transcript ? (
            <p className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface tracking-wide break-words">
              {transcript}
              <span className="inline-block w-0.5 h-6 bg-emerald-brand ml-1 align-middle animate-pulse" />
            </p>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Peragakan huruf di depan kamera (atau pilih saran kata di bawah) untuk mulai merangkai kalimat...
            </p>
          )}

          {isSpeaking && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-brand text-light-on-surface font-label text-xs shrink-0 animate-pulse">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Berbicara...</span>
            </span>
          )}
        </div>

        {/* Smart Word Suggestion Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-label text-xs text-sage-text mr-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-text" />
            <span>{currentPrefix ? 'Lengkapi kata:' : 'Kata cepat:'}</span>
          </span>
          {suggestedWords.length > 0 ? (
            suggestedWords.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => handleApplySuggestion(word)}
                className="px-3 py-1 rounded-full bg-sage-tint hover:bg-emerald-brand/20 text-sage-text border border-sage-green font-label text-xs transition-colors"
              >
                + {word}
              </button>
            ))
          ) : (
            <span className="font-body text-xs text-light-on-surface-variant">
              Tekan Spasi untuk menyelesaikan kata &ldquo;{currentPrefix}&rdquo;
            </span>
          )}
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant">
          <button
            type="button"
            disabled={!transcript.trim() || !speechSupported}
            onClick={handleSpeakFullTranscript}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-gutter-lg py-2.5 rounded-lg bg-emerald-brand text-light-on-surface border-2 border-emerald-depth border-b-4 font-label text-label-sm sm:text-label-lg transition-transform duration-button-press hover:brightness-105 active:translate-y-0.5 active:border-b-2 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Volume2 className="w-5 h-5" />
            <span>Ucapkan Kalimat</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={!transcript || transcript.endsWith(' ')}
              onClick={handleAddSpace}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-light-secondary-container text-sky-text border-2 border-sky-brand border-b-4 font-label text-xs transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Space className="w-4 h-4" />
              <span>Spasi</span>
            </button>

            <button
              type="button"
              disabled={!transcript}
              onClick={handleBackspace}
              aria-label="Hapus 1 huruf terakhir"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-light-surface-container text-light-on-surface border-2 border-light-outline-variant border-b-4 font-label text-xs transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Delete className="w-4 h-4" />
              <span>Hapus</span>
            </button>

            <button
              type="button"
              disabled={!transcript}
              onClick={handleClear}
              aria-label="Bersihkan seluruh teks"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-light-surface-container text-light-on-surface-variant hover:text-light-error border-2 border-light-outline-variant border-b-4 font-label text-xs transition-transform duration-button-press active:translate-y-0.5 active:border-b-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Bersihkan</span>
            </button>
          </div>
        </div>
      </section>

      {/* Hold-to-Type Progress Indicator */}
      <div className="px-gutter-md py-2.5 rounded-xl bg-light-surface border-2 border-light-outline-variant flex flex-col gap-1.5">
        <div className="flex items-center justify-between font-label text-xs sm:text-label-sm">
          <span className="text-light-on-surface">
            {isPaused ? (
              'Deteksi dijeda — tekan Lanjutkan di kamera saat siap kembali berisyarat'
            ) : isCooldown ? (
              <span className="text-emerald-text">
                ✓ Huruf <strong>{lastTypedLetter}</strong> masuk! Silakan ganti posisi tangan ke huruf berikutnya...
              </span>
            ) : candidateLetter && holdProgress > 0 ? (
              <span className="text-emerald-text">
                Mengetik huruf <strong>{candidateLetter}</strong> ({BISINDO_GUIDES[candidateLetter].hands === 2 ? '2 Tangan' : '1 Tangan'}) — tahan sebentar...
              </span>
            ) : (
              <span className="text-light-on-surface-variant">
                Tahan gestur huruf A–Z selama ~1 detik untuk menambahkan ke kalimat
              </span>
            )}
          </span>
          <span className="tabular-nums text-emerald-text">{holdProgress}%</span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-light-surface-container border border-light-outline-variant overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-brand transition-all duration-75"
            style={{ width: `${holdProgress}%` }}
          />
        </div>
      </div>

      {/* Live Webcam Feed (Mobile Portrait 3:4 & Desktop 16:9) */}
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

        {/* Top-left camera status + Top-right Pause/Resume button */}
        <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 rounded-full bg-light-surface/95 text-sage-text border border-sage-green font-label text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                isPaused ? 'bg-amber-brand' : 'bg-emerald-brand animate-pulse'
              }`}
            />
            <Camera className="w-3.5 h-3.5" />
            <span>
              {status !== 'ready'
                ? 'Menyiapkan Kamera...'
                : isPaused
                  ? 'Deteksi Dijeda'
                  : 'Live Translate Aktif'}
            </span>
          </span>

          {status === 'ready' && (
            <button
              type="button"
              onClick={() => setIsPaused((v) => !v)}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border font-label text-xs transition-colors ${
                isPaused
                  ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                  : 'bg-light-surface/95 text-light-on-surface border-light-outline-variant hover:bg-light-surface'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Lanjutkan' : 'Jeda Deteksi'}</span>
            </button>
          )}
        </div>

        {/* Bottom live prediction pill */}
        {status === 'ready' && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:bottom-3 sm:right-3 flex justify-center sm:justify-end">
            <span
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-full border font-label text-xs sm:text-label-sm text-center sm:text-left ${
                isCooldown
                  ? 'bg-sage-tint/95 text-sage-text border-sage-green'
                  : detectedLetter
                    ? 'bg-emerald-brand text-light-on-surface border-emerald-depth'
                    : 'bg-light-surface/95 text-light-on-surface-variant border-light-outline-variant'
              }`}
            >
              <Hand className="w-4 h-4 shrink-0" />
              <span>
                {isPaused
                  ? 'Deteksi sedang dijeda'
                  : isCooldown
                    ? `Huruf ${lastTypedLetter} tercatat — siap untuk huruf berikutnya`
                    : detectedLetter
                      ? `Terdeteksi: Huruf ${detectedLetter} (${holdProgress}%)`
                      : handsCount > 0
                        ? 'Tangan terdeteksi — bentuk huruf BISINDO A–Z'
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
              Menyiapkan kamera & penerjemah isyarat MediaPipe...
            </p>
            <p className="font-body text-body-md text-sage-text/80">
              Deteksi visual & konversi suara berjalan 100% lokal di browsermu.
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
    </AppShell>
  );
};
