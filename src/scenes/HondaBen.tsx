import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SafeGuides, Subtitle, TT} from '../common/Captions';
import {Bg, Contact, Pill, Sprite, Stage, Title, back, clamp, io, key, lin, out, type Look, type SpriteProps, type Tone} from '../common/Fx25';
import {makeVoice} from '../common/voice';
import voice from '../data/hondabenVoice.json';
import sizes from '../data/hondabenSprites.json';
import {fontFamily} from '../theme';

// "Honda bền thật hay chỉ là tiếng?" 2.5D. Voice = user's recording at x1.2 (scripts/honda-ben.md).
// Bikes and props = ChatGPT images on #00FF00 cut into public/hondaben/ (some copied from public/contay). All bikes face right.
const V = makeVoice(voice);
const {at, word: w} = V;
export const HONDABEN_DURATION = Math.ceil((V.duration + 0.8) * TT.fps);
const RED = '#d8362a', GREEN = '#1f9d57', BLUE = '#1e6fd9', GOLD = '#e2b13c', GREY = '#8a93a0', HRED = '#e0262e';
const S = sizes as unknown as Record<string, [number, number]>;
const P: React.FC<Omit<SpriteProps, 'src' | 'size'> & {n: string}> = ({n, ...r}) => <Sprite src={`hondaben/${n}.png`} size={S[n]} {...r} />;
const hOf = (n: string, W: number) => (W * S[n][1]) / S[n][0];
const sw = (t: number, t0: number, d = 0.8) => (t - t0) / d;
const shake = (t: number, t0: number, a = 14) => (t > t0 && t < t0 + 0.5 ? a * Math.exp(-(t - t0) * 8) * Math.sin((t - t0) * 70) : 0);
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
type F = React.FC<{t: number}>;

const IDL = ['hook', 'hook2', 's1', 's2', 's3', 's4', 's5', 'twist', 's7', 's8', 's9', 'end', 'vote'] as const;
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
      <Img src={staticFile(`hondaben/${n}.png`)} style={{width: W, height: h, clipPath: clip}} />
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
      <linearGradient id="lh" x1="0" x2="1"><stop offset="0" stopColor="rgba(224,38,46,0.55)" /><stop offset="1" stopColor="rgba(224,38,46,0.15)" /></linearGradient>
      <linearGradient id="ry" x1="1" x2="0"><stop offset="0" stopColor="rgba(30,111,217,0.55)" /><stop offset="1" stopColor="rgba(30,111,217,0.15)" /></linearGradient>
    </defs>
    <rect x={0} y={0} width={540} height={1920} fill="url(#lh)" />
    <rect x={540} y={0} width={540} height={1920} fill="url(#ry)" />
    <rect x={536} y={0} width={8} height={1920} fill="rgba(255,255,255,0.7)" />
  </svg>
);
// full-frame photo backdrop with a slow push and a dark top/bottom for titles and subtitles
const Photo: React.FC<{t: number; a: number; b: number; src: string; dim?: number; push?: number; op?: number; filter?: string}> = ({t, a, b, src, dim = 0.15, push = 0.08, op = 1, filter = ''}) => {
  const k = clamp((t - a) / Math.max(0.5, b - a));
  return op <= 0.005 ? null : (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: op}}>
      <Img src={staticFile(src)} style={{position: 'absolute', left: -100, top: 0, width: 1280, height: 1920, transform: `scale(${1.02 + push * k})`, transformOrigin: '50% 45%', filter: `brightness(${1 - dim}) ${filter}`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,8,14,0.7) 0%, rgba(5,8,14,0) 30%, rgba(5,8,14,0) 58%, rgba(5,8,14,0.85) 100%)'}} />
    </div>
  );
};
// bar with a bike on top and a label inside (failure-rate charts)
type B = {x: number; t0: number; v: number; col: string; n: string; nw?: number; lab: string; name: string};
const RateBars: React.FC<{t: number; items: B[]; max: number; base: number; H: number; bw?: number; op?: number}> = ({t, items, max, base, H, bw = 200, op = 1}) => (
  <>
    <Svg z={30} op={op}>
      <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
        <line x1={90} y1={base} x2={990} y2={base} stroke="rgba(255,255,255,0.6)" strokeWidth={5} />
        {items.map((b, i) => {
          const k = io((t - b.t0) / 0.6), h = Math.max(8, (H * b.v * k) / max);
          return t < b.t0 ? null : (
            <g key={i} style={{filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.4))'}}>
              <rect x={b.x - bw / 2} y={base - h} width={bw} height={h} rx={14} fill={b.col} stroke="#fff" strokeWidth={5} />
              {h > 90 ? <text x={b.x} y={base - h + 72} fontSize={58} fill="#fff">{b.lab.replace(/\d+/, (d) => String(Math.round(+d * k)))}</text> : null}
              <text x={b.x} y={base + 62} fontSize={44} fill="#fff" opacity={clamp((t - b.t0) / 0.3)}>{b.name}</text>
            </g>
          );
        })}
      </g>
    </Svg>
    {items.map((b, i) => {
      const k = io((t - b.t0) / 0.6), h = Math.max(8, (H * b.v * k) / max), nw = b.nw ?? 240;
      return t < b.t0 ? null : <P key={i} n={b.n} w={nw} x={b.x} y={base - h - hOf(b.n, nw) / 2 - 6} z={30} op={op * clamp((t - b.t0) / 0.25)} shadow={0.3} />;
    })}
  </>
);
const Check: React.FC<{t: number; t0: number; x: number; y: number; s?: number}> = ({t, t0, x, y, s = 1}) => <Svg z={140}><Mark t={t} t0={t0} x={x} y={y} ok s={s} /></Svg>;
const bob = (t: number, a = 6) => a * Math.sin(t * 3.2);

// 1: everyone says Honda lasts longest -- any data?
const Hook: F = ({t}) => {
  const hd = w('hook', 3) - 0.05, b = at('hook1') - 0.05, so = w('hook1', 5) - 0.05;
  const kc = out((t - hd) / 0.35), km = out((t - b) / 0.5);
  return (
    <Shot t={t} id="hook" look="red" push={45} titles={[[0, 'AI CŨNG NÓI', 160, 'white'], [hd, 'HONDA BỀN NHẤT', 125, 'gold'], [so, 'SỐ LIỆU ĐÂU?', 160, 'gold']]}>
      <Glow x={540} y={860} r={600} col="rgba(255,120,100,0.45)" />
      <Contact x={540} y={1150} w={780} />
      <P n="wave" w={900} x={540 + 500 * (1 - out(t / 0.45))} y={900} shadow={0.7} rim={0.7} sweep={sw(t, 0.4, 0.7)} />
      {t > hd ? <P n="crown" w={210} x={590} y={560 - 320 * (1 - kc) + bob(t, 4)} z={80} op={clamp((t - hd) / 0.1)} shadow={0.5} /> : null}
      {t > b ? <P n="kinhlup" w={430} x={1300 - 560 * km + 120 * Math.sin((t - b) * 2.4)} y={860 + 50 * Math.cos((t - b) * 3.1)} z={140} rz={-14} shadow={0.6} /> : null}
    </Shot>
  );
};
// 2: went looking -- and the result makes Honda fans uneasy: the crown cracks
const Hook2: F = ({t}) => {
  const a = CUT.hook2, kq = w('hook2', 6) - 0.05, fan = w('hook2', 9) - 0.05, crack = w('hook2', 12) - 0.05;
  const k = out((t - crack) / 0.5), kb = back(clamp((t - a - 0.05) / 0.4, 0, 1)), wob = t > fan && t < crack ? 7 * Math.sin((t - fan) * 22) : 0;
  return (
    <Shot t={t} id="hook2" look="dark" wipe="circle" push={35} cx={shake(t, crack, 18)} titles={[[a + 0.04, 'ĐÃ ĐI TÌM', 170, 'gold'], [kq, 'VÀ KẾT QUẢ...', 150], [fan, 'FAN HONDA KHÓ CHỊU', 108, 'orange']]}>
      <Glow x={540} y={860} r={580} col="rgba(255,150,120,0.35)" />
      <Contact x={540} y={1150} w={760} />
      <P n="wave" w={880} x={540} y={905} shadow={0.7} rim={0.6} filter={`saturate(${1 - 0.5 * k})`} />
      <P n="khaosat" w={300 * clamp(kb, 0, 1.1)} x={230} y={640} z={110} rz={-10 + 3 * Math.sin(t * 2)} shadow={0.6} />
      <Half n="crown" w={270} x={600 - 120 * k} y={600 + 230 * k * k} z={80} rz={wob - 28 * k} clip="inset(0 50% 0 0)" op={1 - 0.3 * k} />
      <Half n="crown" w={270} x={600 + 120 * k} y={600 + 230 * k * k} z={80} rz={wob + 28 * k} clip="inset(0 0 0 50%)" op={1 - 0.3 * k} />
    </Shot>
  );
};
// 3: 2025 -- 2.2 million Hondas; nearly 9 in 10 new bikes from the big makers
const LINE = ['wave', 'vision', 'airblade', 'sh'];
const TEN = Array.from({length: 10}, (_, i) => ({r: Math.floor(i / 5), c: i % 5, n: i === 6 ? 'ex155_s' : `${LINE[i % 4]}_s`, honda: i !== 6}));
const S1: F = ({t}) => {
  const a = CUT.s1, c0 = w('s1', 4) - 0.05, c1 = w('s1', 11) + 0.1, b = at('s1b') - 0.05, nine = w('s1b', 9) - 0.05, e = endOf('s1');
  const f = io((t - c0) / Math.max(0.4, c1 - c0)), mv = out((t - b) / 0.4);
  return (
    <Shot t={t} id="s1" look="navy" wipe="left" push={20} titles={[[a + 0.04, 'NĂM 2025', 170, 'gold'], [c0, 'HONDA BÁN', 160], [b, '10 XE MỚI', 170], [nine, 'GẦN 9 LÀ HONDA', 135, 'gold']]}
      over={<Pill t={t} t0={nine + 0.4} t1={e} x={540} y={1250} text="85,9% · trong 5 hãng thành viên VAMM" bg="#14181f" size={36} />}>
      <Glow x={540} y={860} r={580} col="rgba(120,170,255,0.35)" />
      {LINE.map((n, i) => {
        const k = back(clamp((t - a - 0.15 - i * 0.12) / 0.35, 0, 1));
        return <P key={n} n={n} w={470 * clamp(k, 0, 1.1) * (1 - 0.6 * mv)} x={290 + (i % 2) * 500} y={680 + Math.floor(i / 2) * 300 - 200 * mv} z={-Math.floor(i / 2) * 20} op={1 - mv} shadow={0.5} rim={0.4} />;
      })}
      <Svg z={120} op={clamp((t - c0) / 0.15) * (1 - mv)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.6))'}}>
          <rect x={110} y={1150} width={860} height={180} rx={40} fill="rgba(10,14,24,0.82)" stroke={GOLD} strokeWidth={6} />
          <text x={540} y={1275} fontSize={104} fill={GOLD}>{fmt(2245562 * f)} XE</text>
        </g>
      </Svg>
      {t > b
        ? TEN.map((x, i) => {
            const k = back(clamp((t - b - 0.1 - i * 0.06) / 0.3, 0, 1)), lit = x.honda && t > nine + 0.06 * i;
            const X = 140 + x.c * 200, Y = 760 + x.r * 250;
            return (
              <div key={i}>
                <Svg z={-10}><circle cx={X} cy={Y} r={92 * clamp(k, 0, 1.1)} fill={lit ? HRED : 'rgba(255,255,255,0.12)'} stroke={lit ? '#fff' : 'rgba(255,255,255,0.3)'} strokeWidth={5} /></Svg>
                <P n={x.n} w={170 * clamp(k, 0, 1.1)} x={X} y={Y} z={10} shadow={0.3} filter={x.honda ? '' : 'grayscale(0.5) brightness(0.85)'} />
              </div>
            );
          })
        : null}
    </Shot>
  );
};
// 4: the Dream era, when a motorbike was a family fortune
const S2: F = ({t}) => {
  const a = CUT.s2, dr = w('s2', 6) - 0.05, b = at('s2b') - 0.05, gt = w('s2b', 8) - 0.05, e = endOf('s2');
  const kd = out((t - dr) / 0.45), ph = clamp((t - b) / 0.45);
  return (
    <Shot t={t} id="s2" look="dark" wipe="fade" push={30} titles={[[a + 0.04, 'NIỀM TIN', 170, 'gold'], [dr, 'DREAM THÁI', 175, 'gold'], [gt, 'CẢ GIA TÀI', 180, 'gold']]}
      back={<Photo t={t} a={b} b={e} src="hondaben/giadinh.jpg" op={ph} push={0.1} dim={0.05} />}>
      <Glow x={540} y={860} r={600} col="rgba(255,200,130,0.4)" op={1 - ph} />
      <Contact x={540} y={1150} w={780} op={1 - ph} />
      {t > dr - 0.05 ? <P n="dream" w={900} x={540 + 700 * (1 - kd)} y={880} shadow={0.7} rim={0.7} op={1 - ph} filter="sepia(0.2)" sweep={sw(t, dr + 0.35, 0.7)} /> : null}
    </Shot>
  );
};
// 5: but durability is measured in broken bikes
const S3: F = ({t}) => {
  const a = CUT.s3, mea = w('s3', 4) - 0.05, hong = w('s3', 9) - 0.05;
  const k = clamp((t - mea) / 0.14), s = 2.2 - 1.2 * out(k), kd = out((t - hong) / 0.4);
  return (
    <Shot t={t} id="s3" look="dark" wipe="up" push={25} cx={shake(t, mea + 0.12, 16)} titles={[[a + 0.04, 'BỀN HAY KHÔNG?', 135], [mea, 'ĐẾM SỐ XE HỎNG', 130, 'orange']]}>
      <Glow x={540} y={860} r={580} col="rgba(255,90,70,0.35)" op={k} />
      <Contact x={540} y={1150} w={760} />
      <P n="wave" w={860} x={540} y={905} shadow={0.6} filter={`brightness(${1 - 0.45 * k}) grayscale(${0.5 * k})`} />
      {t > mea ? <P n="canhbao" w={520 * s} x={540} y={760} z={120} op={clamp(k * 3)} shadow={0.6} /> : null}
      {t > hong ? <P n="dungcu" w={300} x={860} y={1090 - 300 * (1 - kd)} z={150} rz={200 * (1 - kd)} op={clamp((t - hong) / 0.1)} shadow={0.5} /> : null}
    </Shot>
  );
};
// 6: Consumer Reports surveyed 11,000+ owners in the US
const S4: F = ({t}) => {
  const a = CUT.s4, us = w('s4', 3) - 0.05, c0 = w('s4', 7) - 0.05, c1 = w('s4', 12) + 0.2;
  const f = io((t - c0) / Math.max(0.4, c1 - c0)), kb = back(clamp((t - a - 0.1) / 0.45, 0, 1));
  return (
    <Shot t={t} id="s4" look="white" wipe="left" floorY={1300} push={25} titles={[[a + 0.04, 'CONSUMER REPORTS', 112, 'ink'], [us, 'KHẢO SÁT TẠI MỸ', 130, 'orange']]}>
      <P n="khaosat" w={400 * clamp(kb, 0, 1.1)} x={540} y={790} z={40} rz={-4 + 2 * Math.sin(t * 1.6)} shadow={0.6} />
      {[0, 1, 2].map((i) => <Check key={i} t={t} t0={c0 + 0.25 + i * 0.3} x={[260, 820, 800][i]} y={[650, 720, 960][i]} s={0.7} />)}
      <Svg z={120} op={clamp((t - c0) / 0.15)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" style={{filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.35))'}}>
          <rect x={120} y={1110} width={840} height={180} rx={40} fill="#14181f" stroke={GOLD} strokeWidth={6} />
          <text x={540} y={1235} fontSize={96} fill={GOLD}>{fmt(11000 * f)}+ CHỦ XE</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 7-8: four-year failure rates -- Yamaha 11%, Honda 12%, Suzuki 12%
const S5: F = ({t}) => {
  const a = CUT.s5, rate = w('s5', 5) - 0.05, ya = w('s5', 3) - 0.05, lo = w('s5', 10) - 0.05, ho = at('s6') - 0.05, su = w('s6', 4) - 0.05;
  return (
    <Shot t={t} id="s5" look="navy" wipe="circle" push={15} titles={[[a + 0.04, 'SAU 4 NĂM', 170, 'gold'], [rate, 'TỶ LỆ XE HỎNG', 140], [lo, 'YAMAHA 11%', 165, 'gold'], [ho, 'HONDA 12%', 170, 'gold'], [su, 'NGANG SUZUKI', 150]]}>
      <Svg z={10} op={clamp((t - rate) / 0.3)}>
        <text x={540} y={560} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={40} fill="#dfe4ea">càng thấp càng bền</text>
      </Svg>
      <RateBars t={t} max={14} base={1250} H={420} items={[
        {x: 230, t0: ya, v: 11, col: BLUE, n: 'ex155_s', lab: '11%', name: 'YAMAHA'},
        {x: 540, t0: ho, v: 12, col: HRED, n: 'winnerx_s', lab: '12%', name: 'HONDA'},
        {x: 850, t0: su, v: 12, col: '#c9a227', n: 'raider_s', lab: '12%', name: 'SUZUKI'},
      ]} />
      {t > lo ? <P n="crown" w={120} x={230} y={630 + bob(t)} z={60} op={clamp((t - lo) / 0.2)} shadow={0.4} /> : null}
    </Shot>
  );
};
// 9: Honda is durable -- just not more durable than Yamaha
const Twist: F = ({t}) => {
  const a = CUT.twist, ok = w('twist', 3) - 0.05, but = w('twist', 5) - 0.05, ya = w('twist', 9) - 0.05;
  const kg = clamp((t - ya) / 0.3);
  return (
    <Shot t={t} id="twist" look="dark" wipe="left" push={20} titles={[[a + 0.04, 'HONDA BỀN THẬT', 135, 'gold'], [but, 'NHƯNG KHÔNG BỀN HƠN', 100, 'orange']]} back={<Split />}>
      <Contact x={285} y={990} w={430} />
      <Contact x={800} y={990} w={430} />
      <P n="wave" w={480} x={285} y={840} shadow={0.6} rim={0.4} />
      <P n="ex155" w={480} x={800} y={835} shadow={0.6} rim={0.4 + 0.5 * kg} sweep={sw(t, ya + 0.1, 0.6)} />
      {t > ya ? <Glow x={800} y={840} r={330} col="rgba(120,180,255,0.6)" op={kg} /> : null}
      <Check t={t} t0={ok} x={285} y={600} s={0.9} />
      <Svg z={80} op={clamp((t - but) / 0.25)}>
        <g fontFamily={fontFamily} fontWeight={900} textAnchor="middle" fontSize={130} stroke="rgba(0,0,0,0.5)" strokeWidth={8} paintOrder="stroke">
          <text x={285} y={1190} fill="#fff">12%</text>
          <text x={800} y={1190} fill={GOLD}>11%</text>
          <text x={285} y={1250} fontSize={34} strokeWidth={5} fill="#dfe4ea">HONDA</text>
          <text x={800} y={1250} fontSize={34} strokeWidth={5} fill="#dfe4ea">YAMAHA</text>
        </g>
      </Svg>
    </Shot>
  );
};
// 10: the real gap: Japanese ~1 in 10, BMW ~4 in 10
const S7: F = ({t}) => {
  const a = CUT.s7, b = at('s7b') - 0.05, hl = w('s7b', 7) - 0.05, bm = w('s7b', 8) - 0.05, e = endOf('s7');
  const sweep = clamp((t - a - 0.1) / Math.max(0.6, b - a));
  return (
    <Shot t={t} id="s7" look="dark" wipe="up" push={15} cx={shake(t, bm + 0.5, 12)} titles={[[a + 0.04, 'CHÊNH LỆCH LỚN', 145, 'gold'], [b, 'XE NHẬT ~1/10', 150, 'gold'], [bm, 'BMW 4/10', 185, 'orange']]}>
      {t < b + 0.3 ? <P n="kinhlup" w={360} x={120 + 840 * io(sweep)} y={850 + 60 * Math.sin(sweep * 6)} z={120} rz={-14} op={1 - clamp((t - b) / 0.3)} shadow={0.5} /> : null}
      <RateBars t={t} max={42} base={1250} H={560} bw={210} items={[
        {x: 230, t0: b, v: 11, col: '#5b8def', n: 'wave_s', lab: '~10%', name: 'XE NHẬT'},
        {x: 540, t0: hl, v: 26, col: '#7a828e', n: 'harley', nw: 250, lab: '26%', name: 'HARLEY'},
        {x: 850, t0: bm, v: 40, col: RED, n: 'bmw', nw: 250, lab: '~40%', name: 'BMW'},
      ]} />
      {t > bm + 0.5 ? <Glow x={850} y={900} r={320} col="rgba(255,80,60,0.5)" op={1 - clamp((t - e + 0.4) / 0.4)} /> : null}
    </Shot>
  );
};
// 11: then why do Vietnamese trust Honda most?
const S8: F = ({t}) => {
  const a = CUT.s8, tin = w('s8', 5) - 0.05, q = back(clamp((t - a - 0.1) / 0.45, 0, 1.15));
  return (
    <Shot t={t} id="s8" look="blue" wipe="circle" push={40} titles={[[a + 0.04, 'VẬY VÌ SAO', 160], [tin, 'VẪN TIN HONDA?', 140, 'gold']]}>
      <Glow x={540} y={820} r={600} col="rgba(255,210,90,0.35)" />
      <Contact x={540} y={1160} w={700} />
      <P n="wave" w={760} x={540} y={950} shadow={0.6} filter="brightness(0.75)" />
      <Svg z={150}>
        <text x={540} y={880} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={560 * q} fill={GOLD} stroke="#fff" strokeWidth={10} paintOrder="stroke" transform={`rotate(${6 * Math.sin(t * 2.5)} 540 700)`} style={{filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.6))'}}>?</text>
      </Svg>
    </Shot>
  );
};
// 12: repair shops everywhere, cheap parts, easy resale
const ITEMS: [string, number, string][] = [['dungcu', 5, 'TIỆM SỬA KHẮP NƠI'], ['phutung', 7, 'PHỤ TÙNG RẺ'], ['tag', 10, 'BÁN LẠI DỄ']];
const S9: F = ({t}) => {
  const a = CUT.s9, b = at('s9b') - 0.05, e = endOf('s9');
  return (
    <Shot t={t} id="s9" look="dark" wipe="left" push={10} titles={[[a + 0.04, 'ĐI ĐÂU CŨNG CÓ', 135, 'gold'], [b, 'HỎNG CŨNG CHẲNG KHỔ', 100, 'gold']]}
      back={<Photo t={t} a={a} b={e} src="hondaben/tiemsua.jpg" dim={0.3} push={0.12} />}
      over={<>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          {ITEMS.map(([, i], j) => {
            const t0 = w('s9', i) - 0.05, k = back(clamp((t - t0) / 0.35, 0, 1.1));
            return t < t0 ? null : <rect key={j} x={70} y={600 + j * 230 - 95} width={940 * clamp(k, 0, 1)} height={190} rx={40} fill="rgba(10,14,24,0.78)" stroke="rgba(255,255,255,0.35)" strokeWidth={3} />;
          })}
        </svg>
        {ITEMS.map(([n, i, s], j) => {
          const t0 = w('s9', i) - 0.05, k = back(clamp((t - t0) / 0.35, 0, 1.1)), Y = 600 + j * 230;
          return t < t0 ? null : (
            <div key={n}>
              <Sprite src={`hondaben/${n}.png`} size={S[n]} w={210 * k} x={190} y={Y} rz={-6} shadow={0.4} />
              <div style={{position: 'absolute', left: 310, top: Y - 34, fontFamily, fontWeight: 900, fontSize: 50, color: '#fff', opacity: clamp((t - t0 - 0.1) / 0.2), whiteSpace: 'nowrap'}}>{s}</div>
              <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><Mark t={t} t0={t0 + 0.25} x={940} y={Y} ok s={0.55} /></svg>
            </div>
          );
        })}
      </>} />
  );
};
// 13: maybe not the most durable -- but the one that lets people sleep easy
const End: F = ({t}) => {
  const a = CUT.end, cc = w('end', 1) - 0.05, b = at('endb') - 0.05, yt = w('endb', 6) - 0.05;
  const fall = clamp((t - cc) / 0.6), ks = back(clamp((t - b) / 0.5, 0, 1.1)), dim = clamp((t - b) / 0.35);
  return (
    <Shot t={t} id="end" look="dark" wipe="circle" push={35} titles={[[a + 0.04, 'CHƯA CHẮC BỀN NHẤT', 108], [b, 'NHƯNG', 170, 'gold'], [yt, 'YÊN TÂM NHẤT', 170, 'gold']]}>
      <Glow x={540} y={840} r={620} col="rgba(255,210,90,0.5)" op={dim} />
      <Contact x={540} y={1150} w={760} op={1 - dim} />
      <P n="wave" w={880} x={540} y={905} shadow={0.7} op={1 - dim} filter={`brightness(${1 - 0.4 * dim})`} />
      <P n="crown" w={210} x={590 + 140 * fall} y={560 + 520 * fall * fall} z={80} rz={70 * fall} op={1 - clamp((fall - 0.8) / 0.2)} shadow={0.5} />
      {t > b ? <P n="khien" w={480 * ks} x={540} y={850 + bob(t, 8)} z={100} shadow={0.6} rim={0.6} sweep={sw(t, yt, 0.7)} /> : null}
    </Shot>
  );
};
// 14: which brand, how many years? comment
const Vote: F = ({t}) => {
  const a = CUT.vote, yr = w('vote', 6) - 0.05, v2 = at('vote2') - 0.05, e = endOf('vote');
  return (
    <Shot t={t} id="vote" look="dark" wipe="up" push={15} titles={[[a + 0.04, 'XE NHÀ HÃNG GÌ?', 140, 'gold'], [yr, 'CHẠY MẤY NĂM?', 150, 'gold'], [v2, 'BÌNH LUẬN ĐI', 160, 'gold']]} back={<Split />}>
      <P n="wave" w={470} x={285} y={760} shadow={0.6} rim={0.5} />
      <P n="ex155" w={470} x={800} y={756} shadow={0.6} rim={0.5} />
      <Svg z={60}>
        <g transform={`translate(540 760) scale(${clamp(back((t - a - 0.2) / 0.35), 0, 1.1)})`} fontFamily={fontFamily} fontWeight={900} textAnchor="middle">
          <circle r={78} fill={GOLD} stroke="#fff" strokeWidth={8} />
          <text y={30} fontSize={80} fill="#14181f">VS</text>
        </g>
      </Svg>
      <Svg z={120}>
        <Bubbles t={t} t0={a + 0.4} t1={e} msgs={['Wave nhà 12 năm chưa hỏng', 'Sirius 10 năm vẫn ngon', 'Dream của bố 25 năm rồi', 'Exciter 8 năm chưa bổ máy', 'Honda bán lại được giá', 'Yamaha bền không kém']} cols={[HRED, BLUE]} gap={0.4} />
      </Svg>
    </Shot>
  );
};

const C: Record<Id, F> = {hook: Hook, hook2: Hook2, s1: S1, s2: S2, s3: S3, s4: S4, s5: S5, twist: Twist, s7: S7, s8: S8, s9: S9, end: End, vote: Vote};

export const HondaBen: React.FC<{guides?: boolean}> = ({guides}) => {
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
      <Audio src={staticFile('voice/hondaben.mp3')} />
      <Audio src={staticFile('audio/hondaben_bed.wav')} volume={0.22} />
    </AbsoluteFill>
  );
};
