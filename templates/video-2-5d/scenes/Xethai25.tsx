import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, vis, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import {makeVoice} from '../common/voice';
import voice from '../data/xethaiVoice.json';
import sizes from '../data/xethaiSprites.json';
import {fontFamily} from '../theme';

// "Xe Thái mắc gần gấp ba, có ngon gấp ba?" 2.5D (toolkit Fx25, same build as Xipo25). Voice = user's 12-17 at x1.2.
// Sprites = ChatGPT sheets on #00FF00 cut by tools/green_cut.py into public/xethai25/.
const V = makeVoice(voice);
const {at, word: w} = V;
export const XETHAI25_DURATION = Math.ceil((V.duration + 0.6) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', INK = '#14181f', GOLD = '#d9a032';
const S = sizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`xethai25/${n}.png`} size={S[n]} {...r} />;
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
type F = React.FC<{t: number}>;
const GLUE: Record<string, [number, number][]> = {};
const SUBS = V.phrases.map((p) => {
  const ws = p.text.split(' '), text: string[] = [], words: number[] = [];
  ws.forEach((x, i) => {
    if ((GLUE[p.id] ?? []).some(([a, b]) => i > a && i <= b)) text[text.length - 1] += ` ${x}`;
    else { text.push(x); words.push(p.words[i]); }
  });
  return {...p, text: text.join(' '), words};
});

const CUT = {
  wave: 0, fut: at('hook2') - 0.05, x3: at('x3') - 0.03, ask: at('ask') - 0.02, see: at('see') - 0.02, spec: at('spec') - 0.03,
  heart: at('heart') - 0.02, where: at('where') - 0.02, lot: at('lot') - 0.02, ship: at('ship') - 0.03, split: at('split') - 0.02,
  rare: at('rare') - 0.02, up: at('up') - 0.02, gain: at('gain') - 0.02, lose: at('lose') - 0.02, warr: at('warr') - 0.02,
  parts: at('parts') - 0.02, order: at('order') - 0.02, qual: at('qual') - 0.02, cmt: at('cmt') - 0.02, vote: at('vote') - 0.02,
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
// price tag that drops in above a bike
const Tag: React.FC<{t: number; t0: number; x: number; y: number; text: string; bg: string; fg?: string; size?: number}> = ({t, t0, x, y, text, bg, fg = '#fff', size = 74}) => {
  if (t < t0) return null;
  const k = back((t - t0) / 0.35);
  return (
    <div style={{position: 'absolute', left: x, top: y - 140 * (1 - clamp(k)), transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * k})`, opacity: clamp((t - t0) / 0.1), fontFamily, fontWeight: 800, fontSize: size, color: fg, background: bg, padding: '14px 34px', borderRadius: 26, whiteSpace: 'nowrap', border: '6px solid rgba(255,255,255,0.9)', boxShadow: '0 18px 40px rgba(0,0,0,0.45)'}}>{text}</div>
  );
};
const Note: React.FC<{t: number; a: number; b: number}> = ({t, a, b}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', fontFamily, fontWeight: 700, fontSize: 34, color: '#dfe4ea', opacity: 0.9 * vis(t, a, b, 0.2, 0.15)}}>* Giá tham khảo trên mạng, mỗi nơi mỗi khác</div>
);

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; ry?: number; over?: React.ReactNode; children: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, ry = 0, over, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'wave';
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

// 0: Wave Thái slams in with its price
const Wave: F = ({t}) => (
  <Shot t={t} id="wave" look="red" floorY={1130} titles={[[0, 'WAVE THÁI', 160, 'white']]} ry={key(t, [[0, 10], [CUT.fut, -4]], lin)}
    over={<><Tag t={t} t0={w('hook', 2) - 0.1} x={540} y={1230} text="80+ TRIỆU" bg={RED} size={96} /><Note t={t} a={0.3} b={CUT.x3} /></>}>
    <Glow x={540} y={820} r={520} col="rgba(255,190,90,0.5)" />
    <P n="waveS" w={920} x={540 + 900 * (1 - out(t / 0.35))} y={850} reflect={0.3} shadow={0.6} sweep={sw(t, 0.3)} />
  </Shot>
);
// Future slides in beside it
const Fut: F = ({t}) => {
  const a = CUT.fut, k = out((t - a) / 0.45);
  return (
    <Shot t={t} id="fut" look="dark" wipe="left" floorY={1130} push={20} titles={[[a + 0.04, 'FUTURE CHÍNH HÃNG', 110]]}
      over={<><Tag t={t} t0={a + 0.05} x={290} y={1150} text="80+ TRIỆU" bg={RED} size={62} /><Tag t={t} t0={w('hook2', 3) - 0.1} x={790} y={1150} text="31 TRIỆU" bg={BLUE} size={62} /><Note t={t} a={a} b={CUT.x3} /></>}>
      <P n="waveS" w={600} x={290 - 300 * (1 - k)} y={870} shadow={0.6} reflect={0.25} />
      <P n="future" w={600} x={790 + 600 * (1 - k)} y={870} shadow={0.6} reflect={0.25} sweep={sw(t, a + 0.4)} />
    </Shot>
  );
};
// price bars: one is ~2.6x the other
const X3: F = ({t}) => {
  const a = CUT.x3, k = out((t - a - 0.1) / 0.7), base = 1180, H = 560;
  const bar = (x: number, h: number, col: string, lab: string) => (
    <div style={{position: 'absolute', left: x - 120, top: base - h * k, width: 240, height: h * k, borderRadius: '24px 24px 0 0', background: col, boxShadow: '0 20px 40px rgba(0,0,0,0.4)', fontFamily, fontWeight: 800, color: '#fff', fontSize: 56, textAlign: 'center', paddingTop: 18, boxSizing: 'border-box'}}>{k > 0.6 ? lab : ''}</div>
  );
  return (
    <Shot t={t} id="x3" look="navy" wipe="up" push={15} titles={[[a + 0.04, 'GẦN GẤP 3', 170, 'gold']]}>
      {bar(330, H / 2.6, BLUE, '31tr')}
      {bar(750, H, RED, '80+tr')}
      <P n="future" w={330} x={330} y={base + 80} shadow={0.5} />
      <P n="waveS" w={330} x={750} y={base + 80} shadow={0.5} />
    </Shot>
  );
};
const Ask: F = ({t}) => (
  <Shot t={t} id="ask" look="blue" wipe="circle" titles={[[CUT.ask + 0.05, 'CÓ NGON GẤP 3?', 125, 'gold']]}>
    <Glow x={540} y={860} r={520} col="rgba(120,180,255,0.45)" />
    <P n="wave34" w={760} x={540} y={880} shadow={0.7} reflect={0.2} sweep={sw(t, CUT.ask + 0.3)} ry={key(t, [[CUT.ask, -18], [CUT.see, 6]], out)} />
  </Shot>
);
// side by side on white: same brand, same 125
const See: F = ({t}) => {
  const a = CUT.see, s = at('same');
  return (
    <Shot t={t} id="see" look="white" wipe="left" floorY={1100} push={15} titles={[[a + 0.04, 'CÙNG XEM THỬ', 135], [s, 'CÙNG HONDA', 140, 'orange'], [w('same', 2) - 0.05, 'CÙNG 125cc', 150, 'orange']]}>
      <P n="waveS" w={560} x={290} y={840} shadow={0.6} reflect={0.2} sweep={sw(t, s)} />
      <P n="future" w={560} x={790} y={840} shadow={0.6} reflect={0.2} sweep={sw(t, s + 0.2)} />
      <Svg><Mark t={t} t0={s + 0.15} x={540} y={1150} ok /></Svg>
    </Shot>
  );
};
const Spec: F = ({t}) => {
  const a = CUT.spec, chips: [string, number, number][] = [['1 XI LANH', 300, w('spec', 1)], ['PHUN XĂNG', 780, w('spec', 4)], ['4 SỐ CÔN TỰ ĐỘNG', 540, at('gear')]];
  return (
    <Shot t={t} id="spec" look="dark" wipe="up" titles={[[a + 0.04, 'BÊN TRONG', 140]]} over={chips.map(([s, x, t0], i) => <Pill key={s} t={t} t0={t0 - 0.05} t1={CUT.heart} x={x} y={i < 2 ? 1180 : 1300} text={s} bg={i === 2 ? GOLD : '#2d3440'} fg={i === 2 ? INK : '#fff'} size={50} />)}>
      <Glow x={540} y={830} r={500} col="rgba(255,200,120,0.45)" />
      <P n="engine" w={660} x={540} y={820} shadow={0.9} ry={key(t, [[a, -26], [CUT.heart, 8]], out)} sweep={sw(t, a + 0.3)} />
    </Shot>
  );
};
const Heart: F = ({t}) => (
  <Shot t={t} id="heart" look="orange" wipe="circle" titles={[[CUT.heart + 0.04, 'TRÁI TIM', 160, 'white'], [w('heart', 2) - 0.05, 'GẦN NHƯ GIỐNG NHAU', 100, 'white']]}>
    <Glow x={540} y={860} r={key(t, [[CUT.heart, 420], [CUT.heart + 0.4, 560], [CUT.heart + 0.8, 470]])} col="rgba(255,240,190,0.7)" />
    <P n="engine" w={700} x={540} y={880} shadow={0.8} sweep={sw(t, CUT.heart + 0.2)} />
  </Shot>
);
const Where: F = ({t}) => (
  <Shot t={t} id="where" look="navy" wipe="left" titles={[[CUT.where + 0.04, 'TIỀN ĐI ĐÂU?', 150, 'gold']]}>
    <Glow x={540} y={860} r={500} col="rgba(255,200,120,0.45)" />
    <P n="money" w={640} x={540} y={880} shadow={0.8} rz={key(t, [[CUT.where, -12], [CUT.lot, 4]], out)} sweep={sw(t, CUT.where + 0.3)} />
  </Shot>
);
// a few bikes come over in a small lot
const Lot: F = ({t}) => {
  const a = CUT.lot;
  return (
    <Shot t={t} id="lot" look="blue" wipe="up" titles={[[a + 0.04, 'NHẬP LẺ', 155], [w('lot', 4) - 0.05, 'TỪNG LÔ NHỎ', 140, 'gold']]}>
      <Glow x={540} y={860} r={520} col="rgba(120,180,255,0.4)" />
      <P n="ship" w={820} x={540 + 220 * (1 - out((t - a) / 1.2))} y={900} shadow={0.7} reflect={0.15} sweep={sw(t, a + 0.5)} />
    </Shot>
  );
};
const Ship: F = ({t}) => {
  const a = CUT.ship, p = w('ship', 2) - 0.05;
  return (
    <Shot t={t} id="ship" look="dark" wipe="left" titles={[[a + 0.03, 'TIỀN CHỞ', 150, 'orange'], [p, 'TIỀN THỦ TỤC', 135, 'orange']]}>
      <P n="ship" w={560} x={330} y={830} shadow={0.6} op={1 - 0.6 * clamp((t - p) / 0.3)} />
      {t > p ? <P n="papers" w={500} x={760 + 300 * (1 - out((t - p) / 0.35))} y={880} z={60} shadow={0.8} rz={-6} sweep={sw(t, p + 0.2)} /> : null}
    </Shot>
  );
};
// the costs drop onto ONE bike
const Split: F = ({t}) => {
  const a = CUT.split, d = w('split', 4) - 0.05;
  return (
    <Shot t={t} id="split" look="red" wipe="up" cx={shake(t, d + 0.3, 10)} titles={[[a + 0.03, 'CHIA MỖI CHIẾC', 130], [d, 'RẤT CAO!', 165, 'orange']]}>
      <P n="waveS" w={800} x={540} y={960} shadow={0.6} reflect={0.2} />
      {[0, 1, 2].map((i) => {
        const t0 = a + 0.15 + i * 0.22, k = out((t - t0) / 0.3);
        return t > t0 ? <P key={i} n={i === 1 ? 'papers' : 'money'} w={230} x={330 + i * 210} y={480 + 160 * k} z={40} shadow={0.6} op={clamp(k * 3)} rz={(i - 1) * 12} /> : null;
      })}
    </Shot>
  );
};
const Rare: F = ({t}) => {
  const a = CUT.rare, m = w('rare', 2) - 0.05;
  return (
    <Shot t={t} id="rare" look="navy" wipe="circle" titles={[[a + 0.04, 'HÀNG HIẾM', 155, 'gold'], [m, 'NGƯỜI MÊ ĐÔNG', 125]]}>
      <Glow x={540} y={860} r={540} col="rgba(255,200,120,0.55)" />
      <P n="wave34" w={720} x={540} y={880} shadow={0.7} sweep={sw(t, a + 0.25)} />
      <Svg op={clamp((t - m) / 0.2)}>
        {Array.from({length: 10}, (_, i) => { const u = (t * 0.6 + i / 10) % 1, x = 180 + ((i * 271) % 720); return <text key={i} x={x} y={1240 - 520 * u} fontSize={70 + (i % 3) * 18} opacity={Math.sin(Math.PI * u)} textAnchor="middle">❤️</text>; })}
      </Svg>
    </Shot>
  );
};
const Up: F = ({t}) => {
  const a = CUT.up, k = io((t - a - 0.1) / 1.0);
  return (
    <Shot t={t} id="up" look="red" wipe="left" push={15} titles={[[a + 0.03, 'GIÁ CỨ THẾ', 145], [w('up', 4) - 0.05, 'MÀ LÊN!', 170, 'orange']]}>
      <P n="waveS" w={700} x={500} y={1010} shadow={0.6} reflect={0.2} />
      <Svg z={60}>
        <path d={`M170 1180 L${170 + 700 * k} ${1180 - 560 * k}`} stroke="#ffd45e" strokeWidth={30} strokeLinecap="round" fill="none" />
        {k > 0.05 ? <path d="M0 -70 L60 30 L-60 30 Z" fill="#ffd45e" transform={`translate(${170 + 700 * k} ${1180 - 560 * k}) rotate(${(Math.atan2(560, 700) * -180) / Math.PI + 90})`} /> : null}
      </Svg>
    </Shot>
  );
};
const Gain: F = ({t}) => {
  const a = CUT.gain, chips: [string, number][] = [['GỌN', w('look', 2)], ['THỂ THAO', w('look', 4)], ['KHÁC NGƯỜI', w('diff', 5)], ['ĐÚNG GU DÂN CHƠI', at('gu')]];
  return (
    <Shot t={t} id="gain" look="white" wipe="circle" floorY={1100} push={30} titles={[[a + 0.04, 'ĐƯỢC GÌ?', 165, 'ink']]}
      over={chips.map(([s, t0], i) => <Pill key={s} t={t} t0={t0 - 0.05} t1={CUT.lose} x={i % 2 ? 760 : 320} y={1170 + Math.floor(i / 2) * 120} text={`✓ ${s}`} bg={GREEN} size={46} />)}>
      <P n="wave34" w={700} x={540} y={790} shadow={0.6} reflect={0.2} sweep={sw(t, a + 0.3)} ry={key(t, [[a, -14], [CUT.lose, 8]], lin)} />
    </Shot>
  );
};
// money flies out of the frame
const Lose: F = ({t}) => {
  const a = CUT.lose, m = w('lose', 3) - 0.05;
  return (
    <Shot t={t} id="lose" look="red" wipe="up" cx={shake(t, m + 0.05, 12)} titles={[[a + 0.04, 'MẤT GÌ?', 165, 'white'], [m, '+50 TRIỆU', 170, 'gold']]}>
      <Glow x={540} y={860} r={500} col="rgba(255,90,50,0.5)" />
      {[0, 1, 2, 3].map((i) => {
        const t0 = m + i * 0.12, k = clamp((t - t0) / 0.9);
        return <P key={i} n="money" w={300} x={540 + (i - 1.5) * 150 + 500 * k * (i % 2 ? 1 : -1)} y={900 - 700 * k * k} rz={(i - 1.5) * 20 + 200 * k} op={t < t0 ? 1 : 1 - k} shadow={0.6} />;
      })}
    </Shot>
  );
};
const Warr: F = ({t}) => (
  <Shot t={t} id="warr" look="dark" wipe="left" titles={[[CUT.warr + 0.03, 'BẢO HÀNH', 155], [w('warr', 3) - 0.05, 'THEO CỬA HÀNG NHẬP', 100, 'orange']]}>
    <Glow x={540} y={870} r={470} col="rgba(255,200,120,0.4)" />
    <P n="wrench" w={620} x={540} y={880} shadow={0.8} rz={key(t, [[CUT.warr, -35], [CUT.parts, 0]], out)} sweep={sw(t, CUT.warr + 0.2, 0.6)} />
  </Shot>
);
const Parts: F = ({t}) => {
  const a = CUT.parts, p = at('panel') - 0.04;
  return (
    <Shot t={t} id="parts" look="blue" wipe="up" titles={[[a + 0.03, 'ĐỒ RIÊNG BẢN THÁI', 105, 'gold'], [p, 'DÀN ÁO · ĐÈN', 135]]}>
      <Glow x={540} y={860} r={520} col="rgba(120,180,255,0.4)" />
      <P n="wave34" w={740} x={540} y={870} shadow={0.7} sweep={sw(t, p)} />
      <Svg op={clamp((t - p) / 0.2)} z={60}><circle cx={790} cy={685} r={115 + 8 * Math.sin(t * 8)} fill="none" stroke="#ffd45e" strokeWidth={12} /></Svg>
    </Shot>
  );
};
const Order: F = ({t}) => (
  <Shot t={t} id="order" look="orange" wipe="left" titles={[[CUT.order + 0.03, 'CÓ KHI PHẢI ĐẶT', 125, 'white']]}>
    <Glow x={540} y={880} r={480} col="rgba(255,240,190,0.6)" />
    <P n="hourglass" w={420} x={540} y={880} shadow={0.8} rz={key(t, [[CUT.order, -180], [CUT.order + 0.5, 0]], out)} />
  </Shot>
);
const Qual: F = ({t}) => {
  const a = CUT.qual, q = w('qual', 3) - 0.05;
  return (
    <Shot t={t} id="qual" look="navy" wipe="circle" floorY={1130} titles={[[a + 0.04, 'CÒN CHẤT LƯỢNG?', 120], [q, 'BỀN HƠN THẬT KHÔNG?', 100, 'gold']]}>
      <Glow x={540} y={820} r={520} col="rgba(255,190,120,0.45)" />
      <P n="waveS" w={860} x={540} y={900} shadow={0.6} reflect={0.3} sweep={sw(t, q)} />
      <Svg op={clamp((t - a - 0.2) / 0.2)} z={80}>
        <text x={540} y={640 + 10 * Math.sin(t * 4)} fontSize={260} fontFamily={fontFamily} fontWeight={800} fill="#ffd45e" stroke="#14181f" strokeWidth={10} paintOrder="stroke" textAnchor="middle" transform={`rotate(${6 * Math.sin(t * 3)} 540 560)`}>?</text>
      </Svg>
    </Shot>
  );
};
// comment bubbles pop up around the bike
const Cmt: F = ({t}) => {
  const a = CUT.cmt, B: [number, number, string][] = [[0, 560, 'Chạy mấy năm rồi?'], [0, 700, 'Có bền hơn không?'], [0, 1060, 'Phụ tùng dễ kiếm?'], [0, 1180, 'Đáng tiền không?']];
  return (
    <Shot t={t} id="cmt" look="white" wipe="up" floorY={1130} titles={[[a + 0.04, 'ANH EM CHIA SẺ', 120], [at('cmt2') - 0.04, '💬 COMMENT NHA', 120, 'orange']]}>
      <P n="wave34" w={600} x={540} y={870} shadow={0.6} />
      {B.map(([x, y, s], i) => {
        const t0 = a + 0.2 + i * 0.4, k = back((t - t0) / 0.3);
        return t < t0 ? null : (
          <div key={s} style={{position: 'absolute', left: i % 2 ? undefined : 100, right: i % 2 ? 100 : undefined, top: y - 55, transformOrigin: i % 2 ? '100% 50%' : '0% 50%', transform: `scale(${0.94 * k})`, background: '#fff', borderRadius: 30, padding: '18px 26px', boxShadow: '0 14px 34px rgba(0,0,0,0.3)', border: `5px solid ${i % 2 ? BLUE : GREEN}`, fontFamily, fontWeight: 700, fontSize: 40, color: INK, whiteSpace: 'nowrap'}}>💬 {s}</div>
        );
      })}
    </Shot>
  );
};
const Vote: F = ({t}) => {
  const C2: [string, string, string, number, number][] = [['1', 'CHƠI XE THÁI', RED, 300, w('vote', 3)], ['2', 'FUTURE +50TR', BLUE, 780, at('vote2')]];
  return (
    <Shot t={t} id="vote" look="navy" wipe="up" push={15} titles={[[CUT.vote + 0.05, 'NẾU LÀ BẠN?', 135, 'gold']]} over={C2.map(([n, s, col, x, t0]) => {
      const k = back((t - t0 + 0.1) / 0.35), p = 1 + 0.08 * Math.max(0, 1 - Math.abs(t - t0 - 0.2) / 0.25);
      return t < t0 - 0.1 ? null : (
        <div key={n} style={{position: 'absolute', left: x - 220, top: 1010, width: 440, height: 270, borderRadius: 46, background: col, transform: `scale(${k * p})`, opacity: clamp((t - t0 + 0.1) / 0.1), boxShadow: '0 22px 44px rgba(0,0,0,0.45)', border: '8px solid rgba(255,255,255,0.9)', boxSizing: 'border-box', textAlign: 'center', fontFamily, fontWeight: 800, color: '#fff'}}>
          <div style={{fontSize: 130, lineHeight: 1.1}}>{n}</div><div style={{fontSize: 46, lineHeight: 1.1, whiteSpace: 'nowrap'}}>{s}</div>
        </div>
      );
    })}>
      <Glow x={540} y={720} r={460} col="rgba(255,190,120,0.5)" />
      <P n="waveS" w={470} x={300} y={740} shadow={0.6} sweep={sw(t, CUT.vote + 0.5)} />
      <P n="future" w={470} x={780} y={720} shadow={0.6} sweep={sw(t, at('vote2'))} />
    </Shot>
  );
};

const C: Record<Id, F> = {wave: Wave, fut: Fut, x3: X3, ask: Ask, see: See, spec: Spec, heart: Heart, where: Where, lot: Lot, ship: Ship, split: Split, rare: Rare, up: Up, gain: Gain, lose: Lose, warr: Warr, parts: Parts, order: Order, qual: Qual, cmt: Cmt, vote: Vote};

export const Xethai25: React.FC<{guides?: boolean}> = ({guides}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#090c11', overflow: 'hidden'}}>
      {IDS.map((id) => {
        const X = C[id];
        return t >= CUT[id] && t < endOf(id) + 0.34 ? <X key={id} t={t} /> : null;
      })}
      <Subtitle t={t} phrases={SUBS} upcoming="#dfe4ea" />
      {guides ? <SafeGuides /> : null}
      <Audio src={staticFile('voice/xethai.mp3')} />
      <Audio src={staticFile('audio/xethai25_bed.wav')} volume={0.24} />
    </AbsoluteFill>
  );
};
