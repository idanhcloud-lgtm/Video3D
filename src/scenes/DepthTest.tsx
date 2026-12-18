import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {DepthCard} from '../common/DepthCard';
import {Bg, Sprite, Stage, Title, io, key} from '../common/Fx25';
import sizes from '../data/curoa25Sprites.json';

// Test: the same sprite with the camera orbiting. mode 'flat' = CSS card (what Fx25 does today),
// 'depth' = three.js relief from tools/depth_card.py. Render both and compare side by side.
export const DEPTH_TEST_DURATION = 120;
const S = sizes as unknown as Record<string, [number, number]>;

export const DepthTest: React.FC<{mode: 'flat' | 'depth'; n?: string}> = ({mode, n = 'noitruoc'}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const yaw = key(t, [[0, -0.5], [2, 0.45], [4, -0.2]], io);   // about -29 deg -> +26 deg -> -11 deg
  const light = key(t, [[0, 2.6], [4, 0.4]], io);
  return (
    <AbsoluteFill>
      <Bg look="dark" t={t} />
      {mode === 'depth' ? (
        <div style={{position: 'absolute', left: 0, top: 200, width: 1080, height: 1300}}>
          <DepthCard name={`curoa25/${n}`} size={S[n]} width={1080} height={1300} yaw={yaw} light={light} />
        </div>
      ) : (
        <Stage>
          <Sprite src={`curoa25/${n}.png`} size={S[n]} w={760} x={540} y={850} ry={(-yaw * 180) / Math.PI} shadow={0.6} sweep={((t * 0.5) % 1) * 1.6} />
        </Stage>
      )}
      <Title t={t} t0={0} t1={99} text={mode === 'depth' ? '3D TỪ ẢNH' : 'ẢNH PHẲNG'} top={240} size={110} />
      <div style={{position: 'absolute', width, height, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
