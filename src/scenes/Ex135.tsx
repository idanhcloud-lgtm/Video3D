import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Contact, Debris, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, type DebrisItem, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import common from '../data/common25Sprites.json';
import curoaSizes from '../data/curoa25Sprites.json';
import {DepthCard} from '../common/DepthCard';
import {makeVoice} from '../common/voice';
import voice from '../data/ex135Voice.json';
import sizes from '../data/ex135Sprites.json';
import {fontFamily} from '../theme';

// "Exciter 135 côn tay: nghỉ hưu 12 năm vẫn bị săn" 2.5D. Voice = user's recording at x1.2 (scripts/ex135.md).
// Bikes and parts = ChatGPT images on #00FF00 cut into public/ex135/. No foreground debris (it read as a smudge in Vario25).
const V = makeVoice(voice);
const {at, word: w} = V;
export const EX135_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', GOLD = '#e2b13c', GREY = '#8a93a0';
const S = sizes as unknown as Record<string, [number, number]>;
const CR = curoaSizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`ex135/${n}.png`} size={S[n]} {...r} />;
const PC: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`curoa25/${n}.png`} size={CR[n]} {...r} />;
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
type F = React.FC<{t: number}>;
const CS = common as unknown as Record<string, [number, number]>;
const DEB: DebrisItem[] = ['tan', 'longden', 'bulong', 'loxo', 'bacdong', 'gioang'].map((n) => ({src: `common25/${n}.png`, size: CS[n]}));

const IDL = ['hook', 'hook2', 'loop', 's1', 's1b', 'anh', 'spec', 'spec2', 'price', 'num', 'num2', 'turn', 'feel', 'feel2', 'end', 'end2', 'vote'] as const;
type Id = (typeof IDL)[number];
const CUT = Object.fromEntries(IDL.map((id) => [id, id === 'hook' ? 0 : at(id) - 0.02])) as Record<Id, number>;
const IDS = [...IDL] as Id[];
const endOf = (id: Id) => {
  const i = IDS.indexOf(id);
  return i + 1 < IDS.length ? CUT[IDS[i + 1]] : V.duration + 2;
};
// part positions on public/ex135/ex135.png (fractions of the sprite)
const EX = {disc: [0.85, 0.72], pipe: [0.13, 0.62], engine: [0.49, 0.68], rear: [0.16, 0.72]} as const;

const Glow: React.FC<{x: number; y: number; r: number; col: string; op?: number}> = ({x, y, r, col, op = 1}) => (
  <div style={{transform: 'translateZ(-260px) scale(1.17)', position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: 999, opacity: clamp(op), background: `radial-gradient(circle, ${col}, transparent 68%)`}} />
);
const Svg: React.FC<{children: React.ReactNode; op?: number; z?: number}> = ({children, op = 1, z = 100}) =>
  op <= 0.005 ? null : (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: op, overflow: 'visible', transformOrigin: '540px 845px', transform: `translateZ(${z}px) scale(${1 - z / 1500})`}}>{children}</svg>
  );
// flat overlay in screen space (not in the 3D stage)
const Over: React.FC<{children: React.ReactNode; op?: number}> = ({children, op = 1}) =>
  op <= 0.005 ? null : <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: op, overflow: 'visible'}}>{children}</svg>;
const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; col?: string; k?: number}> = ({x1, y1, x2, y2, col = GOLD, k = 1}) => {
  if (k <= 0.01) return null;
  const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k, a = Math.atan2(ey - y1, ex - x1), h = 34;
  return (
    <g style={{filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.35))'}}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * h * 0.6} y2={ey - Math.sin(a) * h * 0.6} stroke={col} strokeWidth={14} strokeLinecap="round" />
      <path d={`M${ex} ${ey} L${ex - h * Math.cos(a - 0.5)} ${ey - h * Math.sin(a - 0.5)} L${ex - h * Math.cos(a + 0.5)} ${ey - h * Math.sin(a + 0.5)} Z`} fill={col} />
    </g>
  );
};

// A sprite rendered as real relief (three.js) laid over the shot, visible from t0 to t1.
// Keep yaw within about +-0.5 rad: the back of the object has no image data.
const Card3D: React.FC<{t: number; t0: number; t1: number; n: string; x: number; y: number; px: number; yaw: number; light: number; spin?: number}> = ({t, t0, t1, n, x, y, px, yaw, light, spin}) => {
  const op = clamp((t - t0) / 0.14) * (1 - clamp((t - t1) / 0.12));
  if (op <= 0.002) return null;
  const cw = Math.round(px * 1.5), ch = Math.round((px * 1.5 * S[n][1]) / S[n][0] + px * 0.3);
  return (
    <div style={{position: 'absolute', left: x - cw / 2, top: y - ch / 2, width: cw, height: ch, opacity: op, transform: `scale(${0.85 + 0.15 * out((t - t0) / 0.3)})`, filter: 'drop-shadow(0 26px 30px rgba(0,0,0,0.45))'}}>
      <DepthCard name={`ex135/${n}`} size={S[n]} width={cw} height={ch} px={px} yaw={yaw} light={light} spin={spin} />
    </div>
  );
};

// Camera "zoom" onto one point of a bike sprite: focus (fx, fy) in sprite fractions lands on (X, Y) at width W.
type Pose = {w: number; x: number; y: number};
const focus = (n: string, fx: number, fy: number, W: number, X = 540, Y = 880): Pose => ({w: W, x: X - (fx - 0.5) * W, y: Y - (fy - 0.5) * W * (S[n][1] / S[n][0])});
const mix = (a: Pose, b: Pose, k: number): Pose => ({w: a.w + (b.w - a.w) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k});
const HOME: Pose = {w: 980, x: 540, y: 880};

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; drift?: number; debris?: number; over?: React.ReactNode; photo?: React.ReactNode; children?: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, drift = 0, debris = 0, over, photo, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'hook';
  const clip = wipe === 'circle' ? `circle(${out(k) * 1450}px at 540px 880px)` : wipe === 'left' ? `inset(0 0 0 ${(1 - io(k)) * 100}%)` : wipe === 'up' ? `inset(${(1 - io(k)) * 100}% 0 0 0)` : undefined;
  const op = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.14));
  const oop = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.12));
  return (
    <AbsoluteFill>
      <Bg look={look} t={t} floorY={floorY} clip={first ? undefined : clip} op={wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1} />
      {photo ? <div style={{position: 'absolute', inset: 0, clipPath: first ? undefined : clip, opacity: (wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1) * (1 - clamp((t - b) / 0.14))}}>{photo}</div> : null}
      {titles.map(([t0, s, size = 130, tone], i) => (
        <Title key={`${i}${s}`} t={t} t0={t0} t1={(i + 1 < titles.length ? titles[i + 1][0] - 0.03 : b + 0.04)} text={s} top={270 - (size - 110) * 0.28} size={size} tone={tone ?? (look === 'white' ? 'ink' : 'silver')} />
      ))}
      <Stage op={op} cz={first ? key(t, [[0, -30], [b, push]], lin) : key(t, [[a, -240], [a + 0.45, 0], [b, push]], out)} cx={cx + drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)} cy={-0.35 * drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)}>
        {debris ? <Debris t={t} items={DEB} seed={IDS.indexOf(id) + 1} near={debris} far={debris + 2} /> : null}
        {children}
      </Stage>
      {oop > 0.005 ? <div style={{position: 'absolute', inset: 0, opacity: oop}}>{over}</div> : null}
    </AbsoluteFill>
  );
};


const Q: React.FC<{x: number; y: number; s: number; op?: number}> = ({x, y, s, op = 1}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={360 * s} fill={GOLD} opacity={op} style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))'}}>?</text>
);
const Mark: React.FC<{t: number; t0: number; x: number; y: number; ok: boolean; s?: number}> = ({t, t0, x, y, ok, s = 1.2}) =>
  t < t0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${back((t - t0) / 0.3) * s})`} style={{filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.4))'}}>
      <circle r={62} fill={ok ? GREEN : RED} stroke="#fff" strokeWidth={9} />
      <path d={ok ? 'M-28 2 L-8 24 L30 -22' : 'M-24 -24 L24 24 M24 -24 L-24 24'} stroke="#fff" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
// sound rings from the exhaust
const Rings: React.FC<{t: number; t0: number; x: number; y: number; n?: number}> = ({t, t0, x, y, n = 4}) => (
  <g fill="none" stroke="#ffd45e" strokeWidth={8}>
    {Array.from({length: n}, (_, i) => {
      const k = ((t - t0 - i * 0.18) % 0.9) / 0.9;
      return t - t0 - i * 0.18 < 0 ? null : <path key={i} d={`M${x - 20 - 160 * k} ${y - 90 - 140 * k} A${110 + 220 * k} ${110 + 220 * k} 0 0 0 ${x - 20 - 160 * k} ${y + 90 + 140 * k}`} opacity={1 - k} />;
    })}
  </g>
);
// tachometer needle over public/ex135/dongho.png (needle pivot and angles measured on the sprite)
const Tacho: React.FC<{t: number; x: number; y: number; w: number; rpm: number; z?: number}> = ({x, y, w, rpm, z = 0}) => {
  const h = (w * S.dongho[1]) / S.dongho[0], px = x - w / 2 + w * 0.535, py = y - h / 2 + h * 0.41, r = w * 0.2;
  const ang = (-148 + 244 * clamp(rpm / 11, 0, 1)) * (Math.PI / 180);
  return (
    <>
      <P n="dongho" w={w} x={x} y={y} z={z} shadow={0.6} />
      <Svg z={z + 2}>
        <circle cx={px} cy={py} r={r * 1.02} fill="#111418" />
        {Array.from({length: 12}, (_, i) => {
          const a = (-148 + (244 * i) / 11) * (Math.PI / 180);
          return <text key={i} x={px + Math.sin(a) * r * 0.75} y={py - Math.cos(a) * r * 0.75 + 12} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={r * 0.17} fill={i >= 9 ? '#ff4a3a' : '#fff'}>{i}</text>;
        })}
        <line x1={px} y1={py} x2={px + Math.sin(ang) * r * 0.92} y2={py - Math.cos(ang) * r * 0.92} stroke="#ff3b2a" strokeWidth={r * 0.06} strokeLinecap="round" />
        <circle cx={px} cy={py} r={r * 0.1} fill="#2a2f37" stroke="#9aa4b1" strokeWidth={4} />
      </Svg>
    </>
  );
};

// full-bleed photo backdrop (public/ex135/hem.jpg is 1280x1920) with a slow push/pan and top/bottom shade for text
const Photo: React.FC<{t: number; a: number; b: number; src?: string; dim?: number; blur?: number; push?: number; x0?: number; x1?: number}> = ({t, a, b, src = 'ex135/hem.jpg', dim = 0.3, blur = 0, push = 0.08, x0 = -100, x1 = -140}) => {
  const k = clamp((t - a) / Math.max(0.5, b - a));
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{position: 'absolute', left: x0 + (x1 - x0) * k, top: 0, width: 1280, height: 1920, transform: `scale(${1.02 + push * k})`, transformOrigin: '50% 45%', filter: `brightness(${1 - dim}) blur(${blur}px)`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,14,0.6) 0%, rgba(5,8,14,0) 28%, rgba(5,8,14,0) 58%, rgba(5,8,14,0.8) 100%)'}} />
    </div>
  );
};
// rubber stamp that slams down at t0
const Stamp: React.FC<{t: number; t0: number; x: number; y: number; text: string; sub?: string; rot?: number; op?: number}> = ({t, t0, x, y, text, sub, rot = -12, op = 1}) => {
  if (t < t0) return null;
  const k = clamp((t - t0) / 0.14), s = 2.4 - 1.4 * out(k);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={op * clamp(k * 3)} fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
      <rect x={-330} y={-110} width={660} height={sub ? 230 : 170} rx={22} fill="rgba(216,54,42,0.08)" stroke={RED} strokeWidth={14} />
      <text y={sub ? 10 : 30} fontSize={112} fill={RED} letterSpacing={4}>{text}</text>
      {sub ? <text y={92} fontSize={58} fill={RED}>{sub}</text> : null}
    </g>
  );
};
// expanding sound waves rolling across the frame from (x, y)
const Waves: React.FC<{t: number; t0: number; x: number; y: number; n?: number; period?: number; max?: number; col?: string}> = ({t, t0, x, y, n = 5, period = 1.1, max = 1500, col = '#ffd45e'}) => (
  <g fill="none" stroke={col}>
    {Array.from({length: n}, (_, i) => {
      const d = t - t0 - (i * period) / n;
      if (d < 0) return null;
      const k = (d % period) / period;
      return <circle key={i} cx={x} cy={y} r={80 + max * k} strokeWidth={18 * (1 - k) + 2} opacity={0.85 * (1 - k)} />;
    })}
  </g>
);
// smoke puff (grey blobs) from (x, y) starting at t0
const Puff: React.FC<{t: number; t0: number; x: number; y: number; s?: number}> = ({t, t0, x, y, s = 1}) => {
  const d = t - t0;
  if (d < 0 || d > 1.4) return null;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const k = clamp((d - i * 0.05) / 1.1);
        return <circle key={i} cx={x - (40 + 150 * k) * s - i * 30 * s} cy={y - (20 + 90 * k) * s + (i % 2) * 30 * s} r={(30 + 70 * out(k)) * s} fill="rgba(190,195,205,0.55)" opacity={1 - k} />;
      })}
    </g>
  );
};
const Drop: React.FC<{x: number; y: number; s?: number; op?: number}> = ({x, y, s = 1, op = 1}) => (
  <path d={`M${x} ${y - 34 * s} C${x + 22 * s} ${y - 4 * s} ${x + 22 * s} ${y + 22 * s} ${x} ${y + 22 * s} C${x - 22 * s} ${y + 22 * s} ${x - 22 * s} ${y - 4 * s} ${x} ${y - 34 * s} Z`} fill="#7fd0ff" stroke="#fff" strokeWidth={4} opacity={op} />
);
// a polaroid in the 3D stage: photo backdrop + one sprite
const Polaroid: React.FC<{x: number; y: number; w: number; rot: number; z?: number; op?: number; s?: number; bg?: string; photo?: string; px?: number; n: string; nw: number; nx?: number; ny?: number; caption?: string; date?: string; filter?: string}> = ({x, y, w, rot, z = 0, op = 1, s = 1, bg = 'linear-gradient(180deg,#e9c48a,#b77a45)', photo, px = 0.5, n, nw, nx = 0.5, ny = 0.6, caption, date, filter = 'sepia(0.25) saturate(1.1)'}) => {
  if (op <= 0.005) return null;
  const pw = w * 0.88, ph = w * 0.88, sh = (nw * S[n][1]) / S[n][0];
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - w * 0.58, width: w, height: w * 1.16, background: '#f5f0e4', borderRadius: 6, opacity: op, transform: `translateZ(${z}px) rotate(${rot}deg) scale(${s})`, boxShadow: '0 24px 40px rgba(0,0,0,0.45)'}}>
      <div style={{position: 'absolute', left: w * 0.06, top: w * 0.06, width: pw, height: ph, overflow: 'hidden', background: bg, filter}}>
        {photo ? <Img src={staticFile(photo)} style={{position: 'absolute', width: pw * 1.3, left: -pw * 0.3 * px, top: -pw * 0.35}} /> : null}
        <Img src={staticFile(`ex135/${n}.png`)} style={{position: 'absolute', width: nw, height: sh, left: pw * nx - nw / 2, top: ph * ny - sh / 2, filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.4))'}} />
        {date ? <div style={{position: 'absolute', right: pw * 0.05, bottom: pw * 0.04, fontFamily: 'monospace', fontWeight: 700, fontSize: w * 0.055, color: '#ff8a2a', textShadow: '0 0 6px rgba(255,120,30,0.8)'}}>{date}</div> : null}
      </div>
      {caption ? <div style={{position: 'absolute', left: 0, right: 0, top: w * 0.97, textAlign: 'center', fontFamily, fontWeight: 800, fontSize: w * 0.075, color: '#2a2f37'}}>{caption}</div> : null}
    </div>
  );
};
// rider sprites lai1 / lai2 share width and left edge: place by the ground line B
const Rider: React.FC<{pose: 1 | 2; x: number; B: number; w: number; z?: number; rz?: number; filter?: string; blur?: number; shadow?: number}> = ({pose, x, B, w: W, ...r}) => {
  const n = pose === 1 ? 'lai1' : 'lai2', h = (W * S[n][1]) / S[n][0];
  return <P n={n} w={W} x={x} y={B - h / 2} origin="50% 100%" {...r} />;
};

// 1: guess the bike from its silhouette
const Hook: F = ({t}) => {
  const n = w('hook', 9) - 0.05, q = back(t / 0.5);
  return (
    <Shot t={t} id="hook" look="dark" push={70} titles={[[0, 'ĐOÁN XE GÌ?', 160, 'gold'], [n, 'KHÔNG CÒN TRẺ NỮA', 110, 'orange']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,150,220,0.28)" />
      <P n="ex135" w={980} x={540} y={900} filter="brightness(0) drop-shadow(0 0 2px rgba(170,200,255,0.9)) drop-shadow(0 0 18px rgba(120,160,255,0.55))" />
      <Svg z={140}><Q x={850} y={760} s={0.6 * clamp(q, 0, 1.2)} op={0.95} /></Svg>
    </Shot>
  );
};
// 2: the reveal, then KHAI TỬ stamped on it, the calendar rolls 2014 -> 2026, a phone fills with "cần mua" posts
const POSTS = [['CẦN MUA EX 135 ZIN', 'Giá cao, xe nào cũng xem'], ['SĂN EX 135 ĐỜI 2011', 'Ưu tiên xe chưa bổ máy'], ['AI BÁN EX 135 KHÔNG?', 'Inbox ngay, lấy liền']];
const Hook2: F = ({t}) => {
  const a = CUT.hook2, st = w('hook2', 4) - 0.2, y12 = w('hook2', 6) - 0.05, h = w('hook2', 12) - 0.15, k = clamp((t - a) / 0.6);
  const cal = out((t - y12) / 0.3) * (1 - out((t - h) / 0.3)), year = 2014 + Math.round(12 * io(clamp((t - y12 - 0.15) / Math.max(0.3, h - y12 - 0.45))));
  const ph = out((t - h) / 0.35), back_ = out((t - y12) / 0.4);
  return (
    <Shot t={t} id="hook2" look="dark" wipe="fade" push={40} cx={shake(t, st + 0.12, 18)} titles={[[a + 0.04, 'KHAI TỬ CUỐI 2014', 115], [y12, '12 NĂM SAU', 160, 'gold'], [h, 'VẪN BỊ SĂN', 160, 'orange']]}>
      <Glow x={540} y={860} r={580} col="rgba(110,160,255,0.45)" op={k} />
      <Contact x={540} y={1160} w={820} op={k * (1 - back_)} />
      <P n="ex135" w={980} x={540} y={900 - 120 * back_} z={-420 * back_} op={1 - 0.55 * back_} shadow={0.7 * k} rim={0.8 * k} filter={`brightness(${(0.02 + 0.98 * io(k)) * (1 - 0.4 * back_)}) grayscale(${0.8 * clamp((t - st - 0.12) / 0.3) * (1 - back_)})`} sweep={sw(t, a + 0.2, 0.7)} />
      <Svg z={120} op={1 - clamp((t - y12) / 0.2)}><Stamp t={t} t0={st + 0.12} x={540} y={900} text="KHAI TỬ" sub="12 / 2014" /></Svg>
      <Svg z={100} op={cal}>
        <g transform={`translate(540 ${880 + 300 * (1 - cal)}) rotate(-3)`} fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.5))'}}>
          <rect x={-280} y={-300} width={560} height={600} rx={30} fill="#fbfaf6" />
          <path d="M-280 -270 A30 30 0 0 1 -250 -300 H250 A30 30 0 0 1 280 -270 V-150 H-280 Z" fill={RED} />
          <text y={-195} fontSize={64} fill="#fff" letterSpacing={6}>NĂM</text>
          {[-160, -60, 60, 160].map((x) => <rect key={x} x={x - 12} y={-330} width={24} height={70} rx={12} fill="#9aa4b1" />)}
          <text y={110} fontSize={210} fill={year >= 2026 ? RED : '#14181f'}>{year}</text>
          <rect x={-200} y={180} width={400} height={6} fill="#e1e6ec" />
        </g>
      </Svg>
      <Svg z={140} op={ph}>
        <g transform={`translate(540 ${900 + 900 * (1 - ph)})`} fontFamily={fontFamily} style={{filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))'}}>
          <rect x={-270} y={-400} width={540} height={800} rx={56} fill="#111418" stroke="#3a414c" strokeWidth={6} />
          <rect x={-240} y={-360} width={480} height={720} rx={30} fill="#f2f4f7" />
          <rect x={-240} y={-360} width={480} height={90} rx={30} fill={BLUE} /><rect x={-240} y={-300} width={480} height={30} fill={BLUE} />
          <text x={0} y={-302} textAnchor="middle" fontWeight={900} fontSize={38} fill="#fff">CHỢ XE CŨ</text>
          {POSTS.map(([h1, h2], i) => {
            const pk = back(clamp((t - h - 0.25 - i * 0.2) / 0.3, 0, 1));
            return pk <= 0.01 ? null : (
              <g key={i} transform={`translate(0 ${-200 + i * 190}) scale(${clamp(pk, 0, 1.1)})`}>
                <rect x={-220} y={-80} width={440} height={170} rx={20} fill="#fff" stroke="#dfe3e8" strokeWidth={3} />
                <image href={staticFile('ex135/ex135_s.png')} x={-212} y={-50} width={150} height={88} />
                <text x={-52} y={-14} fontWeight={900} fontSize={22} fill="#14181f">{h1}</text>
                <text x={-52} y={24} fontWeight={600} fontSize={18} fill="#5b6573">{h2}</text>
                <rect x={-50} y={50} width={120} height={28} rx={14} fill={RED} /><text x={10} y={72} textAnchor="middle" fontWeight={800} fontSize={20} fill="#fff">CẦN MUA</text>
              </g>
            );
          })}
        </g>
      </Svg>
    </Shot>
  );
};
// 3: open loop -- something the 150 could not replace
const Loop: F = ({t}) => {
  const a = CUT.loop, c = w('loop', 4) - 0.05, no = w('loop', 8) - 0.05, e = out((t - c) / 0.5);
  return (
    <Shot t={t} id="loop" look="navy" wipe="left" push={20} cx={shake(t, no, 14)} titles={[[a + 0.04, 'CÓ 1 THỨ', 160, 'gold'], [c, '150 CŨNG KHÔNG THAY ĐƯỢC', 92, 'orange']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.35)" />
      <P n="ex135" w={820} x={430} y={760} z={-150} shadow={0.5} op={0.9} filter="saturate(0.9)" />
      {t > c ? <P n="ex150" w={820} x={650 + 600 * (1 - e)} y={1030} z={40} shadow={0.6} rim={0.5} /> : null}
      <Svg z={120}><Mark t={t} t0={no} x={860} y={1180} ok={false} s={1} /></Svg>
    </Shot>
  );
};
// 4: 2011 -- a rider on the 135 rolls into a quiet alley at night
const S1: F = ({t}) => {
  const a = CUT.s1, nm = w('s1', 5) - 0.05, e = endOf('s1');
  const W = 860, B = 1190, x = key(t, [[a, -700], [nm + 0.2, 560]], out) + 6 * Math.sin(t * 9), mv = clamp(1 - (t - nm) / 0.4);
  const h = (W * S.lai1[1]) / S.lai1[0], px = x - W / 2 + 0.12 * W, py = B - h + 0.83 * h;
  return (
    <Shot t={t} id="s1" look="dark" wipe="circle" push={30} titles={[[a + 0.04, 'NĂM 2011', 160, 'gold'], [nm, 'EXCITER 135', 160]]}
      photo={<Photo t={t} a={a} b={e} dim={0.25} />}
      over={<Pill t={t} t0={nm + 0.25} t1={e} x={540} y={1265} text="ĐÁP ÁN · ĐOÁN ĐÚNG KHÔNG?" bg={GREEN} size={40} />}>
      <Glow x={x + W * 0.42} y={B - h * 0.62} r={260} col="rgba(255,240,190,0.55)" />
      <Contact x={x} y={B - 10} w={W * 0.85} />
      <Rider pose={1} x={x} B={B} w={W} blur={2.5 * mv} shadow={0.5} />
      <Svg z={60}><Rings t={t} t0={a + 0.2} x={px} y={py} n={3} /></Svg>
    </Shot>
  );
};
// 5: the whole neighbourhood hears it -- the wave hits the street and every window pops open
const WIN: {n: string; x: number; y: number; r: number}[] = [
  {n: 'w_ba', x: 200, y: 640, r: -3}, {n: 'w_chu', x: 880, y: 1010, r: 2}, {n: 'w_be', x: 545, y: 610, r: 2},
  {n: 'w_co', x: 200, y: 1030, r: 3}, {n: 'w_ong', x: 885, y: 620, r: -2}, {n: 'w_cho', x: 545, y: 1000, r: -2},
];
const S1b: F = ({t}) => {
  const a = CUT.s1b, e = endOf('s1b');
  const hits = WIN.map((_, i) => a + 0.05 + i * 0.14);
  const cx = hits.reduce((m, h) => m + shake(t, h, 7), 0) + shake(t, a, 16);
  return (
    <Shot t={t} id="s1b" look="dark" wipe="fade" push={20} cx={cx} titles={[[a + 0.04, 'CẢ XÓM NGHE TIẾNG', 115, 'gold']]}
      photo={<Photo t={t} a={a - 3} b={e} dim={0.6} blur={5} />}>
      <Svg z={-40}><Waves t={t} t0={a - 0.1} x={-120} y={900} n={5} period={0.9} max={1500} /></Svg>
      {WIN.map((wd, i) => {
        const k = back(clamp((t - hits[i]) / 0.28, 0, 1));
        return t < hits[i] ? null : <P key={wd.n} n={wd.n} w={wd.n === 'w_cho' ? 370 : 330} x={wd.x} y={wd.y} z={i * 6} rz={wd.r + 6 * Math.exp(-(t - hits[i]) * 8) * Math.sin((t - hits[i]) * 40)} shadow={0.5} op={clamp(k * 2)} origin="50% 100%" ry={-60 * (1 - clamp(k, 0, 1))} />;
      })}
    </Shot>
  );
};
// 6: the big brother had no clutch lever -- an old faded photo
const Anh: F = ({t}) => {
  const a = CUT.anh, c = w('anh', 8) - 0.05, k = out((t - a) / 0.5), dy = -260 * (1 - k), rot = -4 + 8 * (1 - k);
  return (
    <Shot t={t} id="anh" look="dark" wipe="left" push={25} titles={[[a + 0.04, 'ĐÀN ANH ĐỜI ĐẦU', 125, 'silver']]}
      over={<Pill t={t} t0={c} t1={endOf('anh')} x={540} y={1265} text="CÔN TỰ ĐỘNG · KHÔNG TAY CÔN" bg="#5b6573" size={42} />}>
      <Glow x={540} y={880} r={600} col="rgba(240,190,120,0.35)" />
      <Polaroid x={540} y={870 + dy} w={820} rot={rot} n="ex_cu" nw={700} ny={0.58} bg="linear-gradient(180deg,#d8d2c2,#a99f8a)" filter="sepia(0.6) contrast(0.95) brightness(1.02)" caption="Exciter đời đầu" date="'06 05 12" />
    </Shot>
  );
};
// 7: rapid beats -- clutch, 5 speeds, front disc, rear disc
const Spec: F = ({t}) => {
  const a = CUT.spec, b1 = w('spec', 2) - 0.05, b2 = w('spec', 4) - 0.05, b3 = w('spec', 6) - 0.05, b4 = w('spec', 8) - 0.05, e = endOf('spec');
  const on = (t0: number, t1: number) => clamp((t - t0) / 0.08) * (1 - clamp((t - t1) / 0.08));
  const pop = (t0: number) => 0.9 + 0.1 * out((t - t0) / 0.25);
  const disc = {w: 1500, x: 600 - (EX.disc[0] - 0.5) * 1500, y: 1170 - (EX.disc[1] - 0.5) * 1500 * (S.ex135[1] / S.ex135[0])};
  return (
    <Shot t={t} id="spec" look="navy" wipe="up" push={10} cx={shake(t, b1, 6) + shake(t, b2, 6) + shake(t, b3, 6) + shake(t, b4, 6)}
      titles={[[a + 0.04, 'CÒN NÓ?', 160, 'gold'], [b1, 'CÔN TAY', 170, 'gold'], [b2, '5 SỐ', 190, 'gold'], [b3, 'ĐĨA TRƯỚC', 160, 'gold'], [b4, 'ĐĨA SAU', 170, 'gold']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.4)" />
      <P n="ex135" w={980} x={540} y={900} shadow={0.6} op={on(a, b1)} />
      <P n="tayco" w={980 * pop(b1)} x={540} y={880} shadow={0.6} op={on(b1, b2)} />
      <PC n="canso" w={800 * pop(b2)} x={540} y={880} shadow={0.6} op={on(b2, b3)} rz={-6} />
      <P n="ex135" w={disc.w * pop(b3)} x={disc.x} y={disc.y} op={on(b3, b4)} />
      <P n="banhsau" w={640 * pop(b4)} x={540} y={880} shadow={0.6} op={on(b4, e + 0.2)} />
    </Shot>
  );
};
// 8: the liquid-cooled engine in 3D; a thermometer that never climbs; then a hand twists the throttle and it kicks
const Spec2: F = ({t}) => {
  const a = CUT.spec2, lm = w('spec2', 4) - 0.05, s3 = at('spec3') - 0.05, boc = w('spec3', 5) - 0.05, e = endOf('spec2');
  const th = clamp((t - s3) / 0.25) * (1 - clamp((t - boc) / 0.1)), lvl = 0.32 + 0.02 * Math.sin(t * 7);
  const g = clamp((t - boc) / 0.1), tw = out((t - boc - 0.12) / 0.25);
  return (
    <Shot t={t} id="spec2" look="dark" wipe="circle" push={35} drift={30} cx={shake(t, boc + 0.15, 22)}
      titles={[[a + 0.04, 'MÁY 135 PHÂN KHỐI', 105], [lm, 'LÀM MÁT DUNG DỊCH', 105, 'gold'], [s3, 'CẢ NGÀY VẪN MÁT', 120], [boc, 'VẶN GA LÀ BỐC', 130, 'orange']]}
      over={<Card3D t={t} t0={a + 0.05} t1={boc} n="may" x={540} y={880} px={700} yaw={key(t, [[a, -0.5], [boc, 0.2]], io)} light={key(t, [[a, 2.6], [boc, 0.9]], io)} />}>
      <Glow x={540} y={880} r={600} col={t < boc ? 'rgba(120,200,255,0.4)' : 'rgba(255,120,50,0.6)'} />
      <Svg z={160} op={th}>
        <g transform="translate(930 860)" style={{filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.5))'}}>
          <rect x={-34} y={-260} width={68} height={420} rx={34} fill="#e9eef4" stroke="#fff" strokeWidth={6} />
          <rect x={-16} y={-240 + 380 * (1 - lvl)} width={32} height={380 * lvl} rx={16} fill="#2fa8ff" />
          <circle cy={190} r={62} fill="#2fa8ff" stroke="#fff" strokeWidth={8} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={40} y={-220 + i * 95} width={30} height={6} fill="#cfd6df" />)}
        </g>
        <g transform="translate(150 860)" style={{filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.5))'}}>
          <circle r={95} fill="#fbfaf6" stroke={GOLD} strokeWidth={10} />
          <line x1={0} y1={0} x2={0} y2={-62} stroke="#14181f" strokeWidth={10} strokeLinecap="round" transform={`rotate(${(t - s3) * 720})`} />
          <line x1={0} y1={0} x2={0} y2={-42} stroke={RED} strokeWidth={12} strokeLinecap="round" transform={`rotate(${(t - s3) * 60})`} />
          <circle r={10} fill="#14181f" />
        </g>
      </Svg>
      {t > boc ? <P n="tayga" w={1500 * (1 + 0.05 * tw)} x={620} y={900} z={20} op={g} rx={-4 * tw} rz={-3 * tw} shadow={0.6} /> : null}
      <Svg z={200} op={tw}>
        {Array.from({length: 22}, (_, i) => {
          const an = (i / 22) * Math.PI * 2, r0 = 380 + ((i * 97) % 120) + 300 * ((t * 3 + i * 0.13) % 1);
          return <line key={i} x1={540 + Math.cos(an) * r0} y1={880 + Math.sin(an) * r0} x2={540 + Math.cos(an) * (r0 + 220)} y2={880 + Math.sin(an) * (r0 + 220)} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.55} />;
        })}
      </Svg>
    </Shot>
  );
};
// 9: about 40 million: the 135 and a scooter on a balance -- it levels out
const Price: F = ({t}) => {
  const a = CUT.price, p = w('price', 2) - 0.05, ng = w('price', 4) - 0.05, n = Math.round(40 * io((t - a) / Math.max(0.3, p - a + 0.3)));
  const drop = out((t - ng) / 0.3);
  const th = t < ng + 0.3 ? 11 * out((t - a) / 0.5) : 11 * Math.exp(-(t - ng - 0.3) * 3.5) * Math.cos((t - ng - 0.3) * 10);
  const r = (th * Math.PI) / 180, PX = 540, PY = 620, L = 330, HL = 260;
  const lx = PX - L * Math.cos(r), ly = PY + L * Math.sin(r), rx = PX + L * Math.cos(r), ry = PY - L * Math.sin(r);
  const pan = (x: number, y: number) => (
    <g><line x1={x} y1={y} x2={x - 150} y2={y + HL} stroke="#8a93a0" strokeWidth={5} /><line x1={x} y1={y} x2={x + 150} y2={y + HL} stroke="#8a93a0" strokeWidth={5} />
      <path d={`M${x - 190} ${y + HL} H${x + 190} L${x + 150} ${y + HL + 34} H${x - 150} Z`} fill={GOLD} stroke="#a77d1d" strokeWidth={4} /></g>
  );
  return (
    <Shot t={t} id="price" look="white" wipe="left" floorY={1290} push={15} titles={[[a + 0.04, `~${n} TRIỆU`, 170, 'ink'], [ng, 'NGANG 1 CON XE GA', 115, 'orange']]}>
      <Svg z={0}>
        <path d="M470 1200 H610 L575 1150 H505 Z" fill="#3a414c" />
        <rect x={528} y={PY} width={24} height={540} fill="#4a525e" />
        {pan(lx, ly)}{pan(rx, ry)}
        <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#3a414c" strokeWidth={22} strokeLinecap="round" />
        <circle cx={PX} cy={PY} r={26} fill={GOLD} stroke="#fff" strokeWidth={6} />
      </Svg>
      <P n="ex135" w={380} x={lx} y={ly + HL - 105} z={10} shadow={0.3} />
      {t > ng ? <PC n="xega" w={300} x={rx} y={ry + HL - 112 - 500 * (1 - drop)} z={10} shadow={0.3} op={clamp(drop * 3)} /> : null}
    </Shot>
  );
};
// 10: 2014 -- the counter runs to 155,000 over a fleet
const FLEET = Array.from({length: 48}, (_, i) => ({row: Math.floor(i / 6), col: i % 6}));
const Num: F = ({t}) => {
  const a = CUT.num, c0 = w('num', 3) - 0.05, c1 = w('num', 5) + 0.2, f = io((t - c0) / Math.max(0.4, c1 - c0)), n = Math.round(155 * f);
  return (
    <Shot t={t} id="num" look="navy" wipe="up" push={10} titles={[[a + 0.04, 'RIÊNG NĂM 2014', 125, 'gold']]}>
      <Glow x={540} y={900} r={600} col="rgba(120,170,255,0.35)" />
      {FLEET.map(({row, col}, i) => {
        const order = (7 - row) * 6 + col;
        if (f * 48 < order) return null;
        const d = 0.5 + 0.5 * (row / 7), k = back(clamp((f * 48 - order) / 2, 0, 1));
        return <P key={i} n="ex135_s" w={170 * d * clamp(k, 0, 1.1)} x={540 + (col - 2.5) * 160 * d} y={640 + row * row * 9 + row * 22} shadow={0.25} />;
      })}
      <Svg z={140} op={clamp((t - c0) / 0.15)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))'}}>
          <rect x={150} y={1050} width={780} height={200} rx={40} fill="rgba(10,14,24,0.78)" stroke={GOLD} strokeWidth={6} />
          <text x={540} y={1180} fontSize={120} fill={GOLD}>~{n}.000 CHIẾC</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 11: 400+ a day -- bikes stream across
const Num2: F = ({t}) => {
  const a = CUT.num2, h = w('num2', 4) - 0.05;
  return (
    <Shot t={t} id="num2" look="blue" wipe="left" push={15} titles={[[a + 0.04, 'MỖI NGÀY', 160], [h, 'HƠN 400 CHIẾC', 150, 'gold']]}>
      <Glow x={540} y={880} r={560} col="rgba(140,190,255,0.4)" />
      {Array.from({length: 18}, (_, i) => {
        const lane = i % 3, sp = 900 + lane * 250, x0 = 1300 + (i * 211) % 900;
        const x = ((x0 - (t - a) * sp) % 1700 + 1700) % 1700 - 300;
        return <P key={i} n="ex135_s" w={[260, 220, 300][lane]} x={x} y={[760, 900, 1080][lane]} z={[-120, -40, 60][lane]} shadow={0.3} op={clamp((t - a - i * 0.04) / 0.2)} />;
      })}
    </Shot>
  );
};
// 12: not because of the spec sheet
const Turn: F = ({t}) => {
  const a = CUT.turn, x = w('turn', 5) - 0.05, k = out((t - x) / 0.35);
  const lines = ['135 PHÂN KHỐI', 'CÔN TAY · 5 SỐ', 'ĐĨA TRƯỚC · ĐĨA SAU', 'LÀM MÁT DUNG DỊCH'];
  return (
    <Shot t={t} id="turn" look="white" wipe="up" floorY={1300} push={20} titles={[[a + 0.04, 'ANH EM NHỚ NÓ', 140, 'ink'], [x, 'KHÔNG PHẢI VÌ THÔNG SỐ', 98, 'orange']]}>
      <Svg z={40}>
        <g transform={`translate(540 880) rotate(${-4 + 10 * k}) translate(${260 * k} ${120 * k})`} opacity={1 - 0.5 * k}>
          <rect x={-360} y={-330} width={720} height={660} rx={24} fill="#fff" stroke="#c9d0da" strokeWidth={4} style={{filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.18))'}} />
          <text x={-300} y={-240} fontFamily={fontFamily} fontWeight={900} fontSize={54} fill="#14181f">THÔNG SỐ</text>
          {lines.map((s, i) => (
            <g key={s}><rect x={-300} y={-170 + i * 120} width={600} height={4} fill="#e1e6ec" /><text x={-300} y={-110 + i * 120} fontFamily={fontFamily} fontWeight={700} fontSize={44} fill="#3a414c">{s}</text></g>
          ))}
        </g>
        {t > x ? <line x1={180} y1={1180} x2={180 + 720 * k} y2={560} stroke={RED} strokeWidth={22} strokeLinecap="round" /> : null}
      </Svg>
    </Shot>
  );
};
// 13: the feeling -- squeeze the clutch (3D lever pulls), click into gear, the engine screams (tacho)
const Feel: F = ({t}) => {
  const a = CUT.feel, b1 = w('feel', 4) - 0.05, b2 = w('feel', 6) - 0.05, b3 = w('feel', 8) - 0.05, e = endOf('feel');
  const on = (t0: number, t1: number) => clamp((t - t0) / 0.08) * (1 - clamp((t - t1) / 0.08));
  const sq = Math.sin(clamp((t - b1) / 0.6) * Math.PI);
  const rpm = t < b3 ? 1 : 1 + 9.5 * out((t - b3) / 0.5) + 0.4 * Math.sin(t * 50);
  return (
    <Shot t={t} id="feel" look="dark" wipe="circle" push={20} cx={shake(t, b2, 10) + (t > b3 ? 3 * Math.sin(t * 90) : 0)}
      titles={[[a + 0.04, 'MÀ VÌ CẢM GIÁC', 125, 'gold'], [b1, 'BÓP CÔN', 170, 'gold'], [b2, 'VÀO SỐ', 170, 'gold'], [b3, 'NGHE MÁY GÀO', 135, 'orange']]}>
      <Glow x={540} y={880} r={560} col={t < b3 ? 'rgba(200,215,240,0.3)' : 'rgba(255,90,50,0.5)'} />
      <P n="ex135" w={980} x={540} y={900} shadow={0.6} op={on(a, b1)} rim={0.6} />
      <P n="tayco" w={1000} x={560} y={880} shadow={0.6} op={on(b1, b2)} rx={6 * sq} ry={-10 * sq} />
      <PC n="canso" w={760} x={540} y={880} shadow={0.6} op={on(b2, b3)} rz={t > b2 ? -12 * Math.sin(clamp((t - b2) / 0.35) * Math.PI) : 0} />
      {t > b3 - 0.1 ? <Tacho t={t} x={540} y={880} w={820} rpm={rpm} /> : null}
    </Shot>
  );
};
// 14: learner stall in the alley -- the rider dumps the clutch, the bike lurches, he flies forward, it dies
const Feel2: F = ({t}) => {
  const a = CUT.feel2, go = w('feel2', 5) - 0.05, jolt = w('feel2', 9) - 0.05, off = w('feel2', 13) - 0.05, e = endOf('feel2');
  const dx = t < go ? 0 : t < jolt ? 110 * io((t - go) / Math.max(0.2, jolt - go)) : 110 + 25 * Math.exp(-(t - jolt) * 6) * Math.sin((t - jolt) * 30);
  const dim = clamp((t - off) / 0.35), W = 900, B = 1200, x = 430 + dx;
  const h2 = (W * S.lai2[1]) / S.lai2[0];
  return (
    <Shot t={t} id="feel2" look="dark" wipe="left" push={20} cx={shake(t, jolt, 24)}
      titles={[[a + 0.04, 'MỚI TẬP, AI CŨNG TỪNG', 105, 'gold'], [jolt, 'KHỰNG!', 190, 'orange'], [off, 'TẮT MÁY', 170]]}
      photo={<Photo t={t} a={a} b={e} dim={0.4 + 0.3 * dim} x0={-160} x1={-60} />}>
      <Contact x={x} y={B - 10} w={W * 0.85} />
      <Rider pose={t < jolt ? 1 : 2} x={x} B={B} w={W} rz={t > jolt ? -3 * Math.exp(-(t - jolt) * 5) * Math.sin((t - jolt) * 25) : 0} shadow={0.6} filter={`brightness(${1 - 0.4 * dim})`} />
      <Svg z={60}>
        <Puff t={t} t0={jolt} x={x - W / 2 + 0.1 * W} y={B - 0.18 * h2} s={1.2} />
        <Puff t={t} t0={off} x={x - W / 2 + 0.1 * W} y={B - 0.18 * h2} s={0.8} />
        {[0, 1, 2].map((i) => {
          const k = clamp((t - jolt - 0.1 - i * 0.08) / 0.6);
          return t < jolt + 0.1 ? null : <Drop key={i} x={x - W / 2 + (0.72 + 0.06 * i) * W + 30 * k} y={B - h2 + 0.08 * h2 - 40 * k + i * 30} s={0.8} op={1 - k * 0.6} />;
        })}
      </Svg>
      {t > jolt ? <Tacho t={t} x={210} y={640} w={300} z={80} rpm={t < off ? 2.2 + 0.4 * Math.sin(t * 40) : 2.2 * (1 - out((t - off) / 0.5))} /> : null}
    </Shot>
  );
};
// 15: the 150 arrives -- stronger, fuel injection, more modern
const End: F = ({t}) => {
  const a = CUT.end, b1 = w('end', 4) - 0.05, b2 = w('end', 6) - 0.05, b3 = w('end', 8) - 0.05, e = endOf('end');
  return (
    <Shot t={t} id="end" look="red" wipe="up" push={35} drift={40} titles={[[a + 0.04, 'EXCITER 150', 160, 'white']]}
      over={<>
        <Pill t={t} t0={b1} t1={e} x={290} y={1230} text="MẠNH HƠN" bg="#14181f" size={42} />
        <Pill t={t} t0={b2} t1={e} x={790} y={1230} text="PHUN XĂNG" bg="#14181f" size={42} />
        <Pill t={t} t0={b3} t1={e} x={540} y={1330} text="HIỆN ĐẠI HƠN" bg="#14181f" size={42} />
      </>}>
      <Glow x={540} y={880} r={560} col="rgba(255,80,60,0.45)" />
      <Contact x={540} y={1150} w={820} />
      <P n="ex150" w={980} x={540 + 700 * (1 - out((t - a) / 0.5))} y={890} shadow={0.7} rim={0.6} sweep={sw(t, a + 0.4)} />
    </Shot>
  );
};
// 16: the payoff -- memories pile up (polaroids of so many first bikes), then the hero 135
const SNAP: {x: number; y: number; r: number; n: string; nw: number; photo?: string; px?: number; date: string; bg?: string}[] = [
  {x: 330, y: 760, r: -8, n: 'lai1', nw: 300, photo: 'ex135/hem.jpg', px: 0.3, date: "'11 06 02"},
  {x: 760, y: 700, r: 7, n: 'ex135', nw: 330, date: "'12 01 23"},
  {x: 520, y: 1000, r: -3, n: 'lai1', nw: 340, photo: 'ex135/hem.jpg', px: 0.8, date: "'11 09 15"},
  {x: 250, y: 1080, r: 9, n: 'ex135', nw: 320, bg: 'linear-gradient(180deg,#9cc4e8,#d9c79a)', date: "'13 04 30"},
  {x: 820, y: 1060, r: -10, n: 'ex135', nw: 320, photo: 'ex135/hem.jpg', px: 0.5, date: "'12 08 08"},
];
const End2: F = ({t}) => {
  const a = CUT.end2, c = w('end2', 1) - 0.05, la = w('end2', 11) - 0.05, k = out((t - a) / 0.5), r = back((t - la) / 0.4);
  const away = out((t - la) / 0.35), hero = clamp((t - la) / 0.2);
  return (
    <Shot t={t} id="end2" look="dark" wipe="circle" push={50} titles={[[a + 0.04, 'NHƯNG', 170], [c, 'CHIẾC CÔN TAY ĐẦU ĐỜI', 100, 'gold'], [la, 'LÀ CON 135', 170, 'gold']]}>
      <Glow x={540} y={880} r={620} col="rgba(240,200,110,0.45)" op={0.5 + 0.5 * hero} />
      <P n="ex150" w={760} x={540 - 900 * k} y={880} z={-200} op={(1 - k) * 0.9} filter="brightness(0.6)" />
      {SNAP.map((sn, i) => {
        const t0 = c + 0.1 + i * 0.3, d = out((t - t0) / 0.3);
        if (t < t0) return null;
        return <Polaroid key={i} x={sn.x + (sn.x - 540) * 1.6 * away} y={sn.y - 300 * (1 - d) + (sn.y - 880) * 1.6 * away} w={380} rot={sn.r + 12 * (1 - d)} z={i * 4} s={1.25 - 0.25 * d} op={clamp(d * 3) * (1 - away)} n={sn.n} nw={sn.nw} photo={sn.photo} px={sn.px} bg={sn.bg} date={sn.date} />;
      })}
      {t > la ? <Contact x={540} y={1160} w={820} op={hero} /> : null}
      {t > la ? <P n="ex135" w={980 * (0.8 + 0.2 * clamp(r, 0, 1.15))} x={540} y={900} z={40} op={hero} shadow={0.7} rim={0.9} sweep={sw(t, la + 0.1, 0.7)} /> : null}
    </Shot>
  );
};
// 17: comment prompt -- comments fly up
const CMTS = ['Ex 135 đời 2011 đây!', 'Côn tay đầu đời: Ex 135', 'Từ Wave lên thẳng 135', 'Giờ vẫn giữ con 135 zin', 'Tập côn tắt máy giữa ngã tư', 'Ex 135 GP xanh, nhớ ghê'];
const Vote: F = ({t}) => {
  const a = CUT.vote, v2 = at('vote2') - 0.05, e = endOf('vote');
  return (
    <Shot t={t} id="vote" look="navy" wipe="up" push={15} titles={[[a + 0.04, 'CHIẾC CÔN TAY ĐẦU TIÊN?', 100, 'gold'], [v2, 'BÌNH LUẬN ĐI', 160, 'gold']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.35)" />
      <Contact x={540} y={1110} w={760} />
      <P n="ex135" w={900} x={540} y={860} shadow={0.6} rim={0.6} filter={`brightness(${1 - 0.35 * clamp((t - v2) / 0.4)})`} />
      <Svg z={120}>
        {CMTS.map((m, i) => {
          const t0 = a + 0.4 + i * 0.5, d = t - t0;
          if (d < 0 || t > e + 0.4) return null;
          const y = 1250 - 260 * d, op = clamp(d / 0.2) * (1 - clamp((d - 2.2) / 0.5)), wd = m.length * 19 + 130, x = i % 2 ? 900 - wd : 60;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${clamp(back(d / 0.3), 0, 1.1)})`} opacity={op} fontFamily={fontFamily}>
              <rect x={0} y={-48} width={wd} height={96} rx={48} fill="#fff" style={{filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.35))'}} />
              <circle cx={48} cy={0} r={30} fill={[BLUE, RED, GOLD, GREEN, GREY, BLUE][i]} />
              <text x={92} y={12} fontWeight={700} fontSize={34} fill="#14181f">{m}</text>
            </g>
          );
        })}
      </Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, hook2: Hook2, loop: Loop, s1: S1, s1b: S1b, anh: Anh, spec: Spec, spec2: Spec2, price: Price, num: Num, num2: Num2, turn: Turn, feel: Feel, feel2: Feel2, end: End, end2: End2, vote: Vote};

export const Ex135: React.FC<{guides?: boolean}> = ({guides}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#090c11', overflow: 'hidden'}}>
      {IDS.map((id) => {
        const X = C[id];
        return t >= CUT[id] && t < endOf(id) + 0.34 ? <X key={id} t={t} /> : null;
      })}
      <Subtitle t={t} phrases={V.phrases} upcoming="#dfe4ea" />
      {guides ? <SafeGuides /> : null}
      <Audio src={staticFile('voice/ex135.mp3')} />
      <Audio src={staticFile('audio/ex135_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
