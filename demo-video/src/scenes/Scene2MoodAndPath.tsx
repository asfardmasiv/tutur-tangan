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
import { Check, Flame, Heart, Leaf, Lock, Sparkles, Star } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import {
  AnimatedCursor,
  KineticWords,
  MindfulBackdrop,
  TactileCard,
} from '../components/Primitives';

export const Scene2MoodAndPath: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Cursor moves to "Lelah" mood button around frame 140..175 and clicks at 175
  const clickFrame = 175;
  const isModeSantai = frame >= clickFrame + 6;
  const isPressing = frame >= clickFrame - 4 && frame <= clickFrame + 6;

  const cursorX = interpolate(frame, [95, 170, 260], [1680, 1595, 1720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [95, 170, 260], [620, 395, 530], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorOpacity = interpolate(frame, [90, 110, 250, 280], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const uiEnter = spring({
    frame: frame - 18,
    fps,
    config: { damping: 15, stiffness: 140 },
  });

  const calmBadgePop = spring({
    frame: frame - (clickFrame + 6),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const sceneExit = interpolate(frame, [575, 600], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: sceneExit }}>
      <MindfulBackdrop
        accent="emerald"
        stepIndex={1}
        stepLabel="Mindful Check-in & Kurikulum A–Z"
      />

      <AbsoluteFill
        style={{
          padding: '115px 72px 56px',
          display: 'grid',
          gridTemplateColumns: '690px 1fr',
          gap: 52,
          alignItems: 'center',
        }}
      >
        {/* LEFT: KINETIC TYPOGRAPHY EXPLANATION */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <KineticWords
            fontSize={64}
            startFrame={8}
            stagger={7}
            words={[
              { text: 'Ritme' },
              { text: 'Belajar' },
              { text: 'yang' },
              { text: 'Mengerti', highlight: 'emerald' },
              { text: 'Kondisimu.' },
            ]}
          />

          <p
            style={{
              fontFamily: FONTS.body,
              fontSize: 26,
              lineHeight: 1.5,
              fontWeight: 500,
              color: COLORS.onSurfaceVariant,
              margin: 0,
              opacity: interpolate(frame, [50, 72], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            Saat lelah, <strong>Mode Santai</strong> otomatis memangkas target harian menjadi{' '}
            <strong>1 sesi singkat</strong> tanpa tekanan atau penalti nyawa.
          </p>

          {/* Curriculum Summary Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
            {[
              {
                badge: 'Unit 1',
                title: 'Abjad 1 Tangan Dasar (C, I, L, O, U, V)',
                bg: COLORS.sageTint,
                border: COLORS.sageGreen,
              },
              {
                badge: 'Unit 2–6',
                title: 'Kombinasi 1 & 2 Tangan Khas BISINDO (18 Huruf)',
                bg: COLORS.skyContainer,
                border: COLORS.skyBrand,
              },
              {
                badge: 'Unit 7',
                title: 'Pelacakan Gerak Dinamis J & Z (Tamat 26 Huruf!)',
                bg: COLORS.amberContainer,
                border: COLORS.amberDepth,
              },
            ].map((u, idx) => {
              const p = spring({
                frame: frame - (245 + idx * 14),
                fps,
                config: { damping: 14, stiffness: 160 },
              });
              return (
                <div
                  key={u.badge}
                  style={{
                    opacity: interpolate(p, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
                    transform: `translateX(${interpolate(p, [0, 1], [-36, 0])}px)`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '16px 22px',
                    borderRadius: 20,
                    backgroundColor: COLORS.surface,
                    border: `2.5px solid ${u.border}`,
                    borderBottomWidth: 6,
                  }}
                >
                  <span
                    style={{
                      padding: '6px 14px',
                      borderRadius: 999,
                      backgroundColor: u.bg,
                      border: `2px solid ${u.border}`,
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 17,
                      color: COLORS.onSurface,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {u.badge}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 21,
                      color: COLORS.onSurface,
                    }}
                  >
                    {u.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: AUTHENTIC DASHBOARD UI WINDOW */}
        <div
          style={{
            opacity: interpolate(uiEnter, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
            transform: `translateY(${interpolate(uiEnter, [0, 1], [44, 0])}px)`,
          }}
        >
          <TactileCard
            bg={COLORS.surface}
            borderColor={COLORS.outlineVariant}
            depthColor="#CCCCCC"
            radius={32}
            padding={32}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
              boxShadow: '0 26px 64px rgba(0, 0, 0, 0.07)',
            }}
          >
            {/* App Top Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 18,
                borderBottom: `2.5px solid ${COLORS.outlineVariant}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Img
                  src={staticFile('assets/brand/logo-icon.png')}
                  style={{ width: 44, height: 44, objectFit: 'contain' }}
                />
                <div style={{ fontFamily: FONTS.display, fontWeight: 900, fontSize: 26 }}>
                  <span>tutur </span>
                  <span style={{ color: COLORS.emeraldBrand }}>tangan</span>
                </div>
                {isModeSantai && (
                  <span
                    style={{
                      transform: `scale(${calmBadgePop})`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 16px',
                      borderRadius: 999,
                      backgroundColor: COLORS.sageTint,
                      border: `2px solid ${COLORS.sageGreen}`,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 16,
                      color: COLORS.sageText,
                    }}
                  >
                    <Leaf size={17} />
                    <span>Mode Santai Aktif</span>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '7px 16px',
                    borderRadius: 999,
                    backgroundColor: COLORS.amberContainer,
                    border: `2px solid ${COLORS.amberDepth}`,
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 19,
                    color: COLORS.amberText,
                  }}
                >
                  <Flame size={19} fill={COLORS.amberBrand} />
                  <span>7</span>
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '7px 16px',
                    borderRadius: 999,
                    backgroundColor: COLORS.amberContainer,
                    border: `2px solid ${COLORS.amberDepth}`,
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 19,
                    color: COLORS.amberText,
                  }}
                >
                  <Star size={19} fill={COLORS.amberBrand} />
                  <span>360 XP</span>
                </div>
              </div>
            </div>

            {/* Mood Check-in Card */}
            <TactileCard
              bg={isModeSantai ? COLORS.sageTint : COLORS.surfaceContainer}
              borderColor={isModeSantai ? COLORS.sageGreen : COLORS.outlineVariant}
              depthColor={isModeSantai ? COLORS.sageGreen : COLORS.outlineVariant}
              radius={24}
              padding={24}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span
                    style={{
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 23,
                      color: COLORS.onSurface,
                    }}
                  >
                    Bagaimana kondisimu hari ini?
                  </span>
                  <span style={{ fontSize: 16, color: COLORS.onSurfaceVariant, fontWeight: 500 }}>
                    Pilih mood agar intensitas sesi menyesuaikan energimu.
                  </span>
                </div>
                <Heart size={26} color={COLORS.sageGreen} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                {[
                  { id: 'semangat', emoji: '😊', label: 'Semangat' },
                  { id: 'biasa', emoji: '😌', label: 'Biasa Saja' },
                  { id: 'lelah', emoji: '😴', label: 'Lelah' },
                ].map((m) => {
                  const active = isModeSantai ? m.id === 'lelah' : m.id === 'semangat' && frame < 155;
                  const pressedNow = m.id === 'lelah' && isPressing;
                  return (
                    <div
                      key={m.id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 16,
                        backgroundColor: active ? COLORS.emeraldBrand : COLORS.surface,
                        border: `2.5px solid ${active ? COLORS.emeraldDepth : COLORS.outlineVariant}`,
                        borderBottomWidth: pressedNow ? 2.5 : 6,
                        transform: `translateY(${pressedNow ? 3.5 : 0}px)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        fontFamily: FONTS.display,
                        fontWeight: 800,
                        fontSize: 19,
                        color: COLORS.onSurface,
                      }}
                    >
                      <span style={{ fontSize: 23 }}>{m.emoji}</span>
                      <span>{m.label}</span>
                    </div>
                  );
                })}
              </div>

              {isModeSantai && (
                <div
                  style={{
                    opacity: interpolate(calmBadgePop, [0, 1], [0, 1]),
                    padding: '14px 18px',
                    borderRadius: 16,
                    backgroundColor: COLORS.surface,
                    border: `2px solid ${COLORS.sageGreen}`,
                    fontSize: 17,
                    fontWeight: 600,
                    color: COLORS.sageText,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Sparkles size={20} color={COLORS.emeraldBrand} />
                  <span>
                    &ldquo;Tidak apa-apa belajar pelan hari ini, kesehatanmu tetap nomor satu.&rdquo; (Target: 1 Sesi)
                  </span>
                </div>
              )}
            </TactileCard>

            {/* Duolingo-style Learning Path Nodes Preview */}
            <div
              style={{
                padding: '22px 26px',
                borderRadius: 24,
                backgroundColor: COLORS.surfaceContainer,
                border: `2.5px solid ${COLORS.outlineVariant}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
              }}
            >
              {[
                { label: 'Huruf C & O', letters: 'C · O', status: 'done' },
                { label: 'Huruf I & L', letters: 'I · L', status: 'done' },
                { label: '2 Tangan A & T', letters: 'A · T', status: 'active' },
                { label: 'Huruf M & N', letters: 'M · N', status: 'locked' },
                { label: 'Gerak J & Z', letters: 'J · Z', status: 'locked' },
              ].map((node, i) => {
                const isDone = node.status === 'done';
                const isActive = node.status === 'active';
                return (
                  <div
                    key={node.label}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        width: 74,
                        height: 74,
                        borderRadius: '50%',
                        backgroundColor: isDone
                          ? COLORS.emeraldBrand
                          : isActive
                            ? COLORS.skyContainer
                            : COLORS.surface,
                        border: `3px solid ${
                          isDone
                            ? COLORS.emeraldDepth
                            : isActive
                              ? COLORS.skyBrand
                              : COLORS.outlineVariant
                        }`,
                        borderBottomWidth: 7,
                        boxShadow: isActive ? '0 0 0 8px rgba(28, 176, 246, 0.18)' : undefined,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: FONTS.display,
                        fontWeight: 900,
                        fontSize: 20,
                        color: isDone
                          ? COLORS.onSurface
                          : isActive
                            ? COLORS.skyText
                            : COLORS.onSurfaceVariant,
                      }}
                    >
                      {isDone ? (
                        <Check size={32} strokeWidth={3.2} />
                      ) : isActive ? (
                        <span>{node.letters}</span>
                      ) : (
                        <Lock size={26} color="#909191" />
                      )}
                    </div>
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontWeight: 800,
                        fontSize: 15,
                        color: isActive ? COLORS.skyText : COLORS.onSurface,
                        textAlign: 'center',
                      }}
                    >
                      {node.label}
                    </span>
                    {i === 2 && (
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          backgroundColor: COLORS.skyBrand,
                          color: '#FFFFFF',
                          fontFamily: FONTS.display,
                          fontWeight: 800,
                          fontSize: 12,
                        }}
                      >
                        AKTIF
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </TactileCard>
        </div>

        {/* Animated Cursor */}
        <AnimatedCursor
          x={cursorX}
          y={cursorY}
          pressed={isPressing}
          opacity={cursorOpacity}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
