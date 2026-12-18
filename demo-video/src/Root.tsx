import React from 'react';
import { AbsoluteFill, Audio, Composition, Sequence, staticFile } from 'remotion';
import { FONTS, TOTAL_FRAMES, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './theme';
import { Scene1HookBrand } from './scenes/Scene1HookBrand';
import { Scene2MoodAndPath } from './scenes/Scene2MoodAndPath';
import { Scene3CameraAI } from './scenes/Scene3CameraAI';
import { Scene4LiveSuara } from './scenes/Scene4LiveSuara';
import { Scene5MindfulWellness } from './scenes/Scene5MindfulWellness';
import { Scene6FinaleCTA } from './scenes/Scene6FinaleCTA';

export const TuturTanganShowcase: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: FONTS.body }}>
      {/* ==================== VISUAL SCENE SEQUENCES (3600 frames = 60s @ 60fps) ==================== */}
      {/* Scene 1: 0s - 8s (480 frames) */}
      <Sequence from={0} durationInFrames={480}>
        <Scene1HookBrand />
      </Sequence>

      {/* Scene 2: 8s - 18s (600 frames) */}
      <Sequence from={480} durationInFrames={600}>
        <Scene2MoodAndPath />
      </Sequence>

      {/* Scene 3: 18s - 32s (840 frames) */}
      <Sequence from={1080} durationInFrames={840}>
        <Scene3CameraAI />
      </Sequence>

      {/* Scene 4: 32s - 44s (720 frames) */}
      <Sequence from={1920} durationInFrames={720}>
        <Scene4LiveSuara />
      </Sequence>

      {/* Scene 5: 44s - 53s (540 frames) */}
      <Sequence from={2640} durationInFrames={540}>
        <Scene5MindfulWellness />
      </Sequence>

      {/* Scene 6: 53s - 60s (420 frames) */}
      <Sequence from={3180} durationInFrames={420}>
        <Scene6FinaleCTA />
      </Sequence>

      {/* ==================== SOFT MINDFUL AUDIO & UI SOUND EFFECTS ==================== */}
      {/* Continuous ultra-gentle warm mindful pad */}
      <Audio src={staticFile('sfx/ambient-bed.wav')} volume={0.75} />

      {/* Scene 1 SFX: Brand reveal whoosh + H-A-L-O card taps */}
      <Sequence from={176} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      {[222, 232, 242, 252].map((f) => (
        <Sequence key={`s1-tap-${f}`} from={f} durationInFrames={30}>
          <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.42} />
        </Sequence>
      ))}

      {/* Scene 2 SFX: Transition whoosh + Mood "Lelah" button click + Mode Santai chime */}
      <Sequence from={478} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={480 + 175} durationInFrames={30}>
        <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={480 + 183} durationInFrames={60}>
        <Audio src={staticFile('sfx/chime-success.wav')} volume={0.55} />
      </Sequence>

      {/* Scene 3 SFX: Transition whoosh + Letter L 100% chime + Dynamic Z 100% chime */}
      <Sequence from={1078} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={1080 + 255} durationInFrames={60}>
        <Audio src={staticFile('sfx/chime-success.wav')} volume={0.7} />
      </Sequence>
      <Sequence from={1080 + 420} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.45} />
      </Sequence>
      <Sequence from={1080 + 420 + 255} durationInFrames={85}>
        <Audio src={staticFile('sfx/complete-chord.wav')} volume={0.68} />
      </Sequence>

      {/* Scene 4 SFX: H-A-L-O typing chimes + Smart chip click + Speak voice resonance */}
      <Sequence from={1918} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      {[60, 115, 170, 225].map((offset) => (
        <Sequence key={`s4-type-${offset}`} from={1920 + offset} durationInFrames={45}>
          <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.5} />
        </Sequence>
      ))}
      <Sequence from={1920 + 302} durationInFrames={30}>
        <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={1920 + 388} durationInFrames={30}>
        <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.65} />
      </Sequence>
      <Sequence from={1920 + 395} durationInFrames={90}>
        <Audio src={staticFile('sfx/voice-pulse.wav')} volume={0.75} />
      </Sequence>

      {/* Scene 5 SFX: Memory card flips + Pair match chime */}
      <Sequence from={2638} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={2640 + 75} durationInFrames={30}>
        <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={2640 + 105} durationInFrames={30}>
        <Audio src={staticFile('sfx/tap-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={2640 + 135} durationInFrames={60}>
        <Audio src={staticFile('sfx/chime-success.wav')} volume={0.68} />
      </Sequence>

      {/* Scene 6 SFX: Finale transition + Kalimba celebration chord */}
      <Sequence from={3178} durationInFrames={60}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.55} />
      </Sequence>
      <Sequence from={3180 + 76} durationInFrames={100}>
        <Audio src={staticFile('sfx/complete-chord.wav')} volume={0.75} />
      </Sequence>
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TuturTanganShowcase"
      component={TuturTanganShowcase}
      durationInFrames={TOTAL_FRAMES}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
