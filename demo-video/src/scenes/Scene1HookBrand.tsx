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
import { Camera, Leaf, Sparkles, Volume2 } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import { KineticWords, MindfulBackdrop, TactileCard } from '../components/Primitives';

const HALO_LETTERS = ['H', 'A', 'L', 'O'] as const;

export const Scene1HookBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1 (0..185): Big kinetic hook
  // Phase 2 (170..480): Brand hero card + H-A-L-O BISINDO SVG cards
  const phase1Opacity = interpolate(frame, [160, 185], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const phase1Scale = interpolate(frame, [160, 185], [1, 0.92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const brandSpring = spring({
    frame: frame - 178,
    fps,
    config: { damping: 14, stiffness: 140, mass: 0.9 },
  });
  const brandOpacity = interpolate(frame, [178, 196], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sceneExit = interpolate(frame, [455, 480], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: sceneExit }}>
      <MindfulBackdrop accent="emerald" />

      {/* BEAT 1: KINETIC TYPOGRAPHY HOOK */}
      {frame < 195 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 140px',
            opacity: phase1Opacity,
            transform: `scale(${phase1Scale})`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 28,
              maxWidth: 1520,
            }}
          >
            <KineticWords
              align="center"
              fontSize={82}
              startFrame={6}
              stagger={7}
              words={[
                { text: 'Belajar' },
                { text: 'Bahasa' },
                { text: 'Isyarat' },
                { text: 'BISINDO', highlight: 'sky' },
              ]}
            />
            <KineticWords
              align="center"
              fontSize={82}
              startFrame={48}
              stagger={9}
              words={[
                { text: 'Tanpa' },
                { text: 'Tekanan.' },
                { text: 'Tanpa Burnout. 🌿', highlight: 'emerald' },
              ]}
            />

            <p
              style={{
                marginTop: 14,
                fontFamily: FONTS.body,
                fontSize: 30,
                fontWeight: 600,
                color: COLORS.onSurfaceVariant,
                opacity: interpolate(frame, [88, 108], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `translateY(${interpolate(frame, [88, 108], [18, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })}px)`,
              }}
            >
              Gamifikasi inklusif yang menjaga kesehatan mata, tangan, dan mental berdigitalmu.
            </p>
          </div>
        </AbsoluteFill>
      )}

      {/* BEAT 2: TUTUR TANGAN BRAND REVEAL + H-A-L-O SIGN CARDS */}
      {frame >= 175 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 100px',
            opacity: brandOpacity,
            transform: `translateY(${interpolate(brandSpring, [0, 1], [48, 0])}px) scale(${interpolate(
              brandSpring,
              [0, 1],
              [0.92, 1]
            )})`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 36,
              width: '100%',
              maxWidth: 1480,
            }}
          >
            {/* Brand Logo + Wordmark Card */}
            <TactileCard
              bg={COLORS.surface}
              borderColor={COLORS.sageGreen}
              depthColor={COLORS.emeraldDepth}
              radius={36}
              padding="34px 56px"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 32,
                boxShadow: '0 24px 60px rgba(0, 83, 19, 0.08)',
              }}
            >
              <Img
                src={staticFile('assets/brand/logo-icon.png')}
                style={{ width: 118, height: 118, objectFit: 'contain' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 84,
                    lineHeight: 1,
                    letterSpacing: -1.5,
                  }}
                >
                  <span style={{ color: COLORS.onSurface }}>tutur </span>
                  <span style={{ color: COLORS.emeraldBrand }}>tangan</span>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 22,
                    letterSpacing: 3.5,
                    textTransform: 'uppercase',
                    color: COLORS.sageText,
                  }}
                >
                  Mindful BISINDO Learning Platform
                </span>
              </div>
            </TactileCard>

            {/* H - A - L - O Animated BISINDO Sign Cards */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              {HALO_LETTERS.map((letter, idx) => {
                const cardPop = spring({
                  frame: frame - (222 + idx * 10),
                  fps,
                  config: { damping: 13, stiffness: 165 },
                });
                const floatY = Math.sin((frame + idx * 24) / 22) * 5;
                return (
                  <div
                    key={letter}
                    style={{
                      opacity: interpolate(cardPop, [0, 0.4], [0, 1], {
                        extrapolateRight: 'clamp',
                      }),
                      transform: `translateY(${interpolate(cardPop, [0, 1], [40, 0]) + floatY}px) scale(${interpolate(
                        cardPop,
                        [0, 1],
                        [0.82, 1]
                      )})`,
                    }}
                  >
                    <TactileCard
                      bg={COLORS.sageTint}
                      borderColor={COLORS.sageGreen}
                      depthColor={COLORS.emeraldDepth}
                      radius={26}
                      padding="20px 26px"
                      style={{
                        width: 205,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          width: 120,
                          height: 120,
                          borderRadius: 20,
                          backgroundColor: COLORS.surface,
                          border: `2px solid ${COLORS.outlineVariant}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 10,
                        }}
                      >
                        <Img
                          src={staticFile(`assets/signs/${letter}.svg`)}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      </div>
                      <span
                        style={{
                          fontFamily: FONTS.display,
                          fontWeight: 900,
                          fontSize: 36,
                          color: COLORS.emeraldText,
                        }}
                      >
                        {letter}
                      </span>
                    </TactileCard>
                  </div>
                );
              })}
            </div>

            {/* 4 Value Feature Pills */}
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center' }}>
              {[
                { icon: Sparkles, label: '26 Huruf A–Z Lengkap', bg: COLORS.amberContainer, border: COLORS.amberDepth, color: COLORS.amberText },
                { icon: Camera, label: 'AI Kamera Realtime 100% Lokal', bg: COLORS.skyContainer, border: COLORS.skyBrand, color: COLORS.skyText },
                { icon: Volume2, label: 'Live Translate Isyarat → Suara', bg: COLORS.sageTint, border: COLORS.emeraldBrand, color: COLORS.emeraldText },
                { icon: Leaf, label: 'Anti-Burnout & Kesehatan Digital', bg: COLORS.surface, border: COLORS.sageGreen, color: COLORS.sageText },
              ].map((pill, idx) => {
                const Icon = pill.icon;
                const p = spring({
                  frame: frame - (280 + idx * 8),
                  fps,
                  config: { damping: 15, stiffness: 170 },
                });
                return (
                  <div
                    key={pill.label}
                    style={{
                      opacity: interpolate(p, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
                      transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px)`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '12px 24px',
                      borderRadius: 999,
                      backgroundColor: pill.bg,
                      border: `2.5px solid ${pill.border}`,
                      borderBottomWidth: 5,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 21,
                      color: pill.color,
                    }}
                  >
                    <Icon size={22} strokeWidth={2.5} />
                    <span>{pill.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
