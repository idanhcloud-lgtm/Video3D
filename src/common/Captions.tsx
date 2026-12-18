import {fontFamily} from '../theme';
import type {Phrase} from './voice';

// TikTok vertical frame and the UI zones kept clear of important content
export const TT = {width: 1080, height: 1920, fps: 30, safeTop: 230, safeBottom: 470, buttonsRight: 130};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const backOut = (x: number) => {
  const c = clamp01(x);
  return 1 + 2.7 * (c - 1) ** 3 + 1.7 * (c - 1) ** 2;
};

// ---------------- subtitles: one line at a time, the spoken word highlighted ----------------
// A phrase is cut into one-line chunks (about MAX_CHARS characters, preferring to break after punctuation);
// the chunk shown is the one whose first word has been spoken. A chunk that is still too long shrinks to fit.
const MAX_CHARS = 22;

export function chunkWords(words: string[]): number[][] {
  const chunks: number[][] = [];
  let cur: number[] = [];
  let len = 0;
  words.forEach((w, i) => {
    if (cur.length && len + 1 + w.length > MAX_CHARS) {
      chunks.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(i);
    len += (len ? 1 : 0) + w.length;
    if (/[,.:;!?…]$/.test(w) && len >= 10 && i < words.length - 1) {
      chunks.push(cur);
      cur = [];
      len = 0;
    }
  });
  if (cur.length) chunks.push(cur);
  // don't leave a lone short word at the end: glue it to the previous line when that still fits
  if (chunks.length > 1) {
    const last = chunks[chunks.length - 1];
    const prev = chunks[chunks.length - 2];
    const lastLen = last.map((i) => words[i]).join(' ').length;
    const prevLen = prev.map((i) => words[i]).join(' ').length;
    if (last.length === 1 && lastLen + prevLen + 1 <= MAX_CHARS + 4) {
      chunks.splice(chunks.length - 2, 2, [...prev, ...last]);
    }
  }
  return chunks;
}

export const Subtitle: React.FC<{t: number; phrases: Phrase[]; hide?: string[]; multiLine?: boolean; upcoming?: string}> = ({t, phrases, hide = [], multiLine = false, upcoming = 'rgba(255,255,255,0.75)'}) => {
  const p = phrases.find((x, i) => t >= x.start && t < (phrases[i + 1]?.start ?? x.end + 1));
  if (!p || hide.includes(p.id)) return null;
  const words = p.text.split(' ');
  const chunks = multiLine ? [words.map((_, i) => i)] : chunkWords(words);
  let ci = 0;
  chunks.forEach((c, k) => {
    if (k > 0 && t >= p.words[c[0]] - 0.05) ci = k;
  });
  const chunk = chunks[ci];
  const start = ci === 0 ? p.start : p.words[chunk[0]] - 0.05;
  const pop = smooth((t - start) / 0.12);
  const chars = chunk.map((i) => words[i]).join(' ').length;
  const size = multiLine ? 58 : Math.min(62, Math.floor((62 * (MAX_CHARS + 2)) / Math.max(chars, MAX_CHARS + 2)));
  return (
    <div
      style={{
        position: 'absolute',
        left: 120, // clear of the TikTok buttons on the right, centred
        right: 120,
        bottom: TT.safeBottom,
        display: 'flex',
        flexWrap: multiLine ? 'wrap' : 'nowrap',
        whiteSpace: multiLine ? undefined : 'nowrap',
        justifyContent: 'center',
        gap: '4px 20px',
        fontFamily,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.18,
        textAlign: 'center',
        transform: `scale(${0.92 + 0.08 * pop})`,
        opacity: pop,
      }}
    >
      {chunk.map((i) => {
        const w = words[i];
        const on = t >= p.words[i] && (i + 1 >= words.length || t < p.words[i + 1] + 0.05);
        const said = t >= p.words[i];
        return (
          <span
            key={i}
            style={{
              color: on ? '#ffd23f' : said ? '#ffffff' : upcoming,
              WebkitTextStroke: '8px #111418',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 14px rgba(0,0,0,0.45)',
              transform: on ? 'scale(1.08)' : undefined,
              display: 'inline-block',
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

// ---------------- hook: big text pages, each line popping in as it is spoken ----------------
export type HookLine = {text: string; at: number; size: number; color: string; wobble?: boolean};
export type HookPage = {from: number; lines: HookLine[]};

export const HookPages: React.FC<{t: number; pages: HookPage[]; end: number; top?: number}> = ({t, pages, end, top = TT.safeTop + 30}) => {
  const i = pages.findIndex((p, k) => t >= p.from && t < (pages[k + 1]?.from ?? end + 0.4));
  if (i < 0) return null;
  const page = pages[i];
  const last = i === pages.length - 1;
  const out = last ? 1 - smooth((t - end - 0.1) / 0.3) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 40,
        right: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        fontFamily,
        fontWeight: 800,
        textAlign: 'center',
        lineHeight: 1.08,
        opacity: out,
        transform: `scale(${1 + 0.15 * (1 - out)})`,
      }}
    >
      {page.lines.map((l, k) => {
        const t0 = l.at - 0.05;
        if (t < t0) return <div key={k} style={{fontSize: l.size, visibility: 'hidden'}}>{l.text}</div>;
        const pop = backOut((t - t0) / 0.3);
        const wob = l.wobble ? Math.sin((t - t0) * 9) * 3 * smooth((t - t0 - 0.3) / 0.2) : 0;
        return (
          <div
            key={k}
            style={{
              fontSize: l.size,
              color: l.color,
              WebkitTextStroke: `${Math.round(l.size / 7)}px #111418`,
              paintOrder: 'stroke fill',
              textShadow: '0 8px 24px rgba(0,0,0,0.45)',
              transform: `scale(${pop}) rotate(${wob}deg)`,
              opacity: clamp01((t - t0) / 0.08 + 0.3),
              whiteSpace: 'nowrap',
            }}
          >
            {l.text}
          </div>
        );
      })}
    </div>
  );
};

// TikTok UI zones, for checking the layout in previews only
export const SafeGuides: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: TT.safeTop, background: 'rgba(255,0,80,0.25)'}} />
    <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: TT.safeBottom, background: 'rgba(255,0,80,0.25)'}} />
    <div style={{position: 'absolute', top: 760, bottom: TT.safeBottom, right: 0, width: TT.buttonsRight, background: 'rgba(0,180,255,0.25)'}} />
  </div>
);
