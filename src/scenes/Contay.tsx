import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Contact, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import {makeVoice} from '../common/voice';
import voice from '../data/contayVoice.json';
import sizes from '../data/contaySprites.json';
import {fontFamily} from '../theme';

// "Xe côn tay bán chạy nhất Việt Nam" 2.5D. Voice = user's recording at x1.2 (scripts/contay-banchay.md).
// Bikes and props = ChatGPT images on #00FF00 cut into public/contay/. All bikes face right.
const V = makeVoice(voice);
const {at, word: w} = V;
export const CONTAY_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', GOLD = '#e2b13c', GREY = '#8a93a0', HRED = '#e0262e';
const S = sizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`contay/${n}.png`} size={S[n]} {...r} />;
const hOf = (n: string, W: number) => (W * S[n][1]) / S[n][0];
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
type F = React.FC<{t: number}>;

const IDL = ['hook', 'hook2', 's1', 's2', 's3', 's4', 'turn', 's5', 's6', 'twist', 'twist2', 'twist3', 'end', 'end2', 'vote'] as const;
type Id = (typeof IDL)[number];
const CUT = Object.fromEntries(IDL.map((id) => [id, id === 'hook' ? 0 : at(id) - 0.02])) as Record<Id, number>;
const IDS = [...IDL] as Id[];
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
// a sprite cut in half by a clip path (for the cracked crown)
const Half: React.FC<{n: string; w: number; x: number; y: number; z?: number; rz?: number; clip: string; op?: number}> = ({n, w: W, x, y, z = 0, rz = 0, clip, op = 1}) => {
  const h = hOf(n, W);
  return (
    <div style={{position: 'absolute', left: x - W / 2, top: y - h / 2, width: W, height: h, opacity: op, transform: `translateZ(${z}px) rotate(${rz}deg)`, filter: 'drop-shadow(0 18px 20px rgba(0,0,0,0.45))'}}>
      <Img src={staticFile(`contay/${n}.png`)} style={{width: W, height: h, clipPath: clip}} />
    </div>
  );
};

type T = [number, string, number?, Tone?];
const Shot: React.FC<{t: number; id: Id; look: Look; titles: T[]; floorY?: number; wipe?: 'circle' | 'left' | 'up' | 'fade'; push?: number; cx?: number; drift?: number; over?: React.ReactNode; back?: React.ReactNode; children?: React.ReactNode}> = ({t, id, look, titles, floorY = 1200, wipe = 'fade', push = 45, cx = 0, drift = 0, over, back: behind, children}) => {
  const a = CUT[id], b = endOf(id), k = (t - a) / 0.32, first = id === 'hook';
  const clip = wipe === 'circle' ? `circle(${out(k) * 1450}px at 540px 880px)` : wipe === 'left' ? `inset(0 0 0 ${(1 - io(k)) * 100}%)` : wipe === 'up' ? `inset(${(1 - io(k)) * 100}% 0 0 0)` : undefined;
  const op = (first ? 1 : clamp((t - a) / 0.16)) * (1 - clamp((t - b) / 0.14));
  const bop = wipe === 'fade' && !first ? clamp((t - a) / 0.2) : 1;
  return (
    <AbsoluteFill>
      <Bg look={look} t={t} floorY={floorY} clip={first ? undefined : clip} op={bop} />
      {behind ? <div style={{position: 'absolute', inset: 0, clipPath: first ? undefined : clip, opacity: bop * (1 - clamp((t - b) / 0.14))}}>{behind}</div> : null}
      {titles.map(([t0, s, size = 130, tone], i) => (
        <Title key={`${i}${s}`} t={t} t0={t0} t1={(i + 1 < titles.length ? titles[i + 1][0] - 0.03 : b + 0.04)} text={s} top={270 - (size - 110) * 0.28} size={size} tone={tone ?? (look === 'white' ? 'ink' : 'silver')} />
      ))}
      <Stage op={op} cz={first ? key(t, [[0, -30], [b, push]], lin) : key(t, [[a, -240], [a + 0.45, 0], [b, push]], out)} cx={cx + drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)} cy={-0.35 * drift * (2 * clamp((t - a) / Math.max(0.5, b - a)) - 1)}>
        {children}
      </Stage>
      {op > 0.005 ? <div style={{position: 'absolute', inset: 0, opacity: op}}>{over}</div> : null}
    </AbsoluteFill>
  );
};

const Mark: React.FC<{t: number; t0: number; x: number; y: number; ok: boolean; s?: number}> = ({t, t0, x, y, ok, s = 1.2}) =>
  t < t0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${back((t - t0) / 0.3) * s})`} style={{filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.4))'}}>
      <circle r={62} fill={ok ? GREEN : RED} stroke="#fff" strokeWidth={9} />
      <path d={ok ? 'M-28 2 L-8 24 L30 -22' : 'M-24 -24 L24 24 M24 -24 L-24 24'} stroke="#fff" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
// two growing bars with counting labels
const Bars: React.FC<{t: number; items: {x: number; t0: number; v: number; col: string}[]; max: number; base: number; H: number; bw?: number}> = ({t, items, max, base, H, bw = 190}) => (
  <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
    {items.map((b, i) => {
      const k = io((t - b.t0) / 0.7), h = (H * b.v * k) / max;
      return t < b.t0 ? null : (
        <g key={i} style={{filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.4))'}}>
          <rect x={b.x - bw / 2} y={base - h} width={bw} height={h} rx={14} fill={b.col} stroke="#fff" strokeWidth={5} />
          {k > 0.02 ? <text x={b.x} y={base - h - 24} fontSize={64} fill="#fff" stroke="rgba(0,0,0,0.55)" strokeWidth={8} paintOrder="stroke">{fmt(b.v * k)}</text> : null}
        </g>
      );
    })}
  </g>
);
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) =>
  `M${cx} ${cy} L${cx + r * Math.sin(a0)} ${cy - r * Math.cos(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.sin(a1)} ${cy - r * Math.cos(a1)} Z`;
const Bubbles: React.FC<{t: number; t0: number; t1: number; msgs: string[]; cols: string[]; gap?: number}> = ({t, t0, t1, msgs, cols, gap = 0.45}) => (
  <>
    {msgs.map((m, i) => {
      const s0 = t0 + i * gap, d = t - s0;
      if (d < 0 || t > t1 + 0.4) return null;
      const y = 1260 - 250 * d, op = clamp(d / 0.2) * (1 - clamp((d - 2.2) / 0.5)), wd = m.length * 19 + 130, x = i % 2 ? 920 - wd : 60;
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${clamp(back(d / 0.3), 0, 1.1)})`} opacity={op} fontFamily={fontFamily}>
          <rect x={0} y={-48} width={wd} height={96} rx={48} fill="#fff" style={{filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.35))'}} />
          <circle cx={48} cy={0} r={30} fill={cols[i % cols.length]} />
          <text x={92} y={12} fontWeight={700} fontSize={34} fill="#14181f">{m}</text>
        </g>
      );
    })}
  </>
);
const Split: React.FC<{op?: number}> = ({op = 1}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: op}}>
    <defs>
      <linearGradient id="lb" x1="0" x2="1"><stop offset="0" stopColor="rgba(30,111,217,0.55)" /><stop offset="1" stopColor="rgba(30,111,217,0.15)" /></linearGradient>
      <linearGradient id="rr" x1="1" x2="0"><stop offset="0" stopColor="rgba(224,38,46,0.55)" /><stop offset="1" stopColor="rgba(224,38,46,0.15)" /></linearGradient>
    </defs>
    <rect x={0} y={0} width={540} height={1920} fill="url(#lb)" />
    <rect x={540} y={0} width={540} height={1920} fill="url(#rr)" />
    <rect x={536} y={0} width={8} height={1920} fill="rgba(255,255,255,0.7)" />
  </svg>
);

// 1: ask 100 riders -- 90 say Exciter
const Hook: F = ({t}) => {
  const n9 = w('hook1', 1) - 0.05, ex = w('hook1', 5) - 0.05, q = w('hook', 9) - 0.05;
  const f = clamp((t - n9) / 0.8), kb = out((t - ex) / 0.4);
  return (
    <Shot t={t} id="hook" look="navy" push={50} titles={[[0, '100 ANH EM', 160, 'gold'], [q, 'BÁN CHẠY NHẤT?', 130], [n9, '90 NGƯỜI NÓI', 130, 'gold'], [ex, 'EXCITER', 190, 'gold']]}>
      <Svg z={0} op={1 - 0.7 * kb}>
        {Array.from({length: 100}, (_, i) => {
          const r = Math.floor(i / 10), c = i % 10, k = back(clamp((t - 0.1 - i * 0.012) / 0.25, 0, 1));
          const blue = i < 90 && f * 90 > i;
          return k <= 0.01 ? null : (
            <g key={i} transform={`translate(${225 + c * 70} ${530 + r * 68}) scale(${clamp(k, 0, 1.15)})`}>
              <circle cy={-14} r={13} fill={blue ? '#4f9bff' : '#9aa4b1'} />
              <rect x={-17} y={2} width={34} height={24} rx={12} fill={blue ? BLUE : '#6b7480'} />
            </g>
          );
        })}
        {t > n9 ? <text x={540} y={1250} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={110} fill={GOLD} stroke="rgba(0,0,0,0.5)" strokeWidth={8} paintOrder="stroke">{Math.round(90 * f)}/100</text> : null}
      </Svg>
      {t > ex ? <Contact x={540} y={1150} w={760} op={kb} /> : null}
      {t > ex ? <P n="ex155" w={880} x={540 + 700 * (1 - kb)} y={900} z={60} shadow={0.7} rim={0.7} sweep={sw(t, ex + 0.2, 0.6)} /> : null}
      {t > ex + 0.2 ? <P n="crown" w={200} x={600} y={640 - 300 * (1 - out((t - ex - 0.2) / 0.35))} z={80} op={clamp((t - ex - 0.2) / 0.1)} shadow={0.5} /> : null}
    </Shot>
  );
};
// 2: right -- but only half right: the crown cracks in two
const Hook2: F = ({t}) => {
  const a = CUT.hook2, nh = w('hook2', 1) - 0.05, half = w('hook2', 4) - 0.05;
  const k = out((t - half) / 0.5);
  return (
    <Shot t={t} id="hook2" look="dark" push={35} cx={shake(t, half, 16)} titles={[[a + 0.04, 'ĐÚNG', 190, 'gold'], [nh, 'NHƯNG CHỈ ĐÚNG', 115], [half, 'MỘT NỬA', 190, 'orange']]}>
      <Glow x={540} y={860} r={580} col="rgba(110,160,255,0.4)" />
      <Contact x={540} y={1150} w={760} />
      <P n="ex155" w={880} x={540} y={900} shadow={0.7} rim={0.7} />
      <Half n="crown" w={300} x={600 - 120 * k} y={600 + 220 * k * k} z={80} rz={-28 * k} clip="inset(0 50% 0 0)" op={1 - 0.3 * k} />
      <Half n="crown" w={300} x={600 + 120 * k} y={600 + 220 * k * k} z={80} rz={28 * k} clip="inset(0 0 0 50%)" op={1 - 0.3 * k} />
      <Svg z={140}><Mark t={t} t0={a + 0.1} x={870} y={1150} ok s={1} /></Svg>
    </Shot>
  );
};
// 3: 2006 automatic clutch -> 2009 the first manual Exciter
const S1: F = ({t}) => {
  const a = CUT.s1, au = w('s1', 5) - 0.05, b = at('s1b') - 0.05, ct = w('s1b', 6) - 0.05, e = endOf('s1');
  const k = out((t - b) / 0.5), tc = back(clamp((t - ct) / 0.35, 0, 1));
  return (
    <Shot t={t} id="s1" look="white" wipe="left" floorY={1260} push={25} titles={[[a + 0.04, 'NĂM 2006', 160, 'ink'], [b, '2009', 200, 'gold'], [ct, 'MỚI CÓ BẢN CÔN TAY', 110, 'orange']]}
      over={<>
        <Pill t={t} t0={au} t1={b} x={540} y={1210} text="CÔN TỰ ĐỘNG · KHÔNG TAY CÔN" bg="#5b6573" size={42} />
        <Pill t={t} t0={ct} t1={e} x={540} y={1210} text="EXCITER CÔN TAY ĐẦU TIÊN" bg={GREEN} size={42} />
      </>}>
      <Contact x={540} y={1130} w={780} />
      <P n="ex_cu" w={900} x={540 - 900 * k} y={880} shadow={0.6} filter="sepia(0.35)" op={1 - k} />
      {t > b ? <P n="ex09" w={900} x={540 + 900 * (1 - k)} y={880} shadow={0.6} rim={0.5} sweep={sw(t, b + 0.4)} /> : null}
      {t > ct ? (
        <>
          <Svg z={60}><circle cx={830} cy={640} r={170 * clamp(tc, 0, 1.1)} fill="#fff" stroke={GREEN} strokeWidth={10} style={{filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.3))'}} /></Svg>
          <P n="tayco" w={300 * clamp(tc, 0, 1.1)} x={830} y={640} z={70} />
        </>
      ) : null}
    </Shot>
  );
};
// 4: Axelo and Raider bump into it and bounce off
const S2: F = ({t}) => {
  const a = CUT.s2, ax = w('s2', 2) - 0.05, rd = w('s2', 4) - 0.05, no = w('s2', 6) - 0.05, lay = w('s2', 8) - 0.05;
  const hit = (t0: number) => (t < t0 ? 0 : t < t0 + 0.3 ? io((t - t0) / 0.3) : 1 - 0.35 * out((t - t0 - 0.3) / 0.3));
  const fade = 1 - 0.6 * clamp((t - no) / 0.3);
  return (
    <Shot t={t} id="s2" look="navy" push={25} cx={shake(t, ax + 0.3, 12) + shake(t, rd + 0.3, 12)} titles={[[a + 0.04, 'SUZUKI', 160], [ax, 'AXELO', 170, 'gold'], [rd, 'RAIDER', 170, 'gold'], [no, 'KHÔNG AI LAY NỔI', 115, 'orange']]}>
      <Glow x={540} y={880} r={560} col="rgba(120,170,255,0.4)" />
      {t > ax ? <P n="axelo" w={560} x={-320 + 560 * hit(ax)} y={820} z={-120} rz={t > ax + 0.3 ? -6 * Math.exp(-(t - ax - 0.3) * 5) : 0} shadow={0.4} op={fade} /> : null}
      {t > rd ? <P n="raider" w={560} x={1400 - 560 * hit(rd)} y={1000} z={-120} rz={t > rd + 0.3 ? 6 * Math.exp(-(t - rd - 0.3) * 5) : 0} shadow={0.4} op={fade} /> : null}
      <Contact x={540} y={1150} w={700} />
      <P n="ex09" w={760} x={540} y={930} z={40} shadow={0.7} rim={0.6} />
      {t > lay ? <P n="crown" w={170} x={560} y={700 - 260 * (1 - out((t - lay) / 0.3))} z={90} op={clamp((t - lay) / 0.1)} shadow={0.5} /> : null}
    </Shot>
  );
};
// 5: 2017 -- 214,829 sold, over 70% of the 150cc manual class
const S3: F = ({t}) => {
  const a = CUT.s3, c0 = w('s3', 4) - 0.05, c1 = w('s3', 7) + 0.2, b = at('s3b') - 0.05, p0 = w('s3b', 1) - 0.05;
  const f = io((t - c0) / Math.max(0.4, c1 - c0)), mv = io((t - b) / 0.5), pie = io((t - p0) / 0.8);
  return (
    <Shot t={t} id="s3" look="blue" wipe="circle" push={20} titles={[[a + 0.04, 'NĂM 2017', 160, 'gold'], [b, 'HƠN 70% PHÂN KHÚC', 115, 'gold']]}>
      <Glow x={540} y={880} r={580} col="rgba(140,190,255,0.4)" />
      <Contact x={540} y={1120} w={760} op={1 - mv} />
      <P n="ex150" w={880 - 380 * mv} x={540} y={830 - 200 * mv} shadow={0.7} rim={0.7} sweep={sw(t, a + 0.3)} />
      {t > c1 ? <P n="cup" w={220 * clamp(back((t - c1) / 0.35), 0, 1.1)} x={880} y={620} z={60} op={1 - mv} shadow={0.5} /> : null}
      <Svg z={120} op={clamp((t - c0) / 0.15) * (1 - mv)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))'}}>
          <rect x={130} y={1130} width={820} height={190} rx={40} fill="rgba(10,14,24,0.8)" stroke={GOLD} strokeWidth={6} />
          <text x={540} y={1260} fontSize={112} fill={GOLD}>{fmt(214829 * f)} CHIẾC</text>
        </g>
      </Svg>
      <Svg z={80} op={clamp((t - b) / 0.3)}>
        <g style={{filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.5))'}} fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
          <circle cx={540} cy={1010} r={230} fill="#5b6573" stroke="#fff" strokeWidth={8} />
          {pie > 0.01 ? <path d={arc(540, 1010, 230, 0, 2 * Math.PI * 0.7 * pie)} fill={BLUE} stroke="#fff" strokeWidth={8} strokeLinejoin="round" /> : null}
          <text x={605} y={1095} fontSize={80} fill="#fff">{Math.round(70 * pie)}%+</text>
          <text x={445} y={935} fontSize={30} fill="#dfe4ea">CÒN LẠI</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 6: Honda Winner 2016 vs Exciter -- loses badly (to Nov 2017: 76,764 vs 188,695)
const S4: F = ({t}) => {
  const a = CUT.s4, wn = w('s4', 2) - 0.05, fight = w('s4', 6) - 0.05, b = at('s4b') - 0.05, lose = w('s4b', 1) - 0.05, half = w('s4b', 3) - 0.05;
  const kw = out((t - wn) / 0.45), g = clamp((t - fight) / 0.25), dim = clamp((t - lose) / 0.3);
  return (
    <Shot t={t} id="s4" look="dark" wipe="left" push={20} cx={shake(t, fight + 0.1, 14)} titles={[[a + 0.04, 'HONDA WINNER', 140], [fight, 'ĐẤU!', 200, 'orange'], [lose, 'THUA ĐẬM', 180, 'orange'], [half, 'CHƯA BẰNG MỘT NỬA', 110, 'gold']]}
      back={<Split />}>
      <P n="ex150" w={480} x={280} y={700} shadow={0.5} />
      {t > wn ? <P n="winner16" w={480} x={800 + 600 * (1 - kw)} y={700} shadow={0.5} filter={`grayscale(${0.6 * dim}) brightness(${1 - 0.3 * dim})`} /> : null}
      {t > fight ? <P n="gang" w={220} x={540} y={620 - 400 * (1 - out((t - fight) / 0.3))} z={80} rz={10 * Math.sin((t - fight) * 6) * Math.exp(-(t - fight) * 1.5)} op={g * (1 - clamp((t - b) / 0.2))} shadow={0.4} origin="50% 0%" /> : null}
      <Svg z={40}>
        <Bars t={t} max={200000} base={1250} H={330} items={[{x: 280, t0: b, v: 188695, col: BLUE}, {x: 800, t0: b + 0.25, v: 76764, col: HRED}]} />
        {t > b ? <text x={540} y={1300} textAnchor="middle" fontFamily={fontFamily} fontWeight={700} fontSize={30} fill="#dfe4ea" opacity={clamp((t - b) / 0.3)}>Doanh số đến 11/2017</text> : null}
      </Svg>
    </Shot>
  );
};
// 7: upgraded to Winner X, and cheaper
const Turn: F = ({t}) => {
  const a = CUT.turn, up = w('turn', 2) - 0.05, wx = w('turn', 5) - 0.05, gia = w('turn', 7) - 0.05;
  const m = clamp((t - wx) / 0.25), fl = Math.max(0, 1 - Math.abs(t - wx) / 0.2), tg = out((t - gia) / 0.35);
  return (
    <Shot t={t} id="turn" look="red" wipe="up" push={30} titles={[[a + 0.04, 'NÂNG CẤP', 170, 'gold'], [wx, 'WINNER X', 180, 'white'], [gia, 'GIÁ MỀM HƠN', 140, 'gold']]}>
      <Glow x={540} y={860} r={600} col="rgba(255,110,90,0.45)" />
      <Contact x={540} y={1140} w={800} />
      <P n="winner16" w={900} x={540} y={880} shadow={0.6} op={1 - m} sweep={sw(t, up, 0.6)} />
      {t > wx - 0.05 ? <P n="winnerx" w={920} x={540} y={875} shadow={0.7} rim={0.7} op={m} sweep={sw(t, wx + 0.1, 0.6)} /> : null}
      {t > gia ? <P n="tag" w={300} x={800} y={1120 - 500 * (1 - tg)} z={90} rz={-12 + 8 * Math.sin((t - gia) * 7) * Math.exp(-(t - gia) * 3)} shadow={0.4} /> : null}
      <Svg z={150}>
        <circle cx={540} cy={880} r={700} fill="#fff" opacity={0.75 * fl} />
        {t > gia ? <g transform={`translate(600 1120) scale(${clamp(back((t - gia - 0.15) / 0.3), 0, 1.1)})`}><circle r={70} fill={GREEN} stroke="#fff" strokeWidth={8} /><path d="M0 -36 V30 M-28 4 L0 34 L28 4" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g> : null}
      </Svg>
    </Shot>
  );
};
// 8: 2020 -- the crown flies from the Exciter to the Winner X
const S5: F = ({t}) => {
  const a = CUT.s5, ten = w('s5', 2) - 0.05, lose = w('s5', 10) - 0.05;
  const p = io(clamp((t - lose) / 0.7)), land = t - lose - 0.7, dim = clamp((t - lose) / 0.4);
  const cx = 290 + 510 * p, cy = 590 - 140 * Math.sin(Math.PI * p) + (land > 0 ? -18 * Math.exp(-land * 6) * Math.abs(Math.sin(land * 18)) : 0);
  return (
    <Shot t={t} id="s5" look="dark" wipe="circle" push={25} cx={land > 0 && land < 0.5 ? shake(t, lose + 0.7, 10) : 0} titles={[[a + 0.04, 'NĂM 2020', 170, 'gold'], [ten, 'LẦN ĐẦU SAU HƠN 10 NĂM', 92], [lose, 'EXCITER MẤT NGÔI', 120, 'orange']]}
      back={<Split />}>
      <Contact x={290} y={985} w={440} />
      <Contact x={800} y={985} w={440} />
      <P n="ex150" w={500} x={290} y={830} shadow={0.6} filter={`grayscale(${0.85 * dim}) brightness(${1 - 0.35 * dim})`} />
      <P n="winnerx" w={500} x={800} y={828} shadow={0.6} rim={0.6 * dim} sweep={sw(t, lose + 0.75, 0.6)} />
      <P n="crown" w={190} x={cx} y={cy} z={90} rz={360 * p} shadow={0.5} />
      {t > lose + 0.7 ? <Glow x={800} y={600} r={260} col="rgba(255,210,90,0.6)" op={1 - clamp((t - lose - 0.9) / 0.8)} /> : null}
    </Shot>
  );
};
// 9: 2025 -- Winner X ~30k vs Exciter under 20k
const S6: F = ({t}) => {
  const a = CUT.s6, g = w('s6', 5) - 0.05, b = at('s6b') - 0.05;
  return (
    <Shot t={t} id="s6" look="navy" wipe="left" push={20} titles={[[a + 0.04, 'NĂM 2025', 170, 'gold'], [b, 'EXCITER CHƯA TỚI 20 NGHÌN', 92, 'silver']]} back={<Split />}>
      <P n="winnerx" w={470} x={280} y={690} shadow={0.5} rim={0.5} />
      <P n="crown" w={140} x={300} y={520 + 4 * Math.sin(t * 4)} z={60} shadow={0.4} />
      <P n="ex155" w={470} x={800} y={700} shadow={0.5} />
      <Svg z={40}>
        <Bars t={t} max={32000} base={1250} H={330} items={[{x: 280, t0: g, v: 29623, col: HRED}, {x: 800, t0: b, v: 19409, col: BLUE}]} />
      </Svg>
    </Shot>
  );
};
// 10: look closer -- both are falling (2024 -> 2025)
const Twist: F = ({t}) => {
  const a = CUT.twist, both = w('twist', 3) - 0.05, fall = w('twist', 7) - 0.05;
  const Y = (v: number) => 1180 - (v / 45000) * 560, X0 = 230, X1 = 850;
  const p = io(clamp((t - both) / Math.max(0.5, fall - both + 0.3)));
  const lines = [{a: 40059, b: 29623, col: HRED, n: 'winnerx_s', lab: '-26%'}, {a: 29833, b: 19409, col: BLUE, n: 'ex155_s', lab: '-35%'}];
  return (
    <Shot t={t} id="twist" look="white" wipe="up" floorY={1300} push={15} titles={[[a + 0.04, 'NHƯNG NHÌN KỸ', 150, 'ink'], [fall, 'CẢ HAI ĐỀU TỤT', 140, 'orange']]}>
      <Svg z={0}>
        <g fontFamily={fontFamily} fontWeight={800} textAnchor="middle">
          <line x1={150} y1={1200} x2={940} y2={1200} stroke="#c9d0da" strokeWidth={4} />
          <text x={X0} y={1260} fontSize={44} fill="#3a414c">2024</text>
          <text x={X1} y={1260} fontSize={44} fill="#3a414c">2025</text>
          {lines.map((l, i) => {
            const xe = X0 + (X1 - X0) * p, ye = Y(l.a) + (Y(l.b) - Y(l.a)) * p;
            return (
              <g key={i} opacity={clamp((t - a - 0.1 - i * 0.15) / 0.3)}>
                <line x1={X0} y1={Y(l.a)} x2={xe} y2={ye} stroke={l.col} strokeWidth={16} strokeLinecap="round" />
                <circle cx={X0} cy={Y(l.a)} r={18} fill={l.col} stroke="#fff" strokeWidth={5} />
                <circle cx={xe} cy={ye} r={18} fill={l.col} stroke="#fff" strokeWidth={5} />
                {p > 0.95 ? <text x={X1} y={ye + 75} fontSize={56} fontWeight={900} fill={l.col}>{l.lab}</text> : null}
              </g>
            );
          })}
        </g>
      </Svg>
      {lines.map((l, i) => <P key={i} n={l.n} w={170} x={X0 - 125} y={Y(l.a)} z={20} op={clamp((t - a - 0.1 - i * 0.15) / 0.3)} shadow={0.3} />)}
    </Shot>
  );
};
// 11: the whole class lost nearly a third in one year
const FLEET = Array.from({length: 18}, (_, i) => ({r: Math.floor(i / 6), c: i % 6, n: ['winnerx_s', 'ex155_s', 'raider_s'][(i + Math.floor(i / 6)) % 3], gone: [1, 4, 6, 9, 14, 16].includes(i)}));
const Twist2: F = ({t}) => {
  const a = CUT.twist2, ms = w('twist2', 5) - 0.05;
  const g = clamp((t - ms) / 0.7);
  return (
    <Shot t={t} id="twist2" look="dark" wipe="circle" push={20} titles={[[a + 0.04, 'CẢ PHÂN KHÚC CÔN TAY', 110], [ms, 'MẤT GẦN 1/3', 170, 'orange']]}>
      <Glow x={540} y={860} r={560} col="rgba(255,120,90,0.3)" op={g} />
      {FLEET.map((b, i) => {
        const k = back(clamp((t - a - 0.05 - i * 0.03) / 0.3, 0, 1)), d = b.gone ? g : 0;
        return k <= 0.01 ? null : <P key={i} n={b.n} w={150 * clamp(k, 0, 1.1)} x={130 + b.c * 165} y={620 + b.r * 170 + 260 * d * d} z={-b.r * 20} op={1 - d} filter={d > 0 ? `grayscale(1) sepia(1) hue-rotate(-40deg) saturate(${1 + 3 * d})` : ''} shadow={0.3} />;
      })}
      <Svg z={120} op={clamp((t - ms) / 0.2)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))'}}>
          <rect x={230} y={1140} width={620} height={180} rx={40} fill="rgba(10,14,24,0.82)" stroke={RED} strokeWidth={6} />
          <text x={540} y={1265} fontSize={120} fill="#ff5a4a">-{(32.3 * g).toFixed(1).replace('.', ',')}%</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 12: electric scooters sold eight times as many
const Twist3: F = ({t}) => {
  const a = CUT.twist3, x8 = w('twist3', 7) - 0.05, vf = w('twist3', 5) - 0.05;
  const k = out((t - x8) / 0.3);
  return (
    <Shot t={t} id="twist3" look="blue" wipe="left" push={20} cx={shake(t, x8, 10)} titles={[[a + 0.04, 'XE MÁY ĐIỆN', 150, 'gold'], [x8, 'GẤP 8 LẦN', 190, 'gold']]}>
      <Glow x={540} y={860} r={580} col="rgba(160,230,255,0.45)" />
      <Contact x={540} y={1140} w={760} op={1 - k} />
      <P n="xedien" w={820} x={540} y={880} shadow={0.6} rim={0.6} op={1 - k} sweep={sw(t, a + 0.3)} />
      {t > vf && t < x8 + 0.3 ? <P n="sac" w={260} x={860} y={1080} z={80} rz={-10} op={clamp((t - vf) / 0.2) * (1 - k)} shadow={0.4} /> : null}
      {t > x8
        ? Array.from({length: 8}, (_, i) => {
            const kk = back(clamp((t - x8 - i * 0.05) / 0.3, 0, 1));
            return <P key={i} n="xedien_s" w={230 * clamp(kk, 0, 1.1)} x={180 + (i % 4) * 240} y={700 + Math.floor(i / 4) * 230} z={-Math.floor(i / 4) * 30} shadow={0.3} />;
          })
        : null}
      {t > x8 ? <P n="raider_s" w={200} x={540} y={1130} z={40} op={clamp((t - x8 - 0.4) / 0.3)} shadow={0.3} filter="grayscale(0.4)" /> : null}
      <Svg z={140} op={clamp((t - x8 - 0.4) / 0.3)}>
        <text x={540} y={1265} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={36} fill="#fff" stroke="rgba(0,0,0,0.5)" strokeWidth={6} paintOrder="stroke">so với cả nhóm côn tay chính hãng</text>
      </Svg>
    </Shot>
  );
};
// 13: king of the past, king of the present
const End: F = ({t}) => {
  const a = CUT.end, ex = w('end', 5) - 0.05, past = w('end', 7) - 0.05, b = at('endb') - 0.05, e = endOf('end');
  const kl = out((t - ex) / 0.4), kr = out((t - b) / 0.4);
  return (
    <Shot t={t} id="end" look="dark" wipe="circle" push={30} titles={[[a + 0.04, 'CÂU TRẢ LỜI', 160, 'gold']]} back={<Split op={clamp((t - ex) / 0.3)} />}
      over={<>
        <Pill t={t} t0={past} t1={e} x={290} y={1130} text="VUA QUÁ KHỨ" bg="#14181f" size={44} />
        <Pill t={t} t0={b + 0.15} t1={e} x={760} y={1130} text="VUA HIỆN TẠI" bg="#14181f" size={44} />
      </>}>
      {t < ex + 0.3 ? <P n="crown" w={340 * back(clamp((t - CUT.end) / 0.4, 0, 1))} x={540} y={840} z={60} ry={25 * Math.sin((t - CUT.end) * 3)} op={1 - clamp((t - ex) / 0.25)} shadow={0.5} /> : null}
      {t < ex + 0.3 ? <Glow x={540} y={840} r={420} col="rgba(255,210,90,0.5)" op={1 - clamp((t - ex) / 0.25)} /> : null}
      {t > ex ? <P n="ex150" w={480} x={290 - 500 * (1 - kl)} y={860} shadow={0.6} filter="sepia(0.45)" /> : null}
      {t > past ? <P n="crown" w={150} x={300} y={650 - 220 * (1 - out((t - past) / 0.3))} z={60} filter="sepia(0.6) brightness(0.85)" shadow={0.4} /> : null}
      {t > b ? <P n="winnerx" w={480} x={800 + 500 * (1 - kr)} y={858} shadow={0.6} rim={0.6} /> : null}
      {t > b + 0.2 ? <P n="crown" w={150} x={810} y={650 - 220 * (1 - out((t - b - 0.2) / 0.3))} z={60} shadow={0.4} /> : null}
    </Shot>
  );
};
// 14: the future -- maybe no clutch lever at all
const End2: F = ({t}) => {
  const a = CUT.end2, no = w('end2', 5) - 0.05, k = clamp((t - no) / 0.8), pl = out((t - no - 0.2) / 0.4);
  return (
    <Shot t={t} id="end2" look="dark" wipe="fade" push={40} titles={[[a + 0.04, 'CÒN TƯƠNG LAI?', 150, 'gold'], [no, 'HẾT TAY CÔN?', 160, 'orange']]}>
      <Glow x={540} y={880} r={560} col="rgba(200,215,240,0.3)" op={1 - 0.6 * k} />
      <P n="tayco" w={900} x={540 - 120 * pl} y={880} shadow={0.6} op={1 - 0.8 * k} blur={4 * k} filter={`grayscale(${k})`} />
      {t > no ? <P n="sac" w={420} x={780 + 500 * (1 - pl)} y={980} z={60} rz={-8} shadow={0.5} op={clamp(pl * 2)} /> : null}
    </Shot>
  );
};
// 15: which side are you on?
const Vote: F = ({t}) => {
  const a = CUT.vote, v2 = at('vote2') - 0.05, e = endOf('vote');
  return (
    <Shot t={t} id="vote" look="dark" wipe="up" push={15} titles={[[a + 0.04, 'PHE NÀO?', 180, 'gold'], [v2, 'BÌNH LUẬN ĐI', 160, 'gold']]} back={<Split />}>
      <P n="ex155" w={470} x={285} y={760} shadow={0.6} rim={0.5} />
      <P n="winnerx" w={470} x={800} y={756} shadow={0.6} rim={0.5} />
      <Svg z={60}>
        <g transform={`translate(540 760) scale(${clamp(back((t - a - 0.2) / 0.35), 0, 1.1)})`} fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
          <circle r={78} fill={GOLD} stroke="#fff" strokeWidth={8} />
          <text y={30} fontSize={80} fill="#14181f">VS</text>
        </g>
      </Svg>
      <Svg z={120}>
        <Bubbles t={t} t0={a + 0.5} t1={e} msgs={['Team Exciter!', 'Winner X mới là vua', 'Côn tay phải là Exciter', 'Winner X rẻ mà bền', 'Exciter 155 VVA bao ngon', 'Đi Winner X 3 năm chưa hỏng']} cols={[BLUE, HRED]} gap={0.42} />
      </Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, hook2: Hook2, s1: S1, s2: S2, s3: S3, s4: S4, turn: Turn, s5: S5, s6: S6, twist: Twist, twist2: Twist2, twist3: Twist3, end: End, end2: End2, vote: Vote};

export const Contay: React.FC<{guides?: boolean}> = ({guides}) => {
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
      <Audio src={staticFile('voice/contay.mp3')} />
      <Audio src={staticFile('audio/contay_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
