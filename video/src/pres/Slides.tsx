import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Ring } from '../kit/Ring.tsx';
import { C, CLAMP, ease, FONT, PHASE, rise, SHADOW, tween } from '../kit/theme.ts';
import { SECTIONS, SPEAKERS, type Hue, type Item, type Mark, type Slide, type Text } from './script.ts';
import { useAppear, useAt, useTween } from './timing.ts';

/** The slide area: left of the speaker's card, above the captions. */
export const STAGE = { x: 110, y: 120, w: 1170, h: 800 };

const hue = (h: Hue | undefined) => (h ? PHASE[h] : { solid: C.ink2, tint: C.sunken, ink: C.ink, onSolid: '#fff' });

const Reveal: React.FC<{ cue?: string; i?: number; base?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ cue, i = 0, base, dy = 26, style, children }) => {
  const p = useAppear(cue, i, base);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * dy}px)`, ...style }}>{children}</div>;
};

const Title: React.FC<{ children: React.ReactNode; size?: number }> = ({ children, size = 64 }) => (
  <Reveal i={0} base={2} dy={18}>
    <div style={{ font: `500 ${size}px/1.06 ${FONT.serif}`, letterSpacing: '-0.025em', color: C.ink, marginBottom: 44, textWrap: 'balance' }}>{children}</div>
  </Reveal>
);

const card: React.CSSProperties = { background: C.elevated, borderRadius: 28, boxShadow: SHADOW.card, border: `1px solid ${C.line}` };
const body = (size = 28, color: string = C.ink2): React.CSSProperties => ({ font: `400 ${size}px/1.36 ${FONT.sans}`, color, letterSpacing: '-0.01em' });
const label = (h: Hue | undefined, size = 22): React.CSSProperties => ({ font: `650 ${size}px/1.2 ${FONT.sans}`, color: hue(h).ink, letterSpacing: '-0.005em' });
const dot = (h: Hue | undefined, size = 14): React.CSSProperties => ({ width: size, height: size, borderRadius: size, background: hue(h).solid, flex: 'none' });

const Foot: React.FC<{ foot?: Text; i?: number }> = ({ foot, i = 6 }) =>
  foot ? (
    <Reveal cue={foot.cue} i={i} style={{ marginTop: 34 }}>
      <div style={{ ...body(30, C.ink), fontWeight: 560, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Ring size={34} stroke={4.2} />
        {foot.text}
      </div>
    </Reveal>
  ) : null;

/** The section opener: the cycle ring turns to the section's place, then its number, name and question. */
const Header: React.FC<{ section: keyof typeof SECTIONS; question: string }> = ({ section, question }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = SECTIONS[section];
  const drawn = tween(frame, 0, 34, ease.out);
  const bead = interpolate(tween(frame, 6, 30, ease.inOut), [0, 1], [(s.n - 1) / 6, s.n / 6]);
  const n = rise(frame, 6, fps);
  const name = rise(frame, 10, fps);
  const q = rise(frame, 18, fps);
  return (
    <div style={{ height: STAGE.h, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        <div style={{ position: 'relative', width: 190, height: 190 }}>
          <Ring size={190} drawn={drawn} bead={bead} stroke={19} />
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', font: `500 78px/1 ${FONT.serif}`, color: C.ink, opacity: n, transform: `scale(${0.8 + 0.2 * n})` }}>{s.n}</div>
        </div>
        <div>
          <div style={{ font: `500 120px/1 ${FONT.serif}`, letterSpacing: '-0.035em', color: C.ink, opacity: name, transform: `translateY(${(1 - name) * 30}px)` }}>{s.name}</div>
        </div>
      </div>
      <div style={{ ...body(40, C.ink2), marginTop: 46, maxWidth: 1050, opacity: q, transform: `translateY(${(1 - q) * 22}px)`, textWrap: 'balance' }}>{question}</div>
    </div>
  );
};

const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = rise(frame, 8, fps);
  const b = rise(frame, 16, fps);
  const c = rise(frame, 26, fps);
  return (
    <div style={{ position: 'absolute', left: -30, bottom: 150, width: 780 }}>
      <div style={{ ...card, background: 'rgba(255, 253, 249, 0.92)', padding: '40px 48px', opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <Ring size={86} drawn={tween(frame, 8, 30, ease.out)} stroke={9} />
          <div style={{ font: `500 92px/1 ${FONT.serif}`, letterSpacing: '-0.03em', color: C.ink }}>Cadence</div>
        </div>
        <div style={{ ...body(34, C.ink), marginTop: 18, opacity: b }}>Your week, in step with your cycle.</div>
        <div style={{ ...body(23, C.ink3), marginTop: 22, opacity: c }}>
          {Object.values(SPEAKERS)
            .map((s) => s.name)
            .join('  ·  ')}
        </div>
      </div>
    </div>
  );
};

const AGENDA = [
  { section: 'problem', who: 'Ingrid' },
  { section: 'options', who: 'Paetyn' },
  { section: 'solution', who: 'Vincent' },
  { section: 'demo', who: 'Zykira' },
  { section: 'ethics', who: 'Zykira' },
  { section: 'reflection', who: 'Tarushv' },
] as const;

const Agenda: React.FC<{ title: string; note?: Text }> = ({ title, note }) => (
  <div>
    <Title>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22 }}>
      {AGENDA.map((a, i) => (
        <Reveal key={a.section} i={i + 1} base={10}>
          <div style={{ ...card, padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 22 }}>
            <div style={{ font: `500 48px/1 ${FONT.serif}`, color: C.ink3, width: 34 }}>{SECTIONS[a.section].n}</div>
            <div>
              <div style={{ font: `600 32px/1.15 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>{SECTIONS[a.section].name}</div>
              <div style={{ ...body(24, C.ink3), marginTop: 4 }}>{a.who}</div>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
    <Foot foot={note} />
  </div>
);

const Quote: React.FC<Extract<Slide, { kind: 'quote' }>> = ({ title, label: lab, quote, strike, note, after }) => {
  const s = useTween(strike, 18);
  const afterIn = useAppear(after?.cue);
  return (
    <div>
      <Title>{title}</Title>
      <Reveal i={1}>
        <div style={{ ...card, padding: '38px 44px' }}>
          <div style={label(undefined)}>{lab}</div>
          <div style={{ position: 'relative', display: 'inline', font: `500 50px/1.18 ${FONT.serif}`, color: C.ink, letterSpacing: '-0.02em' }}>
            <div style={{ marginTop: 14 }}>{quote}</div>
            {strike ? (
              <div style={{ position: 'absolute', left: 0, top: '58%', height: 5, borderRadius: 4, width: `${s * 100}%`, background: PHASE.menstrual.solid }} />
            ) : null}
          </div>
          {note ? (
            <Reveal cue={note.cue} i={2}>
              <div style={{ ...body(28), marginTop: 22, color: strike ? PHASE.menstrual.ink : C.ink2 }}>{note.text}</div>
            </Reveal>
          ) : null}
        </div>
      </Reveal>
      {after ? (
        <div style={{ ...card, marginTop: 26, padding: '32px 44px', background: PHASE.follicular.tint, border: 'none', opacity: afterIn, transform: `translateY(${(1 - afterIn) * 26}px)` }}>
          <div style={label('follicular')}>{after.label}</div>
          <div style={{ font: `500 40px/1.2 ${FONT.serif}`, color: C.ink, marginTop: 10, letterSpacing: '-0.015em' }}>{after.text}</div>
        </div>
      ) : null}
    </div>
  );
};

const Stats: React.FC<Extract<Slide, { kind: 'stats' }>> = ({ title, items, foot, source }) => (
  <div>
    <Title>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length}, 1fr)`, gap: 24 }}>
      {items.map((it, i) => (
        <Reveal key={it.value} cue={it.cue} i={i + 1}>
          <div style={{ ...card, padding: '36px 34px', minHeight: items.length > 2 ? 330 : 300 }}>
            <div style={{ font: `500 ${items.length > 2 ? 72 : 96}px/1 ${FONT.serif}`, letterSpacing: '-0.03em', color: hue(it.hue).solid }}>{it.value}</div>
            <div style={{ ...body(items.length > 2 ? 27 : 31, C.ink), marginTop: 22 }}>{it.title}</div>
          </div>
        </Reveal>
      ))}
    </div>
    <Foot foot={foot} />
    {source ? (
      <Reveal i={2} base={24}>
        <div style={{ ...body(19, C.ink3), marginTop: 26 }}>Sources: {source}</div>
      </Reveal>
    ) : null}
  </div>
);

const Statement: React.FC<Extract<Slide, { kind: 'statement' }>> = ({ title, big, body: b, example, foot }) => {
  const ex = useAppear(example?.cue);
  return (
    <div>
      <Title size={44}>{title}</Title>
      <Reveal i={1} base={6}>
        <div style={{ font: `500 76px/1.06 ${FONT.serif}`, letterSpacing: '-0.03em', color: C.ink, maxWidth: 1100, textWrap: 'balance', marginTop: -10 }}>{big}</div>
      </Reveal>
      {b ? (
        <Reveal cue={b.cue} i={2}>
          <div style={{ ...body(31), marginTop: 30, maxWidth: 1080 }}>{b.text}</div>
        </Reveal>
      ) : null}
      {example ? (
        <div style={{ display: 'flex', gap: 20, alignItems: 'stretch', marginTop: 34, opacity: ex, transform: `translateY(${(1 - ex) * 24}px)` }}>
          <div style={{ ...card, flex: 1, padding: '26px 30px' }}>
            <div style={label('menstrual')}>You log</div>
            <div style={{ ...body(29, C.ink), marginTop: 8 }}>{example.log.replace(/^You log /, '')}</div>
          </div>
          <div style={{ display: 'grid', placeItems: 'center', font: `400 40px/1 ${FONT.sans}`, color: C.ink3 }}>→</div>
          <div style={{ ...card, flex: 1, padding: '26px 30px', background: PHASE.follicular.tint, border: 'none' }}>
            <div style={label('follicular')}>Cadence suggests</div>
            <div style={{ ...body(29, C.ink), marginTop: 8 }}>{example.suggest.replace(/^Cadence suggests /, '')}</div>
          </div>
        </div>
      ) : null}
      <Foot foot={foot} />
    </div>
  );
};

const Cards: React.FC<Extract<Slide, { kind: 'cards' }>> = ({ title, items, foot }) => {
  const cols = items.length;
  const dense = cols >= 4;
  return (
    <div>
      <Title size={dense ? 56 : 64}>{title}</Title>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: dense ? 18 : 24 }}>
        {items.map((it, i) => (
          <CardItem key={it.title} it={it} i={i} dense={dense} />
        ))}
      </div>
      <Foot foot={foot} />
    </div>
  );
};

const CardItem: React.FC<{ it: Extract<Slide, { kind: 'cards' }>['items'][number]; i: number; dense: boolean }> = ({ it, i, dense }) => {
  const tag = useAppear(it.tag?.cue);
  const h = hue(it.hue);
  return (
    <Reveal cue={it.cue} i={i + 1}>
      <div style={{ ...card, padding: dense ? '28px 26px' : '34px 34px', minHeight: dense ? 470 : 300, border: it.tag ? `3px solid ${PHASE.follicular.solid}` : card.border, position: 'relative' }}>
        <div style={{ ...dot(it.hue, 18), marginBottom: 22 }} />
        {it.tag ? (
          <div style={{ position: 'absolute', top: 24, right: 22, padding: '7px 14px', borderRadius: 20, background: PHASE.follicular.solid, color: '#fff', font: `650 18px/1 ${FONT.sans}`, opacity: tag, transform: `scale(${0.85 + 0.15 * tag})` }}>
            {it.tag.text}
          </div>
        ) : null}
        <div style={{ font: `500 ${dense ? 36 : 42}px/1.1 ${FONT.serif}`, letterSpacing: '-0.02em', color: C.ink }}>{it.title}</div>
        {it.sub ? <div style={{ ...body(dense ? 22 : 26, C.ink3), marginTop: 10 }}>{it.sub}</div> : null}
        {it.body ? <div style={{ ...body(dense ? 23 : 27), marginTop: 14 }}>{it.body}</div> : null}
        {it.good ? (
          <div style={{ marginTop: 22, paddingTop: 18, borderTop: `1px solid ${C.line}` }}>
            <div style={label('follicular', 20)}>Good at</div>
            <div style={{ ...body(23, C.ink), marginTop: 6 }}>{it.good}</div>
            <div style={{ ...label('menstrual', 20), marginTop: 16 }}>Missing</div>
            <div style={{ ...body(23, C.ink), marginTop: 6 }}>{it.missing}</div>
          </div>
        ) : null}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, borderRadius: '0 0 28px 28px', background: h.solid, opacity: 0.85 }} />
      </div>
    </Reveal>
  );
};

const List: React.FC<Extract<Slide, { kind: 'list' }>> = ({ title, lead, items, foot }) => {
  const dense = items.length >= 5;
  return (
    <div>
      <Title>{title}</Title>
      {lead ? (
        <Reveal cue={lead.cue} i={1}>
          <div style={{ font: `500 92px/1 ${FONT.serif}`, letterSpacing: '-0.03em', color: PHASE.luteal.solid, marginBottom: 36 }}>{lead.text}</div>
        </Reveal>
      ) : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: dense ? 14 : 20 }}>
        {items.map((it, i) => (
          <Reveal key={it.title} cue={it.cue} i={i + 1} dy={18}>
            <div style={{ ...card, padding: dense ? '20px 30px' : '28px 34px', display: 'flex', alignItems: 'center', gap: 26 }}>
              <div style={dot(it.hue, dense ? 16 : 20)} />
              <div>
                <div style={{ font: `600 ${dense ? 30 : 36}px/1.2 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>{it.title}</div>
                {it.body ? <div style={{ ...body(dense ? 23 : 27), marginTop: 4 }}>{it.body}</div> : null}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <Foot foot={foot} />
    </div>
  );
};

const Needs: React.FC<Extract<Slide, { kind: 'needs' }>> = ({ title, items }) => (
  <div>
    <Title>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
      {items.map((it, i) => (
        <Reveal key={it.title} cue={it.cue} i={i + 1}>
          <div style={{ ...card, padding: '26px 30px', display: 'flex', gap: 22, minHeight: 168 }}>
            <div style={{ font: `500 46px/1 ${FONT.serif}`, color: hue(it.hue).solid, width: 32 }}>{i + 1}</div>
            <div>
              <div style={{ font: `600 31px/1.2 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>{it.title}</div>
              <div style={{ ...body(24), marginTop: 6 }}>{it.body}</div>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  </div>
);

const MARK: Record<Mark, { text: string; bg: string; ink: string }> = {
  yes: { text: 'Yes', bg: PHASE.follicular.tint, ink: PHASE.follicular.ink },
  partly: { text: 'Partly', bg: PHASE.ovulatory.tint, ink: PHASE.ovulatory.ink },
  no: { text: 'No', bg: PHASE.menstrual.tint, ink: PHASE.menstrual.ink },
  na: { text: 'n/a', bg: C.sunken, ink: C.ink3 },
};

const Matrix: React.FC<Extract<Slide, { kind: 'matrix' }>> = ({ title, cols, rows, pick, foot }) => {
  const picked = useTween(pick, 16);
  return (
    <div>
      <Title size={58}>{title}</Title>
      <div style={{ position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: -10,
            bottom: -10,
            right: 0,
            width: `calc((100% - 360px) / ${cols.length})`,
            borderRadius: 22,
            border: `3px solid ${PHASE.follicular.solid}`,
            opacity: picked,
            transform: `scale(${0.96 + 0.04 * picked})`,
          }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: `360px repeat(${cols.length}, 1fr)`, rowGap: 10, alignItems: 'center' }}>
          <div />
          {cols.map((c, i) => (
            <Reveal key={c} i={i + 1}>
              <div style={{ font: `600 23px/1.2 ${FONT.sans}`, color: C.ink, textAlign: 'center', padding: '0 8px 8px' }}>{c}</div>
            </Reveal>
          ))}
          {rows.map((r, ri) => (
            <MatrixRow key={r.label} row={r} ri={ri} />
          ))}
        </div>
      </div>
      <Foot foot={foot} />
    </div>
  );
};

const MatrixRow: React.FC<{ row: Extract<Slide, { kind: 'matrix' }>['rows'][number]; ri: number }> = ({ row, ri }) => {
  const p = useAppear(row.cue, ri + 2);
  return (
    <>
      <div style={{ ...body(25, C.ink), fontWeight: 560, opacity: p, paddingRight: 16 }}>{row.label}</div>
      {row.marks.map((m, i) => (
        <div key={i} style={{ display: 'grid', placeItems: 'center', opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>
          <div style={{ minWidth: 104, padding: '10px 16px', borderRadius: 30, background: MARK[m].bg, color: MARK[m].ink, font: `650 21px/1 ${FONT.sans}`, textAlign: 'center' }}>{MARK[m].text}</div>
        </div>
      ))}
    </>
  );
};

const Funnel: React.FC<Extract<Slide, { kind: 'funnel' }>> = ({ title, steps, result }) => {
  const res = useAppear(result.cue);
  return (
    <div>
      <Title>{title}</Title>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {steps.map((s, i) => (
          <FunnelStep key={s.q} step={s} i={i} />
        ))}
      </div>
      <div style={{ ...card, marginTop: 24, padding: '28px 34px', background: PHASE.follicular.solid, border: 'none', opacity: res, transform: `translateY(${(1 - res) * 24}px)`, display: 'flex', alignItems: 'baseline', gap: 22 }}>
        <div style={{ font: `500 46px/1 ${FONT.serif}`, color: '#fff', letterSpacing: '-0.02em' }}>{result.title}</div>
        <div style={{ ...body(28, 'rgba(255,255,255,0.9)') }}>{result.text}</div>
      </div>
    </div>
  );
};

const FunnelStep: React.FC<{ step: Extract<Slide, { kind: 'funnel' }>['steps'][number]; i: number }> = ({ step, i }) => {
  const out = useAppear(step.out.cue);
  return (
    <Reveal cue={step.cue} i={i + 1}>
      <div style={{ ...card, padding: '24px 30px', display: 'grid', gridTemplateColumns: '1fr 430px', gap: 26, alignItems: 'center' }}>
        <div style={{ font: `600 30px/1.25 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>{step.q}</div>
        <div style={{ ...body(24, PHASE.menstrual.ink), opacity: out, transform: `translateX(${(1 - out) * 20}px)`, display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ font: `700 26px/1 ${FONT.sans}` }}>×</span>
          {step.out.text}
        </div>
      </div>
    </Reveal>
  );
};

const ImageSlide: React.FC<Extract<Slide, { kind: 'image' }>> = ({ title, src, ratio, items }) => {
  const wide = ratio > 1.2;
  const imgW = wide ? 640 : 380;
  return (
    <div>
      <Title>{title}</Title>
      <div style={{ display: 'flex', gap: 34, alignItems: 'flex-start' }}>
        <Reveal i={1} dy={30}>
          <div style={{ width: imgW, height: imgW / ratio, borderRadius: 22, overflow: 'hidden', boxShadow: SHADOW.window, border: `1px solid ${C.line}` }}>
            <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        </Reveal>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {items.map((it, i) => (
            <Reveal key={it.title} cue={it.cue} i={i + 2} dy={16}>
              <div style={{ display: 'flex', gap: 18 }}>
                <div style={{ ...dot(it.hue, 16), marginTop: 10 }} />
                <div>
                  <div style={{ font: `600 29px/1.22 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>{it.title}</div>
                  {it.body ? <div style={{ ...body(23), marginTop: 4 }}>{it.body}</div> : null}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  );
};

/** The agent loop: four stops on a ring, lit in turn as the speaker names them. */
const Loop: React.FC<Extract<Slide, { kind: 'loop' }>> = ({ title, chatbot, steps }) => {
  const frame = useCurrentFrame();
  const R = 190;
  const size = 520;
  const lit = steps.map((s, i) => useAt(s.cue, i + 2));
  const loopIn = useAppear(steps[0]?.cue, 2);
  const turning = frame >= (lit[3] ?? Infinity) ? ((frame - (lit[3] as number)) / 90) % 1 : 0;
  return (
    <div>
      <Title size={54}>{title}</Title>
      <div style={{ display: 'flex', gap: 30, alignItems: 'center' }}>
        <Reveal cue={chatbot.cue} i={1}>
          <div style={{ ...card, width: 330, padding: '30px 30px' }}>
            <div style={label(undefined)}>A chatbot</div>
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <div style={{ padding: '12px 22px', borderRadius: 30, background: C.sunken, font: `600 24px/1 ${FONT.sans}` }}>You ask</div>
              <div style={{ color: C.ink3, font: `400 26px/1 ${FONT.sans}` }}>↓</div>
              <div style={{ padding: '12px 22px', borderRadius: 30, background: C.sunken, font: `600 24px/1 ${FONT.sans}` }}>It answers</div>
            </div>
            <div style={{ ...body(23), marginTop: 20 }}>{chatbot.text}</div>
          </div>
        </Reveal>
        <div style={{ ...card, flex: 1, height: size + 40, position: 'relative', opacity: loopIn }}>
          <div style={{ position: 'absolute', left: 30, top: 26, ...label('ovulatory') }}>An agent</div>
          <svg width={size} height={size} style={{ position: 'absolute', left: '50%', top: 20, marginLeft: -size / 2 }}>
            <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={C.lineStrong} strokeWidth={3} strokeDasharray="8 10" />
            {lit[3] !== undefined && frame >= lit[3] ? (
              <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={PHASE.ovulatory.solid} strokeWidth={6} strokeDasharray={`${R * 1.4} ${R * 10}`} transform={`rotate(${turning * 360 - 90} ${size / 2} ${size / 2})`} strokeLinecap="round" />
            ) : null}
          </svg>
          {steps.map((s, i) => {
            const a = (i / steps.length) * Math.PI * 2 - Math.PI / 2;
            const x = size / 2 + R * Math.cos(a);
            const y = size / 2 + R * Math.sin(a) + 20;
            const on = Math.min(1, Math.max(0, (frame - (lit[i] as number)) / 8));
            return (
              <div key={s.title} style={{ position: 'absolute', left: `calc(50% - ${size / 2}px + ${x}px)`, top: y, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * on})`, opacity: 0.25 + 0.75 * on, textAlign: 'center' }}>
                <div style={{ padding: '14px 22px', borderRadius: 18, background: on > 0.5 ? PHASE.ovulatory.solid : C.elevated, color: on > 0.5 ? '#fff' : C.ink, boxShadow: SHADOW.lift, font: `650 24px/1.1 ${FONT.sans}`, whiteSpace: 'nowrap' }}>{s.title}</div>
                {s.body ? <div style={{ ...body(19, C.ink2), marginTop: 6, whiteSpace: 'nowrap' }}>{s.body}</div> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const Tools: React.FC<Extract<Slide, { kind: 'tools' }>> = ({ title, reads, drafts, foot }) => (
  <div>
    <Title>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 24 }}>
      {[
        { group: reads, h: 'luteal' as Hue, tag: 'Reads' },
        { group: drafts, h: 'ovulatory' as Hue, tag: 'Suggests' },
      ].map(({ group, h, tag }, gi) => (
        <Reveal key={tag} cue={group.cue} i={gi + 1}>
          <div style={{ ...card, padding: '30px 32px', minHeight: 380 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
              <div style={{ font: `500 76px/1 ${FONT.serif}`, color: hue(h).solid }}>{group.items.length}</div>
              <div style={{ font: `600 30px/1.2 ${FONT.sans}`, color: C.ink }}>{group.text.replace(/^(Four|Two) /, '')}</div>
            </div>
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {group.items.map((x) => (
                <div key={x} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderRadius: 14, background: C.bg }}>
                  <div style={{ ...body(25, C.ink) }}>{x}</div>
                  <div style={{ padding: '6px 12px', borderRadius: 14, background: hue(h).tint, color: hue(h).ink, font: `650 17px/1 ${FONT.sans}` }}>{tag}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      ))}
    </div>
    <Foot foot={foot} i={0} />
  </div>
);

/** A proposal card like the Guide's: before, after, the reason, and the two buttons. */
const Suggestion: React.FC<Extract<Slide, { kind: 'suggestion' }>> = ({ title, reason, decide }) => {
  const r = useAppear(reason);
  const d = useTween(decide, 16);
  return (
    <div>
      <Title size={56}>{title}</Title>
      <Reveal i={1}>
        <div style={{ ...card, padding: '36px 40px', maxWidth: 1000 }}>
          <div style={{ font: `600 36px/1.2 ${FONT.sans}`, color: C.ink, letterSpacing: '-0.015em' }}>Lighten HIIT class</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 18, ...body(28) }}>
            <span style={{ textDecoration: 'line-through', color: C.ink3 }}>HIIT class, demanding</span>
            <span style={{ color: C.ink3 }}>→</span>
            <span style={{ color: C.ink, fontWeight: 600 }}>Easy walk or yoga, light</span>
          </div>
          <div style={{ ...body(26), marginTop: 22, padding: '18px 22px', borderRadius: 16, background: PHASE.luteal.tint, opacity: r, transform: `translateY(${(1 - r) * 14}px)` }}>
            Wednesday is likely around day 27, and you’ve already logged low energy and headaches.
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
            <div style={{ padding: '14px 26px', borderRadius: 30, border: `1.5px solid ${C.lineStrong}`, font: `600 24px/1 ${FONT.sans}`, color: C.ink2, transform: `scale(${1 + 0.04 * Math.sin(d * Math.PI)})` }}>× Decline</div>
            <div style={{ padding: '14px 26px', borderRadius: 30, background: PHASE.luteal.solid, color: '#fff', font: `600 24px/1 ${FONT.sans}`, transform: `scale(${1 + 0.06 * Math.sin(d * Math.PI)})`, boxShadow: d > 0 ? `0 0 0 ${6 * d}px ${PHASE.luteal.tint}` : 'none' }}>✓ Approve</div>
          </div>
        </div>
      </Reveal>
      <Reveal cue={decide} i={3}>
        <div style={{ ...body(30, C.ink), fontWeight: 560, marginTop: 30 }}>Whether you still do the HIIT workout is up to you.</div>
      </Reveal>
    </div>
  );
};

const Privacy: React.FC<Extract<Slide, { kind: 'privacy' }>> = ({ title, steps, flo }) => {
  const [stored, exportIt, noServer, ask] = steps as [Text, Text, Text, Text];
  const askIn = useAppear(ask.cue);
  return (
    <div>
      <Title size={58}>{title}</Title>
      <div style={{ display: 'flex', gap: 24, alignItems: 'stretch' }}>
        <Reveal i={1} style={{ flex: 1.15 }}>
          <div style={{ ...card, padding: '30px 32px', height: '100%', border: `3px solid ${PHASE.follicular.solid}` }}>
            <div style={label('follicular')}>Your computer</div>
            <div style={{ font: `500 34px/1.2 ${FONT.serif}`, marginTop: 8, color: C.ink }}>Cadence, in your browser</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 20 }}>
              {['Cycle dates', 'Check-ins', 'Calendar', 'Habits'].map((x, i) => (
                <Reveal key={x} cue={stored.cue} i={i} base={14}>
                  <div style={{ padding: '12px 16px', borderRadius: 14, background: PHASE.follicular.tint, ...body(23, PHASE.follicular.ink), fontWeight: 600 }}>{x}</div>
                </Reveal>
              ))}
            </div>
            {[stored, exportIt, noServer].map((s, i) => (
              <Reveal key={s.text} cue={s.cue} i={i + 3}>
                <div style={{ ...body(24, C.ink), marginTop: 14, display: 'flex', gap: 12 }}>
                  <span style={{ color: PHASE.follicular.solid, fontWeight: 700 }}>✓</span>
                  {s.text}
                </div>
              </Reveal>
            ))}
          </div>
        </Reveal>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ ...card, padding: '26px 28px', opacity: askIn, transform: `translateX(${(1 - askIn) * 30}px)` }}>
            <div style={label('ovulatory')}>Only when you ask the Guide</div>
            <div style={{ ...body(24, C.ink), marginTop: 8 }}>{ask.text.replace(/^Only when you ask the Guide, /, '').replace(/^c/, 'C')}</div>
          </div>
          <Reveal cue={flo.cue} i={6}>
            <div style={{ ...card, padding: '26px 28px', background: PHASE.menstrual.tint, border: 'none' }}>
              <div style={label('menstrual')}>Why it matters</div>
              <div style={{ ...body(23, C.ink), marginTop: 8 }}>{flo.text}</div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

const Safety: React.FC<Extract<Slide, { kind: 'safety' }>> = ({ title, wont, flags, responses }) => (
  <div>
    <Title size={54}>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 22 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Reveal cue={wont.cue} i={1}>
          <div style={{ ...card, padding: '24px 28px' }}>
            <div style={label('menstrual')}>{wont.text}</div>
            {wont.items.map((x) => (
              <div key={x} style={{ ...body(24, C.ink), marginTop: 10, display: 'flex', gap: 12 }}>
                <span style={{ color: PHASE.menstrual.solid, fontWeight: 700 }}>×</span>
                {x}
              </div>
            ))}
          </div>
        </Reveal>
        {responses.map((r, i) => (
          <Reveal key={r.title} cue={r.cue} i={i + 3}>
            <div style={{ ...card, padding: '16px 24px', background: hue(r.hue).tint, border: 'none' }}>
              <div style={label(r.hue, 22)}>{r.title}</div>
              <div style={{ ...body(22, C.ink), marginTop: 4 }}>{r.body}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal cue={flags.cue} i={2}>
        <div style={{ ...card, padding: '26px 30px' }}>
          <div style={label('ovulatory')}>{flags.text}</div>
          {flags.items.map((f, i) => (
            <Reveal key={f.text} cue={f.cue} i={i} dy={12}>
              <div style={{ ...body(25, C.ink), marginTop: 16, display: 'flex', gap: 14 }}>
                <div style={{ ...dot('ovulatory', 12), marginTop: 12 }} />
                {f.text}
              </div>
            </Reveal>
          ))}
        </div>
      </Reveal>
    </div>
  </div>
);

const Split: React.FC<Extract<Slide, { kind: 'split' }>> = ({ title, left, right, foot }) => (
  <div>
    <Title>{title}</Title>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 24 }}>
      {[left, right].map((s, i) => (
        <Reveal key={s.label} cue={s.cue} i={i + 1}>
          <div style={{ ...card, padding: '32px 34px', minHeight: 290, background: i ? PHASE.follicular.tint : C.elevated, border: i ? 'none' : card.border }}>
            <div style={label(s.hue)}>{s.label}</div>
            <div style={{ font: `500 40px/1.18 ${FONT.serif}`, letterSpacing: '-0.015em', color: C.ink, marginTop: 14 }}>{s.title}</div>
          </div>
        </Reveal>
      ))}
    </div>
    <Foot foot={foot} />
  </div>
);

const BeforeAfter: React.FC<Extract<Slide, { kind: 'beforeAfter' }>> = ({ title, before, after, foot }) => {
  const a = useAppear(after.cue);
  const s = useTween(after.cue, 18);
  return (
    <div>
      <Title>{title}</Title>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <Reveal i={1}>
          <div style={{ ...card, padding: '32px 34px', minHeight: 260 }}>
            <div style={label(undefined)}>Before</div>
            <div style={{ position: 'relative', font: `500 44px/1.18 ${FONT.serif}`, color: interpolate(s, [0, 1], [0, 1]) > 0.5 ? C.ink3 : C.ink, marginTop: 14 }}>
              {before}
              <div style={{ position: 'absolute', left: 0, top: '52%', height: 4, width: `${s * 100}%`, background: PHASE.menstrual.solid, borderRadius: 3 }} />
            </div>
          </div>
        </Reveal>
        <div style={{ ...card, padding: '32px 34px', minHeight: 260, background: PHASE.follicular.tint, border: 'none', opacity: a, transform: `translateX(${(1 - a) * 30}px)` }}>
          <div style={label('follicular')}>After</div>
          <div style={{ font: `500 44px/1.18 ${FONT.serif}`, color: C.ink, marginTop: 14 }}>{after.text}</div>
        </div>
      </div>
      <Foot foot={foot} />
    </div>
  );
};

const Thanks: React.FC<{ link: string }> = ({ link }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = rise(frame, 4, fps);
  const b = rise(frame, 14, fps);
  return (
    <div style={{ height: STAGE.h, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
        <Ring size={120} drawn={tween(frame, 0, 30, ease.out)} stroke={12} />
        <div style={{ font: `500 130px/1 ${FONT.serif}`, letterSpacing: '-0.035em', color: C.ink }}>Thank you</div>
      </div>
      <div style={{ marginTop: 44, opacity: b, transform: `translateY(${(1 - b) * 18}px)` }}>
        <div style={{ ...body(28, C.ink3) }}>Try it, or change it. It’s open source.</div>
        <div style={{ display: 'inline-block', marginTop: 14, padding: '18px 28px', borderRadius: 20, background: C.elevated, boxShadow: SHADOW.card, font: `600 40px/1 ${FONT.mono}`, color: C.ink, letterSpacing: '-0.02em' }}>{link}</div>
        <div style={{ ...body(24, C.ink3), marginTop: 28 }}>
          {Object.values(SPEAKERS)
            .map((s) => s.name)
            .join('  ·  ')}
        </div>
      </div>
    </div>
  );
};

/** The slide registry: one component per kind in script.ts. */
export const SlideView: React.FC<{ slide: Slide }> = ({ slide }) => {
  switch (slide.kind) {
    case 'cover':
      return <Cover />;
    case 'header':
      return <Header section={slide.section} question={slide.question} />;
    case 'agenda':
      return <Agenda title={slide.title} note={slide.note} />;
    case 'quote':
      return <Quote {...slide} />;
    case 'stats':
      return <Stats {...slide} />;
    case 'statement':
      return <Statement {...slide} />;
    case 'cards':
      return <Cards {...slide} />;
    case 'list':
      return <List {...slide} />;
    case 'needs':
      return <Needs {...slide} />;
    case 'matrix':
      return <Matrix {...slide} />;
    case 'funnel':
      return <Funnel {...slide} />;
    case 'image':
      return <ImageSlide {...slide} />;
    case 'loop':
      return <Loop {...slide} />;
    case 'tools':
      return <Tools {...slide} />;
    case 'suggestion':
      return <Suggestion {...slide} />;
    case 'privacy':
      return <Privacy {...slide} />;
    case 'safety':
      return <Safety {...slide} />;
    case 'split':
      return <Split {...slide} />;
    case 'beforeAfter':
      return <BeforeAfter {...slide} />;
    case 'thanks':
      return <Thanks link={slide.link} />;
  }
};

export { CLAMP, type Item };
