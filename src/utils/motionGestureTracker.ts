import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

export interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

const LANDMARK = {
  WRIST: 0,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_TIP: 20,
} as const;

function dist2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtendedLoose(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number
): boolean {
  const wrist = lm[LANDMARK.WRIST];
  return (
    dist2D(wrist, lm[tipIdx]) > dist2D(wrist, lm[pipIdx]) * 1.03 &&
    dist2D(wrist, lm[tipIdx]) > dist2D(wrist, lm[mcpIdx]) * 1.12
  );
}

function isPinkyPoseForJ(lm: NormalizedLandmark[]): boolean {
  const pinky = isFingerExtendedLoose(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);
  const idx = isFingerExtendedLoose(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const mid = isFingerExtendedLoose(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
  const rng = isFingerExtendedLoose(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
  return pinky && !idx && !mid && !rng;
}

function isIndexPoseForZ(lm: NormalizedLandmark[]): boolean {
  const idx = isFingerExtendedLoose(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const mid = isFingerExtendedLoose(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
  const rng = isFingerExtendedLoose(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
  const pnk = isFingerExtendedLoose(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);
  return idx && !mid && !rng && !pnk;
}

const WINDOW_MS = 1650;
const LATCH_MS = 1850;
const MAX_POINTS = 48;

/**
 * Pelacak lintasan gerakan ujung jari untuk 2 huruf dinamis BISINDO:
 * - J: ujung kelingking (landmark 20) mengayun turun & melengkung seperti kait J.
 * - Z: ujung telunjuk (landmark 8) menggambar zig-zag Z (datar -> serong turun balik -> datar).
 *
 * Saat pola selesai digambar, hasil di-latch selama 1.85 detik agar progress bar
 * hold-to-confirm terisi mulus hingga 100% tanpa perlu mengulang gerakan terus-menerus.
 */
export class DynamicGestureTracker {
  private jTrail: TrailPoint[] = [];
  private zTrail: TrailPoint[] = [];
  private latchedLetter: 'J' | 'Z' | null = null;
  private latchedUntil = 0;

  reset(): void {
    this.jTrail = [];
    this.zTrail = [];
    this.latchedLetter = null;
    this.latchedUntil = 0;
  }

  getActiveTrail(prefer?: 'J' | 'Z'): TrailPoint[] {
    if (prefer === 'J') return this.jTrail;
    if (prefer === 'Z') return this.zTrail;
    return this.zTrail.length >= this.jTrail.length ? this.zTrail : this.jTrail;
  }

  update(
    hands: NormalizedLandmark[][],
    now: number,
    allowJ = true,
    allowZ = true,
    strictMode = false
  ): 'J' | 'Z' | null {
    // Pertahankan hasil latch sementara agar progress bar konfirmasi bisa penuh
    if (this.latchedLetter && now < this.latchedUntil) {
      if ((this.latchedLetter === 'J' && allowJ) || (this.latchedLetter === 'Z' && allowZ)) {
        return this.latchedLetter;
      }
    } else if (now >= this.latchedUntil) {
      this.latchedLetter = null;
    }

    // Pangkas titik yang sudah kedaluwarsa
    const cutoff = now - WINDOW_MS;
    this.jTrail = this.jTrail.filter((p) => p.t >= cutoff);
    this.zTrail = this.zTrail.filter((p) => p.t >= cutoff);

    if (!hands || hands.length !== 1) {
      return null;
    }

    const lm = hands[0];
    if (!lm || lm.length < 21) return null;

    if (allowJ && isPinkyPoseForJ(lm)) {
      const pt = lm[LANDMARK.PINKY_TIP];
      this.pushPoint(this.jTrail, pt.x, pt.y, now);
      if (this.detectJTrajectory(this.jTrail, strictMode)) {
        this.latchedLetter = 'J';
        this.latchedUntil = now + LATCH_MS;
        return 'J';
      }
    } else if (this.jTrail.length > 0 && now - this.jTrail[this.jTrail.length - 1].t > 450) {
      this.jTrail = [];
    }

    if (allowZ && isIndexPoseForZ(lm)) {
      const pt = lm[LANDMARK.INDEX_TIP];
      this.pushPoint(this.zTrail, pt.x, pt.y, now);
      if (this.detectZTrajectory(this.zTrail)) {
        this.latchedLetter = 'Z';
        this.latchedUntil = now + LATCH_MS;
        return 'Z';
      }
    } else if (this.zTrail.length > 0 && now - this.zTrail[this.zTrail.length - 1].t > 450) {
      this.zTrail = [];
    }

    return null;
  }

  private pushPoint(trail: TrailPoint[], x: number, y: number, t: number): void {
    const last = trail[trail.length - 1];
    if (last && dist2D(last, { x, y }) < 0.008 && t - last.t < 60) {
      return;
    }
    trail.push({ x, y, t });
    if (trail.length > MAX_POINTS) {
      trail.shift();
    }
  }

  /**
   * Deteksi huruf J:
   * - Memastikan gerakan turun vertikal dulu lalu melengkung ke samping (kait J)
   * - strictMode = true dipakai di Cermin Bebas agar pose diam I tidak salah terbaca J
   */
  private detectJTrajectory(trail: TrailPoint[], strictMode: boolean): boolean {
    const minPts = strictMode ? 10 : 7;
    if (trail.length < minPts) return false;
    const first = trail[0];
    const last = trail[trail.length - 1];

    let maxY = -Infinity;
    let maxYIdx = 0;
    let pathLen = 0;

    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      if (p.y > maxY) {
        maxY = p.y;
        maxYIdx = i;
      }
      if (i > 0) {
        pathLen += dist2D(trail[i - 1], p);
      }
    }

    const dropY = maxY - first.y;
    const horizHook = Math.abs(last.x - first.x);
    const bottomCurve = Math.abs(last.x - trail[maxYIdx].x);

    // Pastikan paruh pertama dominan turun (bukan sekadar geser tangan ke samping saat pose I)
    const midPt = trail[Math.max(1, Math.floor(maxYIdx * 0.7))];
    const firstHalfDrop = midPt.y - first.y;

    const minPath = strictMode ? 0.22 : 0.15;
    const minDrop = strictMode ? 0.11 : 0.075;
    const minHoriz = strictMode ? 0.075 : 0.048;
    const minCurve = strictMode ? 0.035 : 0.025;

    return (
      pathLen >= minPath &&
      dropY >= minDrop &&
      firstHalfDrop >= minDrop * 0.45 &&
      (horizHook >= minHoriz || bottomCurve >= minCurve) &&
      maxYIdx >= 2
    );
  }

  /**
   * Deteksi huruf Z:
   * Cari 4 titik berurutan P0 -> P1 -> P2 -> P3 dalam lintasan:
   * - P0->P1: garis datar pertama (arah kanan atau kiri, |dx1| >= 0.055)
   * - P1->P2: garis serong turun berlawanan arah horizontal (dy2 >= 0.05, dx1*dx2 < 0, |dx2| >= 0.04)
   * - P2->P3: garis datar kedua searah P0->P1 (dx1*dx3 > 0, |dx3| >= 0.05)
   */
  private detectZTrajectory(trail: TrailPoint[]): boolean {
    if (trail.length < 9) return false;

    // Downsample ke maks 18 titik agar pencarian 4-titik sangat cepat (<0.1ms)
    const step = Math.max(1, Math.floor(trail.length / 18));
    const pts: TrailPoint[] = [];
    for (let i = 0; i < trail.length; i += step) {
      pts.push(trail[i]);
    }
    if (pts[pts.length - 1] !== trail[trail.length - 1]) {
      pts.push(trail[trail.length - 1]);
    }

    const n = pts.length;
    for (let i = 0; i < n - 3; i++) {
      for (let j = i + 1; j < n - 2; j++) {
        const dx1 = pts[j].x - pts[i].x;
        const dy1 = pts[j].y - pts[i].y;
        if (Math.abs(dx1) < 0.055 || Math.abs(dy1) > Math.abs(dx1) * 0.95) continue;

        for (let k = j + 1; k < n - 1; k++) {
          const dx2 = pts[k].x - pts[j].x;
          const dy2 = pts[k].y - pts[j].y;
          if (dy2 < 0.05 || dx1 * dx2 >= 0 || Math.abs(dx2) < 0.04) continue;

          for (let m = k + 1; m < n; m++) {
            const dx3 = pts[m].x - pts[k].x;
            const dy3 = pts[m].y - pts[k].y;
            if (dx1 * dx3 > 0 && Math.abs(dx3) >= 0.05 && Math.abs(dy3) <= Math.abs(dx3) * 1.0) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }
}
