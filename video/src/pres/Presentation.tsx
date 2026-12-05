import React from 'react';
import { AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import '../../../src/styles/base.css';
import '../../../src/styles/glass.css';
import { Glass } from '../../../src/ui/Glass.tsx';
import { paletteCss } from '../../../src/ui/palette.ts';
import { Ring } from '../kit/Ring.tsx';
import { C, CLAMP, ease, FONT, PHASE, rise, SHADOW, tween } from '../kit/theme.ts';
import PLAN from './data/plan.json';
import { SECTIONS, SPEAKERS, type Hue, type Part, type SectionId, type SpeakerId } from './script.ts';
import { SlideView, STAGE } from './Slides.tsx';
import { cueFrame, FPS, SlideClock, TIMED, type PlanPart, type Segment } from './timing.ts';

if (typeof document !== 'undefined') document.documentElement.dataset.theme = 'light';

type Talk = Extract<Part, { kind: 'talk' }>;

const HUE: Record<SpeakerId, Hue> = { tarushv: 'follicular', ingrid: 'menstrual', paetyn: 'follicular', vincent: 'ovulatory', zykira: 'luteal' };
const EDGE = 8;

/** Where a speaker's card sits: the right-hand column, centred a little above the middle. */
function camRect(speaker: SpeakerId) {
  const { w, h } = SPEAKERS[speaker].cam;
  return { x: 1920 - 80 - w, y: Math.round((1080 - h) / 2) - 40, w, h };
}

/** Plays a clip's kept spans back to back, with a short fade at each join so no cut clicks. */
const Spans: React.FC<{ src: string; segments: Segment[]; style?: React.CSSProperties; muted?: boolean; volume?: number }> = ({ src, segments, style, muted, volume = 1 }) => (
  <>
    {segments.map((s, i) => {
      const from = Math.round(s.at * FPS);
      const len = Math.round(((s.srcTo - s.srcFrom) / s.rate) * FPS);
      return (
        <Sequence key={i} from={from} durationInFrames={len} layout="none">
          <OffthreadVideo
            src={staticFile(src)}
            startFrom={Math.round(s.srcFrom * FPS)}
            playbackRate={s.rate}
            muted={muted}
            volume={(f) => volume * Math.min(1, (f + 1) / 3, (len - f) / 3)}
            style={style}
          />
        </Sequence>
      );
    })}
  </>
);

const SectionChip: React.FC<{ section: SectionId; sub?: string }> = ({ section, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = SECTIONS[section];
  const p = rise(frame, 4, fps);
  return (
    <div style={{ position: 'absolute', right: 80, top: 44, opacity: p, transform: `translateY(${(1 - p) * -14}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 22px 12px 14px', borderRadius: 40, background: C.elevated, boxShadow: SHADOW.card, border: `1px solid ${C.line}` }}>
        <Ring size={40} bead={s.n / 6} stroke={4.6} />
        <div>
          <div style={{ font: `600 25px/1.1 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.01em' }}>
            {s.n}. {s.name}
          </div>
          {sub ? <div style={{ font: `500 18px/1.2 ${FONT.sans}`, color: C.ink3, marginTop: 3 }}>{sub}</div> : null}
        </div>
      </div>
    </div>
  );
};

/** The speaker's name under their card: in on their first frame, there for their whole part. */
const NameTag: React.FC<{ speaker: SpeakerId; x: number; y: number; w: number; at: number }> = ({ speaker, x, y, w, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = rise(frame, at, fps);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderRadius: 30, background: C.elevated, boxShadow: SHADOW.card, border: `1px solid ${C.line}` }}>
        <div style={{ width: 13, height: 13, borderRadius: 13, background: PHASE[HUE[speaker]].solid }} />
        <div style={{ font: `600 26px/1 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.01em' }}>{SPEAKERS[speaker].name}</div>
      </div>
    </div>
  );
};

/** Burned-in captions of what the speaker said, on the film's Liquid Glass bar. */
const Captions: React.FC<{ plan: PlanPart }> = ({ plan }) => {
  const frame = useCurrentFrame();
  const c = plan.captions.find((x) => frame >= x.from && frame < x.to);
  if (!c) return null;
  const o = Math.min(1, (frame - c.from + 1) / 3, (c.to - frame) / 3);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 38, display: 'flex', justifyContent: 'center', opacity: o }}>
      <Glass radius={20} frost={18} style={{ padding: '12px 26px', boxShadow: SHADOW.lift, maxWidth: 1560 }}>
        <div style={{ font: `600 34px/1.3 ${FONT.sans}`, letterSpacing: '-0.015em', color: C.ink, textAlign: 'center', whiteSpace: 'nowrap' }}>{c.text}</div>
      </Glass>
    </div>
  );
};

/** A course topic docked to the foot of the speaker's card while they speak to it. */
const Callouts: React.FC<{ part: Talk; plan: PlanPart; rect: { x: number; y: number; w: number; h: number } }> = ({ part, plan, rect }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const live = (part.callouts ?? [])
    .map((c) => ({ c, from: cueFrame(plan, c.cue) as number, to: cueFrame(plan, c.until) ?? plan.dur }))
    .filter((x) => frame >= x.from && frame < x.to)
    .at(-1);
  if (!live) return null;
  const p = Math.min(rise(frame, live.from, fps), 1 - tween(frame, live.to - 8, 8, ease.in));
  return (
    <div style={{ position: 'absolute', left: rect.x - 30, top: rect.y + rect.h - 175, width: rect.w + 60, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
      <div style={{ padding: '20px 24px', borderRadius: 22, background: C.ink, color: C.bg, boxShadow: SHADOW.window }}>
        <div style={{ font: `650 18px/1.2 ${FONT.sans}`, color: PHASE.ovulatory.tint, letterSpacing: '0.01em' }}>Course connection: {live.c.topic}</div>
        <div style={{ font: `450 22px/1.36 ${FONT.sans}`, marginTop: 8 }}>{live.c.body}</div>
      </div>
    </div>
  );
};

const TalkPart: React.FC<{ part: Talk; plan: PlanPart }> = ({ part, plan }) => {
  const frame = useCurrentFrame();
  const card = camRect(part.speaker);
  const full = cueFrame(plan, part.fullUntil);
  const m = full === null ? 1 : tween(frame, full - 4, 26, ease.inOut);
  const rect = {
    x: interpolate(m, [0, 1], [0, card.x]),
    y: interpolate(m, [0, 1], [0, card.y]),
    w: interpolate(m, [0, 1], [1920, card.w]),
    h: interpolate(m, [0, 1], [1080, card.h]),
  };
  const enter = full === null ? rise(frame, 0, FPS) : 1;
  const exit = tween(frame, plan.dur - EDGE, EDGE, ease.in);
  const pos = full !== null && m < 1 ? interpolate(m, [0, 1], [50, 52]) + '% 42%' : SPEAKERS[part.speaker].cam.pos;
  const cam = SPEAKERS[part.speaker].cam;
  const zoom = 1 + ((cam.zoom ?? 1) - 1) * m;
  const beats = part.beats.map((b) => ({ ...b, at: cueFrame(plan, b.cue) as number }));
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div
        style={{
          position: 'absolute',
          left: rect.x,
          top: rect.y,
          width: rect.w,
          height: rect.h,
          borderRadius: 36 * m,
          overflow: 'hidden',
          boxShadow: m > 0.02 ? SHADOW.window : 'none',
          background: '#000',
          opacity: enter,
          transform: `scale(${0.94 + 0.06 * enter})`,
        }}
      >
        <Spans src={`pres/${part.speaker}.mp4`} segments={plan.segments} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${zoom})`, transformOrigin: cam.focus ?? '50% 50%' }} />
      </div>
      {beats.map((b, i) => {
        const next = beats[i + 1]?.at ?? plan.dur;
        const len = next - b.at + (beats[i + 1] ? 12 : 0);
        return (
          <Sequence key={b.cue + i} from={b.at} durationInFrames={Math.max(1, len)} layout="none">
            <SlideClock.Provider value={{ plan, start: b.at }}>
              <BeatFrame len={len} last={!beats[i + 1]}>
                <SlideView slide={b.slide} />
              </BeatFrame>
            </SlideClock.Provider>
          </Sequence>
        );
      })}
      {m > 0.98 ? <NameTag speaker={part.speaker} x={card.x} y={card.y + card.h + 22} w={card.w} at={full === null ? 6 : full + 22} /> : null}
      {full !== null && m < 0.98 ? <NameTag speaker={part.speaker} x={80} y={60} w={420} at={10} /> : null}
      {part.section ? <SectionChip section={part.section} /> : null}
      <Callouts part={part} plan={plan} rect={card} />
      <Captions plan={plan} />
    </AbsoluteFill>
  );
};

/** A slide's place on the stage, with its exit: lift and fade as the next slide comes in. */
const BeatFrame: React.FC<{ len: number; last: boolean; children: React.ReactNode }> = ({ len, last, children }) => {
  const frame = useCurrentFrame();
  const out = last ? 0 : tween(frame, len - 12, 12, ease.in);
  return <div style={{ position: 'absolute', left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h, opacity: 1 - out, transform: `translateY(${-out * 24}px)` }}>{children}</div>;
};

/** The live take: the real app and the live Claude agent on our Mac, pushing in to hand off to the film. */
const LivePart: React.FC<{ plan: PlanPart; section: SectionId }> = ({ plan, section }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = rise(frame, 0, fps);
  const push = tween(frame, plan.dur - 26, 26, ease.camera);
  const fade = tween(frame, plan.dur - 12, 12, ease.in);
  const W = 1360;
  const H = Math.round((W * 1246) / 1920);
  const fast = plan.segments.find((s) => s.rate > 1);
  const fastFrom = fast ? Math.round(fast.at * FPS) : -1;
  const fastTo = fast ? fastFrom + Math.round(((fast.srcTo - fast.srcFrom) / fast.rate) * FPS) : -1;
  const badge = fast ? Math.min(rise(frame, fastFrom, fps), 1 - tween(frame, fastTo - 6, 6, ease.in)) : 0;
  const label = rise(frame, 8, fps);
  return (
    <AbsoluteFill style={{ opacity: 1 - fade }}>
      <div
        style={{
          position: 'absolute',
          left: (1920 - W) / 2,
          top: 150,
          width: W,
          height: H,
          borderRadius: 22,
          overflow: 'hidden',
          boxShadow: SHADOW.window,
          opacity: enter,
          transform: `scale(${(0.95 + 0.05 * enter) * (1 + 0.5 * push)})`,
          transformOrigin: '50% 45%',
        }}
      >
        <Spans src="pres/live.mp4" segments={plan.segments} muted style={{ width: '100%', height: '100%' }} />
      </div>
      <div style={{ position: 'absolute', left: (1920 - W) / 2, top: 50, display: 'flex', gap: 14, alignItems: 'center', opacity: label * (1 - push), transform: `translateY(${(1 - label) * -12}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderRadius: 30, background: C.elevated, boxShadow: SHADOW.card, border: `1px solid ${C.line}` }}>
          <div style={{ width: 12, height: 12, borderRadius: 12, background: PHASE.menstrual.solid, opacity: 0.55 + 0.45 * Math.sin(frame / 6) }} />
          <div style={{ font: `650 26px/1 ${FONT.sans}`, color: C.ink }}>Live demo</div>
        </div>
        <div style={{ font: `500 24px/1.2 ${FONT.sans}`, color: C.ink2 }}>Cadence running on our laptop, with the real Claude agent</div>
      </div>
      {badge > 0 ? (
        <div style={{ position: 'absolute', right: (1920 - W) / 2 + 24, top: 150 + H - 70, padding: '10px 18px', borderRadius: 24, background: C.ink, color: C.bg, font: `650 22px/1 ${FONT.sans}`, opacity: badge }}>
          Agent working · 2× speed
        </div>
      ) : null}
      <div style={{ opacity: 1 - push }}>
        <SectionChip section={section} sub="Zykira Peterson" />
      </div>
    </AbsoluteFill>
  );
};

/** The demo film exactly as rendered, with its narrator and the section named on top. */
const FilmPart: React.FC<{ plan: PlanPart; section: SectionId; speaker: SpeakerId }> = ({ plan, section, speaker }) => {
  const frame = useCurrentFrame();
  const enter = Math.min(1, frame / 10);
  const exit = tween(frame, plan.dur - EDGE, EDGE, ease.in);
  return (
    <AbsoluteFill style={{ opacity: Math.min(enter, 1 - exit) }}>
      <Spans src="pres/film.mp4" segments={plan.segments} style={{ width: 1920, height: 1080 }} />
      <SectionChip section={section} sub={`Narrated by ${SPEAKERS[speaker].name}`} />
    </AbsoluteFill>
  );
};

const SOURCES = (PLAN as unknown as { sources: { short: string; text: string }[] }).sources;

const SourcesPart: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const half = Math.ceil(SOURCES.length / 2);
  return (
    <AbsoluteFill style={{ padding: '90px 110px' }}>
      <div style={{ font: `500 64px/1 ${FONT.serif}`, letterSpacing: '-0.025em', color: C.ink, opacity: rise(frame, 2, fps) }}>Sources</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 60px', marginTop: 44 }}>
        {[SOURCES.slice(0, half), SOURCES.slice(half)].map((col, ci) => (
          <div key={ci}>
            {col.map((s, i) => (
              <div key={s.short} style={{ font: `400 21px/1.38 ${FONT.sans}`, color: C.ink2, marginBottom: 16, opacity: interpolate(frame, [4 + (ci * half + i) * 2, 12 + (ci * half + i) * 2], [0, 1], CLAMP) }}>
                <span style={{ fontWeight: 650, color: C.ink }}>{s.short}.</span> {s.text}
              </div>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The music bed, only under the parts nobody speaks over: the live take and the sources. */
const Bed: React.FC = () => {
  const live = TIMED.find((t) => t.part.kind === 'live')?.plan;
  const end = TIMED.find((t) => t.part.kind === 'sources')?.plan;
  return (
    <>
      {[live, end].map((p, i) =>
        p ? (
          <Sequence key={i} from={p.from} durationInFrames={p.dur} layout="none">
            <Audio src={staticFile('audio/bed.wav')} startFrom={i ? 20 * FPS : 0} volume={(f) => 0.28 * Math.min(1, f / 15, (p.dur - f) / 20)} />
          </Sequence>
        ) : null,
      )}
    </>
  );
};

export const Presentation: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <style>{paletteCss()}</style>
    {TIMED.map(({ part, plan }) => (
      <Sequence key={part.id} from={plan.from} durationInFrames={plan.dur} name={part.id}>
        {part.kind === 'talk' ? <TalkPart part={part} plan={plan} /> : null}
        {part.kind === 'live' ? <LivePart plan={plan} section={part.section} /> : null}
        {part.kind === 'film' ? <FilmPart plan={plan} section={part.section} speaker={part.speaker} /> : null}
        {part.kind === 'sources' ? <SourcesPart /> : null}
      </Sequence>
    ))}
    <Bed />
  </AbsoluteFill>
);
