// 2.5D product-film toolkit: flat cut-out PNGs placed in CSS 3D space with depth blur, light sweeps, floor reflections,
// mask-reveal titles and studio backgrounds. First used by Binoi25 (12-15); sprites come from tools/green_cut.py.
import {Img, staticFile} from 'remotion';
import {fontFamily} from '../theme';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const io = (x: number) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c ** 3 : 1 - (-2 * c + 2) ** 3 / 2;
};
export const lin = (x: number) => clamp(x);
export const out = (x: number) => 1 - (1 - clamp(x)) ** 4;
export const inn = (x: number) => clamp(x) ** 3;
export const back = (x: number) => {
  const c = clamp(x);
  return 1 + 2.2 * (c - 1) ** 3 + 1.2 * (c - 1) ** 2;
};
// value at t through keys [time, value]; each segment eased
export const key = (t: number, ks: [number, number][], ease: (x: number) => number = io) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) return ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * ease((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]));
  }
  return ks[ks.length - 1][1];
};
// 0 → 1 → 0 between a and b
export const vis = (t: number, a: number, b: number, fi = 0.2, fo = 0.2) => Math.min(clamp((t - a) / fi), clamp((b - t) / fo));

export type SpriteProps = {
  src: string; size: [number, number]; w: number; x: number; y: number; z?: number;
  rx?: number; ry?: number; rz?: number; blur?: number; op?: number; sweep?: number; filter?: string;
  shadow?: number; reflect?: number; origin?: string;
  rim?: number; // 0..1 thin warm edge light on the top-left (key light side)
};
export const Sprite: React.FC<SpriteProps> = ({src, size, w, x, y, z = 0, rx = 0, ry = 0, rz = 0, blur = 0, op = 1, sweep, filter = '', shadow = 0, reflect = 0, origin = '50% 50%', rim = 0}) => {
  if (op <= 0.002) return null;
  const h = (w * size[1]) / size[0];
  const url = staticFile(src);
  const f = `${filter}${rim > 0 ? ` drop-shadow(-2px -3px 1px rgba(255,236,210,${(0.85 * rim).toFixed(2)})) drop-shadow(3px 2px 2px rgba(120,170,255,${(0.35 * rim).toFixed(2)}))` : ''}${blur > 0.3 ? ` blur(${blur.toFixed(1)}px)` : ''}${shadow ? ` drop-shadow(0 ${26 * shadow}px ${30 * shadow}px rgba(0,0,0,${0.45 * shadow}))` : ''}`.trim();
  const sw = (sweep ?? 0) * 160;
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: op, transformOrigin: origin, transform: `translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rz}deg)`}}>
      {reflect > 0 ? (
        <div style={{position: 'absolute', left: 0, top: h - 6, width: w, height: h * 0.45, overflow: 'hidden', opacity: reflect, WebkitMaskImage: 'linear-gradient(180deg, #000, transparent)', maskImage: 'linear-gradient(180deg, #000, transparent)', filter: 'blur(5px)'}}>
          <Img src={url} style={{width: w, height: h, transform: 'scaleY(-1)'}} />
        </div>
      ) : null}
      <div style={{filter: f || undefined, width: w, height: h}}>
        <Img src={url} style={{width: w, height: h, display: 'block'}} />
      </div>
      {sw > 0 && sw < 160 ? (
        <div
          style={{
            position: 'absolute', inset: 0, opacity: 0.75,
            background: `linear-gradient(112deg, transparent ${sw - 45}%, rgba(255,255,255,0.5) ${sw - 32}%, rgba(255,255,255,0.8) ${sw - 27}%, transparent ${sw - 14}%)`,
            WebkitMaskImage: `url(${url})`, maskImage: `url(${url})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%',
          }}
        />
      ) : null}
    </div>
  );
};

// a 3D stage; children are sprites with their own z. cx/cy move the camera, cz dollies it in.
export const Stage: React.FC<{children: React.ReactNode; op?: number; cx?: number; cy?: number; cz?: number; rx?: number; ry?: number}> = ({children, op = 1, cx = 0, cy = 0, cz = 0, rx = 0, ry = 0}) =>
  op <= 0.002 ? null : (
    <div style={{position: 'absolute', inset: 0, perspective: 1500, perspectiveOrigin: '50% 44%', opacity: op, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: '50% 44%', transform: `translate3d(${-cx}px, ${-cy}px, ${cz}px) rotateX(${rx}deg) rotateY(${ry}deg)`}}>{children}</div>
    </div>
  );

export type Look = 'dark' | 'white' | 'blue' | 'orange' | 'red' | 'pink' | 'navy';
const LOOKS: Record<Look, {bg: string; floor: string; beam: string}> = {
  dark: {bg: 'radial-gradient(90% 55% at 50% 42%, #3b4350 0%, #171c24 55%, #090c11 100%)', floor: 'linear-gradient(180deg, rgba(150,165,190,0.22), rgba(10,12,16,0) 70%)', beam: 'rgba(200,215,240,0.16)'},
  white: {bg: 'radial-gradient(80% 50% at 50% 40%, #ffffff 0%, #e9edf2 60%, #cfd6df 100%)', floor: 'linear-gradient(180deg, #c3cbd6, #e4e8ee 75%)', beam: 'rgba(255,255,255,0)'},
  blue: {bg: 'radial-gradient(85% 52% at 50% 42%, #24508c 0%, #0c1d3a 58%, #050b16 100%)', floor: 'linear-gradient(180deg, rgba(90,150,240,0.18), rgba(0,0,0,0) 70%)', beam: 'rgba(120,180,255,0.14)'},
  orange: {bg: 'radial-gradient(85% 55% at 50% 42%, #ffa24a 0%, #f2600c 55%, #a83603 100%)', floor: 'linear-gradient(180deg, rgba(120,35,0,0.45), rgba(120,35,0,0.05) 80%)', beam: 'rgba(255,235,200,0.22)'},
  pink: {bg: 'radial-gradient(85% 55% at 50% 42%, #ff86bd 0%, #d42a82 55%, #7c0f52 100%)', floor: 'linear-gradient(180deg, rgba(110,0,60,0.4), rgba(110,0,60,0.05) 80%)', beam: 'rgba(255,225,240,0.2)'},
  navy: {bg: 'radial-gradient(85% 55% at 50% 44%, #5a52b8 0%, #262269 55%, #100e36 100%)', floor: 'linear-gradient(180deg, rgba(150,140,255,0.2), rgba(0,0,0,0) 70%)', beam: 'rgba(255,215,160,0.2)'},
  red: {bg: 'radial-gradient(85% 52% at 50% 46%, #8a2115 0%, #300d0b 58%, #100506 100%)', floor: 'linear-gradient(180deg, rgba(255,110,70,0.16), rgba(0,0,0,0) 70%)', beam: 'rgba(255,140,100,0.13)'},
};
export const Bg: React.FC<{look: Look; op?: number; floorY?: number; clip?: string; t: number}> = ({look, op = 1, floorY, clip, t}) => {
  if (op <= 0.002) return null;
  const L = LOOKS[look];
  return (
    <div style={{position: 'absolute', inset: 0, opacity: op, background: L.bg, clipPath: clip, overflow: 'hidden'}}>
      {[-1, 0, 1].map((i) => (
        <div key={i} style={{position: 'absolute', left: 370, top: -260, width: 340, height: 1500, transformOrigin: '50% 0', transform: `rotate(${i * 17 + 3 * Math.sin(t * 0.7 + i)}deg)`, filter: 'blur(16px)'}}>
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${L.beam}, transparent 85%)`, clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)'}} />
        </div>
      ))}
      {floorY !== undefined ? <div style={{position: 'absolute', left: 0, right: 0, top: floorY, bottom: 0, background: L.floor}} /> : null}
    </div>
  );
};

// words slide up from behind a mask, then leave the same way; silver on dark, ink on white
export type Tone = 'silver' | 'ink' | 'orange' | 'white' | 'gold';
const FILL: Record<Tone, string> = {
  silver: 'linear-gradient(180deg, #ffffff 25%, #9aa5b5 85%)',
  ink: 'linear-gradient(180deg, #14181f, #14181f)',
  orange: 'linear-gradient(180deg, #ffb066 20%, #ff6a13 80%)',
  white: 'linear-gradient(180deg, #ffffff, #ffffff)',
  gold: 'linear-gradient(180deg, #ffe9a8 20%, #d9a032 85%)',
};
export const Title: React.FC<{t: number; t0: number; t1: number; text: string; top: number; size?: number; tone?: Tone; op?: number}> = ({t, t0, t1, text, top, size = 96, tone = 'silver', op = 1}) => {
  if (t < t0 || t > t1) return null;
  const fit = Math.min(size, 900 / (0.77 * text.length));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', gap: fit * 0.27, fontFamily, fontWeight: 800, fontSize: fit, opacity: op, whiteSpace: 'nowrap'}}>
      {text.split(' ').map((w, i) => {
        const k = out((t - t0 - 0.06 * i) / 0.38);
        const e = inn((t - t1 + 0.2) / 0.2);
        return (
          <span key={i} style={{display: 'block', overflow: 'hidden', height: fit * 1.5}}>
            <span style={{display: 'block', lineHeight: 1.5, transform: `translateY(${(1 - k) * 105 - e * 105}%)`, backgroundImage: FILL[tone], WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

export const Pill: React.FC<{t: number; t0: number; t1: number; x: number; y: number; text: string; bg?: string; fg?: string; size?: number}> = ({t, t0, t1, x, y, text, bg = '#14181f', fg = '#fff', size = 42}) => {
  const k = vis(t, t0, t1, 0.12, 0.15);
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: k, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * back((t - t0) / 0.32)})`, fontFamily, fontWeight: 800, fontSize: size, color: fg, background: bg, padding: '12px 30px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 14px 34px rgba(0,0,0,0.35)'}}>{text}</div>
  );
};

// horizontal light streaks rushing past (speed)
const hash = (i: number, k: number) => {
  const v = Math.sin((i + 1) * k) * 43758.5453;
  return v - Math.floor(v);
};
export const Streaks: React.FC<{t: number; op: number; n?: number; color?: string; y0?: number; y1?: number; v?: number}> = ({t, op, n = 26, color = '255,255,255', y0 = 250, y1 = 1300, v = 4200}) =>
  op <= 0.01 ? null : (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: op}}>
      {Array.from({length: n}, (_, i) => {
        const a = hash(i, 12.9898), b = hash(i, 78.233), c = hash(i, 37.719), d = hash(i, 93.989);
        const len = 260 + 560 * b;
        const x = 1080 + len - ((t * v * (0.6 + 0.6 * c) + d * 4000) % (1580 + 2 * len));
        return <div key={i} style={{position: 'absolute', left: x, top: y0 + (y1 - y0) * a, width: len, height: 2 + 5 * c, borderRadius: 9, background: `linear-gradient(90deg, rgba(${color},${0.15 + 0.65 * b}), rgba(${color},0))`}} />;
      })}
    </div>
  );

// ---------------- depth kit: things that make flat cut-outs read as 3D ----------------

// Contact shadow on the floor under an object: a tight dark core plus a wide soft pool.
// lift = how far the object floats above the floor (px): the shadow shrinks and fades as it rises.
export const Contact: React.FC<{x: number; y: number; w: number; z?: number; lift?: number; op?: number}> = ({x, y, w, z = 0, lift = 0, op = 1}) => {
  const k = 1 / (1 + lift / 140);
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - w * 0.09, width: w, height: w * 0.18, transform: `translateZ(${z}px) rotateX(78deg) scale(${0.55 + 0.45 * k})`, opacity: op * k}}>
      <div style={{position: 'absolute', inset: '-60% -15%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.38), rgba(0,0,0,0) 100%)', filter: 'blur(14px)'}} />
      <div style={{position: 'absolute', inset: '25% 18%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.75), rgba(0,0,0,0) 100%)', filter: 'blur(5px)'}} />
    </div>
  );
};

// Depth of field and haze for a sprite at depth z (CSS px, + toward the camera). focus = the sharp plane.
export const dof = (z: number, focus = 0, haze = '#0b1020') => {
  const d = z - focus;
  const blur = Math.min(26, Math.abs(d) * (d > 0 ? 0.045 : 0.022));
  const fog = d < 0 ? Math.min(0.55, -d / 1400) : 0;
  return {blur, filter: fog > 0.01 ? `brightness(${1 - fog * 0.6}) contrast(${1 - fog * 0.5})` : '', haze, fog};
};

// Floating small parts in front of and behind the subject. Placed in the Stage, so any camera move (cx, cy, cz)
// gives real parallax: near parts sweep fast and blurred, far parts crawl and fade into the background.
export type DebrisItem = {src: string; size: [number, number]};
export const Debris: React.FC<{t: number; items: DebrisItem[]; seed?: number; near?: number; far?: number; op?: number; focus?: number}> = ({t, items, seed = 1, near = 3, far = 5, op = 1, focus = 0}) => {
  const h = (i: number, k: number) => { const v = Math.sin((i + 1) * k * (seed + 0.37)) * 43758.5453; return v - Math.floor(v); };
  const list = [
    ...Array.from({length: far}, (_, i) => ({i, z: -500 - 500 * h(i, 3.1), w: 110 + 70 * h(i, 5.3), near: false})),
    ...Array.from({length: near}, (_, i) => ({i: i + 50, z: 380 + 260 * h(i + 50, 3.1), w: 150 + 90 * h(i + 50, 5.3), near: true})),
  ];
  return (
    <>
      {list.map(({i, z, w, near: nr}) => {
        const it = items[Math.floor(h(i, 7.7) * items.length) % items.length];
        const side = nr ? (h(i, 2.2) < 0.5 ? -1 : 1) : 0;
        const x = nr ? 540 + side * (230 + 120 * h(i, 4.4)) : 80 + 920 * h(i, 4.4);
        const y = nr ? 480 + 620 * h(i, 6.6) : 420 + 900 * h(i, 6.6);
        const d = dof(z, focus);
        return (
          <Sprite key={i} src={it.src} size={it.size} w={w} x={x + 18 * Math.sin(t * 0.6 + i)} y={y + 24 * Math.sin(t * 0.8 + i * 2)} z={z}
            rz={(t * (nr ? 14 : 8) + 360 * h(i, 9.9)) % 360} ry={25 * Math.sin(t * 0.5 + i)} blur={d.blur} filter={d.filter} op={op * (nr ? 0.95 : 0.8)} />
        );
      })}
    </>
  );
};

// A "turntable" from a few photos of the same object at known angles (e.g. 0/30/60/90 deg).
// Between two views the outgoing one keeps turning a little (rotateY) while the incoming one finishes the turn,
// crossfaded around the midpoint; a light sweep over the switch hides the seam.
export type View = {src: string; size: [number, number]; deg: number};
export const Turn: React.FC<{views: View[]; angle: number; w: number; x: number; y: number; z?: number; shadow?: number; rim?: number; h?: number}> = ({views, angle, w, x, y, z = 0, shadow = 0.6, rim = 0, h}) => {
  const vs = [...views].sort((a, b) => a.deg - b.deg);
  const a = clamp(angle, vs[0].deg, vs[vs.length - 1].deg);
  let i = 0;
  while (i < vs.length - 2 && a > vs[i + 1].deg) i++;
  const A = vs[i], B = vs[i + 1], span = B.deg - A.deg, f = (a - A.deg) / span;
  const mix = clamp((f - 0.35) / 0.3);
  // keep the on-screen height constant: width follows each photo's aspect ratio
  const H = h ?? (w * A.size[1]) / A.size[0];
  const wOf = (v: View) => (H * v.size[0]) / v.size[1];
  return (
    <>
      <Sprite src={A.src} size={A.size} w={wOf(A)} x={x} y={y} z={z} ry={f * span * 0.45} op={1 - mix} shadow={shadow} rim={rim} sweep={f > 0.2 && f < 0.8 ? (f - 0.2) / 0.6 : undefined} />
      <Sprite src={B.src} size={B.size} w={wOf(B)} x={x} y={y} z={z} ry={-(1 - f) * span * 0.45} op={mix} shadow={shadow} rim={rim} />
    </>
  );
};
