/**
 * Utilitas efek suara lembut (kalimba / soft chime) berbasis Web Audio API.
 * Tanpa aset audio eksternal, menghormati toggle mute di Pengaturan Kesehatan Digital.
 */

const WELLNESS_SETTINGS_KEY = 'isyaratku_wellness_settings';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(WELLNESS_SETTINGS_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { soundEnabled?: boolean };
    return parsed.soundEnabled ?? true;
  } catch {
    return true;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain = 0.08,
  type: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Ketukan lembut singkat saat membuka kartu di Mini Game */
export function playCardFlip(): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 440, 0, 0.08, 0.035, 'sine'); // A4 lembut
  } catch {
    // ignore
  }
}

/** Chime lembut 2 nada naik (C5 -> G5) saat huruf tertahan 100% atau jawaban benar */
export function playSuccessChime(): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 523.25, 0, 0.22, 0.075, 'sine'); // C5
    playTone(ctx, 783.99, 0.09, 0.32, 0.07, 'sine'); // G5
  } catch {
    // ignore audio autoplay restrictions
  }
}

/** Nada halus rendah saat jawaban belum tepat (tidak mengagetkan) */
export function playSoftError(): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 329.63, 0, 0.18, 0.05, 'triangle'); // E4
    playTone(ctx, 293.66, 0.1, 0.22, 0.045, 'triangle'); // D4
  } catch {
    // ignore
  }
}

/** Akor kalimba lembut 3 nada (C5 -> E5 -> G5 -> C6) saat sesi / kata / Jeda 20 detik selesai */
export function playGentleComplete(): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 523.25, 0, 0.28, 0.07, 'sine'); // C5
    playTone(ctx, 659.25, 0.1, 0.3, 0.07, 'sine'); // E5
    playTone(ctx, 783.99, 0.2, 0.35, 0.07, 'sine'); // G5
    playTone(ctx, 1046.5, 0.32, 0.55, 0.065, 'sine'); // C6
  } catch {
    // ignore
  }
}
