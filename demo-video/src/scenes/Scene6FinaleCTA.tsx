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
import { ArrowUpRight, Camera, Globe, Laptop, Sparkles } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import { KineticWords, MindfulBackdrop, TactileCard } from '../components/Primitives';

export const Scene6FinaleCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({
    frame: frame - 12,
    fps,
    config: { damping: 14, stiffness: 145 },
  });

  const ctaPop = spring({
    frame: frame - 75,
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  return (
    <AbsoluteFill>
      <MindfulBackdrop accent="emerald" />

      <AbsoluteFill
        style={{
          padding: '80px 96px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 34,
        }}
      >
        {/* Brand Badge */}
        <div
          style={{
            opacity: interpolate(cardSpring, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
            transform: `translateY(${interpolate(cardSpring, [0, 1], [36, 0])}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            padding: '18px 38px',
            borderRadius: 999,
            backgroundColor: COLORS.surface,
            border: `3px solid ${COLORS.sageGreen}`,
            borderBottomWidth: 7,
          }}
        >
          <Img
            src={staticFile('assets/brand/logo-icon.png')}
            style={{ width: 64, height: 64, objectFit: 'contain' }}
          />
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 48,
              letterSpacing: -1,
            }}
          >
            <span style={{ color: COLORS.onSurface }}>tutur </span>
            <span style={{ color: COLORS.emeraldBrand }}>tangan</span>
          </div>
        </div>

        {/* Final Kinetic Statement */}
        <div style={{ maxWidth: 1460 }}>
          <KineticWords
            align="center"
            fontSize={72}
            startFrame={20}
            stagger={7}
            words={[
              { text: 'Inklusif', highlight: 'sky' },
              { text: 'dalam' },
              { text: 'Bahasa,' },
              { text: 'Tenang', highlight: 'emerald' },
              { text: 'dalam' },
              { text: 'Pikiran.' },
            ]}
          />
        </div>

        {/* Responsive Desktop 16:9 + Mobile Portrait 3:4 Badges */}
        <div
          style={{
            display: 'flex',
            gap: 22,
            opacity: interpolate(frame, [55, 78], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {[
            { icon: Laptop, text: 'Desktop 16:9 & Mobile Portrait 3:4' },
            { icon: Camera, text: '100% Privasi Kamera Client-Side' },
            { icon: Sparkles, text: '26 Abjad BISINDO A–Z Lengkap' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.text}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 24px',
                  borderRadius: 18,
                  backgroundColor: COLORS.surface,
                  border: `2.5px solid ${COLORS.outlineVariant}`,
                  borderBottomWidth: 5,
                  fontFamily: FONTS.display,
                  fontWeight: 800,
                  fontSize: 20,
                  color: COLORS.onSurface,
                }}
              >
                <Icon size={22} color={COLORS.emeraldText} />
                <span>{item.text}</span>
              </div>
            );
          })}
        </div>

        {/* Big Tactile Live URL CTA Card */}
        <div
          style={{
            opacity: interpolate(ctaPop, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
            transform: `scale(${interpolate(ctaPop, [0, 1], [0.88, 1])})`,
            marginTop: 8,
          }}
        >
          <TactileCard
            bg={COLORS.emeraldBrand}
            borderColor={COLORS.emeraldDepth}
            depthColor={COLORS.emeraldDepth}
            radius={28}
            padding="22px 48px"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 18,
              boxShadow: '0 22px 50px rgba(88, 204, 2, 0.28)',
            }}
          >
            <Globe size={34} color={COLORS.onSurface} strokeWidth={2.5} />
            <span
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 38,
                color: COLORS.onSurface,
                letterSpacing: -0.4,
              }}
            >
              isyaratku-theta.vercel.app
            </span>
            <ArrowUpRight size={34} color={COLORS.onSurface} strokeWidth={2.8} />
          </TactileCard>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
