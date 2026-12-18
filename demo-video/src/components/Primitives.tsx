import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS } from '../theme';

export const MindfulBackdrop: React.FC<{
  accent?: 'emerald' | 'sky' | 'amber';
  stepLabel?: string;
  stepIndex?: number;
}> = ({ accent = 'emerald', stepLabel, stepIndex }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const glowColor =
    accent === 'sky'
      ? 'rgba(28, 176, 246, 0.14)'
      : accent === 'amber'
        ? 'rgba(255, 200, 0, 0.16)'
        : 'rgba(88, 204, 2, 0.14)';

  const driftX = Math.sin(frame / 75) * 28;
  const driftY = Math.cos(frame / 90) * 20;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.softBg,
        overflow: 'hidden',
        fontFamily: FONTS.body,
      }}
    >
      {/* Subtle tactile dot grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(${COLORS.outlineVariant} 1.7px, transparent 1.7px)`,
          backgroundSize: '36px 36px',
          opacity: 0.55,
        }}
      />

      {/* Soft ambient radial blobs */}
      <div
        style={{
          position: 'absolute',
          width: 860,
          height: 860,
          borderRadius: '50%',
          top: -240 + driftY,
          right: -180 + driftX,
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(232,245,233,0) 70%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 780,
          height: 780,
          borderRadius: '50%',
          bottom: -260 - driftY,
          left: -160 - driftX,
          background:
            'radial-gradient(circle, rgba(76, 175, 80, 0.12) 0%, rgba(232,245,233,0) 70%)',
        }}
      />

      {/* Optional top chapter indicator pill */}
      {stepLabel && (
        <div
          style={{
            position: 'absolute',
            top: 42,
            left: 72,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: COLORS.surface,
            border: `2.5px solid ${COLORS.sageGreen}`,
            borderBottomWidth: 5,
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: 19,
            color: COLORS.sageText,
            letterSpacing: 0.4,
          }}
        >
          {stepIndex !== undefined && (
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: COLORS.emeraldBrand,
                color: COLORS.onSurface,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 15,
                fontWeight: 900,
              }}
            >
              {stepIndex}
            </span>
          )}
          <span>{stepLabel}</span>
        </div>
      )}

      {/* Subtle bottom progress line across entire 60s showcase */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 7,
          backgroundColor: 'rgba(0, 83, 19, 0.08)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, (frame / durationInFrames) * 100)}%`,
            backgroundColor: COLORS.emeraldBrand,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const TactileCard: React.FC<{
  children: React.ReactNode;
  bg?: string;
  borderColor?: string;
  depthColor?: string;
  radius?: number;
  padding?: number | string;
  style?: React.CSSProperties;
}> = ({
  children,
  bg = COLORS.surface,
  borderColor = COLORS.outlineVariant,
  depthColor,
  radius = 28,
  padding = 28,
  style,
}) => {
  return (
    <div
      style={{
        backgroundColor: bg,
        borderRadius: radius,
        border: `3px solid ${borderColor}`,
        borderBottom: `8px solid ${depthColor ?? borderColor}`,
        padding,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const KineticWords: React.FC<{
  words: { text: string; highlight?: 'emerald' | 'sky' | 'amber' | 'sage' }[];
  startFrame?: number;
  stagger?: number;
  fontSize?: number;
  align?: 'left' | 'center';
}> = ({ words, startFrame = 0, stagger = 7, fontSize = 64, align = 'left' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        gap: `${Math.round(fontSize * 0.2)}px ${Math.round(fontSize * 0.24)}px`,
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontSize,
        lineHeight: 1.14,
        letterSpacing: -1.1,
        color: COLORS.onSurface,
      }}
    >
      {words.map((w, i) => {
        const localFrame = frame - (startFrame + i * stagger);
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 170, mass: 0.8 },
        });
        const opacity = interpolate(localFrame, [0, 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const translateY = interpolate(pop, [0, 1], [34, 0]);
        const scale = interpolate(pop, [0, 1], [0.88, 1]);

        let pillStyle: React.CSSProperties = {};
        if (w.highlight === 'emerald') {
          pillStyle = {
            backgroundColor: COLORS.emeraldBrand,
            color: COLORS.onSurface,
            padding: '2px 20px 6px',
            borderRadius: 20,
            border: `3px solid ${COLORS.emeraldDepth}`,
            borderBottomWidth: 7,
          };
        } else if (w.highlight === 'sky') {
          pillStyle = {
            backgroundColor: COLORS.skyContainer,
            color: COLORS.skyText,
            padding: '2px 20px 6px',
            borderRadius: 20,
            border: `3px solid ${COLORS.skyBrand}`,
            borderBottomWidth: 7,
          };
        } else if (w.highlight === 'amber') {
          pillStyle = {
            backgroundColor: COLORS.amberContainer,
            color: COLORS.amberText,
            padding: '2px 20px 6px',
            borderRadius: 20,
            border: `3px solid ${COLORS.amberDepth}`,
            borderBottomWidth: 7,
          };
        } else if (w.highlight === 'sage') {
          pillStyle = {
            backgroundColor: COLORS.sageTint,
            color: COLORS.sageText,
            padding: '2px 20px 6px',
            borderRadius: 20,
            border: `3px solid ${COLORS.sageGreen}`,
            borderBottomWidth: 7,
          };
        }

        return (
          <span
            key={`${w.text}-${i}`}
            style={{
              display: 'inline-block',
              opacity,
              transform: `translateY(${translateY}px) scale(${scale})`,
              ...pillStyle,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

export const AnimatedCursor: React.FC<{
  x: number;
  y: number;
  pressed?: boolean;
  opacity?: number;
}> = ({ x, y, pressed = false, opacity = 1 }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity,
        transform: `scale(${pressed ? 0.86 : 1})`,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      {pressed && (
        <div
          style={{
            position: 'absolute',
            left: -18,
            top: -18,
            width: 48,
            height: 48,
            borderRadius: '50%',
            border: `3px solid ${COLORS.emeraldBrand}`,
            backgroundColor: 'rgba(88, 204, 2, 0.2)',
          }}
        />
      )}
      <svg width="38" height="38" viewBox="0 0 28 28" fill="none">
        <path
          d="M5 3L23 12.5L14.5 15.2L11.2 23.5L5 3Z"
          fill={COLORS.onSurface}
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
