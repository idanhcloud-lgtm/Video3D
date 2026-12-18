import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Contact, Debris, Pill, Sprite, Stage, Title, Turn, back, clamp, io, key, lin, out, type DebrisItem, type Look, type SpriteProps, type Tone, type View} from '../common/Fx25';
import common from '../data/common25Sprites.json';
import {DepthCard} from '../common/DepthCard';
import {makeVoice} from '../common/voice';
import voice from '../data/curoa25Voice.json';
import sizes from '../data/curoa25Sprites.json';
import {fontFamily} from '../theme';

// "Vì sao xe ga chạy dây curoa mà không dùng sên" 2.5D. Voice = user's recording at x1.2 (scripts/curoa25.md).
// Sprites = ChatGPT sheets on #00FF00 cut by tools/green_cut.py into public/curoa25/. The green tick is drawn in SVG
// (a green badge does not survive the green-screen cut).
const V = makeVoice(voice);
const {at, word: w} = V;
export const CUROA25_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', INK = '#14181f', GOLD = '#d9a032', LIME = '#c6f432';
const S = sizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`curoa25/${n}.png`} size={S[n]} {...r} />;
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
type F = React.FC<{t: number}>;
const CS = common as unknown as Record<string, [number, number]>;
const DEB: DebrisItem[] = ['tan', 'longden', 'bulong', 'loxo', 'bacdong', 'gioang'].map((n) => ({src: `common25/${n}.png`, size: CS[n]}));
const NOI: View[] = [0, 30, 60, 90].map((deg) => ({src: `common25/noi${deg}.png`, size: CS[`noi${deg}`], deg}));

const CUT = {
  hook: 0, open: at('open') - 0.02, two: at('two') - 0.02, vbelt: at('vbelt') - 0.02, rev: at('rev') - 0.02, push: at('push') - 0.02,
  drop: at('drop') - 0.02, smooth: at('smooth') - 0.02, key: at('key') - 0.02, chain: at('chain') - 0.02, need: at('need') - 0.02,
  gain: at('gain') - 0.02, lose: at('lose') - 0.02, l2: at('l2') - 0.02, l3: at('l3') - 0.02, vote: at('vote') - 0.02,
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
const Mark: React.FC<{t: number; t0: number; x: number; y: number; ok: boolean; s?: number}> = ({t, t0, x, y, ok, s = 1.2}) =>
  t < t0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${back((t - t0) / 0.3) * s})`} style={{filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.4))'}}>
      <circle r={62} fill={ok ? GREEN : RED} stroke="#fff" strokeWidth={9} />
      <path d={ok ? 'M-28 2 L-8 24 L30 -22' : 'M-24 -24 L24 24 M24 -24 L-24 24'} stroke="#fff" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; col?: string; k?: number}> = ({x1, y1, x2, y2, col = LIME, k = 1}) => {
  if (k <= 0.01) return null;
  const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k, a = Math.atan2(ey - y1, ex - x1), h = 34;
  return (
    <g style={{filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.35))'}}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * h * 0.6} y2={ey - Math.sin(a) * h * 0.6} stroke={col} strokeWidth={16} strokeLinecap="round" />
      <path d={`M${ex} ${ey} L${ex - h * Math.cos(a - 0.5)} ${ey - h * Math.sin(a - 0.5)} L${ex - h * Math.cos(a + 0.5)} ${ey - h * Math.sin(a + 0.5)} Z`} fill={col} />
    </g>
  );
};

// ---------- CVT diagram, top view: front pulley left, rear right, belt wrapped on both ----------
// u = 0: low gear (small on the front, big on the rear); u = 1: high gear.
const beltPath = (x1: number, x2: number, y: number, r1: number, r2: number) => {
  const d = x2 - x1, b = Math.asin((r1 - r2) / d), s = Math.sin(b), c = Math.cos(b);
  const p = (x: number, r: number, up: boolean) => [x + r * s, y + (up ? -1 : 1) * r * c].map((v) => v.toFixed(1)).join(' ');
  return `M${p(x1, r1, true)} L${p(x2, r2, true)} A${r2} ${r2} 0 ${b < 0 ? 1 : 0} 1 ${p(x2, r2, false)} L${p(x1, r1, false)} A${r1} ${r1} 0 ${b > 0 ? 1 : 0} 1 ${p(x1, r1, true)} Z`;
};
const Pulley: React.FC<{x: number; y: number; R: number; spin: number; rear?: boolean}> = ({x, y, R, spin, rear}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={R} fill="url(#metal)" stroke="#5b6573" strokeWidth={6} />
    <g transform={`rotate(${spin})`}>
      {Array.from({length: rear ? 6 : 12}, (_, i) => (rear
        ? <circle key={i} cx={R * 0.55 * Math.cos((i * Math.PI) / 3)} cy={R * 0.55 * Math.sin((i * Math.PI) / 3)} r={R * 0.11} fill="#4a525e" />
        : <path key={i} d={`M0 0 Q${R * 0.5} ${-R * 0.18} ${R * 0.86} ${-R * 0.06}`} stroke="#8d97a5" strokeWidth={8} fill="none" transform={`rotate(${i * 30})`} />))}
    </g>
    <circle r={R * 0.17} fill="#b98a3e" stroke="#6d5426" strokeWidth={5} />
  </g>
);
const Cvt: React.FC<{t: number; u: number; y?: number; labels?: number}> = ({t, u, y = 860, labels = 0}) => {
  const x1 = 330, x2 = 770, r1 = 70 + 85 * u, r2 = 165 - 80 * u;
  const spin1 = t * 400, spin2 = (t * 400 * r1) / r2;
  return (
    <>
      <defs>
        <radialGradient id="metal" cx="40%" cy="35%" r="75%"><stop offset="0%" stopColor="#f4f6f9" /><stop offset="60%" stopColor="#aab3bf" /><stop offset="100%" stopColor="#6c7684" /></radialGradient>
      </defs>
      <Pulley x={x1} y={y} R={180} spin={spin1} />
      <Pulley x={x2} y={y} R={180} spin={spin2} rear />
      <path d={beltPath(x1, x2, y, r1, r2)} fill="none" stroke="#1d2026" strokeWidth={22} strokeLinejoin="round" />
      <path d={beltPath(x1, x2, y, r1, r2)} fill="none" stroke="#4b515b" strokeWidth={6} strokeDasharray="10 14" strokeDashoffset={-t * 300} />
      {labels > 0 ? (
        <g opacity={clamp(labels)} fontFamily={fontFamily} fontWeight={800} fontSize={40} textAnchor="middle">
          <text x={x1} y={y + 245} fill="#fff">NỒI TRƯỚC</text>
          <text x={x2} y={y + 245} fill="#fff">NỒI SAU</text>
        </g>
      ) : null}
    </>
  );
};

// ---------- cross-section of the front pulley: two cone faces, V-belt between them ----------
// g = 0: faces open, belt low (near the shaft); g = 1: faces closed, belt pushed out to the rim.
const Section: React.FC<{g: number; y0?: number}> = ({g, y0 = 1160}) => {
  const cx = 540, top = y0 - 560, gap = 120 - 85 * g;           // half-gap at the shaft
  const slope = 0.22;                                              // face opening per px of height
  const beltY = y0 - 150 - 330 * g, bh = 70;
  const halfAt = (y: number) => gap + (y0 - y) * slope;
  const L = `M${cx - 330} ${top} L${cx - halfAt(top)} ${top} L${cx - gap} ${y0} L${cx - 330} ${y0} Z`;
  const R = `M${cx + 330} ${top} L${cx + halfAt(top)} ${top} L${cx + gap} ${y0} L${cx + 330} ${y0} Z`;
  const bt = halfAt(beltY - bh / 2), bb = halfAt(beltY + bh / 2);
  return (
    <>
      <defs>
        <linearGradient id="face" x1="0" x2="1"><stop offset="0%" stopColor="#7d8794" /><stop offset="55%" stopColor="#e9edf2" /><stop offset="100%" stopColor="#9aa4b1" /></linearGradient>
      </defs>
      <rect x={cx - 360} y={y0 - 18} width={720} height={36} rx={14} fill="#525b67" />
      <path d={L} fill="url(#face)" stroke="#4e5763" strokeWidth={6} />
      <path d={R} fill="url(#face)" stroke="#4e5763" strokeWidth={6} />
      <path d={`M${cx - bt} ${beltY - bh / 2} L${cx + bt} ${beltY - bh / 2} L${cx + bb} ${beltY + bh / 2} L${cx - bb} ${beltY + bh / 2} Z`} fill="#22262d" stroke="#0e1014" strokeWidth={5} />
    </>
  );
};

// A sprite rendered as real relief (three.js, src/common/DepthCard.tsx) laid over the shot; fades with the shot.
// Keep yaw within about +-0.5 rad: the back of the object has no image data.
const Card3D: React.FC<{t: number; id: Id; n: string; x: number; y: number; px: number; yaw: number; light: number; spin?: number}> = ({t, id, n, x, y, px, yaw, light, spin}) => {
  const a = CUT[id], b = endOf(id);
  const op = clamp((t - a) / 0.2) * (1 - clamp((t - b) / 0.14));
  if (op <= 0.002) return null;
  const cw = Math.round(px * 1.5), ch = Math.round((px * 1.5 * S[n][1]) / S[n][0] + px * 0.3);
  return (
    <div style={{position: 'absolute', left: x - cw / 2, top: y - ch / 2, width: cw, height: ch, opacity: op, filter: 'drop-shadow(0 26px 30px rgba(0,0,0,0.4))'}}>
      <DepthCard name={`curoa25/${n}`} size={S[n]} width={cw} height={ch} px={px} yaw={yaw} light={light} spin={spin} />
    </div>
  );
};

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; drift?: number; debris?: number; over?: React.ReactNode; children: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, drift = 0, debris = 0, over, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'hook';
  const clip = wipe === 'circle' ? `circle(${out(k) * 1450}px at 540px 880px)` : wipe === 'left' ? `inset(0 0 0 ${(1 - io(k)) * 100}%)` : wipe === 'up' ? `inset(${(1 - io(k)) * 100}% 0 0 0)` : undefined;
  const op = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.14));
  return (
    <AbsoluteFill>
      <Bg look={look} t={t} floorY={floorY} clip={first ? undefined : clip} op={wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1} />
      {titles.map(([t0, s, size = 130, tone], i) => (
        <Title key={s} t={t} t0={t0} t1={(i + 1 < titles.length ? titles[i + 1][0] - 0.03 : b + 0.04)} text={s} top={270 - (size - 110) * 0.28} size={size} tone={tone ?? (look === 'white' ? 'ink' : 'silver')} />
      ))}
      <Stage op={op} cz={first ? key(t, [[0, -30], [b, push]], lin) : key(t, [[a, -240], [a + 0.45, 0], [b, push]], out)} cx={cx + drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)} cy={-0.35 * drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)}>
        {debris ? <Debris t={t} items={DEB} seed={IDS.indexOf(id) + 1} near={debris} far={debris + 2} /> : null}
        {children}
      </Stage>
      {over}
    </AbsoluteFill>
  );
};

// 0: scooter vs manual bike facing each other, each shows its drive; then the belt alone with its two weak points
const Hook: F = ({t}) => {
  const s = w('hook', 6) - 0.05, h3 = at('hook3') - 0.05, m = at('hook4') - 0.05;
  const k = out((t - h3) / 0.45), e = out(t / 0.5), p1 = back((t - s) / 0.4), p2 = back((t - w('hook2', 3) + 0.05) / 0.4);
  return (
    <Shot t={t} id="hook" look="dark" titles={[[0, 'VÌ SAO XE GA', 140], [s, 'CUROA, KHÔNG SÊN?', 110, 'orange'], [h3, 'HAO CÔNG HƠN', 135, 'orange'], [m, 'MAU MÒN HƠN', 140, 'orange']]} cx={shake(t, w('hook3', 3), 10)}>
      <Glow x={540} y={860} r={540} col="rgba(255,150,80,0.35)" />
      {k < 1 ? <>
        <P n="xega" w={620} x={470 - 500 * (1 - e) - 900 * k} y={640} shadow={0.7} sweep={sw(t, 0.3)} />
        <P n="xeso" w={620} x={610 + 500 * (1 - e) + 900 * k} y={1050} shadow={0.7} sweep={sw(t, 0.8)} />
        {t > w('hook2', 3) - 0.05 ? <P n="sen" w={250 * clamp(p2, 0, 1.2)} x={190 - 900 * k} y={1130} z={40} shadow={0.5} rz={6} /> : null}
      </> : null}
      {t > s ? <P n="curoa" w={(250 + 350 * k) * clamp(p1, 0, 1.2)} x={890 - 350 * k} y={740 + 120 * k} z={40} rz={-8} shadow={0.6} sweep={sw(t, h3 + 0.2)} /> : null}
      <Svg z={120}>
        <Mark t={t} t0={w('hook3', 3)} x={790} y={700} ok={false} s={1} />
        <Mark t={t} t0={w('hook4', 1)} x={290} y={1030} ok={false} s={1} />
      </Svg>
    </Shot>
  );
};
const Open: F = ({t}) => {
  const a = CUT.open;
  return (
    <Shot t={t} id="open" look="blue" wipe="circle" push={30} drift={70} debris={2} titles={[[a + 0.04, 'MỞ LỐC NỒI', 145, 'gold']]}>
      <Glow x={540} y={860} r={540} col="rgba(120,180,255,0.45)" />
      <P n="locnoi" w={980} x={540} y={870} shadow={0.8} rim={0.7} sweep={sw(t, a + 0.35)} rx={key(t, [[a, 25], [a + 0.8, 0]], out)} />
    </Shot>
  );
};
const Two: F = ({t}) => {
  const a = CUT.two, f = at('front') - 0.05, r = at('rear') - 0.05;
  const hiF = t > f && t < r, hiR = t > r;
  return (
    <Shot t={t} id="two" look="white" wipe="left" floorY={1130} push={15} drift={40} titles={[[a + 0.04, 'HAI CÁI NỒI', 145, 'ink']]}
      over={<>
        <Card3D t={t} id="two" n="noisau" x={790} y={880} px={hiR ? 470 : 420} yaw={key(t, [[a, 0.45], [r, -0.1], [CUT.vbelt, -0.35]], io)} light={key(t, [[a, 2.4], [CUT.vbelt, 0.6]], io)} />
        <Pill t={t} t0={f} t1={CUT.vbelt} x={290} y={1215} text="NỒI TRƯỚC · ĐỘNG CƠ" bg={BLUE} size={38} />
        <Pill t={t} t0={r} t1={CUT.vbelt} x={790} y={1215} text="NỒI SAU · BÁNH XE" bg={RED} size={38} />
      </>}>
      <Contact x={290} y={1120} w={400} />
      <Contact x={790} y={1120} w={420} />
      <Turn views={NOI} angle={key(t, [[a, 90], [f + 0.3, 20], [r, 0]], io)} w={420} h={hiF ? 470 : 420} x={290} y={880} shadow={0.3} rim={0.4} />
    </Shot>
  );
};
const VBelt: F = ({t}) => {
  const a = CUT.vbelt, kp = w('vbelt', 5) - 0.05, k = out((t - kp) / 0.5);
  return (
    <Shot t={t} id="vbelt" look="dark" wipe="up" push={20} titles={[[a + 0.04, 'DÂY HÌNH CHỮ V', 125, 'gold'], [kp, 'KẸP GIỮA 2 MÁ NỒI', 105]]}>
      <Glow x={540} y={860} r={500} col="rgba(200,215,240,0.3)" />
      <P n="curoa" w={600} x={540} y={800 - 170 * k} rz={-6} shadow={0.6} op={1 - 0.75 * k} sweep={sw(t, a + 0.3)} />
      <Svg z={60} op={clamp((t - kp) / 0.3)}><Section g={0.55} /></Svg>
    </Shot>
  );
};
// throttle: rollers fly out
const Rev: F = ({t}) => {
  const a = CUT.rev, b = w('balls', 3) - 0.05, k = clamp((t - b) / 0.6);
  return (
    <Shot t={t} id="rev" look="navy" wipe="circle" push={30} drift={60} debris={2} titles={[[a + 0.04, 'VẶN GA', 160, 'gold'], [b, 'BI VĂNG RA', 150]]}
      over={<>
        <Card3D t={t} id="rev" n="noicat" x={540} y={880} px={540} yaw={key(t, [[a, -0.5], [b, 0.05], [CUT.push, 0.4]], io)} light={key(t, [[a, 2.6], [CUT.push, 0.5]], io)} spin={t < b ? 0 : 0.07 * Math.sin(t * 30) * (1 - k)} />
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {[-1, 0, 1].map((i) => <Arrow key={i} x1={640} y1={880 + i * 170} x2={900} y2={880 + i * 230} k={out((t - b - 0.1 * (i + 1)) / 0.4)} />)}
        </svg>
      </>}>
      <Glow x={540} y={860} r={520} col="rgba(255,190,120,0.4)" />
    </Shot>
  );
};
// faces close, belt climbs
const Push: F = ({t}) => {
  const a = CUT.push, kh = w('push', 5) - 0.1, cl = at('climb') - 0.05, g = io((t - kh) / 1.4);
  return (
    <Shot t={t} id="push" look="dark" wipe="left" push={15} titles={[[a + 0.04, 'ÉP MÁ NỒI KHÉP LẠI', 100, 'gold'], [cl, 'DÂY LEO LÊN VÒNG TO', 100]]}>
      <Svg z={40}>
        <Section g={g} />
        <Arrow x1={960} y1={1080} x2={760} y2={1080} col={LIME} k={out((t - a - 0.2) / 0.4) * (1 - clamp((t - cl - 0.6) / 0.3))} />
        <Arrow x1={540} y1={1010} x2={540} y2={700} col="#ffd45e" k={out((t - w('climb', 2)) / 0.6)} />
      </Svg>
      <P n="bi" w={170} x={975 - 100 * g} y={1000} z={60} shadow={0.4} />
    </Shot>
  );
};
// top view: belt climbs the front pulley and drops on the rear one = shifting up
const Drop: F = ({t}) => {
  const a = CUT.drop, g = w('gear', 4) - 0.1, u = io((t - a + 0.6) / 2.4);
  return (
    <Shot t={t} id="drop" look="blue" wipe="up" push={15} titles={[[a + 0.04, 'NỒI SAU: DÂY TỤT XUỐNG', 90], [at('gear') - 0.04, 'XE TỰ LÊN SỐ', 140, 'gold']]}
      over={<>
        <Pill t={t} t0={a + 0.2} t1={g} x={540} y={1210} text="SỐ THẤP" bg="#3a4352" size={44} />
        <Pill t={t} t0={g} t1={CUT.smooth} x={540} y={1210} text="SỐ CAO" bg={GREEN} size={48} />
      </>}>
      <Svg z={20}><Cvt t={t} u={u} labels={1} /></Svg>
    </Shot>
  );
};
// steps vs a smooth curve
const Smooth: F = ({t}) => {
  const a = CUT.smooth, k = clamp((t - a - 0.1) / 1.2);
  const X0 = 170, X1 = 910, Y0 = 1140, Y1 = 620, steps = [0, 0.28, 0.5, 0.7, 1];
  const stepPath = steps.slice(0, -1).map((s, i) => `${i ? 'L' : 'M'}${X0 + (X1 - X0) * s} ${Y0 - (Y0 - Y1) * (0.25 + 0.2 * i)} L${X0 + (X1 - X0) * steps[i + 1]} ${Y0 - (Y0 - Y1) * (0.25 + 0.2 * i)}`).join(' ');
  const curve = `M${X0} ${Y0 - (Y0 - Y1) * 0.2} C${X0 + 300} ${Y0 - (Y0 - Y1) * 0.35} ${X1 - 300} ${Y0 - (Y0 - Y1) * 0.85} ${X1} ${Y0 - (Y0 - Y1) * 0.98}`;
  return (
    <Shot t={t} id="smooth" look="white" wipe="circle" floorY={1300} push={10} titles={[[a + 0.04, 'KHÔNG MỘT CÚ GIẬT', 110, 'ink']]}>
      <Svg z={20}>
        <line x1={X0} y1={Y0 + 20} x2={X1 + 30} y2={Y0 + 20} stroke="#9aa4b1" strokeWidth={6} />
        <path d={stepPath} fill="none" stroke={RED} strokeWidth={14} strokeDasharray="2400" strokeDashoffset={2400 * (1 - k)} strokeLinejoin="round" opacity={0.85} />
        <path d={curve} fill="none" stroke={GREEN} strokeWidth={18} strokeDasharray="1200" strokeDashoffset={1200 * (1 - k)} strokeLinecap="round" />
        <g fontFamily={fontFamily} fontWeight={800} fontSize={46}>
          <text x={X1 + 20} y={Y0 - 50} fill={RED} textAnchor="end" opacity={clamp((k - 0.6) / 0.3)}>XE SỐ: GIẬT TỪNG CẤP</text>
          <text x={X0 + 10} y={Y1 - 10} fill={GREEN} opacity={clamp((k - 0.8) / 0.2)}>XE GA: MƯỢT</text>
        </g>
      </Svg>
    </Shot>
  );
};
const Key: F = ({t}) => {
  const a = CUT.key, s = w('key', 4) - 0.05;
  return (
    <Shot t={t} id="key" look="red" wipe="up" drift={60} debris={2} cx={shake(t, s, 12)} titles={[[a + 0.04, 'CHỖ SÊN CHỊU THUA', 115, 'white']]}>
      <Glow x={540} y={860} r={520} col="rgba(255,90,60,0.45)" />
      <P n="sen" w={760} x={540} y={880} rz={-6} shadow={0.7} rim={0.6} sweep={sw(t, a + 0.25)} filter={t > s ? `brightness(${1 - 0.25 * clamp((t - s) / 0.4)})` : ''} />
    </Shot>
  );
};
// the sprocket tries to grow and shrink and can't
const Chain: F = ({t}) => {
  const a = CUT.chain, n = w('chain', 3) - 0.05, f = at('fixed') - 0.05;
  const tryS = t > f ? 1 + 0.12 * Math.sin((t - f) * 9) * Math.exp(-(t - f) * 1.2) : 1;
  return (
    <Shot t={t} id="chain" look="white" wipe="left" floorY={1180} push={15} titles={[[a + 0.04, 'NHÔNG RĂNG CỐ ĐỊNH', 110, 'ink'], [f, 'KHÔNG TO, KHÔNG NHỎ', 110, 'orange']]}>
      <P n="dia" w={470} x={330} y={840} shadow={0.6} rz={t * 40} sweep={sw(t, n)} />
      <P n="nhong" w={260 * tryS} x={800} y={880} shadow={0.6} rz={t * 75} />
      <Svg z={80}><Mark t={t} t0={w('fixed', 5)} x={880} y={1060} ok={false} s={1} /></Svg>
    </Shot>
  );
};
const Need: F = ({t}) => {
  const a = CUT.need, h = w('need', 6) - 0.05, c = w('need', 9) - 0.05;
  return (
    <Shot t={t} id="need" look="dark" wipe="circle" push={25} drift={60} debris={2} titles={[[a + 0.04, 'MUỐN ĐỔI SỐ', 140], [h, 'PHẢI CÓ HỘP SỐ', 125, 'orange'], [c, '+ CẦN SỐ', 150, 'orange']]}>
      <Glow x={540} y={860} r={500} col="rgba(200,215,240,0.3)" />
      <P n="canso" w={720} x={540} y={880} shadow={0.7} rim={0.7} rz={t > c ? -8 * Math.sin(Math.min(1, (t - c) / 0.3) * Math.PI) : 0} sweep={sw(t, c)} />
    </Shot>
  );
};
const Gain: F = ({t}) => {
  const a = CUT.gain, g1 = at('g1') - 0.05, g2 = at('g2') - 0.05, tr = w('g2', 4) - 0.05;
  return (
    <Shot t={t} id="gain" look="blue" wipe="left" push={15} titles={[[a + 0.04, 'ĐƯỢC GÌ?', 165, 'gold']]}
      over={<>
        <Pill t={t} t0={g1} t1={CUT.lose} x={300} y={1210} text="KHÔNG SANG SỐ" bg={GREEN} size={40} />
        <Pill t={t} t0={g2} t1={CUT.lose} x={780} y={1210} text="CHẠY ÊM" bg={GREEN} size={40} />
      </>}>
      <P n="canso" w={400} x={300} y={880} shadow={0.6} op={t > g1 ? 0.55 : 0.9} filter={t > g1 ? 'grayscale(0.7)' : ''} />
      <P n="dau" w={190} x={780} y={880} shadow={0.6} op={t > tr ? 0.55 : 0.9} filter={t > tr ? 'grayscale(0.7)' : ''} />
      <Svg z={80}>
        <Mark t={t} t0={g1 + 0.1} x={390} y={1010} ok s={0.9} />
        <Mark t={t} t0={tr} x={860} y={1010} ok s={0.9} />
      </Svg>
    </Shot>
  );
};
const Lose: F = ({t}) => {
  const a = CUT.lose, l1 = at('l1') - 0.05;
  return (
    <Shot t={t} id="lose" look="orange" wipe="up" push={25} titles={[[a + 0.04, 'MẤT GÌ?', 165, 'white'], [l1, 'HAO XĂNG HƠN', 135, 'white']]}>
      <P n="xang" w={560} x={540 + 30 * Math.sin(t * 2)} y={880} shadow={0.7} sweep={sw(t, l1)} op={clamp((t - l1 + 0.3) / 0.3)} />
    </Shot>
  );
};
const L2: F = ({t}) => {
  const a = CUT.l2, th = w('l2', 8) - 0.05, km = Math.round(20000 * io((t - a) / 1.6));
  return (
    <Shot t={t} id="l2" look="dark" wipe="left" push={20} drift={50} debris={2} titles={[[a + 0.04, `~${km.toLocaleString('de-DE')} KM`, 130, 'gold'], [th, 'NÊN THAY DÂY', 140]]}
      over={<Card3D t={t} id="l2" n="dongho" x={520} y={820} px={560} yaw={key(t, [[a, 0.45], [CUT.l3, -0.3]], io)} light={key(t, [[a, 0.6], [CUT.l3, 2.5]], io)} />}>
      <Glow x={540} y={860} r={500} col="rgba(255,200,120,0.3)" />
      {t > th ? <P n="cole" w={230} x={850} y={1060} z={60} shadow={0.5} rz={-20 + 15 * back((t - th) / 0.4)} op={clamp((t - th) / 0.2)} /> : null}
    </Shot>
  );
};
const L3: F = ({t}) => {
  const a = CUT.l3, n = w('l3', 4) - 0.05;
  return (
    <Shot t={t} id="l3" look="red" wipe="circle" drift={50} debris={2} cx={shake(t, a + 0.15, 14)} titles={[[a + 0.04, 'DÂY ĐỨT', 165, 'white'], [n, 'LÀ NẰM ĐƯỜNG', 140, 'orange']]}>
      <Glow x={540} y={860} r={520} col="rgba(255,70,50,0.5)" />
      <P n="curoadut" w={680} x={540} y={900} rz={-5} shadow={0.7} rim={0.6} />
      {t > n ? <P n="canhbao" w={200} x={850} y={700} z={80} shadow={0.5} rz={6 * Math.sin(t * 8)} op={clamp((t - n) / 0.2)} /> : null}
    </Shot>
  );
};
const Vote: F = ({t}) => {
  const a = CUT.vote, v2 = at('vote2') - 0.05;
  const big1 = t < v2, k1 = back((t - a - 0.1) / 0.4), k2 = back((t - v2) / 0.4);
  return (
    <Shot t={t} id="vote" look="navy" wipe="up" push={10} titles={[[a + 0.04, 'ANH EM CHỌN?', 135, 'gold']]}>
      <P n="xega" w={big1 ? 540 : 480} x={390} y={640} shadow={0.6} sweep={sw(t, a + 0.2)} op={t < v2 ? 1 : 0.6} />
      <P n="xeso" w={big1 ? 480 : 540} x={700} y={1010} shadow={0.6} sweep={sw(t, v2)} op={t < v2 ? 0.6 : 1} />
      <Svg z={80}>
        <g fontFamily={fontFamily} fontWeight={800} textAnchor="middle">
          {t > a + 0.1 ? <g transform={`translate(835 640) scale(${clamp(k1, 0, 1.3)})`}><rect x={-160} y={-62} width={320} height={110} rx={55} fill={GREEN} stroke="#fff" strokeWidth={6} /><text y={16} fontSize={54} fill="#fff">ÊM · GÕ 1</text></g> : null}
          {t > v2 ? <g transform={`translate(270 1010) scale(${clamp(k2, 0, 1.3)})`}><rect x={-180} y={-62} width={360} height={110} rx={55} fill={BLUE} stroke="#fff" strokeWidth={6} /><text y={16} fontSize={54} fill="#fff">BỀN · GÕ 2</text></g> : null}
        </g>
      </Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, open: Open, two: Two, vbelt: VBelt, rev: Rev, push: Push, drop: Drop, smooth: Smooth, key: Key, chain: Chain, need: Need, gain: Gain, lose: Lose, l2: L2, l3: L3, vote: Vote};

export const Curoa25: React.FC<{guides?: boolean}> = ({guides}) => {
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
      <Audio src={staticFile('voice/curoa25.mp3')} />
      <Audio src={staticFile('audio/curoa25_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
