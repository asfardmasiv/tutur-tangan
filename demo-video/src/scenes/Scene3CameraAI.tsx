import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Camera, CheckCircle2, Hand, Sparkles } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import { KineticWords, MindfulBackdrop, TactileCard } from '../components/Primitives';

// 21-point MediaPipe Hand Skeleton for letter "L" (normalized 0..1 inside 640x360 box)
const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

// Stylized relaxed pose -> Crisp BISINDO "L" pose (21 points)
const L_START: [number, number][] = [
  [0.48, 0.80],
  [0.54, 0.75], [0.60, 0.70], [0.65, 0.66], [0.70, 0.63],
  [0.46, 0.56], [0.46, 0.44], [0.47, 0.34], [0.48, 0.25],
  [0.42, 0.57], [0.42, 0.49], [0.43, 0.54], [0.44, 0.61],
  [0.38, 0.59], [0.38, 0.53], [0.39, 0.59], [0.40, 0.65],
  [0.34, 0.63], [0.34, 0.58], [0.35, 0.63], [0.36, 0.68],
];

const L_TARGET: [number, number][] = [
  [0.45, 0.80],
  [0.52, 0.76], [0.60, 0.74], [0.68, 0.74], [0.76, 0.74], // Thumb 90 deg right
  [0.45, 0.55], [0.45, 0.41], [0.45, 0.28], [0.45, 0.16], // Index straight up
  [0.40, 0.57], [0.39, 0.62], [0.41, 0.68], [0.43, 0.71], // Middle curled
  [0.36, 0.59], [0.35, 0.65], [0.37, 0.70], [0.39, 0.73], // Ring curled
  [0.32, 0.63], [0.32, 0.68], [0.34, 0.73], [0.36, 0.75], // Pinky curled
];

// Z dynamic trajectory path points (normalized 0..1)
const Z_TRAIL_PTS: [number, number][] = [
  [0.32, 0.26],
  [0.44, 0.26],
  [0.56, 0.26],
  [0.68, 0.26],
  [0.59, 0.41],
  [0.50, 0.55],
  [0.41, 0.68],
  [0.33, 0.76],
  [0.46, 0.76],
  [0.59, 0.76],
  [0.71, 0.76],
];

export const Scene3CameraAI: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Sub-scene A (0..420): Static 21-point MediaPipe HandLandmarker locking Letter L -> 100% +10 XP
  // Sub-scene B (420..840): Dynamic Motion Tracking Z with glowing air trail -> 100% +10 XP
  const isPartB = frame >= 420;
  const subFrame = isPartB ? frame - 420 : frame;

  const targetLetter = isPartB ? 'Z' : 'L';
  const holdPct = Math.round(
    interpolate(subFrame, [75, 255], [0, 100], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const isConfirmed = holdPct >= 100;
  const isMatching = subFrame >= 70;

  const morph = interpolate(subFrame, [20, 75], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const confirmPop = spring({
    frame: subFrame - 255,
    fps,
    config: { damping: 13, stiffness: 170 },
  });

  // Interpolated Z trail finger position for Part B
  const zProgress = interpolate(subFrame, [35, 195], [0, Z_TRAIL_PTS.length - 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const activeTrailCount = Math.max(1, Math.floor(zProgress) + 1);

  const sceneExit = interpolate(frame, [815, 840], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: sceneExit }}>
      <MindfulBackdrop
        accent="sky"
        stepIndex={2}
        stepLabel="AI Kamera Realtime · MediaPipe 21 Titik"
      />

      <AbsoluteFill
        style={{
          padding: '115px 72px 56px',
          display: 'grid',
          gridTemplateColumns: '650px 1fr',
          gap: 52,
          alignItems: 'center',
        }}
      >
        {/* LEFT: KINETIC HEADLINE + TECH HIGHLIGHTS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          {!isPartB ? (
            <KineticWords
              fontSize={62}
              startFrame={6}
              stagger={7}
              words={[
                { text: 'Deteksi' },
                { text: '21 Titik Jari', highlight: 'sky' },
                { text: 'Secara' },
                { text: 'Realtime.' },
              ]}
            />
          ) : (
            <KineticWords
              fontSize={62}
              startFrame={426}
              stagger={7}
              words={[
                { text: 'Termasuk' },
                { text: 'Gerak Dinamis', highlight: 'amber' },
                { text: 'Huruf' },
                { text: 'J & Z!', highlight: 'emerald' },
              ]}
            />
          )}

          <p
            style={{
              fontFamily: FONTS.body,
              fontSize: 25,
              lineHeight: 1.5,
              fontWeight: 500,
              color: COLORS.onSurfaceVariant,
              margin: 0,
            }}
          >
            {!isPartB
              ? 'Berjalan 100% lokal di browser tanpa mengirim video ke server. Mendukung huruf 1 tangan maupun 2 tangan khas BISINDO.'
              : 'Pelacak lintasan ujung jari menggambar jejak bercahaya di udara untuk mengenali ayunan huruf J dan zig-zag huruf Z.'}
          </p>

          {/* Reference Sign Card */}
          <TactileCard
            bg={COLORS.surface}
            borderColor={isConfirmed ? COLORS.emeraldBrand : COLORS.skyBrand}
            depthColor={isConfirmed ? COLORS.emeraldDepth : COLORS.skyDepth}
            radius={24}
            padding={22}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 22,
            }}
          >
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: 18,
                backgroundColor: COLORS.sageTint,
                border: `2px solid ${COLORS.sageGreen}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 10,
                flexShrink: 0,
              }}
            >
              <Img
                src={staticFile(`assets/signs/${targetLetter}.svg`)}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 26,
                    color: COLORS.onSurface,
                  }}
                >
                  Panduan Huruf {targetLetter}
                </span>
                {isPartB && (
                  <span
                    style={{
                      padding: '4px 12px',
                      borderRadius: 999,
                      backgroundColor: COLORS.amberContainer,
                      border: `2px solid ${COLORS.amberDepth}`,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 14,
                      color: COLORS.amberText,
                    }}
                  >
                    Gerak Dinamis
                  </span>
                )}
              </div>
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 18,
                  fontWeight: 500,
                  color: COLORS.onSurfaceVariant,
                }}
              >
                {!isPartB
                  ? 'Telunjuk lurus ke atas & ibu jari ke samping membentuk sudut 90°.'
                  : 'Luruskan telunjuk lalu gambar pola zig-zag Z mengikuti garis biru.'}
              </span>
            </div>
          </TactileCard>
        </div>

        {/* RIGHT: AUTHENTIC CAMERA PRACTICE UI */}
        <TactileCard
          bg={COLORS.surface}
          borderColor={isConfirmed ? COLORS.emeraldBrand : COLORS.outlineVariant}
          depthColor={isConfirmed ? COLORS.emeraldDepth : '#CCCCCC'}
          radius={32}
          padding={30}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            boxShadow: '0 26px 64px rgba(0, 0, 0, 0.08)',
          }}
        >
          {/* Target Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 18,
                  backgroundColor: COLORS.skyContainer,
                  border: `2.5px solid ${COLORS.skyBrand}`,
                  borderBottomWidth: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONTS.display,
                  fontWeight: 900,
                  fontSize: 40,
                  color: COLORS.skyText,
                }}
              >
                {targetLetter}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 14,
                    textTransform: 'uppercase',
                    letterSpacing: 1.2,
                    color: COLORS.emeraldText,
                  }}
                >
                  Praktik Kamera Realtime
                </span>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 28,
                    color: COLORS.onSurface,
                  }}
                >
                  Peragakan huruf: [{targetLetter}]
                </span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 20px',
                borderRadius: 14,
                backgroundColor: COLORS.skyContainer,
                border: `2px solid ${COLORS.skyBrand}`,
                borderBottomWidth: 5,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 17,
                color: COLORS.skyText,
              }}
            >
              Lihat Contoh
            </div>
          </div>

          {/* 16:9 Simulated Webcam Viewport with 21-Point Skeleton / Motion Trail */}
          <div
            style={{
              width: '100%',
              height: 450,
              borderRadius: 24,
              border: `4px solid ${isMatching ? COLORS.emeraldBrand : COLORS.outlineVariant}`,
              boxShadow: isMatching ? `0 0 0 6px ${COLORS.sageTint}` : undefined,
              background:
                'radial-gradient(circle at 50% 42%, #233329 0%, #151E19 65%, #0E1411 100%)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Subtle camera grid lines */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
                backgroundSize: '64px 64px',
              }}
            />

            {/* SVG MediaPipe Skeleton / Dynamic Trail */}
            <svg
              viewBox="0 0 960 450"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            >
              {!isPartB ? (
                <>
                  {/* 21-Point Hand Connections */}
                  {HAND_CONNECTIONS.map(([a, b], idx) => {
                    const x1 = interpolate(morph, [0, 1], [L_START[a][0], L_TARGET[a][0]]) * 960;
                    const y1 = interpolate(morph, [0, 1], [L_START[a][1], L_TARGET[a][1]]) * 450;
                    const x2 = interpolate(morph, [0, 1], [L_START[b][0], L_TARGET[b][0]]) * 960;
                    const y2 = interpolate(morph, [0, 1], [L_START[b][1], L_TARGET[b][1]]) * 450;
                    return (
                      <line
                        key={idx}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={isMatching ? COLORS.emeraldBrand : COLORS.skyBrand}
                        strokeWidth={7}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* 21 Landmark Joints */}
                  {L_TARGET.map((_, i) => {
                    const x = interpolate(morph, [0, 1], [L_START[i][0], L_TARGET[i][0]]) * 960;
                    const y = interpolate(morph, [0, 1], [L_START[i][1], L_TARGET[i][1]]) * 450;
                    const isTip = i === 0 || i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
                    return (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={isTip ? 10 : 7}
                        fill={isTip ? COLORS.emeraldBrand : '#FFFFFF'}
                        stroke={isTip ? '#FFFFFF' : COLORS.skyBrand}
                        strokeWidth={3.5}
                      />
                    );
                  })}
                </>
              ) : (
                <>
                  {/* Ghost guide Z */}
                  <polyline
                    points={Z_TRAIL_PTS.map(([px, py]) => `${px * 960},${py * 450}`).join(' ')}
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth={10}
                    strokeDasharray="16 14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Glowing Active Z Motion Trail */}
                  <polyline
                    points={Z_TRAIL_PTS.slice(0, activeTrailCount)
                      .map(([px, py]) => `${px * 960},${py * 450}`)
                      .join(' ')}
                    fill="none"
                    stroke={isConfirmed ? COLORS.emeraldBrand : COLORS.skyBrand}
                    strokeWidth={14}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Moving Index Fingertip Indicator */}
                  {(() => {
                    const idxFloor = Math.min(Z_TRAIL_PTS.length - 1, Math.floor(zProgress));
                    const idxCeil = Math.min(Z_TRAIL_PTS.length - 1, idxFloor + 1);
                    const frac = zProgress - idxFloor;
                    const cx =
                      (Z_TRAIL_PTS[idxFloor][0] * (1 - frac) + Z_TRAIL_PTS[idxCeil][0] * frac) *
                      960;
                    const cy =
                      (Z_TRAIL_PTS[idxFloor][1] * (1 - frac) + Z_TRAIL_PTS[idxCeil][1] * frac) *
                      450;
                    return (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={24}
                          fill="rgba(88, 204, 2, 0.25)"
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={12}
                          fill={COLORS.emeraldBrand}
                          stroke="#FFFFFF"
                          strokeWidth={4}
                        />
                      </g>
                    );
                  })()}
                </>
              )}
            </svg>

            {/* Top-left Kamera Aktif Pill */}
            <div
              style={{
                position: 'absolute',
                top: 20,
                left: 20,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
                padding: '8px 18px',
                borderRadius: 999,
                backgroundColor: COLORS.surface,
                border: `2px solid ${COLORS.emeraldBrand}`,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 16,
                color: COLORS.sageText,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: COLORS.emeraldBrand,
                }}
              />
              <Camera size={17} />
              <span>Kamera Aktif</span>
            </div>

            {/* Bottom-right Live Prediction Badge */}
            <div
              style={{
                position: 'absolute',
                bottom: 20,
                right: 20,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
                padding: '10px 20px',
                borderRadius: 999,
                backgroundColor: isMatching ? COLORS.sageTint : COLORS.skyContainer,
                border: `2px solid ${isMatching ? COLORS.sageGreen : COLORS.skyBrand}`,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 17,
                color: isMatching ? COLORS.sageText : COLORS.skyText,
              }}
            >
              <Hand size={19} />
              <span>
                {isConfirmed
                  ? `Huruf ${targetLetter} Cocok!`
                  : isMatching
                    ? `Terdeteksi: Huruf ${targetLetter}`
                    : `Bentuk huruf ${targetLetter}`}
              </span>
            </div>
          </div>

          {/* Hold-to-Confirm Progress Bar (1.5s) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 20,
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                  color: isMatching ? COLORS.emeraldText : COLORS.onSurfaceVariant,
                }}
              >
                <CheckCircle2 size={22} />
                <span>
                  {isConfirmed
                    ? 'Benar! +10 XP — Pose berhasil dikonfirmasi'
                    : 'Bagus! Tahan pose selama 1.5 detik...'}
                </span>
              </span>
              <span style={{ color: COLORS.emeraldText }}>{holdPct}%</span>
            </div>

            <div
              style={{
                width: '100%',
                height: 18,
                borderRadius: 999,
                backgroundColor: COLORS.surfaceContainer,
                border: `2px solid ${COLORS.outlineVariant}`,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${holdPct}%`,
                  borderRadius: 999,
                  backgroundColor: COLORS.emeraldBrand,
                }}
              />
            </div>
          </div>

          {/* Confirmed Reward Banner */}
          {isConfirmed && (
            <div
              style={{
                transform: `scale(${interpolate(confirmPop, [0, 1], [0.9, 1])})`,
                opacity: interpolate(confirmPop, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
                padding: '14px 20px',
                borderRadius: 18,
                backgroundColor: COLORS.sageTint,
                border: `2.5px solid ${COLORS.emeraldBrand}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Sparkles size={26} color={COLORS.emeraldText} />
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 22,
                    color: COLORS.sageText,
                  }}
                >
                  Benar! +10 XP · Gestur Huruf {targetLetter} Sangat Akurat
                </span>
              </div>
              <span
                style={{
                  padding: '8px 22px',
                  borderRadius: 12,
                  backgroundColor: COLORS.emeraldBrand,
                  border: `2px solid ${COLORS.emeraldDepth}`,
                  borderBottomWidth: 4,
                  fontFamily: FONTS.display,
                  fontWeight: 900,
                  fontSize: 18,
                  color: COLORS.onSurface,
                }}
              >
                Lanjut →
              </span>
            </div>
          )}
        </TactileCard>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
