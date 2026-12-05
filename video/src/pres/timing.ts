import { createContext, useContext } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import PLAN from './data/plan.json';
import { PARTS, type Part } from './script.ts';
import { ease, rise, tween } from '../kit/theme.ts';

export type Segment = { srcFrom: number; srcTo: number; at: number; rate: number };
export type Caption = { text: string; from: number; to: number };
export type PlanPart = { id: string; kind: Part['kind']; from: number; dur: number; segments: Segment[]; cues: Record<string, number>; captions: Caption[] };

export const FPS = PLAN.fps;
export const TOTAL = PLAN.total;
export const PLAN_PARTS = PLAN.parts as unknown as PlanPart[];

/** Each script part with its place in the edit. */
export const TIMED = PARTS.map((part) => {
  const plan = PLAN_PARTS.find((p) => p.id === part.id);
  if (!plan) throw new Error(`plan.json has no part ${part.id}; run npm run pres:plan`);
  return { part, plan };
});

/** The frame, from the part's start, where a cue phrase is spoken. */
export function cueFrame(plan: PlanPart, cue: string | undefined): number | null {
  if (!cue) return null;
  const f = plan.cues[cue];
  if (f === undefined) throw new Error(`no cue "${cue}" in part ${plan.id}`);
  return f;
}

/**
 * What a slide needs to time its pieces: where it starts inside its part, so a cue (a frame in the
 * part) becomes a frame of the slide's own sequence.
 */
export const SlideClock = createContext<{ plan: PlanPart; start: number }>({ plan: PLAN_PARTS[0] as PlanPart, start: 0 });

/** The slide-local frame of a cue, or a stagger after the slide opens when the item has no cue. */
export function useAt(cue: string | undefined, index = 0, base = 8): number {
  const { plan, start } = useContext(SlideClock);
  const f = cueFrame(plan, cue);
  const fallback = base + index * 5;
  return f === null ? fallback : Math.max(f - start - 4, Math.min(fallback, 2));
}

/** 0 to 1 entrance from a cue: a settled spring. */
export function useAppear(cue: string | undefined, index = 0, base = 8): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return rise(frame, useAt(cue, index, base), fps);
}

/** 0 to 1 over a few frames from a cue, eased; for strikes, fills and swaps. */
export function useTween(cue: string | undefined, dur = 14, index = 0): number {
  const frame = useCurrentFrame();
  return tween(frame, useAt(cue, index), dur, ease.inOut);
}
