/**
 * Turns whisper's word timings for each presenter (pres/asr, large-v3-turbo, with the medium model
 * where turbo looped) into the caption words the presentation shows: src/pres/data/words.json.
 *
 * Captions follow what each person said. The only edits are the words whisper misheard, listed in
 * FIXES, each a phrase as whisper wrote it and the words actually spoken.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { SpeakerId } from '../src/pres/script.ts';

export type Word = { w: string; s: number; e: number };

const here = (p: string) => new URL(p, import.meta.url).pathname;

function read(file: string): Word[] {
  const t = JSON.parse(readFileSync(here(`asr/${file}`), 'utf8')).transcription as { offsets: { from: number; to: number }; text: string }[];
  return t.map((x) => ({ w: x.text.trim(), s: x.offsets.from / 1000, e: x.offsets.to / 1000 })).filter((x) => x.w && !/^\[.*\]$/.test(x.w));
}

/** Turbo looped "what's known" over 87.5 to 95.6 s of Tarushv's take; the medium model heard it right. */
function tarushv(): Word[] {
  const turbo = read('L_tarushv.json');
  const medium = read('tarushv.json');
  const from = 87.5;
  const to = 95.6;
  const patch = medium.filter((x) => x.s >= 88.5 && x.s < 94.5).map((x) => ({ ...x, s: x.s - 0.3, e: x.e - 0.3 }));
  const rest = turbo.filter((x) => x.s >= to);
  /** The loop's last "what's known." shares a timestamp with the real "And" that follows it. */
  return [...turbo.filter((x) => x.s < from), ...patch, ...rest.slice(rest.findIndex((x) => x.w === 'And'))];
}

const FIXES: Record<SpeakerId, [heard: string, said: string][]> = {
  tarushv: [
    ['Tarush,', 'Tarushv,'],
    ['Kadence.', 'Cadence.'],
    ['Thanks, Akira.', 'Thanks, Zykira.'],
    ['Three good AI', 'Three, good AI'],
    ['each time, And the answer', 'each time, and the answer'],
  ],
  ingrid: [
    ['Payton Puth,', 'Paetyn Puff,'],
    ['Tarush Kozki,', 'Tarushv Kosgi,'],
    ['Vincent Friska,', 'Vincent Friscia,'],
  ],
  paetyn: [
    ['general chat box,', 'general chatbot,'],
    ['general chat box.', 'general chatbots.'],
    ['This wrote out', 'This ruled out'],
    ['This wrote out', 'This ruled out'],
    ['motion or reclaim.', 'Motion or Reclaim.'],
    ['As you can see, as you can see', 'As you can see'],
  ],
  vincent: [
    ['clod agent.', 'Claude agent.'],
    ['Four reader data', 'Four read your data,'],
    ['E-suggestion', 'Each suggestion'],
    ['React and Byte', 'React and Vite,'],
    ['Next, we\'ll show you all how it works. Next, we\'ll show you all how it works.', 'Next, we\'ll show you all how it works.'],
  ],
  zykira: [
    ['tracker flow', 'tracker Flo'],
    ['on her mental', 'on hormonal'],
    ['Arrange, never', 'A range, never'],
    ['each two call.', 'each tool call.'],
    ['We\'ll support it next or week.', 'Well supported, mixed, or weak.'],
    ['Settings, settings and settings show it', 'Settings shows it'],
  ],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%']/g, '');

/** Replaces the first run of words matching `heard` with `said`, spread over the same span. */
function fix(words: Word[], heard: string, said: string): Word[] {
  const h = heard.split(' ').map(norm);
  for (let i = 0; i + h.length <= words.length; i++) {
    if (!h.every((x, k) => norm(words[i + k]?.w ?? '') === x)) continue;
    const s = words[i]?.s ?? 0;
    const e = words[i + h.length - 1]?.e ?? s;
    const out = said.split(' ');
    const step = (e - s) / out.length;
    const fresh = out.map((w, k) => ({ w, s: s + k * step, e: s + (k + 1) * step }));
    return [...words.slice(0, i), ...fresh, ...words.slice(i + h.length)];
  }
  throw new Error(`fix not found: "${heard}"`);
}

const SPEAKERS: Record<SpeakerId, () => Word[]> = {
  tarushv,
  ingrid: () => read('L_ingrid.json'),
  paetyn: () => read('L_paetyn.json'),
  vincent: () => read('L_vincent.json'),
  zykira: () => read('L_zykira.json'),
};

const out = Object.fromEntries(
  (Object.keys(SPEAKERS) as SpeakerId[]).map((id) => [id, FIXES[id].reduce((w, [heard, said]) => fix(w, heard, said), SPEAKERS[id]())]),
);
writeFileSync(here('../src/pres/data/words.json'), JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length} words`).join('\n'));
