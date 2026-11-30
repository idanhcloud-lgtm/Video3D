import {AbsoluteFill, Img, staticFile} from 'remotion';
import {TT} from './Captions';

// Frames rendered by blender/tiktok.py: public/blender/<slug>/f0001.jpg ... (1-based).
export const BlenderFrames: React.FC<{slug: string; frame: number}> = ({slug, frame}) => (
  <AbsoluteFill style={{background: '#9fb6cc'}}>
    <Img src={staticFile(`blender/${slug}/f${String(frame + 1).padStart(4, '0')}.jpg`)} style={{width: TT.width, height: TT.height}} />
  </AbsoluteFill>
);

// Screen positions (px) of named 3D points, written per frame by blender/tiktok.py (src/data/<slug>Anchors.json).
export type Anchors = {frames: number; points: Record<string, (number[] | null)[]>};
export const makeAnchorLookup = (anchors: Anchors, fps = TT.fps) => (name: string, t: number) => {
  const arr = anchors.points[name];
  if (!arr) return {x: -9999, y: -9999};
  const f = Math.min(arr.length - 1, Math.max(0, Math.round(t * fps)));
  // nearest rendered frame (partial renders leave gaps)
  for (let d = 0; d < 60; d++) {
    const p = arr[f - d] ?? arr[f + d];
    if (p) return {x: p[0], y: p[1]};
  }
  return {x: -9999, y: -9999};
};
