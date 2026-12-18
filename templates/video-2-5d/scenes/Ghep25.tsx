import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import {makeVoice} from '../common/voice';
import voice from '../data/ghep25Voice.json';
import sizes from '../data/ghep25Sprites.json';
import {fontFamily} from '../theme';

// "Ghép tủy: phá tủy cũ trước khi ghép" 2.5D (toolkit Fx25, same build as Xethai25). Voice = user's 12-17 at x1.2.
// Sprites = ChatGPT sheets on #00FF00 cut by tools/green_cut.py into public/ghep25/.
const V = makeVoice(voice);
const {at, word: w} = V;
export const GHEP25_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', INK = '#14181f', GOLD = '#d9a032';
const S = sizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`ghep25/${n}.png`} size={S[n]} {...r} />;
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
const hash = (i: number, k: number) => { const v = Math.sin((i + 1) * k) * 43758.5453; return v - Math.floor(v); };
type F = React.FC<{t: number}>;

const CUT = {
  hook: 0, real: at('real') - 0.02, light: at('light') - 0.02, why: at('why') - 0.02, press: at('press') - 0.05, three: at('three') - 0.02,
  cancer: at('cancer') - 0.02, two: at('two') - 0.02, sweep: at('sweep') - 0.02, guard: at('guard') - 0.02, chemo: at('chemo') - 0.03,
  day0: at('day0') - 0.02, root: at('root') - 0.02, gates: at('gates') - 0.02, g1: at('g1') - 0.03, iso: at('iso') - 0.02,
  g2: at('g2') - 0.02, bleed: at('bleed') - 0.02, g3: at('g3') - 0.03, fam: at('fam') - 0.02, care: at('care') - 0.02,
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
const Warn: React.FC<{t: number; t0: number; x: number; y: number}> = ({t, t0, x, y}) =>
  t < t0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${back((t - t0) / 0.3) * (1 + 0.06 * Math.sin(t * 10))})`} style={{filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.4))'}}>
      <path d="M0 -58 L58 44 H-58 Z" fill="#ffc21a" stroke="#fff" strokeWidth={8} strokeLinejoin="round" />
      <path d="M0 -22 V12" stroke={INK} strokeWidth={12} strokeLinecap="round" /><circle cy={30} r={7} fill={INK} />
    </g>
  );

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; ry?: number; over?: React.ReactNode; children: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, ry = 0, over, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'hook';
  const clip = wipe === 'circle' ? `circle(${out(k) * 1450}px at 540px 880px)` : wipe === 'left' ? `inset(0 0 0 ${(1 - io(k)) * 100}%)` : wipe === 'up' ? `inset(${(1 - io(k)) * 100}% 0 0 0)` : undefined;
  const op = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.14));
  return (
    <AbsoluteFill>
      <Bg look={look} t={t} floorY={floorY} clip={first ? undefined : clip} op={wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1} />
      {titles.map(([t0, s, size = 130, tone], i) => (
        <Title key={s} t={t} t0={t0} t1={(i + 1 < titles.length ? titles[i + 1][0] - 0.03 : b + 0.04)} text={s} top={270 - (size - 110) * 0.28} size={size} tone={tone ?? (look === 'white' ? 'ink' : 'silver')} />
      ))}
      <Stage op={op} cz={first ? key(t, [[0, -30], [b, push]], lin) : key(t, [[a, -240], [a + 0.45, 0], [b, push]], out)} cx={cx} ry={ry}>{children}</Stage>
      {over}
    </AbsoluteFill>
  );
};

// 0: the marrow inside a bone is broken down (red glow dies, bone goes grey)
const Hook: F = ({t}) => {
  const d = w('hook3', 0) - 0.05, k = clamp((t - d) / 1.2);
  return (
    <Shot t={t} id="hook" look="red" titles={[[0, 'MUỐN GHÉP TỦY', 140, 'white'], [d, 'PHÁ TỦY CŨ TRƯỚC', 120, 'orange']]} cx={shake(t, d + 0.1, 12)}>
      <Glow x={540} y={860} r={540} col="rgba(255,70,50,0.6)" op={1 - 0.8 * k} />
      <P n="bone" w={960} x={540} y={870} rz={-8} shadow={0.7} filter={k > 0.01 ? `grayscale(${0.85 * k}) brightness(${1 - 0.25 * k})` : ''} sweep={sw(t, 0.2)} />
      <Svg op={clamp((t - d) / 0.2)} z={60}>
        {Array.from({length: 14}, (_, i) => { const u = clamp((t - d - hash(i, 3.1) * 0.6) / 1.1); return u <= 0 ? null : <circle key={i} cx={360 + 360 * hash(i, 7.7) + 90 * u * (hash(i, 1.3) - 0.5)} cy={860 + 60 * (hash(i, 5.2) - 0.5) + 380 * u * u} r={12 + 12 * hash(i, 9.1)} fill="#b3261e" opacity={1 - u} />; })}
      </Svg>
    </Shot>
  );
};
const Real: F = ({t}) => {
  const a = CUT.real, s = w('real', 4) - 0.05, k = clamp((t - s) / 0.14);
  return (
    <Shot t={t} id="real" look="dark" push={20} titles={[[a + 0.04, 'NGHE VÔ LÝ…', 140]]}>
      <P n="bone" w={900} x={540} y={870} rz={-8} shadow={0.6} filter="grayscale(0.85) brightness(0.75)" />
      {k > 0 ? (
        <Svg z={120}><g transform={`translate(540 880) rotate(-12) scale(${1 + 1.4 * (1 - k)})`} opacity={k}>
          <rect x={-250} y={-95} width={500} height={190} rx={22} fill="none" stroke={RED} strokeWidth={16} />
          <text y={52} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={150} fill={RED}>LÀ THẬT</text>
        </g></Svg>
      ) : null}
    </Shot>
  );
};
// the transplant itself: a small bag, slow drops
const Light: F = ({t}) => {
  const a = CUT.light;
  return (
    <Shot t={t} id="light" look="white" wipe="circle" floorY={1180} push={20} titles={[[a + 0.04, 'LÚC GHÉP: NHẸ TÊNH', 115], [at('blood') - 0.04, 'NHƯ TRUYỀN MÁU', 130, 'orange']]}>
      <P n="ivbag" w={360} x={540} y={830} shadow={0.5} sweep={sw(t, a + 0.3)} rz={2 * Math.sin(t * 1.5)} />
      <Svg z={30}>{[0, 1, 2].map((i) => { const u = (t * 0.7 + i / 3) % 1; return <ellipse key={i} cx={540} cy={1120 + 130 * u} rx={11} ry={16} fill="#b3261e" opacity={Math.sin(Math.PI * u)} />; })}</Svg>
    </Shot>
  );
};
const Why: F = ({t}) => (
  <Shot t={t} id="why" look="navy" wipe="up" titles={[[CUT.why + 0.04, 'SAO PHẢI LIỀU?', 140, 'gold']]}>
    <Glow x={540} y={860} r={500} col="rgba(255,190,120,0.45)" />
    <P n="bone" w={560} x={300} y={960} rz={-14} shadow={0.6} filter="grayscale(0.8) brightness(0.8)" />
    <P n="ivbag" w={330} x={790} y={930} shadow={0.6} />
    <Svg z={80}><text x={540} y={760 + 10 * Math.sin(t * 4)} fontSize={300} fontFamily={fontFamily} fontWeight={800} fill="#ffd45e" stroke={INK} strokeWidth={10} paintOrder="stroke" textAnchor="middle" transform={`rotate(${6 * Math.sin(t * 3)} 540 660)`}>?</text></Svg>
  </Shot>
);
// marrow = a printing press
const Press: F = ({t}) => {
  const a = CUT.press, k = out((t - a - 0.2) / 0.6);
  return (
    <Shot t={t} id="press" look="blue" wipe="circle" titles={[[a + 0.04, 'TỦY XƯƠNG', 150], [w('press', 3) - 0.05, '= XƯỞNG IN', 150, 'gold']]}>
      <Glow x={540} y={860} r={520} col="rgba(120,180,255,0.45)" />
      <P n="bone" w={900} x={540} y={1060} rz={-6} shadow={0.6} op={1 - 0.5 * k} />
      <P n="press" w={560} x={540} y={760 + 200 * (1 - k)} z={60} op={clamp(k * 2)} shadow={0.8} sweep={sw(t, a + 0.6)} />
    </Shot>
  );
};
const Three: F = ({t}) => {
  const a = CUT.three, C3: [string, string, string, number, number][] = [['rbc', 'HỒNG CẦU · CHỞ OXY', RED, 240, at('red')], ['wbc', 'BẠCH CẦU · CHỐNG VI TRÙNG', BLUE, 540, at('white')], ['plt', 'TIỂU CẦU · CẦM MÁU', GOLD, 840, at('plt')]];
  return (
    <Shot t={t} id="three" look="white" wipe="left" floorY={1150} push={15} titles={[[a + 0.04, 'IN RA 3 LOẠI', 150, 'ink']]}
      over={C3.map(([n, s, col], i) => <Pill key={n} t={t} t0={C3[i][4] - 0.05} t1={CUT.cancer} x={540} y={1050 + i * 105} text={s} bg={col} fg={col === GOLD ? INK : '#fff'} size={44} />)}>
      <P n="press" w={430} x={540} y={600} shadow={0.6} />
      {C3.map(([n, , , x, t0]) => { const k = back((t - t0 + 0.05) / 0.4); return t < t0 - 0.05 ? null : <P key={n} n={n} w={220} x={540 + (x - 540) * clamp(k)} y={600 + 240 * clamp(k)} z={50} shadow={0.5} rz={20 * Math.sin(t * 2 + x)} />; })}
    </Shot>
  );
};
// broken press floods the frame with cancer cells
const Cancer: F = ({t}) => {
  const a = CUT.cancer, b = at('bad') - 0.05, c = at('crowd') - 0.05;
  return (
    <Shot t={t} id="cancer" look="red" wipe="up" cx={shake(t, b, 10)} titles={[[a + 0.04, 'UNG THƯ MÁU', 150, 'white'], [b, 'MÁY IN LỖI', 155, 'orange'], [c, 'CHIẾM CHỖ TẾ BÀO LÀNH', 95, 'white']]}>
      <P n="press" w={430} x={540 + 4 * Math.sin(t * 50) * (t > b ? 1 : 0)} y={600} shadow={0.6} />
      {Array.from({length: 16}, (_, i) => {
        const t0 = b + i * 0.13, u = clamp((t - t0) / 1.0);
        if (u <= 0) return null;
        return <P key={i} n="cancer" w={130 + 70 * hash(i, 2.7)} x={540 + (hash(i, 4.4) - 0.5) * 760 * out(u)} y={680 + (240 + 360 * hash(i, 8.1)) * out(u)} z={40} op={clamp(u * 4)} rz={360 * hash(i, 6.6) + 40 * u} shadow={0.4} />;
      })}
      {['rbc', 'wbc', 'plt'].map((n, i) => { const u = clamp((t - c) / 0.8); return <P key={n} n={n} w={150} x={260 + i * 280 + (i - 1) * 700 * u} y={1060 - 60 * u} op={1 - u} shadow={0.4} />; })}
    </Shot>
  );
};
const Two: F = ({t}) => (
  <Shot t={t} id="two" look="white" wipe="circle" floorY={1150} push={15} titles={[[CUT.two + 0.04, 'THAY MÁY MỚI', 140, 'ink'], [w('two', 7) - 0.05, 'LÀM 2 VIỆC', 150, 'orange']]}>
    <P n="press" w={460} x={540} y={760} shadow={0.6} sweep={sw(t, CUT.two + 0.3)} />
    <Svg z={60}>{[0, 1].map((i) => { const t0 = w('two', 8) + i * 0.15, k = back((t - t0) / 0.3); return t < t0 ? null : <g key={i} transform={`translate(${330 + i * 420} 1060) scale(${k})`}><circle r={70} fill={i ? BLUE : RED} stroke="#fff" strokeWidth={8} /><text y={30} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={86} fill="#fff">{i + 1}</text></g>; })}</Svg>
  </Shot>
);
const Sweep: F = ({t}) => {
  const a = CUT.sweep, s = w('sweep', 1), k = io((t - s) / 1.1);
  return (
    <Shot t={t} id="sweep" look="dark" wipe="left" titles={[[a + 0.03, '1. DẸP TẬN GỐC', 140, 'orange'], [w('sweep', 4) - 0.05, 'TẾ BÀO HỎNG CÒN SÓT', 100]]}>
      <Glow x={540} y={880} r={480} col="rgba(255,150,80,0.4)" />
      {Array.from({length: 9}, (_, i) => { const x0 = 250 + 75 * i, f = clamp((k * 900 + 150 - x0) / 140); return <P key={i} n="cancer" w={120 + 30 * hash(i, 3.3)} x={x0 + 700 * f} y={1010 + 70 * (hash(i, 5.5) - 0.5) - 200 * f} rz={300 * f} op={1 - f} shadow={0.4} />; })}
      <P n="broom" w={520} x={150 + 750 * k} y={880} rz={-22 + 14 * Math.sin(t * 9)} shadow={0.7} />
    </Shot>
  );
};
// the old guard (immune system) is sent off duty, then the donor bag arrives
const Guard: F = ({t}) => {
  const a = CUT.guard, off = w('guard', 9) - 0.05, d = at('donor') - 0.05, k = clamp((t - off) / 0.5), m = out((t - d) / 0.5);
  return (
    <Shot t={t} id="guard" look="blue" wipe="up" titles={[[a + 0.03, '2. ĐỘI BẢO VỆ CŨ', 120, 'gold'], [off, 'NGHỈ VIỆC', 160], [d + 0.4, 'ĐỂ KHÔNG ĐÁNH TẾ BÀO MỚI', 90, 'gold']]}>
      <Glow x={540} y={860} r={500} col="rgba(120,180,255,0.45)" op={1 - 0.7 * k} />
      <P n="shield" w={440} x={540 - 230 * m} y={850} shadow={0.7} filter={k > 0.01 ? `grayscale(${k}) brightness(${1 - 0.35 * k})` : ''} sweep={sw(t, a + 0.3)} />
      {t > d ? <P n="ivbag" w={300} x={1300 - 520 * m} y={850} z={40} shadow={0.6} /> : null}
      <Svg op={k} z={90}>{['Z', 'z', 'z'].map((s, i) => <text key={i} x={460 - 230 * m + i * 55} y={660 - i * 60 - 10 * Math.sin(t * 3 + i)} fontFamily={fontFamily} fontWeight={800} fontSize={90 - i * 18} fill="#dfe4ea">{s}</text>)}</Svg>
    </Shot>
  );
};
const Chemo: F = ({t}) => {
  const a = CUT.chemo, r = at('radio') - 0.05, c = at('cond') - 0.05;
  return (
    <Shot t={t} id="chemo" look="orange" wipe="circle" titles={[[a + 0.04, 'HÓA CHẤT LIỀU CAO', 115, 'white'], [r, '+ CÓ KHI XẠ TRỊ', 120, 'white'], [c, 'ĐIỀU KIỆN HÓA', 150, 'white']]}>
      <Svg op={clamp((t - r) / 0.3)} z={-40}>{Array.from({length: 4}, (_, i) => { const u = (t * 0.5 + i / 4) % 1; return <circle key={i} cx={540} cy={860} r={200 + 380 * u} fill="none" stroke="#fff3d6" strokeWidth={14 - 10 * u} opacity={0.7 * (1 - u)} />; })}</Svg>
      <P n="chemo" w={360} x={540} y={900} shadow={0.8} sweep={sw(t, c)} rz={3 * Math.sin(t * 1.4)} />
    </Shot>
  );
};
// day counter: -7 ... 0 ... +28
const Day0: F = ({t}) => {
  const a = CUT.day0, wt = at('wait') - 0.05, f = io((t - w('wait', 4)) / 1.8), X = (d: number) => 140 + ((d + 7) / 35) * 800, y = 1000;
  return (
    <Shot t={t} id="day0" look="navy" wipe="left" push={15} titles={[[a + 0.04, 'NGÀY 0', 165, 'gold'], [wt, 'CHỜ 2–4 TUẦN', 140]]}>
      <P n="ivbag" w={250} x={X(0)} y={720 - 20 * Math.sin(t * 2)} shadow={0.6} sweep={sw(t, a + 0.3)} />
      <Svg z={40}>
        <line x1={X(-7)} y1={y} x2={X(28)} y2={y} stroke="rgba(255,255,255,0.35)" strokeWidth={16} strokeLinecap="round" />
        <line x1={X(0)} y1={y} x2={X(0) + (X(28) - X(0)) * f} y2={y} stroke="#ffd45e" strokeWidth={16} strokeLinecap="round" />
        <rect x={X(14)} y={y - 30} width={X(28) - X(14)} height={60} rx={30} fill="none" stroke="#7fe0a1" strokeWidth={6} opacity={clamp((t - wt) / 0.3)} />
        {[-7, 0, 14, 28].map((d) => <g key={d}><circle cx={X(d)} cy={y} r={d === 0 ? 26 : 16} fill={d === 0 ? '#ffd45e' : '#fff'} /><text x={X(d)} y={y + 90} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={48} fill="#fff">{d > 0 ? `+${d}` : d}</text></g>)}
      </Svg>
    </Shot>
  );
};
const Root: F = ({t}) => {
  const a = CUT.root, k = clamp((t - a - 0.3) / 1.4);
  return (
    <Shot t={t} id="root" look="red" wipe="circle" titles={[[a + 0.04, 'TỦY MỚI BÁM RỄ', 125, 'white'], [w('root', 6) - 0.05, 'IN LẠI MÁU', 150, 'gold']]}>
      <Glow x={540} y={860} r={540} col="rgba(255,90,60,0.6)" op={0.2 + 0.8 * k} />
      <P n="bone" w={960} x={540} y={870} rz={-8} shadow={0.7} filter={k < 0.99 ? `grayscale(${0.85 * (1 - k)}) brightness(${0.75 + 0.25 * k})` : ''} sweep={sw(t, w('root', 6))} />
    </Shot>
  );
};
const Gates: F = ({t}) => {
  const a = CUT.gates, g = w('gates', 4) - 0.05;
  return (
    <Shot t={t} id="gates" look="dark" wipe="up" titles={[[a + 0.04, 'TRONG LÚC CHỜ', 130], [g, '3 CỬA PHẢI QUA', 135, 'gold']]}>
      <Svg z={40}>{[0, 1, 2].map((i) => { const t0 = g + i * 0.18, k = back((t - t0) / 0.35), x = 230 + i * 310; return t < t0 ? null : (
        <g key={i} transform={`translate(${x} 980) scale(${k})`}><path d="M-120 200 V-60 A120 120 0 0 1 120 -60 V200 Z" fill={[RED, '#c4561b', '#a8323e'][i]} stroke="#fff" strokeWidth={10} /><text y={60} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={150} fill="#fff">{i + 1}</text></g>
      ); })}</Svg>
    </Shot>
  );
};
// gate 1: white cells vanish, germs come in
const G1: F = ({t}) => {
  const a = CUT.g1, n = w('g1', 4) - 0.05, gm = at('germ') - 0.05, p = at('pneu') - 0.05, k = clamp((t - n) / 0.9);
  return (
    <Shot t={t} id="g1" look="dark" wipe="left" titles={[[a + 0.03, 'CỬA 1', 150, 'orange'], [n, 'GẦN HẾT BẠCH CẦU', 115], [gm, 'VI KHUẨN THƯỜNG', 125, 'orange'], [p, 'VIÊM PHỔI · NHIỄM TRÙNG MÁU', 80]]}>
      {Array.from({length: 6}, (_, i) => <P key={i} n="wbc" w={170} x={250 + (i % 3) * 290} y={760 + Math.floor(i / 3) * 260} op={clamp(1 - k * 1.6 + hash(i, 4.1) * 0.6) * (t < gm ? 1 : 0.15)} shadow={0.4} />)}
      {t > gm ? <P n="lungs" w={520} x={540} y={900} op={clamp((t - gm) / 0.3)} shadow={0.6} filter={t > p ? `sepia(${clamp((t - p) / 0.6) * 0.7}) saturate(1.4) hue-rotate(-20deg)` : ''} /> : null}
      {Array.from({length: 8}, (_, i) => { const u = clamp((t - gm - i * 0.12) / 1.2); if (u <= 0) return null; const ang = hash(i, 2.2) * 6.28; return <P key={`g${i}`} n="germ" w={110} x={540 + Math.cos(ang) * 620 * (1 - out(u) * 0.6)} y={900 + Math.sin(ang) * 520 * (1 - out(u) * 0.6)} z={60} rz={200 * u + 90 * i} shadow={0.4} />; })}
    </Shot>
  );
};
// isolation: germs bounce off the glass
const Iso: F = ({t}) => {
  const a = CUT.iso;
  return (
    <Shot t={t} id="iso" look="white" wipe="circle" floorY={1180} push={15} titles={[[a + 0.04, 'PHÒNG CÁCH LY', 140, 'ink'], [w('iso', 7) - 0.05, 'VÔ KHUẨN', 160, 'orange']]}>
      <P n="ivbag" w={300} x={540} y={860} shadow={0.5} />
      <div style={{position: 'absolute', left: 250, top: 560, width: 580, height: 620, borderRadius: 40, border: '10px solid rgba(120,190,255,0.9)', background: 'linear-gradient(135deg, rgba(190,225,255,0.35), rgba(255,255,255,0.08) 50%, rgba(190,225,255,0.3))', transform: 'translateZ(30px)'}} />
      {Array.from({length: 6}, (_, i) => { const ph = (t * 0.9 + i / 6) % 1, side = i % 2 ? 1 : -1, d = 1 - Math.abs(ph * 2 - 1); return <P key={i} n="germ" w={100} x={540 + side * (330 + 130 * (1 - d))} y={620 + 95 * i} z={50} rz={180 * ph} shadow={0.3} />; })}
    </Shot>
  );
};
// gate 2: platelets thin out, bleeding
const G2: F = ({t}) => {
  const a = CUT.g2, l = w('g2', 4) - 0.05, u = at('ulcer') - 0.05, k = clamp((t - l) / 0.9);
  return (
    <Shot t={t} id="g2" look="red" wipe="up" titles={[[a + 0.03, 'CỬA 2', 150, 'orange'], [l, 'TIỂU CẦU RẤT THẤP', 115, 'white'], [u, 'LOÉT MIỆNG · LOÉT RUỘT', 100, 'white']]}>
      <Glow x={540} y={880} r={480} col="rgba(255,90,60,0.45)" />
      {Array.from({length: 8}, (_, i) => <P key={i} n="plt" w={170} x={220 + (i % 4) * 215} y={760 + Math.floor(i / 4) * 250} op={clamp(1 - k * 1.5 + (i === 2 || i === 5 ? 1 : 0))} rz={40 * i} shadow={0.4} />)}
    </Shot>
  );
};
const Bleed: F = ({t}) => {
  const a = CUT.bleed;
  return (
    <Shot t={t} id="bleed" look="dark" wipe="left" titles={[[a + 0.03, 'RẤT DỄ CHẢY MÁU', 125, 'orange'], [w('bleed', 6) - 0.05, 'KỂ CẢ CHẢY MÁU TRONG', 100]]}>
      <Glow x={540} y={880} r={480} col="rgba(255,60,40,0.45)" />
      <Svg z={30}>{Array.from({length: 7}, (_, i) => { const ph = (t * 0.8 + hash(i, 3.7)) % 1, x = 230 + i * 105; return <path key={i} d="M0 -46 C26 -10 36 8 36 22 A36 36 0 0 1 -36 22 C-36 8 -26 -10 0 -46 Z" fill="#c8241b" stroke="#fff" strokeWidth={4} transform={`translate(${x} ${640 + 600 * ph}) scale(${0.8 + 0.6 * hash(i, 9.9)})`} opacity={Math.sin(Math.PI * ph)} />; })}</Svg>
      <P n="plt" w={200} x={540} y={900} op={0.35} shadow={0.3} />
    </Shot>
  );
};
// gate 3: liver, kidney, heart under heavy load
const G3: F = ({t}) => {
  const a = CUT.g3, o = at('organ') - 0.05, R: [string, number, number, number][] = [['liver', 280, 980, w('g3', 3)], ['kidney', 540, 760, w('g3', 4)], ['heart', 800, 980, w('g3', 5)]];
  return (
    <Shot t={t} id="g3" look="orange" wipe="circle" titles={[[a + 0.04, 'CỬA 3', 150, 'white'], [w('g3', 3) - 0.05, 'GAN · THẬN · TIM', 125, 'white'], [o, 'GÁNH THUỐC RẤT NẶNG', 105, 'white']]}>
      {R.map(([n, x, y, t0]) => { const k = back((t - t0 + 0.08) / 0.35); return t < t0 - 0.08 ? null : <P key={n} n={n} w={300} x={x} y={y} shadow={0.6} op={clamp(k * 2)} rz={t > o ? 3 * Math.sin(t * 20 + x) : 0} />; })}
      <Svg z={80}>{R.map(([n, x, y], i) => <Warn key={n} t={t} t0={w('organ', 9) + i * 0.12} x={x + 110} y={y - 120} />)}</Svg>
    </Shot>
  );
};
const Fam: F = ({t}) => {
  const a = CUT.fam, I: [string, number, number, number][] = [['flowers', 260, 820, w('nogift', 3)], ['foodbox', 800, 820, w('nogift', 6)], ['medbottle', 540, 1040, w('nomed', 2)]];
  return (
    <Shot t={t} id="fam" look="white" wipe="up" floorY={1250} push={15} titles={[[a + 0.04, 'NGƯỜI NHÀ NHỚ NHA', 120, 'ink'], [at('nogift') - 0.04, 'ĐỪNG MANG VÀO PHÒNG', 105, 'ink']]}>
      {I.map(([n, x, y, t0]) => { const k = out((t - at('nogift') - 0.1 - I.findIndex((q) => q[0] === n) * 0.15) / 0.4); return <P key={n} n={n} w={n === 'medbottle' ? 230 : 330} x={x} y={y + 200 * (1 - k)} op={clamp(k * 2)} shadow={0.5} filter={t > t0 ? 'grayscale(0.4)' : ''} />; })}
      <Svg z={80}>{I.map(([n, x, y, t0]) => <Mark key={n} t={t} t0={t0} x={x + 120} y={y + 80} ok={false} s={1} />)}</Svg>
    </Shot>
  );
};
const Care: F = ({t}) => {
  const a = CUT.care, l = at('love') - 0.05;
  return (
    <Shot t={t} id="care" look="navy" wipe="circle" push={20} titles={[[a + 0.04, 'GIỮ SẠCH · NGHE BÁC SĨ', 100, 'white'], [l, 'LÀ THƯƠNG HỌ NHẤT', 120, 'gold']]}>
      <Glow x={540} y={860} r={key(t, [[l, 440], [l + 0.5, 600]])} col="rgba(255,160,170,0.55)" />
      <P n="heart" w={460} x={540} y={880} shadow={0.6} sweep={sw(t, l)} rz={0} filter="" op={1} />
      <Svg z={70} op={clamp((t - l) / 0.3)}>{Array.from({length: 8}, (_, i) => { const u = (t * 0.5 + i / 8) % 1; return <text key={i} x={200 + ((i * 197) % 680)} y={1200 - 560 * u} fontSize={60 + (i % 3) * 16} opacity={Math.sin(Math.PI * u)} textAnchor="middle">❤️</text>; })}</Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, real: Real, light: Light, why: Why, press: Press, three: Three, cancer: Cancer, two: Two, sweep: Sweep, guard: Guard, chemo: Chemo, day0: Day0, root: Root, gates: Gates, g1: G1, iso: Iso, g2: G2, bleed: Bleed, g3: G3, fam: Fam, care: Care};

export const Ghep25: React.FC<{guides?: boolean}> = ({guides}) => {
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
      <Audio src={staticFile('voice/ghep25.mp3')} />
      <Audio src={staticFile('audio/ghep25_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
