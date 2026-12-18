import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { BisindoLetter } from '../types';

export type { BisindoLetter };

const LANDMARK = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const;

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Kosinus sudut kelurusan jari pada sendi PIP:
 * ~1.0 = jari lurus penuh, ~0.0 = melengkung 90°, < 0 = terlipat rapat.
 */
function fingerStraightness(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number
): number {
  const mcp = lm[mcpIdx];
  const pip = lm[pipIdx];
  const tip = lm[tipIdx];

  const v1x = pip.x - mcp.x;
  const v1y = pip.y - mcp.y;
  const v2x = tip.x - pip.x;
  const v2y = tip.y - pip.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-5 || mag2 < 1e-5) return 0;

  return (v1x * v2x + v1y * v2y) / (mag1 * mag2);
}

/** Kelurusan sendi ujung jari (DIP -> TIP vs PIP -> DIP) untuk membedakan telunjuk lurus (L) vs melengkung (C) */
function fingerTipStraightness(
  lm: NormalizedLandmark[],
  pipIdx: number,
  dipIdx: number,
  tipIdx: number
): number {
  const pip = lm[pipIdx];
  const dip = lm[dipIdx];
  const tip = lm[tipIdx];

  const v1x = dip.x - pip.x;
  const v1y = dip.y - pip.y;
  const v2x = tip.x - dip.x;
  const v2y = tip.y - dip.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-5 || mag2 < 1e-5) return 0;

  return (v1x * v2x + v1y * v2y) / (mag1 * mag2);
}

/** Jari berdiri lurus (untuk I, L, U, V) */
function isFingerStraight(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number,
  minCos = 0.68
): boolean {
  const wrist = lm[LANDMARK.WRIST];
  const tipDist = dist2D(wrist, lm[tipIdx]);
  const pipDist = dist2D(wrist, lm[pipIdx]);
  const mcpDist = dist2D(wrist, lm[mcpIdx]);
  const cos = fingerStraightness(lm, mcpIdx, pipIdx, tipIdx);

  return tipDist > pipDist * 1.06 && tipDist > mcpDist * 1.15 && cos > minCos;
}

/** Ibu jari terbuka menjauh dari telapak */
function isThumbOut(lm: NormalizedLandmark[], palmSize: number): boolean {
  const thumbTip = lm[LANDMARK.THUMB_TIP];
  const thumbIp = lm[LANDMARK.THUMB_IP];
  const indexMcp = lm[LANDMARK.INDEX_MCP];
  const pinkyMcp = lm[LANDMARK.PINKY_MCP];

  const awayFromPinky = dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.02;
  const awayFromIndex = dist2D(thumbTip, indexMcp) > palmSize * 0.4;
  return awayFromPinky && awayFromIndex;
}

/**
 * Mengklasifikasikan 21 landmark tangan MediaPipe menjadi huruf BISINDO statis:
 * C, I, L, O, U, atau V. Mengembalikan null jika pose belum cocok.
 */
export function classifyBisindoLetter(
  landmarks: NormalizedLandmark[]
): BisindoLetter | null {
  if (!landmarks || landmarks.length < 21) return null;

  const palmSize = dist2D(landmarks[LANDMARK.WRIST], landmarks[LANDMARK.MIDDLE_MCP]);
  if (palmSize < 0.01) return null;

  const thumbOut = isThumbOut(landmarks, palmSize);

  const indexStraight = isFingerStraight(landmarks, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP, 0.72);
  const middleStraight = isFingerStraight(landmarks, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP, 0.68);
  const ringStraight = isFingerStraight(landmarks, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP, 0.68);
  const pinkyStraight = isFingerStraight(landmarks, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP, 0.65);

  const indexPipCos = fingerStraightness(landmarks, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const indexTipCos = fingerTipStraightness(landmarks, LANDMARK.INDEX_PIP, LANDMARK.INDEX_DIP, LANDMARK.INDEX_TIP);
  const middlePipCos = fingerStraightness(landmarks, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);

  const thumbToIndex = dist2D(landmarks[LANDMARK.THUMB_TIP], landmarks[LANDMARK.INDEX_TIP]) / palmSize;
  const thumbToMiddle = dist2D(landmarks[LANDMARK.THUMB_TIP], landmarks[LANDMARK.MIDDLE_TIP]) / palmSize;
  const thumbToPinky = dist2D(landmarks[LANDMARK.THUMB_TIP], landmarks[LANDMARK.PINKY_TIP]) / palmSize;
  const indexToMiddle = dist2D(landmarks[LANDMARK.INDEX_TIP], landmarks[LANDMARK.MIDDLE_TIP]) / palmSize;
  const middleToRing = dist2D(landmarks[LANDMARK.MIDDLE_TIP], landmarks[LANDMARK.RING_TIP]) / palmSize;
  const indexReach = dist2D(landmarks[LANDMARK.WRIST], landmarks[LANDMARK.INDEX_TIP]) / palmSize;

  // 0. HURUF F: Ibu jari & telunjuk menempel (lingkaran OK), 3 jari lain (tengah, manis, kelingking) berdiri tegak
  if (
    !indexStraight &&
    middleStraight &&
    ringStraight &&
    pinkyStraight &&
    thumbToIndex < 0.55
  ) {
    return 'F';
  }

  // 0B. HURUF E: 3 jari (telunjuk, tengah, manis) lurus sejajar membentuk 3 garis E, kelingking terlipat
  if (indexStraight && middleStraight && ringStraight && !pinkyStraight) {
    return 'E';
  }

  // 1. HURUF I: Hanya kelingking yang berdiri lurus, ibu jari terlipat (tidak terbuka lebar ke samping)
  if (pinkyStraight && !indexStraight && !middleStraight && !ringStraight && !thumbOut) {
    return 'I';
  }

  // 1B. HURUF L (toleransi chirality terbalik saat punggung tangan/cahaya redup: 1 jari tegak + ibu jari terbuka 90°)
  if (
    pinkyStraight &&
    !indexStraight &&
    !middleStraight &&
    !ringStraight &&
    thumbOut &&
    thumbToPinky > 1.0
  ) {
    return 'L';
  }

  // 2. HURUF R, U & V: Telunjuk & jari tengah berdiri lurus, jari manis & kelingking terlipat
  if (indexStraight && middleStraight && !ringStraight && !pinkyStraight) {
    const mcpDx = landmarks[LANDMARK.INDEX_MCP].x - landmarks[LANDMARK.MIDDLE_MCP].x;
    const tipDx = landmarks[LANDMARK.INDEX_TIP].x - landmarks[LANDMARK.MIDDLE_TIP].x;
    const crossedBySign = mcpDx * tipDx < 0;
    const crossInter = segmentIntersectionParams(
      landmarks[LANDMARK.INDEX_MCP],
      landmarks[LANDMARK.INDEX_TIP],
      landmarks[LANDMARK.MIDDLE_MCP],
      landmarks[LANDMARK.MIDDLE_TIP]
    );
    const crossedBySeg =
      !crossInter.parallel &&
      crossInter.t >= 0.1 &&
      crossInter.t <= 0.95 &&
      crossInter.u >= 0.1 &&
      crossInter.u <= 0.95;

    if (crossedBySign || crossedBySeg) {
      return 'R';
    }
    return indexToMiddle >= 0.34 ? 'V' : 'U';
  }

  // 3. HURUF O: Ujung ibu jari bertemu dekat dengan ujung telunjuk/tengah membentuk lingkaran
  if (
    !pinkyStraight &&
    !ringStraight &&
    (thumbToIndex < 0.42 || (thumbToIndex < 0.48 && thumbToMiddle < 0.48))
  ) {
    return 'O';
  }

  // 4. HURUF L: Telunjuk berdiri LURUS penuh (tidak melengkung) & ibu jari terbuka 90°, 3 jari lain terlipat
  const indexVeryStraight = indexStraight && indexPipCos > 0.82 && indexTipCos > 0.78;
  if (
    indexVeryStraight &&
    thumbOut &&
    !middleStraight &&
    !ringStraight &&
    !pinkyStraight &&
    thumbToIndex > 0.75
  ) {
    return 'L';
  }

  // 5A. HURUF C (Gaya BISINDO 1 jari): Ibu jari & telunjuk melengkung membentuk huruf C, 3 jari lain terlipat
  const indexCurvedForC =
    indexReach > 0.85 && (indexPipCos <= 0.85 || indexTipCos <= 0.82);
  if (
    indexCurvedForC &&
    !middleStraight &&
    !ringStraight &&
    !pinkyStraight &&
    thumbToIndex >= 0.42 &&
    thumbToIndex <= 1.45
  ) {
    return 'C';
  }

  // 5B. HURUF C (Gaya 4 jari melengkung bersamaan): semua jari merapat melengkung dengan celah terbuka terhadap ibu jari
  const fingersGrouped = indexToMiddle < 0.5 && middleToRing < 0.52;
  const fingersCurved = indexPipCos < 0.9 || middlePipCos < 0.9;
  if (
    fingersGrouped &&
    fingersCurved &&
    indexReach > 0.85 &&
    thumbToIndex >= 0.42 &&
    thumbToIndex <= 1.45 &&
    thumbToMiddle >= 0.38 &&
    thumbToMiddle <= 1.5
  ) {
    return 'C';
  }

  return null;
}

/** Jarak minimum dari titik P ke segmen garis A-B serta parameter proyeksi t in [0, 1] */
function pointToSegment(
  p: NormalizedLandmark,
  a: NormalizedLandmark,
  b: NormalizedLandmark
): { dist: number; t: number } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-8) return { dist: dist2D(p, a), t: 0 };
  const rawT = ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const projX = a.x + t * vx;
  const projY = a.y + t * vy;
  return { dist: Math.hypot(p.x - projX, p.y - projY), t };
}

/** Mengecek perpotongan 2 segmen 2D (A1-A2 dan B1-B2) dan mengembalikan parameter t, u */
function segmentIntersectionParams(
  a1: NormalizedLandmark,
  a2: NormalizedLandmark,
  b1: NormalizedLandmark,
  b2: NormalizedLandmark
): { t: number; u: number; parallel: boolean } {
  const rX = a2.x - a1.x;
  const rY = a2.y - a1.y;
  const sX = b2.x - b1.x;
  const sY = b2.y - b1.y;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-6) {
    return { t: -1, u: -1, parallel: true };
  }
  const qpX = b1.x - a1.x;
  const qpY = b1.y - a1.y;
  const t = (qpX * sY - qpY * sX) / denom;
  const u = (qpX * rY - qpY * rX) / denom;
  return { t, u, parallel: false };
}

/**
 * Mengklasifikasikan gestur 2 tangan BISINDO (Unit 2): A, T, dan X.
 * Hanya dipanggil saat MediaPipe mendeteksi 2 tangan bersamaan, sehingga
 * tidak pernah mengganggu akurasi 6 huruf 1-tangan di Unit 1.
 */
function isHandFormingV(lm: NormalizedLandmark[]): boolean {
  const palm = dist2D(lm[LANDMARK.WRIST], lm[LANDMARK.MIDDLE_MCP]);
  if (palm < 0.01) return false;
  const idx = isFingerStraight(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP, 0.55);
  const mid = isFingerStraight(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP, 0.55);
  const rng = isFingerStraight(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP, 0.72);
  const pnk = isFingerStraight(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP, 0.72);
  const spread = dist2D(lm[LANDMARK.INDEX_TIP], lm[LANDMARK.MIDDLE_TIP]) / palm;
  return idx && mid && !rng && !pnk && spread >= 0.24;
}

function isHandSingleIndex(lm: NormalizedLandmark[]): boolean {
  const idx = isFingerStraight(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP, 0.45);
  const mid = isFingerStraight(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP, 0.68);
  const rng = isFingerStraight(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP, 0.72);
  const pnk = isFingerStraight(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP, 0.72);
  return idx && !mid && !rng && !pnk;
}

/** Jari terbuka dengan toleransi perspektif/kemiringan (khusus telapak datar M & N) */
function isFingerOpenRelaxed(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number
): boolean {
  const wrist = lm[LANDMARK.WRIST];
  const tipDist = dist2D(wrist, lm[tipIdx]);
  const pipDist = dist2D(wrist, lm[pipIdx]);
  const mcpDist = dist2D(wrist, lm[mcpIdx]);
  const cos = fingerStraightness(lm, mcpIdx, pipIdx, tipIdx);

  return tipDist > pipDist * 0.96 && tipDist > mcpDist * 1.02 && cos > 0.12;
}

/** Jari terlipat dengan toleransi untuk 2 tangan (M & N) */
function isFingerFoldedRelaxed(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number
): boolean {
  const wrist = lm[LANDMARK.WRIST];
  const tipDist = dist2D(wrist, lm[tipIdx]);
  const pipDist = dist2D(wrist, lm[pipIdx]);
  const cos = fingerStraightness(lm, mcpIdx, pipIdx, tipIdx);

  return tipDist < pipDist * 1.08 || cos < 0.28;
}

function isHandOpenPalm(lm: NormalizedLandmark[]): boolean {
  const idx = isFingerOpenRelaxed(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const mid = isFingerOpenRelaxed(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
  const rng = isFingerOpenRelaxed(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
  const pnk = isFingerOpenRelaxed(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);
  const openCount = Number(idx) + Number(mid) + Number(rng) + Number(pnk);
  // Telapak terbuka: kelingking ikut terbuka + minimal 3 dari 4 jari terbuka (tahan perspektif datar & oklusi parsial)
  return pnk && openCount >= 3;
}

function isHandThreeFingers(lm: NormalizedLandmark[]): boolean {
  const idx = isFingerOpenRelaxed(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const mid = isFingerOpenRelaxed(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
  const rng = isFingerOpenRelaxed(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
  const pnkFolded = isFingerFoldedRelaxed(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);
  return idx && mid && rng && pnkFolded;
}

function isHandTwoFingers(lm: NormalizedLandmark[]): boolean {
  const idx = isFingerOpenRelaxed(lm, LANDMARK.INDEX_MCP, LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP);
  const mid = isFingerOpenRelaxed(lm, LANDMARK.MIDDLE_MCP, LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP);
  const rngFolded = isFingerFoldedRelaxed(lm, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP);
  const pnkFolded = isFingerFoldedRelaxed(lm, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP);
  return idx && mid && rngFolded && pnkFolded;
}

/** Tangan mengepal rapat (4 jari terlipat ketat ke arah telapak — khusus huruf G) */
function isHandClosedFist(lm: NormalizedLandmark[]): boolean {
  const wrist = lm[LANDMARK.WRIST];
  const pairs: [number, number][] = [
    [LANDMARK.INDEX_PIP, LANDMARK.INDEX_TIP],
    [LANDMARK.MIDDLE_PIP, LANDMARK.MIDDLE_TIP],
    [LANDMARK.RING_PIP, LANDMARK.RING_TIP],
    [LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP],
  ];
  return pairs.every(([pip, tip]) => dist2D(wrist, lm[tip]) < dist2D(wrist, lm[pip]) * 1.05);
}

export function classifyBisindoTwoHands(
  handA: NormalizedLandmark[],
  handB: NormalizedLandmark[]
): 'A' | 'T' | 'X' | 'W' | 'Y' | 'D' | 'P' | 'H' | 'M' | 'N' | 'B' | 'G' | 'K' | 'Q' | 'S' | null {
  if (!handA || handA.length < 21 || !handB || handB.length < 21) return null;

  const palmA = dist2D(handA[LANDMARK.WRIST], handA[LANDMARK.MIDDLE_MCP]);
  const palmB = dist2D(handB[LANDMARK.WRIST], handB[LANDMARK.MIDDLE_MCP]);
  const avgPalm = (palmA + palmB) / 2;
  const maxPalm = Math.max(palmA, palmB);
  if (avgPalm < 0.01) return null;

  // 000. HURUF G (2 Tangan): Dua kepalan tangan bertumpuk vertikal atas-bawah
  if (isHandClosedFist(handA) && isHandClosedFist(handB)) {
    const cA = handA[LANDMARK.MIDDLE_MCP];
    const cB = handB[LANDMARK.MIDDLE_MCP];
    const dx = Math.abs(cA.x - cB.x);
    const dy = Math.abs(cA.y - cB.y);
    const fistDist = dist2D(cA, cB) / maxPalm;
    if (dy > dx * 0.7 && fistDist < 2.2) {
      return 'G';
    }
  }

  // 00. HURUF M & N (2 Tangan): Satu telapak terbuka (minimal 3 jari + kelingking) + 3 jari (M) atau 2 jari (N) tangan lain di dekat/atasnya
  const aOpen = isHandOpenPalm(handA);
  const bOpen = isHandOpenPalm(handB);
  if ((aOpen && !bOpen) || (bOpen && !aOpen)) {
    const palmHand = aOpen ? handA : handB;
    const topHand = aOpen ? handB : handA;
    const palmAnchors = [
      palmHand[LANDMARK.WRIST],
      palmHand[LANDMARK.INDEX_MCP],
      palmHand[LANDMARK.MIDDLE_MCP],
      palmHand[LANDMARK.RING_MCP],
      palmHand[LANDMARK.MIDDLE_PIP],
    ];
    const topProbes = [
      topHand[LANDMARK.INDEX_TIP],
      topHand[LANDMARK.MIDDLE_TIP],
      topHand[LANDMARK.INDEX_PIP],
      topHand[LANDMARK.MIDDLE_PIP],
    ];
    let minDist = Infinity;
    for (const p of topProbes) {
      for (const a of palmAnchors) {
        const d = dist2D(p, a);
        if (d < minDist) minDist = d;
      }
    }
    if (minDist / maxPalm < 1.9) {
      if (isHandThreeFingers(topHand)) return 'M';
      if (isHandTwoFingers(topHand)) return 'N';
    }
  }

  // 0A. HURUF W (2 Tangan): Kedua tangan membentuk huruf V berdampingan (VV = W)
  const aIsV = isHandFormingV(handA);
  const bIsV = isHandFormingV(handB);
  if (aIsV && bIsV) {
    return 'W';
  }

  // 0B. HURUF K & Y (2 Tangan): Satu tangan membentuk V / 2 jari + satu tangan meluruskan 1 telunjuk
  const aSingleIdx = isHandSingleIndex(handA);
  const bSingleIdx = isHandSingleIndex(handB);
  const aTwoFingers = aIsV || isHandTwoFingers(handA);
  const bTwoFingers = bIsV || isHandTwoFingers(handB);
  if ((aTwoFingers && bSingleIdx) || (bTwoFingers && aSingleIdx)) {
    const vHand = aTwoFingers ? handA : handB;
    const stemHand = aTwoFingers ? handB : handA;
    const stemBase = stemHand[LANDMARK.INDEX_MCP];
    const stemTip = stemHand[LANDMARK.INDEX_TIP];
    const svx = stemTip.x - stemBase.x;
    const svy = stemTip.y - stemBase.y;
    const stemVertical = Math.abs(svy) > Math.abs(svx) * 1.05 && svy < 0;

    const vCenter = {
      x: (vHand[LANDMARK.INDEX_MCP].x + vHand[LANDMARK.MIDDLE_MCP].x) / 2,
      y: (vHand[LANDMARK.INDEX_MCP].y + vHand[LANDMARK.MIDDLE_MCP].y) / 2,
      z: 0,
      visibility: 1,
    };
    const vTopY = Math.min(vHand[LANDMARK.INDEX_TIP].y, vHand[LANDMARK.MIDDLE_TIP].y);

    // HURUF K: telunjuk tegak vertikal setinggi/lebih tinggi dari pangkal 2 jari yang menyentuh sisi batangnya
    if (stemVertical && stemTip.y < vCenter.y + 0.05 * maxPalm) {
      const idxTouch = pointToSegment(vHand[LANDMARK.INDEX_TIP], stemBase, stemTip).dist / maxPalm;
      const midTouch = pointToSegment(vHand[LANDMARK.MIDDLE_TIP], stemBase, stemTip).dist / maxPalm;
      const sideOffset = Math.abs(vHand[LANDMARK.MIDDLE_MCP].x - stemBase.x) / maxPalm;
      if (Math.min(idxTouch, midTouch) < 1.2 && sideOffset > 0.25) {
        return 'K';
      }
    }

    // HURUF Y: satu tangan membentuk V di atas, telunjuk tangan lainnya lurus di bagian bawahnya
    if (aIsV || bIsV) {
      const nearBase = dist2D(stemTip, vCenter) / avgPalm < 1.35;
      if (nearBase && stemTip.y > vTopY + 0.08 * avgPalm) {
        return 'Y';
      }
    }
  }

  // 0B2. HURUF B (2 Tangan): Satu telunjuk tegak vertikal (|) + 3 jari tangan lain menyentuh di sampingnya
  const aThree = isHandThreeFingers(handA);
  const bThree = isHandThreeFingers(handB);
  if ((aSingleIdx && bThree) || (bSingleIdx && aThree)) {
    const stemHand = aSingleIdx ? handA : handB;
    const threeHand = aSingleIdx ? handB : handA;
    const stemBase = stemHand[LANDMARK.INDEX_MCP];
    const stemTip = stemHand[LANDMARK.INDEX_TIP];
    const svx = stemTip.x - stemBase.x;
    const svy = stemTip.y - stemBase.y;
    const stemVertical = Math.abs(svy) > Math.abs(svx) * 1.05 && svy < 0;
    if (stemVertical) {
      const dIdx = pointToSegment(threeHand[LANDMARK.INDEX_TIP], stemBase, stemTip).dist / maxPalm;
      const dMid = pointToSegment(threeHand[LANDMARK.MIDDLE_TIP], stemBase, stemTip).dist / maxPalm;
      const dRng = pointToSegment(threeHand[LANDMARK.RING_TIP], stemBase, stemTip).dist / maxPalm;
      if (Math.min(dIdx, dMid, dRng) < 1.35) {
        return 'B';
      }
    }
  }

  // 0C. HURUF D, P & Q (2 Tangan): Satu telunjuk (|) + tangan lainnya membentuk C (D) atau O (P jika vertikal, Q jika miring/ekor)
  if ((aSingleIdx && !bSingleIdx) || (bSingleIdx && !aSingleIdx)) {
    const stemHand = aSingleIdx ? handA : handB;
    const curveHand = aSingleIdx ? handB : handA;
    const stemBase = stemHand[LANDMARK.INDEX_MCP];
    const stemTip = stemHand[LANDMARK.INDEX_TIP];
    const svx = stemTip.x - stemBase.x;
    const svy = stemTip.y - stemBase.y;
    const stemVertical = Math.abs(svy) > Math.abs(svx) * 1.1 && svy < 0;

    const curvePred = classifyBisindoLetter(curveHand);
    if (curvePred === 'O' || curvePred === 'C') {
      const idxNear = pointToSegment(curveHand[LANDMARK.INDEX_TIP], stemBase, stemTip).dist / avgPalm;
      const thumbNear = pointToSegment(curveHand[LANDMARK.THUMB_TIP], stemBase, stemTip).dist / avgPalm;
      if (stemVertical && Math.min(idxNear, thumbNear) < 1.15) {
        return curvePred === 'O' ? 'P' : 'D';
      }
      // HURUF Q: tangan membentuk O + telunjuk miring/menunjuk masuk ke bawah lingkaran O sebagai ekor Q
      if (!stemVertical && curvePred === 'O') {
        const oCenter = {
          x: (curveHand[LANDMARK.THUMB_TIP].x + curveHand[LANDMARK.INDEX_TIP].x) / 2,
          y: (curveHand[LANDMARK.THUMB_TIP].y + curveHand[LANDMARK.INDEX_TIP].y) / 2,
          z: 0,
          visibility: 1,
        };
        if (dist2D(stemTip, oCenter) / maxPalm < 1.35) {
          return 'Q';
        }
      }
    }
  }

  // 0D. HURUF S (2 Tangan): Kedua tangan membentuk C saling berhadapan/berkaitan
  if (!aSingleIdx && !bSingleIdx) {
    const predA = classifyBisindoLetter(handA);
    const predB = classifyBisindoLetter(handB);
    if (predA === 'C' && predB === 'C') {
      const cDist = Math.min(
        dist2D(handA[LANDMARK.INDEX_TIP], handB[LANDMARK.INDEX_TIP]),
        dist2D(handA[LANDMARK.INDEX_TIP], handB[LANDMARK.THUMB_TIP]),
        dist2D(handA[LANDMARK.THUMB_TIP], handB[LANDMARK.INDEX_TIP])
      );
      if (cDist / maxPalm < 1.35) {
        return 'S';
      }
    }
  }

  const indexStraightA = isFingerStraight(
    handA,
    LANDMARK.INDEX_MCP,
    LANDMARK.INDEX_PIP,
    LANDMARK.INDEX_TIP,
    0.45
  );
  const indexStraightB = isFingerStraight(
    handB,
    LANDMARK.INDEX_MCP,
    LANDMARK.INDEX_PIP,
    LANDMARK.INDEX_TIP,
    0.45
  );
  if (!indexStraightA || !indexStraightB) return null;

  // Pastikan jari manis & kelingking tidak ikut berdiri (bukan telapak terbuka)
  const ringStraightA = isFingerStraight(handA, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP, 0.72);
  const pinkyStraightA = isFingerStraight(handA, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP, 0.72);
  const ringStraightB = isFingerStraight(handB, LANDMARK.RING_MCP, LANDMARK.RING_PIP, LANDMARK.RING_TIP, 0.72);
  const pinkyStraightB = isFingerStraight(handB, LANDMARK.PINKY_MCP, LANDMARK.PINKY_PIP, LANDMARK.PINKY_TIP, 0.72);
  if (ringStraightA || pinkyStraightA || ringStraightB || pinkyStraightB) return null;

  const aBase = handA[LANDMARK.INDEX_MCP];
  const aPip = handA[LANDMARK.INDEX_PIP];
  const aTip = handA[LANDMARK.INDEX_TIP];
  const bBase = handB[LANDMARK.INDEX_MCP];
  const bPip = handB[LANDMARK.INDEX_PIP];
  const bTip = handB[LANDMARK.INDEX_TIP];

  const vAx = aTip.x - aBase.x;
  const vAy = aTip.y - aBase.y;
  const vBx = bTip.x - bBase.x;
  const vBy = bTip.y - bBase.y;
  const lenA = Math.hypot(vAx, vAy);
  const lenB = Math.hypot(vBx, vBy);
  if (lenA < 1e-4 || lenB < 1e-4) return null;

  const absCos = Math.abs((vAx * vBx + vAy * vBy) / (lenA * lenB));
  const tipDist = dist2D(aTip, bTip) / avgPalm;
  const baseDist = dist2D(aBase, bBase) / avgPalm;

  // 1. HURUF T: Satu telunjuk vertikal, satu telunjuk horizontal menyentuh ujung/bagian atasnya
  const aIsVertical = Math.abs(vAy) > Math.abs(vAx) * 1.35 && vAy < 0;
  const bIsVertical = Math.abs(vBy) > Math.abs(vBx) * 1.35 && vBy < 0;
  const aIsHorizontal = Math.abs(vAx) > Math.abs(vAy) * 1.35;
  const bIsHorizontal = Math.abs(vBx) > Math.abs(vBy) * 1.35;

  if ((aIsVertical && bIsHorizontal) || (bIsVertical && aIsHorizontal)) {
    const vTip = aIsVertical ? aTip : bTip;
    const hBase = aIsVertical ? bBase : aBase;
    const hTip = aIsVertical ? bTip : aTip;
    const { dist: touchDist } = pointToSegment(vTip, hBase, hTip);
    if (touchDist / avgPalm < 0.65 && absCos < 0.45) {
      return 'T';
    }
  }

  // 1B. HURUF H (2 Tangan): Kedua telunjuk berdiri sejajar vertikal (| |) & kedua ibu jari bertemu di tengah (|-|)
  if (aIsVertical && bIsVertical && absCos > 0.78 && tipDist > 0.65 && baseDist > 0.65) {
    const thumbsDist = dist2D(handA[LANDMARK.THUMB_TIP], handB[LANDMARK.THUMB_TIP]) / avgPalm;
    if (thumbsDist < 0.75) {
      return 'H';
    }
  }

  // Urutkan tangan kiri vs kanan berdasarkan posisi pangkal telunjuk (INDEX_MCP.x)
  const leftIsA = aBase.x <= bBase.x;
  const leftTip = leftIsA ? aTip : bTip;
  const rightTip = leftIsA ? bTip : aTip;
  const leftPip = leftIsA ? aPip : bPip;
  const rightPip = leftIsA ? bPip : aPip;

  // 2. HURUF X (dicek SEBELUM A agar jari yang menyilang tidak salah terbaca sebagai A):
  //    a) Kedua segmen telunjuk berpotongan di bagian tengah (bukan hanya di ujung), ATAU
  //    b) Ujung telunjuk kiri sudah melewati ke kanan ujung telunjuk kanan (menyilang jelas)
  const inter = segmentIntersectionParams(aBase, aTip, bBase, bTip);
  const segmentsCrossInMiddle =
    !inter.parallel &&
    inter.t >= 0.05 &&
    inter.t <= 0.88 &&
    inter.u >= 0.05 &&
    inter.u <= 0.88 &&
    tipDist > 0.22 &&
    absCos < 0.88;

  const tipsCrossedOver =
    leftTip.x > rightTip.x + 0.06 * avgPalm &&
    dist2D(leftPip, rightPip) / avgPalm < 0.95 &&
    absCos < 0.88;

  if (segmentsCrossInMiddle || tipsCrossedOver) {
    return 'X';
  }

  // 3. HURUF A: Kedua ujung telunjuk bertemu di puncak segitiga (/\) TANPA saling menyilang
  const bothPointingUp = vAy < -lenA * 0.25 && vBy < -lenB * 0.25;
  const notCrossed = leftTip.x <= rightTip.x + 0.1 * avgPalm;
  if (bothPointingUp && notCrossed && tipDist < 0.58 && baseDist > tipDist + 0.3 && absCos < 0.92) {
    return 'A';
  }

  return null;
}

/**
 * Klasifikasi terpadu untuk 1 atau 2 tangan.
 * Prioritaskan gestur 2-tangan (A, T, X) jika 2 tangan terdeteksi,
 * lalu fallback ke gestur 1-tangan (C, I, L, O, U, V).
 */
export function classifyBisindoHands(hands: NormalizedLandmark[][]): BisindoLetter | null {
  if (!hands || hands.length === 0) return null;

  if (hands.length >= 2) {
    const twoHandPred = classifyBisindoTwoHands(hands[0], hands[1]);
    if (twoHandPred) return twoHandPred;
  }

  for (const hand of hands) {
    const singlePred = classifyBisindoLetter(hand);
    if (singlePred) return singlePred;
  }

  return null;
}

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];
