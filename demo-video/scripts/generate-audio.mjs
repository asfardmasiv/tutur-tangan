import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const outDir = path.resolve('c:/Users/acern/Downloads/lomba/demo-video/public/sfx');
fs.mkdirSync(outDir, { recursive: true });

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(outDir, filename), buffer);
}

function addKalimbaNote(buf, freq, startSec, durSec, gain = 0.22) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.012);
    const decay = Math.exp(-t / (durSec * 0.34));
    // Fundamental + soft octave overtone that decays fast (warm kalimba character)
    const fundamental = Math.sin(2 * Math.PI * freq * t);
    const overtone = 0.22 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t / 0.08);
    buf[startIdx + i] += gain * attack * decay * (fundamental + overtone);
  }
}

// 1. tap-soft.wav (3D tactile click / card flip)
{
  const buf = new Float32Array(Math.floor(0.25 * SAMPLE_RATE));
  addKalimbaNote(buf, 440, 0, 0.14, 0.18);
  addKalimbaNote(buf, 587.33, 0.018, 0.16, 0.12);
  writeWav('tap-soft.wav', buf);
}

// 2. chime-success.wav (Tutur Tangan C5 -> G5 gentle chime)
{
  const buf = new Float32Array(Math.floor(0.75 * SAMPLE_RATE));
  addKalimbaNote(buf, 523.25, 0.0, 0.42, 0.24);
  addKalimbaNote(buf, 783.99, 0.09, 0.58, 0.22);
  writeWav('chime-success.wav', buf);
}

// 3. complete-chord.wav (Tutur Tangan C5 -> E5 -> G5 -> C6 kalimba arpeggio)
{
  const buf = new Float32Array(Math.floor(1.4 * SAMPLE_RATE));
  addKalimbaNote(buf, 523.25, 0.0, 0.65, 0.2);
  addKalimbaNote(buf, 659.25, 0.1, 0.7, 0.2);
  addKalimbaNote(buf, 783.99, 0.2, 0.8, 0.2);
  addKalimbaNote(buf, 1046.5, 0.32, 0.95, 0.19);
  writeWav('complete-chord.wav', buf);
}

// 4. whoosh-soft.wav (Airy gentle scene transition)
{
  const dur = 0.48;
  const len = Math.floor(dur * SAMPLE_RATE);
  const buf = new Float32Array(len);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const norm = t / dur;
    const env = Math.sin(Math.PI * norm) ** 1.8;
    const white = Math.random() * 2 - 1;
    const cutoff = 0.03 + 0.09 * Math.sin(Math.PI * norm);
    lp += cutoff * (white - lp);
    lp2 += cutoff * (lp - lp2);
    const airyTone = Math.sin(2 * Math.PI * (260 + 140 * norm) * t) * 0.25;
    buf[i] = env * (lp2 * 0.26 + airyTone * 0.08);
  }
  writeWav('whoosh-soft.wav', buf);
}

// 5. voice-pulse.wav (Warm inclusive speech resonance chime)
{
  const buf = new Float32Array(Math.floor(1.1 * SAMPLE_RATE));
  addKalimbaNote(buf, 392.0, 0.0, 0.55, 0.17);  // G4
  addKalimbaNote(buf, 493.88, 0.08, 0.6, 0.17); // B4
  addKalimbaNote(buf, 587.33, 0.16, 0.7, 0.18); // D5
  addKalimbaNote(buf, 783.99, 0.26, 0.75, 0.16); // G5
  writeWav('voice-pulse.wav', buf);
}

// 6. ambient-bed.wav (60-second ultra-gentle mindful warm pad + sparse kalimba droplets)
{
  const totalSec = 60;
  const buf = new Float32Array(totalSec * SAMPLE_RATE);
  // Warm 4-chord mindful loop (4s per chord = 16s cycle):
  // Cadd9 (C4, E4, G4, D5) -> Am7 (A3, C4, E4, G4) -> Fmaj7 (F3, A3, C4, E4) -> G6 (G3, B3, D4, E4)
  const chords = [
    [261.63, 329.63, 392.0, 587.33],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ];

  const chordDur = 4.0;
  for (let bar = 0; bar < 15; bar++) {
    const chord = chords[bar % chords.length];
    const startSec = bar * chordDur;
    const startIdx = Math.floor(startSec * SAMPLE_RATE);
    const len = Math.floor((chordDur + 0.8) * SAMPLE_RATE);

    for (let i = 0; i < len && startIdx + i < buf.length; i++) {
      const t = i / SAMPLE_RATE;
      const norm = t / (chordDur + 0.8);
      const env = Math.sin(Math.PI * Math.min(1, norm)) ** 1.4;
      let sample = 0;
      for (const f of chord) {
        sample += Math.sin(2 * Math.PI * f * t);
      }
      buf[startIdx + i] += (sample / chord.length) * env * 0.048;
    }

    // Gentle sparse kalimba melody droplet at start & middle of each bar
    addKalimbaNote(buf, chord[3] * 2, startSec + 0.35, 1.1, 0.032);
    addKalimbaNote(buf, chord[2] * 2, startSec + 2.15, 0.95, 0.026);
  }

  // Master fade-in (1.2s) and fade-out (2.2s)
  const fadeInLen = Math.floor(1.2 * SAMPLE_RATE);
  const fadeOutLen = Math.floor(2.2 * SAMPLE_RATE);
  for (let i = 0; i < fadeInLen; i++) {
    buf[i] *= i / fadeInLen;
  }
  for (let i = 0; i < fadeOutLen; i++) {
    buf[buf.length - 1 - i] *= i / fadeOutLen;
  }

  writeWav('ambient-bed.wav', buf);
}

console.log('Generated all 6 soft WAV files in', outDir);
