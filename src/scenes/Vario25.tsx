import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Contact, Debris, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, type DebrisItem, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import common from '../data/common25Sprites.json';
import curoaSizes from '../data/curoa25Sprites.json';
import {DepthCard} from '../common/DepthCard';
import {makeVoice} from '../common/voice';
import voice from '../data/vario25Voice.json';
import sizes from '../data/vario25Sprites.json';
import {fontFamily} from '../theme';

// "Vì sao dân chơi xe mê Vario" 2.5D: the Vario timeline in Vietnam (2016 private import, 2018 generation, 2022 official).
// Voice = user's recording at x1.2 (scripts/vario25.md). Bikes and parts = ChatGPT images on #00FF00 cut into public/vario25/.
const V = makeVoice(voice);
const {at, word: w} = V;
export const VARIO25_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', GOLD = '#e2b13c', GREY = '#8a93a0';
const S = sizes as unknown as Record<string, [number, number]>;
const CR = curoaSizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`vario25/${n}.png`} size={S[n]} {...r} />;
const PC: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`curoa25/${n}.png`} size={CR[n]} {...r} />;
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
type F = React.FC<{t: number}>;
const CS = common as unknown as Record<string, [number, number]>;
const DEB: DebrisItem[] = ['tan', 'longden', 'bulong', 'loxo', 'bacdong', 'gioang'].map((n) => ({src: `common25/${n}.png`, size: CS[n]}));

const CUT = {
  hook: 0, hook2: at('hook2') - 0.02, t1: at('t1') - 0.02, t1b: at('t1b') - 0.02, t1c: at('t1c') - 0.02, t1d: at('t1d') - 0.02,
  t2: at('t2') - 0.02, t2b: at('t2b') - 0.02, t2c: at('t2c') - 0.02, t2d: at('t2d') - 0.02, t2e: at('t2e') - 0.02,
  t3: at('t3') - 0.02, t3b: at('t3b') - 0.02, t3c: at('t3c') - 0.02, why: at('why') - 0.02, why3: at('why3') - 0.02, vote: at('vote') - 0.02,
};
type Id = keyof typeof CUT;
const IDS = Object.keys(CUT) as Id[];
const endOf = (id: Id) => {
  const i = IDS.indexOf(id);
  return i + 1 < IDS.length ? CUT[IDS[i + 1]] : V.duration + 2;
};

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

// ---------- the timeline 2016 -> 2018 -> 2022 (p = 0, 1, 2; fractional while sliding) ----------
const YEARS = ['2016', '2018', '2022'], TX = [210, 540, 870];
const Timeline: React.FC<{p: number; y?: number; op?: number; draw?: number}> = ({p, y = 1290, op = 1, draw = 1}) => {
  const xp = TX[0] + (TX[2] - TX[0]) * (p / 2);
  return (
    <Over op={op}>
      <g fontFamily={fontFamily} fontWeight={800} textAnchor="middle" style={{filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.45))'}}>
        <line x1={TX[0]} y1={y} x2={TX[0] + (TX[2] - TX[0]) * draw} y2={y} stroke="rgba(255,255,255,0.35)" strokeWidth={10} strokeLinecap="round" />
        <line x1={TX[0]} y1={y} x2={xp} y2={y} stroke={GOLD} strokeWidth={10} strokeLinecap="round" />
        {YEARS.map((s, i) => {
          const on = clamp(1 - Math.abs(p - i) * 1.5), seen = draw >= i / 2 - 0.01;
          return seen ? (
            <g key={s} transform={`translate(${TX[i]} ${y})`}>
              <circle r={18 + 10 * on} fill={p >= i - 0.05 ? GOLD : '#3a414c'} stroke="#fff" strokeWidth={6} />
              <text y={-44 - 10 * on} fontSize={40 + 22 * on} fill={on > 0.5 ? GOLD : '#e8ecf1'}>{s}</text>
            </g>
          ) : null;
        })}
      </g>
    </Over>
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
      <DepthCard name={`vario25/${n}`} size={S[n]} width={cw} height={ch} px={px} yaw={yaw} light={light} spin={spin} />
    </div>
  );
};

// Camera "zoom" onto one point of a bike sprite: focus (fx, fy) in sprite fractions lands on (X, Y) at width W.
type Pose = {w: number; x: number; y: number};
const focus = (n: string, fx: number, fy: number, W: number, X = 540, Y = 880): Pose => ({w: W, x: X - (fx - 0.5) * W, y: Y - (fy - 0.5) * W * (S[n][1] / S[n][0])});
const mix = (a: Pose, b: Pose, k: number): Pose => ({w: a.w + (b.w - a.w) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k});
const HOME: Pose = {w: 980, x: 540, y: 880};
// part positions on public/vario25/v150.png (fractions of the sprite)
const V150 = {head: [0.82, 0.32], tail: [0.1, 0.26], rear: [0.135, 0.775], front: [0.86, 0.775], shock: [0.17, 0.52], engine: [0.34, 0.73]} as const;

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; drift?: number; debris?: number; over?: React.ReactNode; children?: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, drift = 0, debris = 0, over, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'hook';
  const clip = wipe === 'circle' ? `circle(${out(k) * 1450}px at 540px 880px)` : wipe === 'left' ? `inset(0 0 0 ${(1 - io(k)) * 100}%)` : wipe === 'up' ? `inset(${(1 - io(k)) * 100}% 0 0 0)` : undefined;
  const op = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.14));
  const oop = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.12));
  return (
    <AbsoluteFill>
      <Bg look={look} t={t} floorY={floorY} clip={first ? undefined : clip} op={wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1} />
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

// 1: the manual-bike crowd: a fully modded Exciter 150
const Hook: F = ({t}) => {
  const v = w('hook', 5) - 0.05, cs = w('hook', 8) - 0.05;
  return (
    <Shot t={t} id="hook" look="dark" push={60} drift={50} debris={2} titles={[[0, 'VÌ SAO DÂN CHƠI', 125], [v, 'CHỈ MÊ XE SỐ', 140, 'orange']]}>
      <Glow x={540} y={880} r={540} col="rgba(255,120,80,0.35)" />
      <Contact x={540} y={1150} w={760} />
      <P n="exciter" w={960} x={540 - 300 * (1 - out(t / 0.5))} y={880} shadow={0.7} rim={0.6} sweep={sw(t, 0.25)} op={clamp(t / 0.25)} />
      {t > cs ? <PC n="canso" w={330 * clamp(back((t - cs) / 0.4), 0, 1.2)} x={850} y={1110} z={80} rz={-10} shadow={0.5} /> : null}
    </Shot>
  );
};
// 2: the Vario 160 slides in; punch-in on "Vario"
const Hook2: F = ({t}) => {
  const a = CUT.hook2, v = w('hook2', 6) - 0.04, p = out((t - v) / 0.25);
  return (
    <Shot t={t} id="hook2" look="navy" wipe="left" push={20} cx={shake(t, v, 12)} titles={[[a + 0.04, 'XUỐNG TIỀN', 140], [v, 'VARIO?', 190, 'gold']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.45)" />
      <Contact x={540} y={1170} w={780} />
      <P n="v160" w={960 * (1 + 0.1 * p)} x={540 + 700 * (1 - out((t - a) / 0.45))} y={900} shadow={0.7} rim={0.7} sweep={sw(t, v)} />
    </Shot>
  );
};
// 3: 2016 -- the year and the timeline
const T1: F = ({t}) => {
  const a = CUT.t1, y = w('t1', 4) - 0.05, k = out((t - y) / 0.4);
  return (
    <Shot t={t} id="t1" look="dark" wipe="up" push={30} drift={40} debris={2} titles={[[a + 0.04, 'CHUYỆN BẮT ĐẦU', 120]]}
      over={<Timeline p={0} draw={io((t - a - 0.1) / 0.6)} />}>
      <Glow x={540} y={880} r={520} col="rgba(230,180,80,0.35)" />
      <P n="v150cu" w={900} x={540} y={900} op={0.22} filter="brightness(0.6) blur(2px)" z={-200} />
      <Svg z={60} op={clamp((t - y) / 0.15)}>
        <text x={540} y={960} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={300 * (0.8 + 0.2 * back((t - y) / 0.4))} fill={GOLD} style={{filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.55))'}} opacity={k}>2016</text>
      </Svg>
    </Shot>
  );
};
// 4: a shipping container opens, the first Vario 150 rolls out
const T1b: F = ({t}) => {
  const a = CUT.t1b, r = w('t1b', 2) - 0.05, ind = w('t1b', 7) - 0.05, k = io((t - r) / 1.1);
  return (
    <Shot t={t} id="t1b" look="blue" wipe="circle" push={20} titles={[[a + 0.04, 'NHẬP TƯ NHÂN', 135], [ind, 'TỪ INDONESIA', 125, 'orange']]}>
      <Glow x={540} y={860} r={520} col="rgba(255,170,90,0.35)" />
      <Contact x={540} y={1140} w={700} op={1 - 0.6 * k} />
      <P n="container" w={760 - 120 * k} x={540 - 160 * k} y={860 - 40 * k} z={-150 * k} shadow={0.7} op={1 - 0.45 * k} sweep={sw(t, a + 0.2)} />
      {t > r ? <>
        <Contact x={560 + 60 * k} y={1180} w={700 * k} />
        <P n="v150cu" w={220 + 680 * k} x={700 - 140 * k} y={900 + 110 * k} z={-200 + 300 * k} shadow={0.7 * k} rim={0.6} op={clamp((t - r) / 0.25)} />
      </> : null}
    </Shot>
  );
};
// 5: the price counts up to 70 million
const T1c: F = ({t}) => {
  const a = CUT.t1c, hit = w('t1c', 5) - 0.02, n = Math.round(70 * io((t - a) / Math.max(0.3, hit - a)));
  return (
    <Shot t={t} id="t1c" look="red" wipe="up" push={30} cx={shake(t, hit, 16)} titles={[[a + 0.04, 'GIÁ CÓ LÚC', 130, 'white']]}>
      <Glow x={540} y={880} r={520} col="rgba(255,80,60,0.45)" />
      <P n="v150cu" w={860} x={540} y={1000} op={0.35} filter="brightness(0.55)" z={-250} />
      <Svg z={80}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.5))'}}>
          <text x={540} y={900} fontSize={360 * (t > hit ? 1 + 0.08 * Math.exp(-(t - hit) * 6) : 1)} fill="#fff">{n}</text>
          <text x={540} y={1060} fontSize={120} fill="#ffd9a0">TRIỆU</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 6: rare and pricey -- spotlight on the bike
const T1d: F = ({t}) => {
  const a = CUT.t1d, g = w('t1d', 2) - 0.05, c = w('t1d', 7) - 0.05;
  return (
    <Shot t={t} id="t1d" look="dark" wipe="left" push={50} drift={50} titles={[[a + 0.04, 'HÀNG HIẾM', 150], [g, 'GIÁ CHÁT', 150, 'orange'], [c, 'CÓ CHẤT CHƠI', 135, 'gold']]}>
      <Glow x={540} y={820} r={560} col="rgba(255,230,190,0.4)" />
      <Contact x={540} y={1160} w={800} />
      <P n="v150cu" w={980} x={540} y={900} shadow={0.7} rim={0.9} sweep={sw(t, a + 0.3, 1.1)} />
    </Shot>
  );
};
// 7: 2018 -- the new generation appears out of the dark
const T2: F = ({t}) => {
  const a = CUT.t2, g = w('t2', 2) - 0.05, k = clamp((t - g) / 0.7);
  return (
    <Shot t={t} id="t2" look="dark" wipe="circle" push={40} drift={40} titles={[[a + 0.04, 'NĂM 2018', 160, 'gold'], [g, 'THẾ HỆ MỚI', 140]]}
      over={<Timeline p={key(t, [[a + 0.1, 0], [a + 0.7, 1]], io)} />}>
      <Glow x={540} y={860} r={560} col="rgba(150,200,255,0.4)" op={k} />
      <Contact x={540} y={1150} w={800} op={k} />
      <P n="v150" w={980} x={540} y={880} shadow={0.7 * k} rim={0.8 * k} filter={`brightness(${0.08 + 0.92 * k})`} sweep={sw(t, g + 0.3)} />
    </Shot>
  );
};
// 8: 56 bikes in the first batch, the camera cranes up over them
const FLEET = Array.from({length: 56}, (_, i) => ({row: Math.floor(i / 7), col: i % 7}));
const T2b: F = ({t}) => {
  const a = CUT.t2b, c0 = w('t2b', 4) - 0.05, c1 = w('t2b', 6) + 0.3, vn = w('t2b', 9) - 0.05;
  const shown = 56 * io((t - c0) / Math.max(0.4, c1 - c0)), n = Math.round(shown);
  const titles: T[] = [[a + 0.04, 'CHƯA ĐẦY 1 THÁNG', 115]];
  if (t > c0) titles.push([c0, `${Math.max(1, n)} CHIẾC`, 165, 'gold']);
  if (t > vn) titles.push([vn, 'ĐÃ VỀ VIỆT NAM', 130, 'gold']);
  return (
    <Shot t={t} id="t2b" look="navy" wipe="up" push={10} titles={titles}>
      <Glow x={540} y={900} r={600} col="rgba(120,170,255,0.35)" />
      {FLEET.map(({row, col}, i) => {
        const order = (7 - row) * 7 + col; // front rows first
        if (shown < order) return null;
        const k = back(clamp((shown - order) / 2, 0, 1)), d = 0.5 + 0.5 * (row / 7); // row 0 = back, 7 = front
        const rise = key(t, [[a, 0], [endOf('t2b'), -90]], io) * d;
        return <P key={i} n="v150_s" w={175 * d * clamp(k, 0, 1.1)} x={540 + (col - 3) * 138 * d + (row % 2) * 30 * d} y={560 + row * row * 9.5 + row * 20 + rise} shadow={0.25} />;
      })}
    </Shot>
  );
};
// 9: four beats -- pointed nose, LED headlight (3D), upswept tail, engine (3D)
const T2c: F = ({t}) => {
  const a = CUT.t2c, b1 = w('t2c', 2) - 0.05, b2 = w('t2c', 4) - 0.05, b3 = w('t2c', 7) - 0.05, e = endOf('t2c');
  const nose = focus('v150', V150.head[0], V150.head[1], 1900, 560, 820), tail = focus('v150', V150.tail[0], V150.tail[1], 1900, 520, 820);
  const pose = t < b2 ? mix(HOME, nose, out((t - a) / 0.3)) : mix(HOME, tail, out((t - b2) / 0.3));
  const bikeOp = t < b1 ? 1 : t < b2 ? 1 - clamp((t - b1) / 0.12) : t < b3 ? clamp((t - b2) / 0.1) : 1 - clamp((t - b3) / 0.12);
  return (
    <Shot t={t} id="t2c" look="dark" wipe="left" push={10} titles={[[a + 0.04, 'ĐẦU NHỌN', 150], [b1, 'ĐÈN LED', 150, 'gold'], [b2, 'ĐUÔI VUỐT CAO', 130], [b3, 'MÁY BỐC', 160, 'orange']]}
      over={<>
        <Card3D t={t} t0={b1} t1={b2} n="den" x={540} y={860} px={820} yaw={key(t, [[b1, -0.45], [b2, 0.15]], io)} light={key(t, [[b1, 2.4], [b2, 0.8]], io)} />
        <Card3D t={t} t0={b3} t1={e} n="may" x={540} y={860} px={900} yaw={key(t, [[b3, 0.45], [e, -0.15]], io)} light={key(t, [[b3, 0.6], [e, 2.2]], io)} />
      </>}>
      <Glow x={540} y={860} r={560} col="rgba(200,215,240,0.3)" />
      <P n="v150" w={pose.w} x={pose.x} y={pose.y} op={bikeOp} rim={0.5} sweep={sw(t, t < b2 ? a + 0.2 : b2 + 0.2, 0.6)} />
    </Shot>
  );
};
// 10: zoom on the rear wheel -> gold wheel spins in 3D -> titanium bolts fall in
const T2d: F = ({t}) => {
  const a = CUT.t2d, m = w('t2d', 2) - 0.05, o = w('t2d', 4) - 0.05, e = endOf('t2d');
  const pose = mix(HOME, focus('v150', V150.rear[0], V150.rear[1], 2400), out((t - a) / 0.35));
  const bikeOp = 1 - clamp((t - m) / 0.12);
  const fall = (i: number) => out((t - o - i * 0.12) / 0.55);
  return (
    <Shot t={t} id="t2d" look="navy" wipe="up" push={10} titles={[[a + 0.04, 'DÂN ĐỘ', 160, 'gold'], [m, 'THAY MÂM', 150, 'gold'], [o, 'ỐC TITAN', 160, 'orange']]}
      over={<>
        <Card3D t={t} t0={m} t1={e} n="mam" x={540} y={830} px={620} yaw={key(t, [[m, 0.5], [e, 0.1]], io)} light={key(t, [[m, 2.5], [e, 0.9]], io)} spin={-(t - m) * 2.2} />
        {[0, 1, 2].map((i) => (t > o + i * 0.12 ? (
          <img key={i} src={staticFile('vario25/oc.png')} style={{position: 'absolute', width: 300 - i * 40, left: [160, 640, 420][i], top: -300 + (1180 - [0, 60, 120][i] + 300) * fall(i), transform: `rotate(${(1 - fall(i)) * 140 * (i % 2 ? 1 : -1)}deg)`, filter: 'drop-shadow(0 18px 18px rgba(0,0,0,0.45))'}} />
        ) : null))}
      </>}>
      <Glow x={540} y={860} r={560} col="rgba(255,200,90,0.4)" />
      <P n="v150" w={pose.w} x={pose.x} y={pose.y} op={bikeOp} rim={0.5} />
    </Shot>
  );
};
// 11: the Vietnamese mod style, copied in Indonesia
const T2e: F = ({t}) => {
  const a = CUT.t2e, h = w('t2e', 3) - 0.05;
  const X = 70, Y = 880 - (980 * S.v150[1]) / S.v150[0] / 2, sc = 980, sh = (980 * S.v150[1]) / S.v150[0];
  const pt = (p: readonly [number, number]) => [X + p[0] * sc, Y + p[1] * sh];
  const [rx, ry] = pt(V150.rear), [fx, fy] = pt(V150.front), [kx, ky] = pt(V150.shock);
  const c = (i: number) => out((t - a - 0.25 - i * 0.18) / 0.35);
  return (
    <Shot t={t} id="t2e" look="white" wipe="circle" floorY={1160} push={-30} titles={[[a + 0.04, 'THỢ INDONESIA', 130, 'ink'], [h, 'LÀM THEO KIỂU VIỆT', 110, 'orange']]}
      over={<>
        <Over>
          {[[kx, ky, 240, 640], [rx, ry, 250, 1230], [fx, fy, 830, 1230]].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * c(i)} y2={y1 + (y2 - y1) * c(i) * 0.92} stroke="#14181f" strokeWidth={5} strokeDasharray="10 8" opacity={c(i)} />
          ))}
        </Over>
        <Pill t={t} t0={a + 0.45} t1={endOf('t2e')} x={240} y={640} text="PHUỘC ĐỎ" bg={RED} size={40} />
        <Pill t={t} t0={a + 0.63} t1={endOf('t2e')} x={250} y={1230} text="MÂM VÀNG" bg="#b8892a" size={40} />
        <Pill t={t} t0={a + 0.81} t1={endOf('t2e')} x={830} y={1230} text="ỐC TITAN" bg="#5b3fb0" size={40} />
        <Pill t={t} t0={h + 0.1} t1={endOf('t2e')} x={760} y={560} text="KIỂU ĐỘ VIỆT NAM" bg={GREEN} size={42} />
      </>}>
      <Contact x={540} y={1150} w={820} />
      <P n="v150" w={980} x={540} y={880} shadow={0.6} />
    </Shot>
  );
};
// 12: end of 2022 -- the official Vario 160, stamp "CHÍNH HÃNG"
const T3: F = ({t}) => {
  const a = CUT.t3, v = w('t3', 7) - 0.05, st = w('t3', 9) - 0.04, k = back((t - st) / 0.3);
  return (
    <Shot t={t} id="t3" look="dark" wipe="left" push={50} drift={40} debris={2} cx={shake(t, st + 0.15, 12)} titles={[[a + 0.04, 'CUỐI NĂM 2022', 140, 'gold'], [v, 'VARIO 160', 165]]}
      over={<>
        <Timeline p={key(t, [[a + 0.1, 1], [a + 0.7, 2]], io)} />
        {t > st ? (
          <Over>
            <g transform={`translate(760 640) rotate(-10) scale(${2.2 - 1.2 * clamp(k, 0, 1.15)})`} opacity={clamp((t - st) / 0.1)}>
              <rect x={-230} y={-70} width={460} height={140} rx={18} fill="none" stroke={RED} strokeWidth={12} />
              <text y={30} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={84} fill={RED}>CHÍNH HÃNG</text>
            </g>
          </Over>
        ) : null}
      </>}>
      <Glow x={540} y={880} r={560} col="rgba(255,110,90,0.35)" />
      <Contact x={540} y={1160} w={820} />
      <P n="v160" w={1000} x={540 + 650 * (1 - out((t - a - 0.15) / 0.5))} y={900} rx={-6} shadow={0.7} rim={0.8} sweep={sw(t, v)} />
    </Shot>
  );
};
// 13: built in Vietnam, then the price: 70 crossed out -> ~52
const T3b: F = ({t}) => {
  const a = CUT.t3b, g = w('t3b', 4) - 0.05, n52 = w('t3b', 7) - 0.05, k = io((t - g) / 0.45), s = out((t - g - 0.3) / 0.4);
  return (
    <Shot t={t} id="t3b" look="blue" wipe="up" push={15} titles={[[a + 0.04, 'LẮP RÁP TRONG NƯỚC', 105], [g, 'GIÁ TỪ GẦN', 130, 'gold']]}>
      <Glow x={540} y={860} r={540} col="rgba(140,190,255,0.4)" />
      <P n="nhamay" w={900 - 420 * k} x={540 - 330 * k} y={860 + 260 * k} z={-200 * k} shadow={0.6} op={1 - 0.65 * k} sweep={sw(t, a + 0.2)} />
      {t > g ? (
        <Svg z={80}>
          <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" opacity={s} style={{filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.45))'}}>
            <text x={760} y={700} fontSize={90} fill="#c7cfda">70 TRIỆU</text>
            <line x1={560} y1={672} x2={560 + 400 * out((t - g - 0.5) / 0.3)} y2={672} stroke={RED} strokeWidth={14} strokeLinecap="round" />
            <text x={540} y={1010} fontSize={260 * (t > n52 ? 1 + 0.07 * Math.exp(-(t - n52) * 6) : 1)} fill={GOLD} opacity={clamp((t - n52 + 0.15) / 0.2)}>~52</text>
            <text x={540} y={1130} fontSize={100} fill="#fff" opacity={clamp((t - n52 + 0.15) / 0.2)}>TRIỆU</text>
          </g>
        </Svg>
      ) : null}
    </Shot>
  );
};
// 14: target on Gen Z men
const T3c: F = ({t}) => {
  const a = CUT.t3c, k = out((t - a - 0.05) / 0.35);
  return (
    <Shot t={t} id="t3c" look="red" wipe="circle" push={60} cx={shake(t, a + 0.3, 10)} titles={[[a + 0.04, 'NAM · GEN Z', 165, 'white']]}>
      <Glow x={540} y={880} r={540} col="rgba(255,90,60,0.45)" />
      <P n="v160" w={980} x={540} y={900} shadow={0.6} rim={0.6} />
      <Svg z={100}>
        <g transform={`translate(540 880) scale(${2.4 - 1.4 * k})`} opacity={k} stroke="#fff" strokeWidth={9} fill="none">
          <circle r={250} /><circle r={150} strokeWidth={6} />
          <line x1={-320} y1={0} x2={-170} y2={0} /><line x1={170} y1={0} x2={320} y2={0} /><line x1={0} y1={-320} x2={0} y2={-170} /><line x1={0} y1={170} x2={0} y2={320} />
        </g>
      </Svg>
    </Shot>
  );
};
// 15: summary -- three cards pop on each reason
const REASONS = [['vario25/v160.png', 'DÁNG THỂ THAO', 0], ['vario25/may.png', 'MÁY BỐC', 3], ['vario25/mam.png', 'DỄ ĐỘ', 6]] as const;
const Why: F = ({t}) => {
  const a = CUT.why;
  return (
    <Shot t={t} id="why" look="navy" wipe="left" push={15} titles={[[a + 0.04, 'TÓM LẠI', 150], [w('why', 7) - 0.05, 'VÌ 3 THỨ', 165, 'gold']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.35)" />
      <Svg z={40}>
        {REASONS.map(([src, label, wi], i) => {
          const t0 = w('why2', wi) - 0.05, k = back((t - t0) / 0.35), y = 520 + i * 270, on = t > t0;
          return (
            <g key={label} transform={`translate(540 ${y + 110}) scale(${on ? clamp(k, 0, 1.1) : 0.96})`} opacity={on ? 1 : 0.35}>
              <rect x={-430} y={-110} width={860} height={220} rx={36} fill={on ? '#ffffff' : 'rgba(255,255,255,0.12)'} stroke={on ? GOLD : 'rgba(255,255,255,0.4)'} strokeWidth={6} />
              <circle cx={-360} cy={0} r={44} fill={on ? GOLD : '#3a414c'} />
              <text x={-360} y={22} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={60} fill="#fff">{i + 1}</text>
              {on ? <image href={staticFile(src)} x={-310} y={-85} width={250} height={170} preserveAspectRatio="xMidYMid meet" /> : null}
              {on ? <text x={-45} y={20} fontFamily={fontFamily} fontWeight={900} fontSize={50} fill="#14181f">{label}</text> : null}
            </g>
          );
        })}
      </Svg>
    </Shot>
  );
};
// 16: both bikes -- handy like a scooter, the feel of a bike for riders
const Why3: F = ({t}) => {
  const a = CUT.why3, c = w('why3', 6) - 0.05;
  return (
    <Shot t={t} id="why3" look="white" wipe="up" floorY={1200} push={70} drift={40} titles={[[a + 0.04, 'TIỆN NHƯ XE GA', 130, 'ink'], [c, 'CHẤT NHƯ XE CHƠI', 115, 'orange']]}>
      <Contact x={360} y={1050} w={560} z={-120} />
      <Contact x={650} y={1200} w={600} z={60} />
      <P n="v150" w={700} x={360 - 200 * (1 - out((t - a) / 0.5))} y={820} z={-120} shadow={0.5} />
      <P n="v160" w={700} x={650 + 250 * (1 - out((t - a - 0.1) / 0.5))} y={1000} z={60} shadow={0.6} sweep={sw(t, c)} />
    </Shot>
  );
};
// 17: question -- which one do you ride
const Vote: F = ({t}) => {
  const a = CUT.vote, n150 = w('vote', 5) - 0.05, n160 = w('vote', 8) - 0.05, v2 = at('vote2') - 0.05;
  const k1 = back((t - n150) / 0.4), k2 = back((t - n160) / 0.4), kb = back((t - v2) / 0.45);
  const hi1 = t > n150 && t < n160, hi2 = t > n160 && t < v2;
  return (
    <Shot t={t} id="vote" look="navy" wipe="circle" push={10} titles={[[a + 0.04, 'ANH EM ĐI ĐỜI NÀO?', 115, 'gold'], [v2, 'BÌNH LUẬN NHÉ', 140, 'gold']]}>
      <P n="v150" w={hi1 ? 640 : 590} x={400} y={640} shadow={0.6} op={hi2 ? 0.55 : 1} sweep={sw(t, n150)} />
      <P n="v160" w={hi2 ? 640 : 590} x={680} y={1020} shadow={0.6} op={hi1 ? 0.55 : 1} sweep={sw(t, n160)} />
      <Svg z={80}>
        <g fontFamily={fontFamily} fontWeight={800} textAnchor="middle">
          {t > n150 ? <g transform={`translate(830 700) scale(${clamp(k1, 0, 1.3)})`}><rect x={-160} y={-58} width={320} height={104} rx={52} fill={BLUE} stroke="#fff" strokeWidth={6} /><text y={16} fontSize={50} fill="#fff">150 NHẬP</text></g> : null}
          {t > n160 ? <g transform={`translate(345 1090) scale(${clamp(k2, 0, 1.3)})`}><rect x={-245} y={-58} width={490} height={104} rx={52} fill={RED} stroke="#fff" strokeWidth={6} /><text y={16} fontSize={50} fill="#fff">160 CHÍNH HÃNG</text></g> : null}
          {t > v2 ? (
            <g transform={`translate(860 1250) scale(${clamp(kb, 0, 1.2)})`}>
              <path d="M-90 -60 H90 A30 30 0 0 1 120 -30 V40 A30 30 0 0 1 90 70 H-10 L-60 115 L-50 70 H-90 A30 30 0 0 1 -120 40 V-30 A30 30 0 0 1 -90 -60 Z" fill="#fff" />
              {[-50, 0, 50].map((x) => <circle key={x} cx={x} cy={5} r={14} fill={GREY} />)}
            </g>
          ) : null}
        </g>
      </Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, hook2: Hook2, t1: T1, t1b: T1b, t1c: T1c, t1d: T1d, t2: T2, t2b: T2b, t2c: T2c, t2d: T2d, t2e: T2e, t3: T3, t3b: T3b, t3c: T3c, why: Why, why3: Why3, vote: Vote};

export const Vario25: React.FC<{guides?: boolean}> = ({guides}) => {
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
      <Audio src={staticFile('voice/vario25.mp3')} />
      <Audio src={staticFile('audio/vario25_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
