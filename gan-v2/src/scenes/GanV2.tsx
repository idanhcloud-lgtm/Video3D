import {AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {useEffect, useState} from 'react';
import {BlendSeq, makeAnchorLookup, type Anchors} from '../common/BlenderFrames';
import {makeVoice} from '../common/voice';
import anchorsJson from '../data/ganAnchors.json';
import anchorsLegJson from '../data/gan_legAnchors.json';
import oldVoice from '../data/ganVoice.json';
import newVoice from '../data/ganV2Voice.json';
import runJson from '../data/gan_runAnchors.json';

// Tendon video v2 for the client (Tendoactive), 30/11: new client script; voice re-recorded 01/12 (gan_v2_moi.mp3); the 'goal' sentence re-read 01/12 to the registered claim
// and spliced in (gan_v2_sua.wav, 77.9 s).
// Output is 60 fps: the 30 fps Blender frames are blended in between, overlays and labels move at the full 60 fps.
// The 3D frames are the ones of the magnifier build (gan + gan_leg + bubble), re-timed: every new voice time is
// mapped onto the old voice time of the same words, so the old shots stay in sync without a new Blender render.
// Lexend card titles (navy + lime), one-line captions, product box from "viên uống bổ gân". No watermark (client video).
const O = makeVoice(oldVoice);
const N = makeVoice(newVoice);
const FPS = 60; // output frame rate
const SRC_FPS = 30; // frame rate of the Blender renders and their anchors
export const GANV2_DURATION = Math.ceil((N.duration + 0.6) * FPS);
const OLD_LAST = 2501; // frames rendered for the old build (f0001…f2501)
const LEG_FIRST = 600, LEG_LAST = 2316; // frames rendered for the leg shot (gan_leg)
const anchor = makeAnchorLookup(anchorsJson as Anchors);
const anchorLeg = makeAnchorLookup(anchorsLegJson as Anchors);

// ---------------- new time -> old time ----------------
const SAME = ['hook', 'ask', 'today', 'parts', 'need', 'cable', 'collagen', 'bundle', 'loose', 'matrix', 'roles', 'over', 'fray', 'problem', 'white', 'blood'];
const PAIRS: [number, number][] = (() => {
  const p: [number, number][] = [];
  for (const id of SAME) {
    const a = N.phrase(id), b = O.phrase(id);
    if (a.words.length === b.words.length && id !== 'blood') a.words.forEach((w, i) => p.push([w, b.words[i]]));
    else p.push([a.start, b.start]);
  }
  // "Nếu để gân tự hồi phục…" -> the leg shot of the old "three things" part (chips removed)
  p.push([N.at('self'), O.at('three')], [N.at('pill') - 0.02, O.at('three') + (N.at('pill') - N.at('self'))]);
  // pill + goal sentence -> old cream-tendon / pill shots; ending -> old ending
  p.push([N.at('pill'), O.at('threeb')], [N.at('end') - 0.02, O.at('end1') - 0.02]);
  p.push([N.at('end'), O.at('end1')], [N.duration + 0.6, O.duration]);
  return p.sort((x, y) => x[0] - y[0]);
})();
const toOld = (t: number) => {
  if (t <= PAIRS[0][0]) return PAIRS[0][1] + (t - PAIRS[0][0]);
  for (let i = 1; i < PAIRS.length; i++) {
    const [a0, b0] = PAIRS[i - 1], [a1, b1] = PAIRS[i];
    if (t <= a1) return a1 - a0 < 1e-3 ? b1 : b0 + ((t - a0) / (a1 - a0)) * (b1 - b0);
  }
  return Math.min(O.duration, PAIRS[PAIRS.length - 1][1]);
};

// ---------------- fonts ----------------
const VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const fonts = () => Promise.all([
  ...['600', '700'].map((w) => loadFont({family: 'Lexend', url: staticFile(`fonts/lexend-vietnamese-${w}-normal.woff2`), weight: w, unicodeRange: VI})),
  ...['600', '700', '800'].map((w) => loadFont({family: 'Lexend', url: staticFile(`fonts/lexend-latin-${w}-normal.woff2`), weight: w, unicodeRange: LA})),
]);
const F = 'Lexend, sans-serif';
const OLDF = '"Segoe UI Black", "Segoe UI", sans-serif';
const BG = 'linear-gradient(180deg, #C4E6F8 0%, #8FC6EE 45%, #3F8EDB 100%)';
const VIGNETTE = 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,40,90,0.28) 100%)';
const INK = '#2A3B55';
const NAVY = 'rgba(20,38,110,0.88)';
const LIME = '#D4E157';
const WHITE = '#FFFFFF';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const win = (t: number, t0: number, t1: number, f = 0.2) => Math.min(sm((t - t0) / f), 1 - sm((t - t1 + f) / f));

// ---------------- magnifier bubble (same as the old build) ----------------
const BUB_MAIN = {x: 540, y: 760, r: 300, s: 0.45};
const BUB_SIDE = {x: 290, y: 1010, r: 210, s: 0.3}; // product box takes the right side now
let BUB = BUB_MAIN;
const toBubble = (p: {x: number; y: number}) => ({x: BUB.x + (p.x - 540) * BUB.s, y: BUB.y + (p.y - 960) * BUB.s});
const Bubble: React.FC<{k: number; pos: number; p: {x: number; y: number}}> = ({k, pos, p}) => {
  if (k <= 0) return null;
  const R = BUB.r * (0.6 + 0.4 * k);
  const dx = BUB.x - p.x, dy = BUB.y - p.y, L = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx), b = Math.asin(Math.min(0.99, R / L)), tl = Math.sqrt(Math.max(0, L * L - R * R));
  const t1 = {x: p.x + tl * Math.cos(a - b), y: p.y + tl * Math.sin(a - b)};
  const t2 = {x: p.x + tl * Math.cos(a + b), y: p.y + tl * Math.sin(a + b)};
  const sc = BUB.s * (R / BUB.r);
  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0, opacity: k}} width={1080} height={1920}>
        <polygon points={`${p.x},${p.y} ${t1.x},${t1.y} ${t2.x},${t2.y}`} fill="rgba(255,210,63,0.30)" stroke="#FFD23F" strokeWidth={6} strokeLinejoin="round" />
        <circle cx={p.x} cy={p.y} r={34} fill="rgba(255,210,63,0.25)" stroke={INK} strokeWidth={12} />
        <circle cx={p.x} cy={p.y} r={34} fill="none" stroke="#FFD23F" strokeWidth={7} />
      </svg>
      <div style={{position: 'absolute', left: BUB.x - R, top: BUB.y - R, width: 2 * R, height: 2 * R, borderRadius: '50%', overflow: 'hidden', opacity: k,
        background: 'radial-gradient(circle at 50% 40%, #E6F4FD 0%, #9CCDF1 70%, #6FAEE6 100%)', border: '12px solid #FFFFFF', boxSizing: 'border-box',
        boxShadow: `0 0 0 5px ${INK}, 0 18px 40px rgba(10,40,90,0.35)`}}>
        <BlendSeq dir="blender/gan" pos={pos} lo={1} hi={OLD_LAST} style={{width: 1080 * sc, height: 1920 * sc, left: R - 12 - 540 * sc, top: R - 12 - 960 * sc}} />
      </div>
    </>
  );
};

// ---------------- labels on the 3D (old timing, old style kept: they were approved) ----------------
const Tag: React.FC<{t: number; t0: number; t1: number; p: {x: number; y: number}; text: string; color?: string; dy?: number; dx?: number}> = (
  {t, t0, t1, p, text, color = INK, dy = 150, dx = 0}) => {
  const k = win(t, t0, t1, 0.2);
  if (k <= 0 || p.x < -100 || p.x > 1180 || p.y < -100 || p.y > 2000) return null;
  const x = Math.min(790, Math.max(290, p.x + dx));
  const ly = Math.min(1250, Math.max(560, p.y + dy - 30));
  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0, opacity: k}} width={1080} height={1920}>
        <line x1={p.x} y1={p.y} x2={x} y2={ly} stroke={INK} strokeWidth={6} />
        <circle cx={p.x} cy={p.y} r={12} fill="#FFB300" stroke={INK} strokeWidth={5} />
      </svg>
      <div style={{position: 'absolute', left: x - 260, width: 520, top: ly, textAlign: 'center', opacity: k, transform: `scale(${0.85 + 0.15 * k})`}}>
        <span style={{display: 'inline-block', padding: '8px 26px', background: 'rgba(255,255,255,0.95)', border: `6px solid ${INK}`, borderRadius: 30,
          fontFamily: F, fontWeight: 700, fontSize: 40, color}}>{text}</span>
      </div>
    </>
  );
};

const Badge: React.FC<{t: number; t0: number; t1: number; p: {x: number; y: number}}> = ({t, t0, t1, p}) => {
  const k = win(t, t0, t1, 0.2);
  if (k <= 0) return null;
  const beat = 1 + 0.12 * Math.max(0, Math.sin(((t % 0.55) / 0.55) * Math.PI));
  const x = Math.min(900, Math.max(180, p.x + 210));
  return (
    <div style={{position: 'absolute', left: x - 120, top: Math.min(1250, Math.max(600, p.y - 60)), width: 240, textAlign: 'center', opacity: k,
      transform: `scale(${beat * (0.6 + 0.4 * k)})`}}>
      <span style={{display: 'inline-block', padding: '6px 26px', background: '#E5392E', border: '7px solid #2A1A05', borderRadius: 36,
        fontFamily: OLDF, fontWeight: 900, fontSize: 70, color: WHITE, boxShadow: '0 10px 0 rgba(0,0,0,0.25)'}}>×8</span>
    </div>
  );
};

const Flash: React.FC<{t: number; cuts: number[]}> = ({t, cuts}) => {
  const k = Math.max(0, ...cuts.map((c) => 1 - Math.abs(t - c) / 0.18));
  if (k <= 0) return null;
  return <AbsoluteFill style={{background: '#FFFFFF', opacity: 0.85 * sm(k)}} />;
};

// ---------------- card titles (approved sample: gan-khach/mau-the-tieu-de.jpg) ----------------
type Line = [string, boolean][];
const TITLES: {s: number; e: number; lines: Line[]}[] = [
  {s: N.word('hook', 6), e: N.at('ask') - 0.1, lines: [[['Gánh ', false], ['6–8 lần', true]], [['cân nặng cơ thể', false]]]},
  {s: N.at('cable'), e: N.at('collagen') - 0.1, lines: [[['Gân = ', false], ['sợi cáp', true]], [['truyền lực', false]]]},
  {s: N.word('collagen', 4), e: N.at('bundle') - 0.2, lines: [[['Collagen type I', true]]]},
  {s: N.at('matrix'), e: N.at('roles') - 0.1, lines: [[['Chất nền', true]], [['giữ các sợi lại với nhau', false]]]},
  {s: N.word('over', 12), e: N.at('problem') - 0.1, lines: [[['Gân bị ', false], ['xơ', true]]]},
  {s: N.at('white'), e: N.at('blood') + 1.2, lines: [[['Vì sao gân', false]], [['màu trắng?', true]]]},
  {s: N.word('pill', 6), e: N.at('goal') + 2.2, lines: [[['Viên uống ', false], ['bổ gân', true]]]},
];
const CardTitle: React.FC<{t: number}> = ({t}) => {
  const cur = TITLES.find((x) => t >= x.s && t < x.e);
  if (!cur) return null;
  const k = win(t, cur.s, cur.e, 0.22);
  return (
    <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: k,
      transform: `translateY(${(1 - k) * -24}px) scale(${0.94 + 0.06 * k})`}}>
      <div style={{padding: '18px 40px 22px', borderRadius: 28, background: NAVY, border: '4px solid rgba(255,255,255,0.9)',
        boxShadow: '0 14px 30px rgba(10,30,70,0.35)', textAlign: 'center', maxWidth: 960}}>
        {cur.lines.map((l, i) => (
          <div key={i} style={{fontFamily: F, fontWeight: 700, fontSize: i === 0 || l.some(([, hot]) => hot) ? 76 : 62, lineHeight: 1.15, color: WHITE, whiteSpace: 'nowrap'}}>
            {l.map(([s, hot], j) => <span key={j} style={{color: hot ? LIME : WHITE}}>{s}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------- one-line captions (approved sample: gan-khach/mau-chu-moi.jpg) ----------------
type W = {w: string; s: number; e: number};
const WORDS: W[] = N.phrases.flatMap((p) => p.text.split(' ').map((x, i, arr) => ({w: x, s: p.words[i], e: i + 1 < arr.length ? p.words[i + 1] : p.end})));
// chunks of at most ~19 characters, never across a sentence; break after a comma
const CHUNKS: number[][] = (() => {
  const out: number[][] = [];
  let k = 0;
  for (const p of N.phrases) {
    const n = p.text.split(' ').length;
    let cur: number[] = [], len = 0;
    for (let i = 0; i < n; i++, k++) {
      const w = WORDS[k].w;
      if (cur.length && len + 1 + w.length > 19) {
        out.push(cur);
        cur = [];
        len = 0;
      }
      cur.push(k);
      len += (cur.length > 1 ? 1 : 0) + w.length;
      if (/[,:]$/.test(w) && len > 9) {
        out.push(cur);
        cur = [];
        len = 0;
      }
    }
    if (cur.length) out.push(cur);
  }
  return out;
})();
const Captions: React.FC<{t: number}> = ({t}) => {
  let i = WORDS.findIndex((x, k) => t >= x.s && (k + 1 >= WORDS.length || t < WORDS[k + 1].s));
  if (i < 0) i = 0;
  const chunk = CHUNKS.find((c) => c.includes(i))!;
  const text = chunk.map((k) => WORDS[k].w.replace(/[.,!?:]+$/, '')).join(' ');
  const size = Math.min(66, 66 * (19 / Math.max(19, text.length)));
  return (
    <div style={{position: 'absolute', top: 1440, left: 30, right: 30, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: F, fontWeight: 700, fontSize: size}}>
      {chunk.map((k) => {
        const on = k === i;
        return (
          <span key={k} style={{display: 'inline-block', margin: '0 11px', color: on ? '#FFE14D' : WHITE, WebkitTextStroke: '9px #111827', paintOrder: 'stroke fill',
            textShadow: '0 6px 0 rgba(0,0,0,0.25)', transform: on ? 'scale(1.08)' : undefined}}>{WORDS[k].w.replace(/[.,!?:]+$/, '')}</span>
        );
      })}
    </div>
  );
};

// ---------------- product box (approved sample: gan-khach/mau-the-nen-san-pham.png) ----------------
const Product: React.FC<{t: number}> = ({t}) => {
  const t0 = N.word('pill', 6), t1 = N.at('end') + 0.2;
  const k = win(t, t0, t1, 0.35);
  if (k <= 0) return null;
  const claim = win(t, N.at('goal'), t1, 0.35);
  return (
    <div style={{position: 'absolute', right: 40, top: 900, width: 470, display: 'flex', flexDirection: 'column', alignItems: 'center',
      opacity: k, transform: `translateX(${(1 - k) * 80}px)`}}>
      <div style={{width: 470, padding: 18, borderRadius: 30, background: 'rgba(255,255,255,0.96)', boxShadow: '0 16px 34px rgba(10,30,70,0.35)'}}>
        <Img src={staticFile('gan_ads/tendoactive.png')} style={{width: '100%', display: 'block'}} />
      </div>
      <div style={{marginTop: 16, padding: '12px 20px', borderRadius: 20, background: NAVY, fontFamily: F, fontWeight: 600, fontSize: 30,
        lineHeight: 1.3, color: WHITE, textAlign: 'center', opacity: claim}}>
        Bổ sung dưỡng chất, hỗ trợ nuôi dưỡng gân, dây chằng, hỗ trợ tăng cường sức khỏe của gân, dây chằng
      </div>
    </div>
  );
};


// ---------------- running-man opening (model S6), 0 -> "Cùng tự tay lắp ráp" ----------------
// heel/calf/z = near (left) leg from Blender; heelR/calfR/zR = far (right) leg, read from the frames by tools/run_far_leg.py
type RunF = {f: number; heel: number[]; calf: number[]; z: number; heelR: number[]; calfR: number[]; zR: number};
const RUN = (runJson as {frames: RunF[]}).frames;
const RUN_END = N.at('today');
const RUN_DIR = 1; // ground streaks move this way (opposite to the running direction on screen)
const R_LAST = 192; // after this frame the camera closes in on the left heel and the right leg leaves the picture
const strikes = (z: (a: RunF) => number, last: number) => {
  const out: number[] = [];
  RUN.forEach((a, i) => {
    if (i > 0 && a.f <= last && z(a) < 0.04 && z(RUN[i - 1]) >= 0.04 && (!out.length || a.f - 1 - out[out.length - 1] * SRC_FPS >= 12)) out.push((a.f - 1) / SRC_FPS);
  });
  return out;
};
const STRIKES_L = strikes((a) => a.z, Infinity);
const STRIKES_R = strikes((a) => a.zR, R_LAST);
const runAt = (t: number) => {
  const ft = Math.max(0, Math.min(RUN.length - 1, t * SRC_FPS));
  const a = RUN[Math.floor(ft)], b = RUN[Math.min(RUN.length - 1, Math.floor(ft) + 1)], k = ft - Math.floor(ft);
  const l = (x: number[], y: number[]) => [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
  return {f: a.f + k * (b.f - a.f), heel: l(a.heel, b.heel), calf: l(a.calf, b.calf), heelR: l(a.heelR, b.heelR), calfR: l(a.calfR, b.calfR)};
};
const hitOf = (list: number[], t: number) => {
  const last = [...list].reverse().find((s) => s <= t);
  return last === undefined ? 0 : Math.exp(-(t - last) * 4.5);
};
// the lower leg glows red for a moment each time its foot hits the ground
const LegHit: React.FC<{hit: number; heel: number[]; calf: number[]; zoom: number}> = ({hit, heel, calf, zoom}) => {
  if (hit <= 0.02) return null;
  const [hx, hy] = heel, [cx, cy] = calf;
  return (
    <>
      <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#FF4A3A" strokeWidth={(18 + 30 * zoom) * hit} strokeLinecap="round" opacity={0.9 * hit} />
      <circle cx={(cx + hx) / 2} cy={(cy + hy) / 2} r={(70 + 120 * zoom) * hit} fill="url(#hot)" />
      {/* impact ring only right after the hit, while the foot is still on the ground */}
      {zoom < 0.5 && hit > 0.45 && <ellipse cx={hx} cy={hy + 14} rx={40 + 160 * (1 - hit)} ry={10 + 40 * (1 - hit)} fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={(hit - 0.45) / 0.55} />}
    </>
  );
};
const Runner: React.FC<{t: number}> = ({t}) => {
  const a = runAt(t);
  const zoom = sm((t - N.at('ask')) / 1.8);
  const hitL = hitOf(STRIKES_L, t), hitR = hitOf(STRIKES_R, t);
  return (
    <>
      {/* moving ground streaks give the sense of speed while the runner stays in frame */}
      {zoom < 1 && (
        <svg style={{position: 'absolute', left: 0, top: 0, opacity: 0.55 * (1 - zoom)}} width={1080} height={1920}>
          {Array.from({length: 9}, (_, i) => {
            const y = 1240 + (i % 3) * 38;
            const x = ((i * 260 + RUN_DIR * t * 900) % 1300 + 1300) % 1300 - 110;
            return <line key={i} x1={x} y1={y} x2={x + 110} y2={y} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />;
          })}
        </svg>
      )}
      <BlendSeq dir="blender/gan_run" pos={a.f} lo={RUN[0].f} hi={RUN[RUN.length - 1].f} />
      {(hitL > 0.02 || hitR > 0.02) && (
        <svg style={{position: 'absolute', left: 0, top: 0}} width={1080} height={1920}>
          <defs>
            <radialGradient id="hot"><stop offset="0%" stopColor="#FF3B2F" stopOpacity="0.95" /><stop offset="100%" stopColor="#FF3B2F" stopOpacity="0" /></radialGradient>
          </defs>
          <LegHit hit={hitR} heel={a.heelR} calf={a.calfR} zoom={zoom} />
          <LegHit hit={hitL} heel={a.heel} calf={a.calf} zoom={zoom} />
        </svg>
      )}
    </>
  );
};

export const GanV2: React.FC<{runner?: boolean}> = ({runner = true}) => {
  const RE = runner ? RUN_END : -1;
  const frame = useCurrentFrame();
  const [h] = useState(() => delayRender('lexend'));
  useEffect(() => { fonts().then(() => continueRender(h)); }, [h]);
  const t = frame / FPS;
  const to = toOld(t); // everything on the 3D layer runs on the old clock
  const oldPos = Math.max(1, Math.min(OLD_LAST, to * SRC_FPS + 1)); // fractional Blender frame (1-based)
  const SECS: [string, string][] = [['collagen', 'over'], ['fray', 'problem'], ['threeb', 'end1']];
  const sec = SECS.find(([a, b]) => to >= O.at(a) - 0.6 && to < O.at(b));
  BUB = sec && sec[0] === 'threeb' ? BUB_SIDE : BUB_MAIN;
  const A = (n: string) => (sec ? anchorLeg(n, to) : anchor(n, to));
  const AM = (n: string) => (sec ? toBubble(anchor(n, to)) : anchor(n, to));
  const bubK = sec ? win(to, O.at(sec[0]) - 0.1, O.at(sec[1]), 0.4) : 0;
  const w = O.word;
  return (
    <AbsoluteFill style={{background: BG}}>
      {t < RE ? <Runner t={t} /> : sec ? <BlendSeq dir="blender/gan_leg" pos={oldPos} lo={LEG_FIRST} hi={LEG_LAST} /> : <BlendSeq dir="blender/gan" pos={oldPos} lo={1} hi={OLD_LAST} />}
      <AbsoluteFill style={{background: VIGNETTE}} />
      {sec && <Bubble k={bubK} pos={oldPos} p={A('tendon')} />}
      {t >= RE && <Badge t={to} t0={w('hook', 9)} t1={O.at('ask')} p={A('tendon')} />}
      {t >= RE && <Tag t={to} t0={w('hook', 6)} t1={O.at('ask') + 0.6} p={A('tendon')} text="gân gót chân (Achilles)" dy={260} />}
      <Tag t={to} t0={w('parts', 3) + 0.3} t1={O.at('need') + 0.8} p={A('belly')} text="múi cơ bắp chân" color="#C0392B" dy={-220} />
      <Tag t={to} t0={w('parts', 7) + 0.3} t1={O.at('need') + 0.8} p={A('heel')} text="xương gót" dy={-120} dx={260} />
      <Tag t={to} t0={w('need', 14)} t1={O.at('cable')} p={A('tendon')} text="GÂN" color="#C77700" dy={120} />
      <Tag t={to} t0={w('collagen', 10)} t1={O.at('bundle')} p={AM('hair')} text="sợi tóc: to hơn ~1000 lần" color="#6B4A2E" dy={-160} />
      <Tag t={to} t0={w('bundle', 13)} t1={O.at('loose')} p={AM('rope')} text="dây thừng" color="#6B4A2E" dy={-200} />
      <Tag t={to} t0={w('roles', 0)} t1={w('roles', 4)} p={AM('fiber')} text="collagen: chịu lực kéo" color="#C77700" dy={-200} />
      <Tag t={to} t0={w('roles', 4)} t1={O.at('over')} p={AM('gel')} text="chất nền: giữ cả bó" color="#1C8FC0" dy={-260} />
      <Tag t={to} t0={w('blood', 2)} t1={w('blood', 7)} p={A('vessel_m')} text="cơ: nhiều mạch máu" color="#C0392B" dy={-200} />
      <Tag t={to} t0={w('blood', 4)} t1={O.at('three')} p={A('vessel_t')} text="gân: rất ít" color={INK} dy={160} />
      <Flash t={t} cuts={[...(runner ? [RUN_END] : []), N.at('collagen'), N.at('over'), N.at('fray'), N.at('problem'), N.at('pill'), N.at('end')]} />
      <Product t={t} />
      <CardTitle t={t} />
      <Captions t={t} />
      <Audio src={staticFile('voice/gan_v2_sua.wav')} />
    </AbsoluteFill>
  );
};
