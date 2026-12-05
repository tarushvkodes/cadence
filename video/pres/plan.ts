/**
 * Builds the presentation's edit (src/pres/data/plan.json) from the script and the caption words:
 * - each talk part's span, found from its `from` and `to` phrases;
 * - the pauses inside it, tightened to PAUSE_KEEP seconds (only where the audio is quiet and no word is
 *   spoken), so the cut stays the speaker's own words in their own order;
 * - every cue phrase, as a frame inside its part;
 * - the captions, from the words each person actually said.
 * It fails on any cue it can't find.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { PARTS, type Part, type SpeakerId } from '../src/pres/script.ts';
import WORDS from '../src/pres/data/words.json' with { type: 'json' };
import type { Word } from './words.ts';
import { SOURCES } from '../../deck/lib/sources.mjs';

export const FPS = 30;
const PAUSE_MIN = 0.75;
const PAUSE_KEEP = 0.4;
/** How far above the quietest tenth of a span still counts as silence. */
const QUIET_DB = 15;
const LEAD = 0.3;
const TAIL = 0.6;
const MAX_CHARS = 52;

const here = (p: string) => new URL(p, import.meta.url).pathname;
const words = WORDS as Record<SpeakerId, Word[]>;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%']/g, '');

type Segment = { srcFrom: number; srcTo: number; at: number; rate: number };
type Caption = { text: string; from: number; to: number };
export type PlanPart = {
  id: string;
  kind: Part['kind'];
  from: number;
  dur: number;
  segments: Segment[];
  cues: Record<string, number>;
  captions: Caption[];
};

/** The first run of words matching `phrase` that starts inside [from, to]. */
function find(ws: Word[], phrase: string, from = 0, to = Infinity): { s: number; e: number } {
  const p = phrase.split(/\s+/).map(norm).filter(Boolean);
  for (let i = 0; i + p.length <= ws.length; i++) {
    const w = ws[i] as Word;
    if (w.s < from - 0.01 || w.s > to) continue;
    if (p.every((x, k) => norm(ws[i + k]?.w ?? '') === x)) return { s: w.s, e: (ws[i + p.length - 1] as Word).e };
  }
  throw new Error(`cue not found between ${from.toFixed(1)}s and ${to.toFixed(1)}s: "${phrase}"`);
}

/** Loudness of a clip's speech band (300 Hz to 3.4 kHz) in 10 ms frames, in dB, so room hum never sets the floor. */
function envelope(speaker: SpeakerId): number[] {
  const pcm = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', here(`../public/pres/${speaker}.mp4`), '-af', 'highpass=f=300,lowpass=f=3400', '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 30 });
  const per = 160;
  const out: number[] = [];
  for (let i = 0; i + per <= pcm.length / 2; i += per) {
    let sum = 0;
    for (let k = 0; k < per; k++) sum += (pcm.readInt16LE((i + k) * 2) / 32768) ** 2;
    out.push(10 * Math.log10(sum / per + 1e-12));
  }
  return out;
}

const envelopes = new Map<SpeakerId, number[]>();
const env = (s: SpeakerId) => envelopes.get(s) ?? (envelopes.set(s, envelope(s)), envelopes.get(s) as number[]);

/**
 * Spans of [from, to] to keep: everything but the middle of each long pause. A pause is a run of
 * quiet audio with no word starting in it, so a soft word splits a quiet run instead of hiding in it.
 */
function keep(speaker: SpeakerId, from: number, to: number): [number, number][] {
  const e = env(speaker);
  const a = Math.floor(from * 100);
  const b = Math.min(e.length - 1, Math.ceil(to * 100));
  const span = e.slice(a, b).sort((x, y) => x - y);
  const quiet = (span[Math.floor(span.length * 0.1)] as number) + QUIET_DB;
  const ws = words[speaker];
  const silent = e.map((v) => v < quiet);
  for (const w of ws) {
    for (let i = Math.round(w.s * 100) - 2; i <= Math.round(w.s * 100) + 2; i++) silent[i] = false;
  }
  const out: [number, number][] = [];
  let start = from;
  let run = -1;
  for (let i = a; i <= b; i++) {
    const q = i < b && silent[i] === true;
    if (q && run < 0) run = i;
    if (!q && run >= 0) {
      const s = run / 100;
      const t = i / 100;
      // Never cut into a word: clear the last word's end and the next word's start. A CTC span over
      // a second long is a word stretched across the pause after it, so its end is capped.
      const lastEnd = Math.max(0, ...ws.filter((w) => w.s < t).map((w) => Math.min(w.e, w.s + 1)));
      const nextStart = ws.find((w) => w.s >= s)?.s ?? Infinity;
      const cutFrom = Math.max(s + PAUSE_KEEP * 0.55, lastEnd + 0.12);
      const cutTo = Math.min(t - PAUSE_KEEP * 0.45, nextStart - 0.2);
      if (t - s >= PAUSE_MIN && s > from + 0.2 && t < to - 0.2 && cutTo - cutFrom >= 0.2) {
        out.push([start, cutFrom]);
        start = cutTo;
      }
      run = -1;
    }
  }
  out.push([start, to]);
  return out;
}

/**
 * Splits each sentence into as few caption cards as fit, of even length, preferring breaks after
 * commas and never leaving one or two words alone on a card.
 */
function split(sentence: Word[]): Word[][] {
  const text = (i: number, j: number) => sentence.slice(i, j).map((w) => w.w).join(' ');
  const total = text(0, sentence.length).length;
  const fewest = Math.max(1, Math.ceil(total / MAX_CHARS));
  let best: { c: number; cuts: number[] } = { c: Infinity, cuts: [] };
  for (const n of [fewest, fewest + 1]) {
    if (n > sentence.length) continue;
    const target = total / n;
    const cost = (i: number, j: number) => {
      const L = text(i, j).length;
      const orphan = j - i < 3 && sentence.length >= 3 ? 5000 : 0;
      return (L > MAX_CHARS ? 1e6 : 0) + orphan + (L - target) ** 2 - (/[,;:]$/.test(sentence[j - 1]?.w ?? '') ? 150 : 0);
    };
    // dp[k][j]: cheapest split of the first j words into k cards.
    const dp: { c: number; from: number }[][] = [[{ c: 0, from: 0 }]];
    for (let k = 1; k <= n; k++) {
      dp[k] = [];
      for (let j = 1; j <= sentence.length; j++) {
        let pick = { c: Infinity, from: 0 };
        for (let i = k - 1; i < j; i++) {
          const prev = dp[k - 1]?.[i];
          if (!prev || !Number.isFinite(prev.c)) continue;
          const c = prev.c + cost(i, j);
          if (c < pick.c) pick = { c, from: i };
        }
        (dp[k] as { c: number; from: number }[])[j] = pick;
      }
    }
    const end = dp[n]?.[sentence.length];
    if (!end || end.c + (n - fewest) * 400 >= best.c) continue;
    const cuts: number[] = [];
    let j = sentence.length;
    for (let k = n; k > 0; k--) {
      cuts.unshift(j);
      j = dp[k]?.[j]?.from ?? 0;
    }
    best = { c: end.c + (n - fewest) * 400, cuts };
  }
  return best.cuts.map((e, i) => sentence.slice(i ? best.cuts[i - 1] : 0, e));
}

function cards(ws: Word[]): Word[][] {
  const out: Word[][] = [];
  let sentence: Word[] = [];
  for (const w of ws) {
    sentence.push(w);
    if (/[.?!]$/.test(w.w)) {
      out.push(...split(sentence));
      sentence = [];
    }
  }
  if (sentence.length) out.push(...split(sentence));
  return out;
}

const parts: PlanPart[] = [];
let cursor = 0;
for (const part of PARTS) {
  if (part.kind === 'talk') {
    const ws = words[part.speaker];
    const start = find(ws, part.from).s - LEAD;
    const end = find(ws, part.to, start).e + TAIL;
    let at = 0;
    const segments: Segment[] = keep(part.speaker, start, end).map(([s, t]) => {
      const seg = { srcFrom: s, srcTo: t, at, rate: 1 };
      at += t - s;
      return seg;
    });
    /** Out time, in frames from the part's start, of a moment in the source. */
    const out = (src: number) => {
      const seg = segments.find((g) => src < g.srcTo) ?? (segments.at(-1) as Segment);
      return Math.round((seg.at + Math.max(0, Math.min(src, seg.srcTo) - seg.srcFrom)) * FPS);
    };
    const cues: Record<string, number> = {};
    const add = (c: string) => (cues[c] ??= out(find(ws, c, start, end).s));
    const walk = (v: unknown, key?: string): void => {
      if (typeof v === 'string' && key && ['cue', 'until', 'strike', 'pick', 'reason', 'decide', 'fullUntil'].includes(key)) add(v);
      else if (Array.isArray(v)) v.forEach((x) => walk(x));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
    };
    walk(part);
    const spoken = ws.filter((w) => w.s >= start && w.s < end);
    const list = cards(spoken);
    const captions = list.map((c, i) => {
      const from = out((c[0] as Word).s);
      const lastEnd = out((c.at(-1) as Word).e) + 9;
      const next = list[i + 1];
      const to = next ? Math.min(out((next[0] as Word).s), Math.max(lastEnd, from + 24)) : lastEnd;
      return { text: c.map((w) => w.w).join(' '), from, to };
    });
    const dur = Math.round(at * FPS);
    parts.push({ id: part.id, kind: part.kind, from: cursor, dur, segments, cues, captions });
    cursor += dur;
  } else if (part.kind === 'sources') {
    const dur = part.seconds * FPS;
    parts.push({ id: part.id, kind: part.kind, from: cursor, dur, segments: [], cues: {}, captions: [] });
    cursor += dur;
  } else {
    let at = 0;
    const segments = part.ranges.map((r) => {
      const rate = r.rate ?? 1;
      const seg = { srcFrom: r.from, srcTo: r.to, at, rate };
      at += (r.to - r.from) / rate;
      return seg;
    });
    const dur = Math.round(at * FPS);
    parts.push({ id: part.id, kind: part.kind, from: cursor, dur, segments, cues: {}, captions: [] });
    cursor += dur;
  }
}

const mmss = (f: number) => `${Math.floor(Math.round(f / FPS) / 60)}:${String(Math.round(f / FPS) % 60).padStart(2, '0')}`;
/** The deck's sources, for the closing card. */
const sources = Object.values(SOURCES as Record<string, { short: string; title?: string; venue: string }>).map((x) => ({
  short: x.short,
  text: `${x.title && !x.short.includes(x.title) ? `${x.title.replace(/([^?.])$/, '$1.')} ` : ''}${x.venue}.`,
}));
writeFileSync(here('../src/pres/data/plan.json'), JSON.stringify({ fps: FPS, total: cursor, parts, sources }, null, 1));
for (const p of parts) {
  const cut = p.kind === 'talk' ? ` (${p.segments.length - 1} pauses tightened)` : '';
  console.log(`${p.id.padEnd(11)} ${mmss(p.from)} +${mmss(p.dur)}${cut}`);
}
console.log(`total       ${mmss(cursor)}`);
