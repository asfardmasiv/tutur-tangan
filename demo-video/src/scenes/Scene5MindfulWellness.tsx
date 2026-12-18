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
import { Check, Eye, Gamepad2, Hand, Leaf, ShieldCheck, Star, Wind } from 'lucide-react';
import { COLORS, FONTS } from '../theme';
import { KineticWords, MindfulBackdrop, TactileCard } from '../components/Primitives';

export const Scene5MindfulWellness: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Memory Match cards flip at frame 75 & 105 -> Match at 130!
  const card1Flipped = frame >= 75;
  const card2Flipped = frame >= 105;
  const pairMatched = frame >= 135;

  // 20-20-20 Digital Break countdown ring (20 -> 0 visual progress)
  const breakProgress = interpolate(frame, [50, 420], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const secondsLeft = Math.max(0, Math.ceil(20 * (1 - breakProgress)));
  const circumference = 2 * Math.PI * 66;

  const sceneExit = interpolate(frame, [515, 540], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: sceneExit }}>
      <MindfulBackdrop
        accent="amber"
        stepIndex={4}
        stepLabel="Mindful Mini Game · Jeda 20-20-20 · Pangkat & Streak Ramah Mental"
      />

      <AbsoluteFill
        style={{
          padding: '112px 72px 52px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 28,
        }}
      >
        {/* TOP KINETIC HEADLINE */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <KineticWords
            align="center"
            fontSize={58}
            startFrame={6}
            stagger={7}
            words={[
              { text: 'Ekosistem' },
              { text: 'Anti-Burnout', highlight: 'emerald' },
              { text: '&' },
              { text: 'Bermain Tanpa Stres', highlight: 'amber' },
            ]}
          />
        </div>

        {/* 3-COLUMN MINDFUL BENTO GRID */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 28,
            maxHeight: 610,
            flex: 1,
            margin: 'auto 0',
            alignItems: 'stretch',
          }}
        >
          {/* CARD 1: KARTU MEMORI ISYARAT (MINI GAME) */}
          {(() => {
            const p = spring({
              frame: frame - 24,
              fps,
              config: { damping: 14, stiffness: 150 },
            });
            return (
              <TactileCard
                bg={COLORS.surface}
                borderColor={pairMatched ? COLORS.emeraldBrand : COLORS.outlineVariant}
                depthColor={pairMatched ? COLORS.emeraldDepth : '#CCCCCC'}
                radius={28}
                padding={26}
                style={{
                  opacity: interpolate(p, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
                  transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 18,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 14px',
                      borderRadius: 999,
                      backgroundColor: COLORS.sageTint,
                      border: `2px solid ${COLORS.sageGreen}`,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 15,
                      color: COLORS.sageText,
                    }}
                  >
                    <Gamepad2 size={17} />
                    <span>Mindful Mini Game</span>
                  </span>

                  <span
                    style={{
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 14,
                      color: COLORS.emeraldText,
                    }}
                  >
                    Bebas Lelah Kamera
                  </span>
                </div>

                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 27,
                      color: COLORS.onSurface,
                    }}
                  >
                    Kartu Memori Isyarat
                  </h3>
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: 16,
                      color: COLORS.onSurfaceVariant,
                      lineHeight: 1.4,
                    }}
                  >
                    Cocokkan gambar tangan & huruf BISINDO tanpa batas waktu maupun penalti nyawa.
                  </p>
                </div>

                {/* 2x2 Mini Card Pair Demo */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {/* Card 1: Sign C */}
                  <div
                    style={{
                      height: 155,
                      borderRadius: 20,
                      backgroundColor: pairMatched
                        ? COLORS.sageTint
                        : card1Flipped
                          ? COLORS.surface
                          : COLORS.surfaceContainer,
                      border: `2.5px solid ${
                        pairMatched
                          ? COLORS.emeraldBrand
                          : card1Flipped
                            ? COLORS.skyBrand
                            : COLORS.outlineVariant
                      }`,
                      borderBottomWidth: 6,
                      padding: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    {card1Flipped ? (
                      <>
                        <span
                          style={{
                            fontSize: 12,
                            fontFamily: FONTS.display,
                            fontWeight: 800,
                            color: COLORS.sageText,
                          }}
                        >
                          Isyarat
                        </span>
                        <Img
                          src={staticFile('assets/signs/C.svg')}
                          style={{ width: 82, height: 82, objectFit: 'contain' }}
                        />
                        <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.emeraldText }}>
                          {pairMatched ? '✓ Cocok!' : 'Gambar tangan'}
                        </span>
                      </>
                    ) : (
                      <div
                        style={{
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                        }}
                      >
                        <Hand size={28} color={COLORS.sageText} />
                        <span style={{ fontSize: 14, fontWeight: 700 }}>Kartu #1</span>
                      </div>
                    )}
                  </div>

                  {/* Card 2: Letter C */}
                  <div
                    style={{
                      height: 155,
                      borderRadius: 20,
                      backgroundColor: pairMatched
                        ? COLORS.sageTint
                        : card2Flipped
                          ? COLORS.skyContainer
                          : COLORS.surfaceContainer,
                      border: `2.5px solid ${
                        pairMatched
                          ? COLORS.emeraldBrand
                          : card2Flipped
                            ? COLORS.skyBrand
                            : COLORS.outlineVariant
                      }`,
                      borderBottomWidth: 6,
                      padding: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    {card2Flipped ? (
                      <>
                        <span
                          style={{
                            fontSize: 12,
                            fontFamily: FONTS.display,
                            fontWeight: 800,
                            color: COLORS.skyText,
                          }}
                        >
                          Huruf
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.display,
                            fontWeight: 900,
                            fontSize: 64,
                            lineHeight: 1,
                            color: COLORS.emeraldText,
                          }}
                        >
                          C
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: COLORS.emeraldText }}>
                          {pairMatched ? '✓ +10 XP' : '1 Tangan'}
                        </span>
                      </>
                    ) : (
                      <div
                        style={{
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                        }}
                      >
                        <Hand size={28} color={COLORS.sageText} />
                        <span style={{ fontSize: 14, fontWeight: 700 }}>Kartu #2</span>
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    padding: '10px 16px',
                    borderRadius: 14,
                    backgroundColor: pairMatched ? COLORS.sageTint : COLORS.surfaceContainer,
                    border: `2px solid ${pairMatched ? COLORS.sageGreen : COLORS.outlineVariant}`,
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 15,
                    color: COLORS.sageText,
                    textAlign: 'center',
                  }}
                >
                  {pairMatched
                    ? '✨ Pasangan Huruf C Cocok! +10 XP Mindful Play'
                    : 'Membuka 2 kartu secara santai...'}
                </div>
              </TactileCard>
            );
          })()}

          {/* CARD 2: JEDA DIGITAL 20-20-20 & LATIHAN NAPAS 4-4-4-4 */}
          {(() => {
            const p = spring({
              frame: frame - 42,
              fps,
              config: { damping: 14, stiffness: 150 },
            });
            return (
              <TactileCard
                bg={COLORS.sageTint}
                borderColor={COLORS.sageGreen}
                depthColor={COLORS.emeraldDepth}
                radius={28}
                padding={26}
                style={{
                  opacity: interpolate(p, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
                  transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 16,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 16px',
                    borderRadius: 999,
                    backgroundColor: COLORS.surface,
                    border: `2px solid ${COLORS.sageGreen}`,
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 15,
                    color: COLORS.sageText,
                  }}
                >
                  <Eye size={17} />
                  <span>Pojok Relaksasi & Jeda Digital</span>
                </span>

                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 27,
                      color: COLORS.sageText,
                    }}
                  >
                    Aturan 20–20–20
                  </h3>
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: 16,
                      color: COLORS.sageText,
                      lineHeight: 1.4,
                    }}
                  >
                    Alihkan pandangan sejauh 6 meter & regangkan jari tangan selama 20 detik.
                  </p>
                </div>

                {/* Animated Circular Timer */}
                <div style={{ position: 'relative', width: 164, height: 164 }}>
                  <svg width="164" height="164" viewBox="0 0 164 164">
                    <circle
                      cx="82"
                      cy="82"
                      r="66"
                      fill={COLORS.surface}
                      stroke="rgba(76, 175, 80, 0.22)"
                      strokeWidth="12"
                    />
                    <circle
                      cx="82"
                      cy="82"
                      r="66"
                      fill="none"
                      stroke={COLORS.emeraldBrand}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - breakProgress)}
                      transform="rotate(-90 82 82)"
                    />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontWeight: 900,
                        fontSize: 38,
                        color: COLORS.sageText,
                      }}
                    >
                      00:{secondsLeft < 10 ? `0${secondsLeft}` : secondsLeft}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    width: '100%',
                    padding: '11px 16px',
                    borderRadius: 14,
                    backgroundColor: COLORS.surface,
                    border: `2px solid ${COLORS.sageGreen}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 15,
                    color: COLORS.sageText,
                  }}
                >
                  <Wind size={18} />
                  <span>Dilengkapi Latihan Napas Kotak 4-4-4-4</span>
                </div>
              </TactileCard>
            );
          })()}

          {/* CARD 3: STREAK RAMAH MENTAL & MILESTONE PANGKAT GEN Z */}
          {(() => {
            const p = spring({
              frame: frame - 60,
              fps,
              config: { damping: 14, stiffness: 150 },
            });
            return (
              <TactileCard
                bg={COLORS.surface}
                borderColor={COLORS.outlineVariant}
                depthColor="#CCCCCC"
                radius={28}
                padding={26}
                style={{
                  opacity: interpolate(p, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
                  transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 14px',
                      borderRadius: 999,
                      backgroundColor: COLORS.amberContainer,
                      border: `2px solid ${COLORS.amberDepth}`,
                      fontFamily: FONTS.display,
                      fontWeight: 800,
                      fontSize: 15,
                      color: COLORS.amberText,
                    }}
                  >
                    <Star size={16} fill={COLORS.amberBrand} />
                    <span>Progres & Apresiasi Diri</span>
                  </span>

                  <ShieldCheck size={22} color={COLORS.sageGreen} />
                </div>

                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontFamily: FONTS.display,
                      fontWeight: 900,
                      fontSize: 26,
                      color: COLORS.onSurface,
                    }}
                  >
                    Pangkat & Hari Istirahat
                  </h3>
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: 16,
                      color: COLORS.onSurfaceVariant,
                      lineHeight: 1.4,
                    }}
                  >
                    Jatah <strong>2 Hari Istirahat/minggu 🌿</strong> menjaga streak tetap aman tanpa rasa bersalah.
                  </p>
                </div>

                {/* Gen-Z Rank Milestones */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { emoji: '🌱', title: 'Baru Nyemplung', sub: '0+ Huruf', active: false },
                    { emoji: '✨', title: 'Mulai Luwes', sub: '6+ Huruf', active: false },
                    { emoji: '🔥', title: 'Jagoan Isyarat', sub: '14+ Huruf', active: false },
                    { emoji: '👑', title: 'Sepuh Tutur Tangan', sub: '26/26 A–Z Tamat!', active: true },
                  ].map((r) => (
                    <div
                      key={r.title}
                      style={{
                        padding: '11px 16px',
                        borderRadius: 16,
                        backgroundColor: r.active ? COLORS.sageTint : COLORS.surfaceContainer,
                        border: `2.5px solid ${
                          r.active ? COLORS.emeraldBrand : COLORS.outlineVariant
                        }`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{r.emoji}</span>
                        <span
                          style={{
                            fontFamily: FONTS.display,
                            fontWeight: 900,
                            fontSize: 18,
                            color: r.active ? COLORS.sageText : COLORS.onSurface,
                          }}
                        >
                          {r.title}
                        </span>
                      </div>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontFamily: FONTS.display,
                          fontWeight: 800,
                          fontSize: 14,
                          color: r.active ? COLORS.emeraldText : COLORS.onSurfaceVariant,
                        }}
                      >
                        {r.active && <Check size={16} strokeWidth={3} />}
                        <span>{r.sub}</span>
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    padding: '10px 16px',
                    borderRadius: 14,
                    backgroundColor: COLORS.sageTint,
                    border: `2px solid ${COLORS.sageGreen}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    fontFamily: FONTS.display,
                    fontWeight: 800,
                    fontSize: 15,
                    color: COLORS.sageText,
                  }}
                >
                  <Leaf size={17} />
                  <span>Jurnal Ketenangan & Batas Layar Sehat</span>
                </div>
              </TactileCard>
            );
          })()}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
