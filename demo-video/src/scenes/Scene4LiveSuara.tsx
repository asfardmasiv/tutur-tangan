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
import { Delete, Sparkles, Space, Trash2, Volume2 } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import {
  AnimatedCursor,
  KineticWords,
  MindfulBackdrop,
  TactileCard,
} from '../components/Primitives';

export const Scene4LiveSuara: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timeline inside Scene 4 (0..720 = 12s):
  // 0..240: Camera spells H -> A -> L -> O via Hold-to-Type
  // 255..310: Cursor clicks smart chip "+ SAYA SEHAT" -> "HALO SAYA SEHAT "
  // 340..390: Cursor clicks "Ucapkan Kalimat" -> Speaking waveform animates (390..660)!
  let typedText = '';
  let activeSign: 'H' | 'A' | 'L' | 'O' = 'H';
  let holdPct = 0;

  if (frame < 65) {
    activeSign = 'H';
    holdPct = Math.round(interpolate(frame, [15, 60], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  } else if (frame < 120) {
    typedText = 'H';
    activeSign = 'A';
    holdPct = Math.round(interpolate(frame, [75, 115], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  } else if (frame < 175) {
    typedText = 'HA';
    activeSign = 'L';
    holdPct = Math.round(interpolate(frame, [130, 170], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  } else if (frame < 230) {
    typedText = 'HAL';
    activeSign = 'O';
    holdPct = Math.round(interpolate(frame, [185, 225], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  } else if (frame < 305) {
    typedText = 'HALO ';
    activeSign = 'O';
  } else {
    typedText = 'HALO SAYA SEHAT';
    activeSign = 'O';
  }

  const chipPress = frame >= 298 && frame <= 308;
  const speakPress = frame >= 384 && frame <= 395;
  const isSpeaking = frame >= 392 && frame <= 650;

  const cursorX = interpolate(
    frame,
    [245, 300, 340, 386, 460],
    [1540, 1185, 1185, 1040, 1650],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const cursorY = interpolate(
    frame,
    [245, 300, 340, 386, 460],
    [540, 420, 420, 515, 680],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const cursorOpacity = interpolate(frame, [240, 258, 435, 460], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const speechPop = spring({
    frame: frame - 392,
    fps,
    config: { damping: 13, stiffness: 165 },
  });

  const sceneExit = interpolate(frame, [695, 720], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: sceneExit }}>
      <MindfulBackdrop
        accent="emerald"
        stepIndex={3}
        stepLabel="Live Suara · Terjemahan Isyarat ke Suara Bahasa Indonesia"
      />

      <AbsoluteFill
        style={{
          padding: '115px 72px 56px',
          display: 'grid',
          gridTemplateColumns: '660px 1fr',
          gap: 52,
          alignItems: 'center',
        }}
      >
        {/* LEFT: KINETIC HEADLINE + CURRENT GESTURE PREVIEW */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <KineticWords
            fontSize={64}
            startFrame={8}
            stagger={7}
            words={[
              { text: 'Dari' },
              { text: 'Gerak Tangan', highlight: 'sage' },
              { text: 'Menjadi' },
              { text: 'Suara Nyata. 🔊', highlight: 'emerald' },
            ]}
          />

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
            Jembatan komunikasi inklusif: rangkai ejaan tangan A–Z dengan ritme anti-gagap, lengkapi lewat saran kata cepat, dan suarakan langsung dalam Bahasa Indonesia.
          </p>

          {/* Live Spelling Strip H - A - L - O */}
          <div style={{ display: 'flex', gap: 14 }}>
            {(['H', 'A', 'L', 'O'] as const).map((ch, idx) => {
              const unlocked = frame >= 60 + idx * 55;
              const isCurrent = activeSign === ch && frame < 230;
              return (
                <TactileCard
                  key={ch}
                  bg={unlocked ? COLORS.sageTint : isCurrent ? COLORS.skyContainer : COLORS.surface}
                  borderColor={
                    unlocked
                      ? COLORS.emeraldBrand
                      : isCurrent
                        ? COLORS.skyBrand
                        : COLORS.outlineVariant
                  }
                  depthColor={
                    unlocked
                      ? COLORS.emeraldDepth
                      : isCurrent
                        ? COLORS.skyDepth
                        : COLORS.outlineVariant
                  }
                  radius={22}
                  padding={14}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    transform: isCurrent ? 'scale(1.05)' : 'scale(1)',
                  }}
                >
                  <Img
                    src={staticFile(`assets/signs/${ch}.svg`)}
                    style={{ width: 68, height: 68, objectFit: 'contain' }}
                  />
                  <span
                    style={{
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 26,
                      color: unlocked ? COLORS.emeraldText : COLORS.onSurface,
                    }}
                  >
                    {ch}
                  </span>
                </TactileCard>
              );
            })}
          </div>
        </div>

        {/* RIGHT: AUTHENTIC LIVE TRANSLATE UI */}
        <TactileCard
          bg={COLORS.surface}
          borderColor={isSpeaking ? COLORS.emeraldBrand : COLORS.outlineVariant}
          depthColor={isSpeaking ? COLORS.emeraldDepth : '#CCCCCC'}
          radius={32}
          padding={32}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            boxShadow: '0 26px 64px rgba(0, 0, 0, 0.08)',
          }}
        >
          {/* Top Pill Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 18px',
                borderRadius: 999,
                backgroundColor: COLORS.sageTint,
                border: `2px solid ${COLORS.sageGreen}`,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 16,
                color: COLORS.sageText,
              }}
            >
              <Volume2 size={18} />
              <span>Jembatan Komunikasi Inklusif</span>
            </span>

            <span
              style={{
                padding: '8px 18px',
                borderRadius: 999,
                backgroundColor: COLORS.emeraldBrand,
                border: `2px solid ${COLORS.emeraldDepth}`,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 15,
                color: COLORS.onSurface,
              }}
            >
              Suara Otomatis: Aktif (id-ID)
            </span>
          </div>

          {/* Live Composed Sentence Box */}
          <div
            style={{
              minHeight: 120,
              padding: '22px 26px',
              borderRadius: 24,
              backgroundColor: isSpeaking ? COLORS.sageTint : COLORS.surfaceContainer,
              border: `3px solid ${isSpeaking ? COLORS.emeraldBrand : COLORS.outlineVariant}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 44,
                letterSpacing: 1,
                color: typedText ? COLORS.onSurface : COLORS.onSurfaceVariant,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span>{typedText || 'Merangkai huruf...'}</span>
              <span
                style={{
                  display: 'inline-block',
                  width: 4,
                  height: 44,
                  marginLeft: 8,
                  backgroundColor: COLORS.emeraldBrand,
                  opacity: Math.floor(frame / 18) % 2 === 0 ? 1 : 0.2,
                }}
              />
            </div>

            {isSpeaking && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 20px',
                  borderRadius: 999,
                  backgroundColor: COLORS.emeraldBrand,
                  border: `2px solid ${COLORS.emeraldDepth}`,
                  fontFamily: FONTS.display,
                  fontWeight: 900,
                  fontSize: 17,
                  color: COLORS.onSurface,
                }}
              >
                <Volume2 size={20} />
                <span>Berbicara...</span>
              </div>
            )}
          </div>

          {/* Smart Word Autocomplete Chips */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: 16,
                color: COLORS.sageText,
                marginRight: 4,
              }}
            >
              <Sparkles size={18} color={COLORS.emeraldText} />
              <span>Kata cepat:</span>
            </span>

            {['SAYA SEHAT', 'APA KABAR', 'TERIMA KASIH', 'BAIK'].map((chip, idx) => {
              const selected = idx === 0 && frame >= 304;
              return (
                <div
                  key={chip}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    backgroundColor: selected ? COLORS.emeraldBrand : COLORS.sageTint,
                    border: `2px solid ${selected ? COLORS.emeraldDepth : COLORS.sageGreen}`,
                    transform: idx === 0 && chipPress ? 'scale(0.93)' : 'scale(1)',
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 16,
                    color: selected ? COLORS.onSurface : COLORS.sageText,
                  }}
                >
                  + {chip}
                </div>
              );
            })}
          </div>

          {/* Action Buttons Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 14,
              borderTop: `2px solid ${COLORS.outlineVariant}`,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                padding: '16px 32px',
                borderRadius: 18,
                backgroundColor: COLORS.emeraldBrand,
                border: `3px solid ${COLORS.emeraldDepth}`,
                borderBottomWidth: speakPress ? 3 : 7,
                transform: `translateY(${speakPress ? 4 : 0}px)`,
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 22,
                color: COLORS.onSurface,
              }}
            >
              <Volume2 size={25} />
              <span>Ucapkan Kalimat</span>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              {[
                { icon: Space, label: 'Spasi', sky: true },
                { icon: Delete, label: 'Hapus', sky: false },
                { icon: Trash2, label: 'Bersihkan', sky: false },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <div
                    key={btn.label}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '12px 18px',
                      borderRadius: 14,
                      backgroundColor: btn.sky ? COLORS.skyContainer : COLORS.surfaceContainer,
                      border: `2px solid ${btn.sky ? COLORS.skyBrand : COLORS.outlineVariant}`,
                      borderBottomWidth: 5,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 16,
                      color: btn.sky ? COLORS.skyText : COLORS.onSurface,
                    }}
                  >
                    <Icon size={18} />
                    <span>{btn.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Animated Audio Waveform Visualization when Speaking! */}
          {isSpeaking ? (
            <div
              style={{
                transform: `scale(${interpolate(speechPop, [0, 1], [0.92, 1])})`,
                opacity: interpolate(speechPop, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
                padding: '20px 26px',
                borderRadius: 22,
                backgroundColor: COLORS.sageTint,
                border: `2.5px solid ${COLORS.emeraldBrand}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 15,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    color: COLORS.emeraldText,
                  }}
                >
                  Output Suara Bahasa Indonesia
                </span>
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontWeight: 900,
                    fontSize: 28,
                    color: COLORS.sageText,
                  }}
                >
                  &ldquo;Halo, saya sehat!&rdquo;
                </span>
              </div>

              {/* 18 Animated Equalizer Bars */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 54 }}>
                {Array.from({ length: 18 }).map((_, idx) => {
                  const wave =
                    0.35 +
                    0.65 * Math.abs(Math.sin((frame - 392) / 5.5 + idx * 0.65));
                  return (
                    <div
                      key={idx}
                      style={{
                        width: 8,
                        height: Math.round(14 + wave * 40),
                        borderRadius: 999,
                        backgroundColor:
                          idx % 2 === 0 ? COLORS.emeraldBrand : COLORS.sageGreen,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            /* Hold-to-Type Anti-Stutter Bar */
            <div
              style={{
                padding: '14px 20px',
                borderRadius: 18,
                backgroundColor: COLORS.surfaceContainer,
                border: `2px solid ${COLORS.outlineVariant}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: FONTS.display,
                  fontWeight: 800,
                  fontSize: 16,
                  color: COLORS.emeraldText,
                }}
              >
                <span>
                  {holdPct > 0
                    ? `Mengetik huruf ${activeSign} — tahan 1.1 detik...`
                    : 'Cooldown transisi tenang — siap ganti huruf berikutnya'}
                </span>
                <span>{holdPct}%</span>
              </div>
              <div
                style={{
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: COLORS.surface,
                  border: `1.5px solid ${COLORS.outlineVariant}`,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${holdPct}%`,
                    backgroundColor: COLORS.emeraldBrand,
                  }}
                />
              </div>
            </div>
          )}
        </TactileCard>

        <AnimatedCursor
          x={cursorX}
          y={cursorY}
          pressed={chipPress || speakPress}
          opacity={cursorOpacity}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
