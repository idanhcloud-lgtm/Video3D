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
  // linear blend between the two rendered frames around t, so labels glide at any output frame rate
  const ft = Math.min(arr.length - 1, Math.max(0, t * fps));
  const f0 = Math.floor(ft), k = ft - f0;
  const a = arr[f0], b = arr[Math.min(arr.length - 1, f0 + 1)];
  if (a && b) return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k};
  const f = Math.round(ft);
  // nearest rendered frame (partial renders leave gaps)
  for (let d = 0; d < 60; d++) {
    const p = arr[f - d] ?? arr[f + d];
    if (p) return {x: p[0], y: p[1]};
  }
  return {x: -9999, y: -9999};
};

// A Blender frame sequence shown at a fractional position: the two neighbouring frames are mixed
// (premultiplied, so transparent edges stay correct). Lets 30 fps renders play smoothly in a 60 fps video.
export const BlendSeq: React.FC<{dir: string; pos: number; lo: number; hi: number; style?: React.CSSProperties}> = ({dir, pos, lo, hi, style}) => {
  const p = Math.min(hi, Math.max(lo, pos));
  const a = Math.floor(p), b = Math.min(hi, a + 1), k = b > a ? p - a : 0;
  const src = (n: number) => staticFile(`${dir}/f${String(n).padStart(4, '0')}.webp`);
  const st: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%'};
  if (k < 0.02 || k > 0.98) return <Img src={src(k > 0.98 ? b : a)} style={{...st, ...style}} />;
  return (
    <div style={{...st, ...style, isolation: 'isolate'}}>
      <Img src={src(a)} style={{...st, opacity: 1 - k}} />
      <Img src={src(b)} style={{...st, opacity: k, mixBlendMode: 'plus-lighter'}} />
    </div>
  );
};
