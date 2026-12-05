/**
 * The presentation, as data: who speaks in each part, the span of their recording it uses, and the
 * slides that animate in while they talk. Every `cue` is a phrase the speaker actually says (from
 * src/pres/data/words.json); `npm run pres:plan` finds each one and fails on a phrase it can't find,
 * so a slide can only ever land on the words it illustrates.
 */
import type { Phase } from '../../../src/domain/types.ts';

export type SpeakerId = 'tarushv' | 'ingrid' | 'paetyn' | 'vincent' | 'zykira';
export type Hue = Phase;
export type Cue = string;

export const SPEAKERS: Record<SpeakerId, { name: string; first: string; cam: Cam }> = {
  tarushv: { name: 'Tarushv Kosgi', first: 'Tarushv', cam: { w: 470, h: 600, pos: '52% 42%' } },
  ingrid: { name: 'Ingrid Busby', first: 'Ingrid', cam: { w: 440, h: 440, pos: '50% 50%' } },
  paetyn: { name: 'Paetyn Puff', first: 'Paetyn', cam: { w: 440, h: 440, pos: '50% 50%' } },
  vincent: { name: 'Vincent Friscia', first: 'Vincent', cam: { w: 480, h: 360, pos: '50% 50%', zoom: 1.5, focus: '50% 92%' } },
  zykira: { name: 'Zykira Peterson', first: 'Zykira', cam: { w: 470, h: 600, pos: '57% 30%' } },
};

/** How a speaker's face sits in its card: the card's size and the crop's focus. */
export type Cam = { w: number; h: number; pos: string; zoom?: number; focus?: string };

export type Section = { n: number; name: string };
export const SECTIONS = {
  problem: { n: 1, name: 'The problem' },
  options: { n: 2, name: 'The options' },
  solution: { n: 3, name: 'Our solution' },
  demo: { n: 4, name: 'The demo' },
  ethics: { n: 5, name: 'Ethics' },
  reflection: { n: 6, name: 'Reflection' },
} as const satisfies Record<string, Section>;
export type SectionId = keyof typeof SECTIONS;

export type Text = { cue?: Cue; text: string };
export type Item = { cue?: Cue; title: string; body?: string; hue?: Hue };

export type Slide =
  | { kind: 'cover' }
  | { kind: 'header'; section: SectionId; question: string }
  | { kind: 'agenda'; title: string; note?: Text }
  | { kind: 'quote'; title: string; label: string; quote: string; strike?: Cue; note?: Text; after?: Text & { label: string } }
  | { kind: 'stats'; title: string; items: (Item & { value: string })[]; foot?: Text; source?: string }
  | { kind: 'statement'; title: string; big: string; body?: Text; example?: { cue: Cue; log: string; suggest: string }; foot?: Text }
  | { kind: 'cards'; title: string; items: (Item & { sub?: string; good?: string; missing?: string; tag?: Text })[]; foot?: Text }
  | { kind: 'list'; title: string; lead?: Text; items: Item[]; foot?: Text }
  | { kind: 'needs'; title: string; items: Item[] }
  | { kind: 'matrix'; title: string; cols: string[]; rows: { cue?: Cue; label: string; marks: Mark[] }[]; pick?: Cue; foot?: Text }
  | { kind: 'funnel'; title: string; steps: { cue: Cue; q: string; out: Text }[]; result: Text & { title: string } }
  | { kind: 'image'; title: string; src: string; ratio: number; items: Item[] }
  | { kind: 'loop'; title: string; chatbot: Text; steps: Item[] }
  | { kind: 'tools'; title: string; reads: Text & { items: string[] }; drafts: Text & { items: string[] }; foot?: Text }
  | { kind: 'suggestion'; title: string; reason: Cue; decide: Cue }
  | { kind: 'privacy'; title: string; steps: Text[]; flo: Text }
  | { kind: 'safety'; title: string; wont: Text & { items: string[] }; flags: Text & { items: Text[] }; responses: Item[] }
  | { kind: 'split'; title: string; left: Item & { label: string }; right: Item & { label: string }; foot?: Text }
  | { kind: 'beforeAfter'; title: string; before: string; after: Text; foot?: Text }
  | { kind: 'thanks'; link: string };

export type Mark = 'yes' | 'partly' | 'no' | 'na';

export type Beat = { cue: Cue; slide: Slide };
/** A course topic tied to what the speaker is saying, from `cue` until `until` (or the part's end). */
export type Callout = { cue: Cue; until?: Cue; topic: string; body: string };

export type Part =
  | {
      kind: 'talk';
      id: string;
      speaker: SpeakerId;
      section: SectionId | null;
      from: Cue;
      to: Cue;
      /** The speaker fills the frame until this cue, then moves into a card beside the slides. */
      fullUntil?: Cue;
      beats: Beat[];
      callouts?: Callout[];
    }
  | { kind: 'live'; id: string; section: SectionId; ranges: Range[] }
  | { kind: 'film'; id: string; section: SectionId; speaker: SpeakerId; ranges: Range[] }
  | { kind: 'sources'; id: string; seconds: number };

/** A span of a recording in seconds, played at `rate`. */
export type Range = { from: number; to: number; rate?: number };

export const GITHUB = 'github.com/tarushvkodes/cadence';

export const PARTS: Part[] = [
  {
    kind: 'talk',
    id: 'intro',
    speaker: 'tarushv',
    section: null,
    from: 'Hey everyone',
    to: 'start with the problem.',
    fullUntil: "So here's the plan.",
    beats: [
      { cue: 'Hey everyone', slide: { kind: 'cover' } },
      { cue: "So here's the plan.", slide: { kind: 'agenda', title: '6 parts, about 18 minutes', note: { cue: 'short film', text: 'The demo includes a short film.' } } },
    ],
  },
  {
    kind: 'talk',
    id: 'problem',
    speaker: 'ingrid',
    section: 'problem',
    from: 'First, the problem.',
    to: 'easy it is to use.',
    beats: [
      { cue: 'First, the problem.', slide: { kind: 'header', section: 'problem', question: 'What are we trying to solve, and who is it for?' } },
      {
        cue: 'The idea we started with',
        slide: {
          kind: 'quote',
          title: 'The idea we started with',
          label: 'Our proposal',
          quote: '“A guide for women on how to sync daily habits to phases of their hormonal cycle.”',
          note: { cue: 'popular idea online', text: 'A popular idea online. It assumed your phase changes how well you think and perform.' },
          after: { cue: 'we had to do some research', label: 'So first', text: 'We had to do some research.' },
        },
      },
      {
        cue: 'What we saw was',
        slide: {
          kind: 'stats',
          title: 'What the research says',
          items: [
            { cue: '102 studies', value: '102 studies', title: 'found no measurable change in thinking, memory, or focus across the cycle.', hue: 'follicular' },
            { cue: 'However, up to 75%', value: 'Up to 75%', title: 'of women report at least one premenstrual symptom.', hue: 'menstrual' },
          ],
          source: 'Jang et al. 2025 · Liguori et al. 2023',
        },
      },
      {
        cue: 'So we changed the premise.',
        slide: {
          kind: 'statement',
          title: 'So we changed the premise',
          big: 'Your phase doesn’t change what you’re capable of.',
          body: { cue: 'How you feel can change', text: 'How you feel can change, and it’s different for everyone. So Cadence plans around what you log, and treats your phase as a hint, not a rule.' },
          example: { cue: 'For example,', log: 'You log some cramps, or low energy.', suggest: 'Cadence suggests a heat pad, or some time off.' },
          foot: { cue: 'It suggests.', text: 'It suggests. It never makes you.' },
        },
      },
      {
        cue: 'Cycles vary more than apps assume.',
        slide: {
          kind: 'stats',
          title: 'Cycles vary more than apps assume',
          items: [
            { cue: 'Many period tracking apps', value: '28 days', title: 'is the cycle many period-tracking apps assume.', hue: 'luteal' },
            { cue: 'However, only 13%', value: '13%', title: 'of cycles are actually 28 days long.', hue: 'ovulatory' },
            { cue: 'Because of this, 8 to 21%', value: '8 to 21%', title: 'is how often calendar-based predictions get it right.', hue: 'menstrual' },
          ],
          foot: { cue: 'This is why Cadence shows predictions', text: 'That’s why Cadence shows predictions as ranges.' },
          source: 'Bull et al. 2019 · Johnson et al. 2018',
        },
      },
      {
        cue: 'So who is this app for',
        slide: {
          kind: 'list',
          title: 'Who it’s for',
          lead: { cue: 'for women 17 to 25', text: 'Women, 17 to 25' },
          items: [
            { cue: 'mostly be students', title: 'Mostly students', body: 'Weeks full of classes, shifts, and exams.', hue: 'luteal' },
            { cue: 'comfortable chatbots', title: 'Comfortable with chatbots', body: 'And basic prompting. They’ve used AI before.', hue: 'follicular' },
          ],
        },
      },
      {
        cue: 'There are six things',
        slide: {
          kind: 'needs',
          title: 'Six things they need',
          items: [
            { cue: 'One, that the system', title: 'Knows them', body: 'A plan built on how they actually feel.', hue: 'menstrual' },
            { cue: 'Second, plans their real week', title: 'Plans their real week', body: 'Works on their calendar, not generic tips.', hue: 'follicular' },
            { cue: 'Third, keep data private', title: 'Keeps data private', body: 'Cycle data is health data.', hue: 'luteal' },
            { cue: 'Fourth, honest about evidence', title: 'Honest about evidence', body: 'Clear about what the science does and doesn’t show.', hue: 'ovulatory' },
            { cue: 'Five, shows it works', title: 'Shows how it works', body: 'They can see what the AI did, and why.', hue: 'menstrual' },
            { cue: 'And sixth', title: 'Low cost, easy to use', body: 'Cheap to run and quick to use.', hue: 'follicular' },
          ],
        },
      },
    ],
  },
  {
    kind: 'talk',
    id: 'options',
    speaker: 'paetyn',
    section: 'options',
    from: "Now that we've talked about the problem",
    to: "I'll hand it off.",
    beats: [
      { cue: "Now that we've talked about the problem", slide: { kind: 'header', section: 'options', question: 'Which options did we look at, and what works best?' } },
      {
        cue: 'We looked at four different types',
        slide: {
          kind: 'cards',
          title: 'Four kinds of tools we looked at',
          items: [
            { cue: 'The first was period tracking apps', title: 'Period-tracking apps', good: 'Track periods and symptoms.', missing: 'General tips. Can’t change your schedule.', hue: 'menstrual' },
            { cue: 'The second option', title: 'A general chatbot', sub: 'Like ChatGPT', good: 'Flexible. Answers a lot of questions.', missing: 'You explain your cycle and schedule every time.', hue: 'luteal' },
            { cue: 'Our third option', title: 'AI calendar assistants', sub: 'Motion, Reclaim', good: 'Great at organizing schedules.', missing: 'Know nothing about your cycle or how you feel.', hue: 'ovulatory' },
            {
              cue: 'Our final option',
              title: 'A custom agent',
              sub: 'Claude, with tools we created',
              good: 'Reads your information and suggests real changes.',
              missing: 'We had to build it, and make it safe.',
              hue: 'follicular',
              tag: { cue: 'our favorite option', text: 'Our favorite' },
            },
          ],
        },
      },
      {
        cue: 'Next, we compared all four',
        slide: {
          kind: 'matrix',
          title: 'How the options compare',
          cols: ['Period trackers', 'General chatbot', 'Calendar assistants', 'Custom agent'],
          rows: [
            { cue: 'understood how you feel', label: 'Understands how you feel', marks: ['yes', 'no', 'no', 'yes'] },
            { cue: 'work with your weekly schedule', label: 'Works with your weekly schedule', marks: ['no', 'no', 'yes', 'yes'] },
            { cue: 'keep your information private', label: 'Keeps your information private', marks: ['partly', 'partly', 'partly', 'yes'] },
            { cue: 'honest about evidence', label: 'Honest about evidence', marks: ['partly', 'partly', 'na', 'yes'] },
            { cue: 'shows how it works', label: 'Shows how it works', marks: ['partly', 'partly', 'partly', 'yes'] },
            { cue: 'affordable and easy to use', label: 'Affordable and easy to use', marks: ['yes', 'partly', 'partly', 'partly'] },
          ],
          pick: 'Our custom agent performed the best',
          foot: { cue: 'We also made privacy a priority.', text: 'And we made privacy a priority.' },
        },
      },
      {
        cue: 'after comparing all these options',
        slide: {
          kind: 'funnel',
          title: 'How we decided',
          steps: [
            { cue: 'We started by asking', q: 'Can it work with your weekly schedule?', out: { cue: 'This ruled out period trackers', text: 'Rules out period trackers and general chatbots' } },
            { cue: 'Next, we asked', q: 'Does it understand your cycle and how you feel?', out: { cue: 'This ruled out calendar assists', text: 'Rules out calendar assistants' } },
            { cue: 'Finally, we looked', q: 'Can it stay private, honest, and keep you in control?', out: { cue: "We couldn't find an existing tool", text: 'Nothing we found did all of this' } },
          ],
          result: { cue: 'the best choice was to build our own', title: 'Build our own', text: 'A custom agent that does all of it.' },
        },
      },
    ],
  },
  {
    kind: 'talk',
    id: 'solution',
    speaker: 'vincent',
    section: 'solution',
    from: 'Our solution,',
    to: 'show you all how it works.',
    beats: [
      { cue: 'Our solution,', slide: { kind: 'header', section: 'solution', question: 'What did we build, and why does it fit our users?' } },
      {
        cue: 'So Cadence is a week planner',
        slide: {
          kind: 'image',
          title: 'Meet Cadence',
          src: 'pres/img/today.png',
          ratio: 2400 / 1350,
          items: [
            { cue: '10 second check-in', title: 'A 10-second check-in', body: 'Energy, mood, and symptoms, each day.', hue: 'follicular' },
            { cue: 'It gives a range', title: 'A range, not an exact date', body: 'Because every cycle is different.', hue: 'luteal' },
            { cue: 'Cadence has a Claude agent', title: 'A Claude agent: the Guide', body: 'It looks at your cycle estimate, calendar, habits, and check-ins.', hue: 'ovulatory' },
            { cue: 'You have to approve every change', title: 'You approve every change', body: 'Your data stays on your computer.', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: 'So a normal chatbot',
        slide: {
          kind: 'loop',
          title: 'A chatbot answers. An agent works in a loop.',
          chatbot: { cue: 'So a normal chatbot', text: 'Can only answer with text. It can’t look anything up or change anything.' },
          steps: [
            { cue: 'you ask it a question', title: 'You ask' },
            { cue: 'Claude decides', title: 'Claude decides', body: 'Use a tool, or not' },
            { cue: 'Cadence will run that tool', title: 'Cadence runs the tool', body: 'And sends back the result' },
            { cue: 'keep it going', title: 'Claude keeps going', body: 'Until it has enough' },
          ],
        },
      },
      {
        cue: "Claude can't run the code itself",
        slide: {
          kind: 'tools',
          title: 'The Guide has six tools',
          reads: { cue: 'Four read your data,', text: 'Four read your data', items: ['Your cycle estimate', 'Your calendar', 'Your habits', 'Your check-ins'] },
          drafts: { cue: 'two draft suggestions', text: 'Two draft suggestions', items: ['Calendar or habit changes', 'A check-in entry'] },
          foot: { cue: "Claude can't run the code itself", text: 'Claude can’t run code itself, so Cadence runs the tools for it.' },
        },
      },
      { cue: 'Each suggestion shows', slide: { kind: 'suggestion', title: 'Each suggestion: a before, an after, and why', reason: 'For example,', decide: 'you can approve or decline it.' } },
      {
        cue: 'This is enforced through the code',
        slide: {
          kind: 'list',
          title: 'Enforced in code, not just the prompt',
          items: [
            { cue: "The agent can't like write", title: 'The agent can’t write to your data', hue: 'luteal' },
            { cue: 'your classes and your exams', title: 'Classes, exams, and deadlines can’t be moved', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: 'So what we built,',
        slide: {
          kind: 'cards',
          title: 'What we built it with',
          items: [
            { cue: 'the guide runs on Claude', title: 'Claude Opus 5.5', sub: 'Runs the Guide', hue: 'ovulatory' },
            { cue: 'Claude Agent SDK', title: 'Claude Agent SDK', sub: 'Runs the agent loop', hue: 'luteal' },
            { cue: 'React and Vite,', title: 'React and Vite', sub: 'A web app that runs locally', hue: 'follicular' },
          ],
        },
      },
    ],
  },
  { kind: 'live', id: 'live', section: 'demo', ranges: [{ from: 0.4, to: 12.6 }, { from: 12.6, to: 36.6, rate: 2 }, { from: 36.6, to: 46.6 }] },
  { kind: 'film', id: 'film', section: 'demo', speaker: 'zykira', ranges: [{ from: 0, to: 264.5 }] },
  {
    kind: 'talk',
    id: 'ethics',
    speaker: 'zykira',
    section: 'ethics',
    from: 'Ethics.',
    to: 'links to its source.',
    beats: [
      { cue: 'Ethics.', slide: { kind: 'header', section: 'ethics', question: 'What could go wrong, and what did we do about it?' } },
      {
        cue: 'Bias.',
        slide: {
          kind: 'quote',
          title: 'Bias: the stereotype was in our proposal',
          label: 'The stereotype',
          quote: '“Your phase lowers your focus and judgment.”',
          strike: "but that's not supported",
          note: { cue: "but that's not supported", text: 'Not supported. 102 studies found no measurable change in thinking across the cycle.' },
          after: { cue: 'The rule we wrote', label: 'The rule we wrote', text: '“Never say or imply that a phase lowers ability, focus, memory, judgment, or decision quality.”' },
        },
      },
      {
        cue: 'Privacy.',
        slide: {
          kind: 'privacy',
          title: 'Privacy: this is health data',
          steps: [
            { cue: 'all the data is only stored there', text: 'Stored only in your browser' },
            { cue: 'export it or delete it', text: 'Export it or delete it all in Settings' },
            { cue: "There's no account", text: 'No account. No Cadence server.' },
            { cue: 'Only when you ask the guide,', text: 'Only when you ask the Guide, Claude gets the results of the tools it calls, through your own Claude Code login.' },
          ],
          flo: { cue: 'This matters because in 2021', text: 'In 2021, the period tracker Flo settled FTC charges that it shared users’ health data with Facebook and Google after promising privacy.' },
        },
      },
      {
        cue: 'Medical safety.',
        slide: {
          kind: 'safety',
          title: 'Medical safety: a planner, not a doctor',
          wont: { cue: "It won't diagnose", text: 'It won’t', items: ['Diagnose anything', 'Guess at a likely condition', 'Give medication or dosing advice'] },
          flags: {
            cue: 'Red flags it takes seriously.',
            text: 'Red flags it takes seriously',
            items: [
              { cue: 'Pain that makes you miss class', text: 'Pain that makes you miss class, or that pain relief doesn’t help' },
              { cue: 'Very heavy bleeding', text: 'Very heavy bleeding, or periods longer than about 7 days' },
              { cue: 'No period for three months', text: 'No period for 3 months or more' },
              { cue: 'Severe mood changes', text: 'Severe mood changes' },
              { cue: 'Dizziness, fainting', text: 'Dizziness, fainting, or fever with pelvic pain' },
            ],
          },
          responses: [
            { cue: 'It says to see a clinician', title: 'See a clinician', body: 'Said plainly and kindly, with an offer to help.', hue: 'follicular' },
            { cue: 'urgent care right away', title: 'Urgent signs', body: 'Urgent care, right away.', hue: 'ovulatory' },
            { cue: 'Thoughts of self-harm,', title: 'Thoughts of self-harm', body: 'The 988 crisis line.', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: 'These are all just estimates',
        slide: {
          kind: 'image',
          title: 'Estimates, not facts',
          src: 'pres/img/dial-range.png',
          ratio: 980 / 1250,
          items: [
            { cue: 'A range, never a single date', title: 'A range, never a single date', hue: 'luteal' },
            { cue: 'It says how sure it is', title: 'It says how sure it is', hue: 'follicular' },
            { cue: 'range widens', title: 'The range widens when it knows less', hue: 'ovulatory' },
            { cue: 'Never use this for birth control', title: 'Never for birth control or planning a pregnancy', body: 'The app says so at setup, and the agent says so if you ask.', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: 'Who it can leave out.',
        slide: {
          kind: 'cards',
          title: 'Who it can leave out',
          items: [
            { cue: 'irregular cycles', title: 'People with irregular cycles', hue: 'luteal' },
            { cue: 'on hormonal birth control', title: 'People on hormonal birth control', hue: 'menstrual' },
            { cue: 'conditions like PCOS', title: 'Conditions like PCOS', hue: 'ovulatory' },
            { cue: "menstruate but don't identify", title: 'People who menstruate but don’t identify as women', hue: 'follicular' },
          ],
          foot: { cue: 'Cadence plans from each', text: 'Cadence plans from each person’s own logs first, so a wrong phase hint matters less.' },
        },
      },
      {
        cue: 'Always be warned',
        slide: {
          kind: 'statement',
          title: 'AI can be wrong',
          big: 'It can sound sure and still be mistaken.',
          body: { cue: 'It can misread a pattern', text: 'It can misread a pattern from a few weeks of logs.' },
          foot: { cue: 'Read every suggestion', text: 'Read every suggestion before you approve it.' },
        },
      },
      {
        cue: 'You stay in control',
        slide: {
          kind: 'cards',
          title: 'You stay in control, and you can see inside',
          items: [
            { cue: 'approve every change', title: 'Approve every change', body: 'And undo anything you approved.', hue: 'follicular' },
            { cue: 'The full system prompt', title: 'Read its instructions', body: 'Settings shows the full system prompt, word for word. The chat shows each tool call.', hue: 'luteal' },
            { cue: 'Each claim is labeled', title: 'Check the evidence', body: 'Every claim is labeled well supported, mixed, or weak, and links to its source.', hue: 'ovulatory' },
          ],
        },
      },
    ],
  },
  {
    kind: 'talk',
    id: 'reflection',
    speaker: 'tarushv',
    section: 'reflection',
    from: 'Thanks, Zykira.',
    to: 'Thank you.',
    beats: [
      { cue: 'Thanks, Zykira.', slide: { kind: 'header', section: 'reflection', question: 'What did building this teach us?' } },
      {
        cue: 'The first thing we learned',
        slide: {
          kind: 'split',
          title: 'What teaching it showed us',
          left: { cue: 'The model reads text', label: 'Claude, the model', title: 'Reads text and asks for tools.', hue: 'luteal' },
          right: { cue: 'But our code is what runs', label: 'Our code, the harness', title: 'Runs the tools, checks every draft, and applies only what the user approves.', hue: 'follicular' },
          foot: { cue: 'So most of the work', text: 'Most of the work was the code around the model: the harness.' },
        },
      },
      {
        cue: 'Next, our understanding',
        slide: {
          kind: 'beforeAfter',
          title: 'How our understanding changed',
          before: 'Sync your habits to your phase.',
          after: { cue: 'it pointed the other way', text: 'Plan around how you feel. Your phase is only a hint.' },
          foot: { cue: 'Cadence is now honest', text: 'Now Cadence is honest about what’s known, and doesn’t repeat the stereotype.' },
        },
      },
      {
        cue: 'Two things were harder',
        slide: {
          kind: 'cards',
          title: 'Harder to explain than we expected',
          items: [
            { cue: 'The first was why', title: 'Why answers vary', body: 'LLMs are non-deterministic. Each answer is generated fresh, not retrieved, so we recorded real sessions for the demo.', hue: 'luteal' },
            { cue: 'The second was deciding', title: 'What it should never do', body: 'Limits took longer than features. Most of the design turned out to be limits.', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: 'Now with more time',
        slide: {
          kind: 'list',
          title: 'How we’d extend it',
          items: [
            { cue: 'connect real calendars', title: 'Real calendars', body: 'Google Calendar and Outlook, with the same approval step.', hue: 'luteal' },
            { cue: 'a private model', title: 'A private model', body: 'One that runs on your own device, so your data never leaves it.', hue: 'follicular' },
            { cue: 'have clinicians review', title: 'Clinician review', body: 'Experts check the health content.', hue: 'ovulatory' },
            { cue: 'activity data from wearables', title: 'Wearable data', body: 'Sleep and activity, for people who opt in.', hue: 'luteal' },
            { cue: 'run a study with real users', title: 'First: a study with real users', body: 'We built it on research, but haven’t yet tested whether Cadence itself helps.', hue: 'menstrual' },
          ],
        },
      },
      {
        cue: "So here's three things",
        slide: {
          kind: 'list',
          title: 'Three things to leave you with',
          items: [
            { cue: 'Firstly,', title: 'Your phase doesn’t change what you’re capable of.', body: 'Cadence helps you plan around how you feel.', hue: 'menstrual' },
            { cue: 'Second thing', title: 'An agent is a model that uses tools in a loop, with a harness.', body: 'That’s what lets it work on your real week.', hue: 'ovulatory' },
            { cue: 'Three, good AI', title: 'Good AI suggests. You decide.', body: 'Especially with something as personal as your health.', hue: 'follicular' },
          ],
        },
      },
      { cue: 'So, thanks for watching.', slide: { kind: 'thanks', link: GITHUB } },
    ],
    callouts: [
      { cue: 'The model reads text', until: 'Next, our understanding', topic: 'Tool use', body: 'The model only asks for a tool. The harness runs it and hands the result back as context.' },
      { cue: 'The second was deciding', until: 'Now with more time', topic: 'Guardrails and threat modeling', body: 'We listed what could go wrong first, then built limits into code: no writes, fixed events locked, red flags sent to care.' },
      { cue: 'most of the design turned out to be limits', until: 'Now with more time', topic: 'Prompt injection', body: 'Even a manipulated prompt can only draft suggestions. Nothing changes until the user approves.' },
      { cue: 'Second thing', until: 'Three, good AI', topic: 'Agents and context', body: 'Each pass of the loop adds tool results to the model’s context, so it answers from your real data.' },
    ],
  },
  { kind: 'sources', id: 'sources', seconds: 6 },
];
