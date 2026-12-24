/**
 * fli-notes capture (`@flivideo/core/notes`): the ⌘⇧ hold-and-click gesture and the `data-note-target` parse, as
 * FliStudio and FliCut built them on 1 Nov 2026. Each difference between the two is an option; both presets are run.
 */
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it, vi } from 'vitest';
import {
  NOTE_GESTURE_IDLE as IDLE,
  NOTE_SWALLOWED_EVENTS,
  clickAction,
  describeNoteTarget,
  installNoteGesture,
  isNoteGestureArmed,
  isNoteGestureHeld,
  noteEditId,
  noteTargetDetail,
  noteTargetElement,
  noteTargetOf,
  noteWhereOf,
  parseNoteTarget,
  stepNoteGesture,
  type NoteGestureDomEvent,
  type NoteGestureEvent,
  type NoteGestureHost,
  type NoteGestureOptions,
  type NoteGestureState,
  type NoteTargetOptions,
} from '../src/note-capture.js';

/** The settings each app passes. */
const STUDIO: NoteGestureOptions = {};
const FLICUT: NoteGestureOptions = {
  spoil: 'either',
  modifierKeyReadsFlags: false,
  blurEndsSticky: false,
  pickEndsSticky: true,
};
const STUDIO_TARGET: NoteTargetOptions = {};
const FLICUT_TARGET = (openEdit: string | null): NoteTargetOptions => ({
  trim: true,
  label: 'tidy',
  idless: (type) => (type === 'app' ? 'flicut' : noteEditId(openEdit, 'flicut')),
});

const run = (events: NoteGestureEvent[], o: NoteGestureOptions, from: NoteGestureState = IDLE) =>
  events.reduce((s, e) => stepNoteGesture(s, e, o), from);
const down = (key: string, metaKey?: boolean, shiftKey?: boolean): NoteGestureEvent => ({
  type: 'keydown',
  key,
  ...(metaKey === undefined ? {} : { metaKey }),
  ...(shiftKey === undefined ? {} : { shiftKey }),
});
const up = (key: string, metaKey?: boolean, shiftKey?: boolean): NoteGestureEvent => ({
  type: 'keyup',
  key,
  ...(metaKey === undefined ? {} : { metaKey }),
  ...(shiftKey === undefined ? {} : { shiftKey }),
});
const HOLD = [down('Meta', true, false), down('Shift', true, true)];

describe('the gesture (pure), every state', () => {
  for (const [name, o] of [
    ['FliStudio', STUDIO],
    ['FliCut', FLICUT],
  ] as const) {
    describe(name, () => {
      it('idle → ⌘ alone → ⌘⇧ armed and held; either key up disarms', () => {
        const meta = run([down('Meta', true, false)], o);
        expect(isNoteGestureArmed(meta)).toBe(false);
        const held = run(HOLD, o);
        expect(held).toEqual({ meta: true, shift: true, spoiled: false, sticky: false });
        expect(isNoteGestureArmed(held) && isNoteGestureHeld(held)).toBe(true);
        expect(isNoteGestureArmed(run([up('Shift', true, false)], o, held))).toBe(false);
        expect(isNoteGestureArmed(run([up('Meta', false, true)], o, held))).toBe(false);
        expect(isNoteGestureArmed(run([down('Shift', false, true)], o))).toBe(false);
      });

      it('another key while held spoils it (the shortcut is not a note) until both keys are let go', () => {
        const spoiled = run([...HOLD, down('z', true, true)], o);
        expect(spoiled.spoiled).toBe(true);
        expect(isNoteGestureArmed(spoiled)).toBe(false);
        expect(isNoteGestureArmed(run([up('z', true, true)], o, spoiled))).toBe(false);
        const back = run([up('Shift', true, false), up('Meta', false, false), ...HOLD], o, spoiled);
        expect(isNoteGestureArmed(back)).toBe(true);
      });

      it('a pointer’s own flags win over a missed keyup', () => {
        const s = run([{ type: 'move', metaKey: true, shiftKey: true }], o);
        expect(isNoteGestureArmed(s)).toBe(true);
        expect(
          isNoteGestureArmed(run([{ type: 'move', metaKey: false, shiftKey: true }], o, s)),
        ).toBe(false);
        // A move with no flags keeps what the state says.
        expect(run([{ type: 'move' }], o, s)).toBe(s);
      });

      it('blur and a hidden page drop the hold; back still holding, a move re-arms it', () => {
        for (const type of ['blur', 'hidden'] as const) {
          const s = run([...HOLD, { type }], o);
          expect(isNoteGestureArmed(s)).toBe(false);
          expect(
            isNoteGestureArmed(run([{ type: 'move', metaKey: true, shiftKey: true }], o, s)),
          ).toBe(true);
        }
      });

      it('sticky arms without keys and is not "held"; Esc ends it, Esc keyup does not', () => {
        const s = run([{ type: 'sticky', on: true }], o);
        expect(isNoteGestureArmed(s)).toBe(true);
        expect(isNoteGestureHeld(s)).toBe(false);
        expect(run([up('Escape', false, false)], o, s).sticky).toBe(true);
        expect(run([down('Escape', false, false)], o, s).sticky).toBe(false);
        expect(run([{ type: 'sticky', on: false }], o, s)).toEqual(IDLE);
      });

      it('returns the same object when nothing changed', () => {
        expect(stepNoteGesture(IDLE, { type: 'move', metaKey: false, shiftKey: false }, o)).toBe(
          IDLE,
        );
        expect(stepNoteGesture(IDLE, { type: 'blur' }, o)).toBe(IDLE);
      });
    });
  }

  describe('where the two differ', () => {
    it('spoil: FliStudio only while both are held; FliCut while either is (⌘C then ⇧ does not arm)', () => {
      const events = [down('Meta', true, false), down('c', true, false), down('Shift', true, true)];
      expect(isNoteGestureArmed(run(events, STUDIO))).toBe(true);
      expect(isNoteGestureArmed(run(events, FLICUT))).toBe(false);
      // Clean again: FliStudio when either key goes up; FliCut only when both do.
      const spoiled = [
        ...HOLD,
        down('z', true, true),
        up('Shift', true, false),
        down('Shift', true, true),
      ];
      expect(isNoteGestureArmed(run(spoiled, STUDIO))).toBe(true);
      expect(isNoteGestureArmed(run(spoiled, FLICUT))).toBe(false);
    });

    it('modifierKeyReadsFlags: FliStudio reads the other key’s flag on a ⌘/⇧ event, FliCut does not', () => {
      const stale = { ...IDLE, shift: true }; // a ⇧ keyup missed while another app had focus
      expect(isNoteGestureArmed(run([down('Meta', true, false)], STUDIO, stale))).toBe(false);
      expect(isNoteGestureArmed(run([down('Meta', true, false)], FLICUT, stale))).toBe(true);
      expect(run([up('Meta', false, true)], STUDIO, run(HOLD, STUDIO)).shift).toBe(true);
      expect(run([up('Meta')], FLICUT, run(HOLD, FLICUT)).shift).toBe(true);
    });

    it('blurEndsSticky: FliStudio drops sticky on blur/hidden, FliCut keeps it', () => {
      const sticky = { ...IDLE, sticky: true };
      expect(run([{ type: 'blur' }], STUDIO, sticky)).toEqual(IDLE);
      expect(run([{ type: 'hidden' }], FLICUT, sticky)).toEqual(sticky);
    });

    it('pickEndsSticky: FliCut ends sticky at the pick, FliStudio keeps it (its box ends it on save)', () => {
      const sticky = { ...IDLE, sticky: true };
      expect(run([{ type: 'pick' }], STUDIO, sticky)).toBe(sticky);
      expect(run([{ type: 'pick' }], FLICUT, sticky).sticky).toBe(false);
    });
  });
});

describe('clickAction', () => {
  const held = run(HOLD, STUDIO);
  const sticky = { ...IDLE, sticky: true };
  it('not armed: everything passes', () => {
    for (const type of NOTE_SWALLOWED_EVENTS)
      expect(clickAction(IDLE, { type, onTarget: true })).toBe('pass');
  });
  it('held: every event is swallowed, on a target or not; the primary click on a target picks', () => {
    for (const type of NOTE_SWALLOWED_EVENTS) {
      expect(clickAction(held, { type, onTarget: false })).toBe('swallow');
      expect(clickAction(held, { type, onTarget: true })).toBe(
        type === 'click' ? 'pick' : 'swallow',
      );
    }
    expect(clickAction(held, { type: 'click', onTarget: true, button: 1 })).toBe('swallow');
  });
  it('the app’s own note UI always passes', () => {
    expect(clickAction(held, { type: 'click', onTarget: true, own: true })).toBe('pass');
  });
  it('sticky without keys: only a target is taken over, empty space is a normal click', () => {
    expect(clickAction(sticky, { type: 'click', onTarget: false })).toBe('pass');
    expect(clickAction(sticky, { type: 'mousedown', onTarget: true })).toBe('swallow');
    expect(clickAction(sticky, { type: 'click', onTarget: true })).toBe('pick');
  });
  it('spoiled: passes (the shortcut is never eaten)', () => {
    const spoiled = run([...HOLD, down('d', true, true)], STUDIO);
    expect(clickAction(spoiled, { type: 'click', onTarget: true })).toBe('pass');
  });
});

describe('installNoteGesture (on a fake window)', () => {
  type Fired = NoteGestureDomEvent & { prevented: boolean; stopped: boolean };
  function host() {
    const fns = new Map<string, Set<(e: NoteGestureDomEvent) => void>>();
    const h: NoteGestureHost & {
      fire(type: string, e?: Partial<NoteGestureDomEvent>): Fired;
      count(): number;
    } = {
      addEventListener: (t, fn, capture) => {
        expect(capture).toBe(true);
        const set = fns.get(t) ?? new Set();
        set.add(fn);
        fns.set(t, set);
      },
      removeEventListener: (t, fn) => void fns.get(t)?.delete(fn),
      fire(type, e = {}) {
        const ev = {
          type,
          target: null,
          prevented: false,
          stopped: false,
          preventDefault() {
            ev.prevented = true;
          },
          stopImmediatePropagation() {
            ev.stopped = true;
          },
          ...e,
        } as Fired;
        for (const fn of fns.get(type) ?? []) fn(ev);
        return ev;
      },
      count: () => [...fns.values()].reduce((n, s) => n + s.size, 0),
    };
    return h;
  }
  const LINK = { note: 'link:help' };
  const PLAIN = {};
  const OWN = { own: true, note: 'link:own' };
  function setup(o: NoteGestureOptions = FLICUT) {
    const h = host();
    const hovers: unknown[] = [];
    const picks: unknown[] = [];
    const armed: boolean[] = [];
    const g = installNoteGesture<string>(h, {
      ...o,
      targetOf: (t) => (t as { note?: string } | null)?.note ?? null,
      isOwn: (t) => !!(t as { own?: boolean } | null)?.own,
      onHover: (t) => hovers.push(t),
      onPick: (t, at) => picks.push({ t, at }),
      onArmed: (a) => armed.push(a),
    });
    const hold = () => {
      h.fire('keydown', { key: 'Meta', metaKey: true });
      h.fire('keydown', { key: 'Shift', metaKey: true, shiftKey: true });
    };
    const click = (target: unknown, mods = { metaKey: true, shiftKey: true }) =>
      NOTE_SWALLOWED_EVENTS.map((t) => h.fire(t, { target, clientX: 10, clientY: 20, ...mods }));
    return { h, g, hovers, picks, armed, hold, click };
  }

  it('hold arms it and reports the target under the pointer; a held click on it is swallowed and picks', () => {
    const { h, g, hovers, picks, armed, hold, click } = setup();
    h.fire('mousemove', { target: LINK, metaKey: false, shiftKey: false });
    expect(hovers).toEqual([]);
    hold();
    expect(g.isArmed()).toBe(true);
    expect(armed).toEqual([true]);
    h.fire('mousemove', { target: LINK, metaKey: true, shiftKey: true });
    h.fire('mousemove', { target: PLAIN, metaKey: true, shiftKey: true });
    expect(hovers).toEqual(['link:help', null]);
    for (const e of click(LINK)) expect([e.prevented, e.stopped]).toEqual([true, true]);
    expect(picks).toEqual([{ t: 'link:help', at: { x: 10, y: 20 } }]);
  });

  it('a held click on empty space is swallowed and opens nothing; own UI is never swallowed', () => {
    const { picks, hold, click } = setup();
    hold();
    for (const e of click(PLAIN)) expect(e.prevented).toBe(true);
    for (const e of click(OWN)) expect(e.prevented || e.stopped).toBe(false);
    expect(picks).toEqual([]);
  });

  it('release (key, blur, page hidden) clears the highlight', () => {
    for (const release of [
      (h: ReturnType<typeof host>) =>
        h.fire('keyup', { key: 'Shift', metaKey: true, shiftKey: false }),
      (h: ReturnType<typeof host>) => h.fire('blur'),
      (h: ReturnType<typeof host>) =>
        h.fire('visibilitychange', { target: { visibilityState: 'hidden' } }),
      (h: ReturnType<typeof host>) => h.fire('visibilitychange', { target: null }),
    ]) {
      const { h, g, hovers, hold } = setup();
      hold();
      h.fire('mousemove', { target: LINK, metaKey: true, shiftKey: true });
      release(h);
      expect(g.isArmed()).toBe(false);
      expect(hovers.at(-1)).toBeNull();
    }
    const { h, g, hold } = setup();
    hold();
    h.fire('visibilitychange', { target: { visibilityState: 'visible' } });
    expect(g.isArmed()).toBe(true);
  });

  it('sticky: FliCut’s pick ends it; FliStudio’s settings keep it; Esc ends it', () => {
    const cut = setup(FLICUT);
    cut.g.setSticky(true);
    cut.click(LINK, { metaKey: false, shiftKey: false });
    expect(cut.picks).toHaveLength(1);
    expect(cut.g.isArmed()).toBe(false);
    const studio = setup(STUDIO);
    studio.g.setSticky(true);
    studio.click(LINK, { metaKey: false, shiftKey: false });
    expect(studio.g.isArmed()).toBe(true);
    expect(studio.g.state().sticky).toBe(true);
    studio.h.fire('keydown', { key: 'Escape', metaKey: false, shiftKey: false });
    expect(studio.g.isArmed()).toBe(false);
  });

  it('a non-primary click is swallowed but picks nothing; a missing key reads as empty', () => {
    const { h, picks, hold } = setup();
    hold();
    expect(
      h.fire('click', { target: LINK, metaKey: true, shiftKey: true, button: 2 }).prevented,
    ).toBe(true);
    expect(picks).toEqual([]);
    h.fire('keydown', {});
    expect(h.fire('click', { target: LINK }).prevented).toBe(false); // the unnamed key spoiled the hold
  });

  it('dispose removes every listener', () => {
    const { h, g } = setup();
    expect(h.count()).toBe(12);
    g.dispose();
    expect(h.count()).toBe(0);
  });
});

const must = <T>(v: T | null): T => {
  if (v === null) throw new Error('expected a target');
  return v;
};

describe('the target, every form the apps write today', () => {
  const el = (attrs: Record<string, string>, text: string | null = '') => ({
    getAttribute: (n: string) => attrs[n] ?? null,
    textContent: text,
  });

  it('parseNoteTarget: the first colon splits; malformed is null', () => {
    expect(parseNoteTarget('lab-variant:storypilot-lab:B')).toEqual({
      entityType: 'lab-variant',
      entityId: 'storypilot-lab:B',
    });
    for (const bad of [null, undefined, '', 'nocolon', ':x', 'word:'])
      expect(parseNoteTarget(bad)).toBeNull();
    expect(parseNoteTarget('  ', { trim: true })).toBeNull();
    expect(parseNoteTarget(':x', { trim: true, idless: () => 'id' })).toBeNull();
  });

  it('FliStudio forms', () => {
    const forms: Array<[string, string, string]> = [
      ['brand:appydave', 'brand', 'appydave'],
      ['project:a01-xmen', 'project', 'a01-xmen'],
      ['screen:launch', 'screen', 'launch'],
      ['file:recordings/01-1-intro.mov', 'file', 'recordings/01-1-intro.mov'],
      ['video-hook:a01-xmen/a01-1', 'video-hook', 'a01-xmen/a01-1'],
      ['launch-piece:thumbnail', 'launch-piece', 'thumbnail'],
      ['resource:r_12', 'resource', 'r_12'],
      ['storyboard-shot:a01-xmen/s3', 'storyboard-shot', 'a01-xmen/s3'],
      ['story-script:a01-xmen/project', 'story-script', 'a01-xmen/project'],
      ['story-script:a01-xmen/s1', 'story-script', 'a01-xmen/s1'],
      ['lab-variant:storypilot-lab:B', 'lab-variant', 'storypilot-lab:B'],
    ];
    for (const [raw, entityType, entityId] of forms)
      expect(noteTargetOf(el({ 'data-note-target': raw }, 'x'), STUDIO_TARGET)).toMatchObject({
        entityType,
        entityId,
      });
    // StoryPilot with no brief writes an empty target: not a target.
    expect(noteTargetOf(el({ 'data-note-target': '' }), STUDIO_TARGET)).toBeNull();
  });

  it('FliStudio labels: data-note-label as written, then aria-label, then 80 of the words, else "type id"', () => {
    expect(
      noteTargetOf(
        el(
          {
            'data-note-target': 'screen:launch',
            'data-note-label': 'Launch · 2 of 12 ready',
            'aria-label': 'x',
          },
          'Launch',
        ),
      ),
    ).toEqual({
      entityType: 'screen',
      entityId: 'launch',
      label: 'Launch · 2 of 12 ready',
      words: 'Launch',
    });
    expect(
      must(noteTargetOf(el({ 'data-note-target': 'brand:b', 'aria-label': 'AppyDave' }, ' A ')))
        .label,
    ).toBe('AppyDave');
    const long = must(
      noteTargetOf(el({ 'data-note-target': 'file:f' }, '  my   girlfriend\n ' + 'x'.repeat(600))),
    );
    expect(long.words).toHaveLength(500);
    expect(long.words.startsWith('my girlfriend x')).toBe(true);
    expect(long.label).toBe(long.words.slice(0, 80));
    expect(noteTargetOf(el({ 'data-note-target': 'resource:r1' }, null))).toMatchObject({
      label: 'resource r1',
      words: '',
    });
    expect(
      must(noteTargetOf(el({ 'data-note-target': 'x:y', 'data-note-label': '  spaced  ' }, '')))
        .label,
    ).toBe('  spaced  ');
  });

  it('FliStudio fields and regions (StoryPilot side rail, guides, script paragraph)', () => {
    const t = must(
      noteTargetOf(
        el({
          'data-note-target': 'story-script:a01/s1',
          'data-note-field': 'script',
          'data-note-region': 'paragraph 2',
          'data-note-label': 'Story Pilot · Script',
        }),
      ),
    );
    expect(t).toMatchObject({ field: 'script', region: 'paragraph 2' });
    expect(noteTargetDetail(t)).toBe(' · paragraph 2'); // "script" is already in the label
    expect(noteTargetDetail({ label: 'Hook', field: 'name' })).toBe(' · name');
    expect(noteTargetDetail({ label: 'Hook' })).toBe('');
    expect(
      noteTargetOf(el({ 'data-note-target': 'a:b', 'data-note-field': '' })),
    ).not.toHaveProperty('field');
  });

  it('FliCut forms, with and without an open edit', () => {
    const open = FLICUT_TARGET('/p/a01/fli.cut.d13.json');
    const home = FLICUT_TARGET(null);
    expect(
      noteTargetOf(el({ 'data-note-target': 'app:flicut', 'data-note-label': 'FliCut' }), home),
    ).toMatchObject({
      entityType: 'app',
      entityId: 'flicut',
      label: 'FliCut',
    });
    expect(must(noteTargetOf(el({ 'data-note-target': 'edit' }), open)).entityId).toBe(
      'fli.cut.d13.json',
    );
    expect(must(noteTargetOf(el({ 'data-note-target': 'edit' }), home)).entityId).toBe('flicut');
    expect(must(noteTargetOf(el({ 'data-note-target': 'player' }), open)).entityId).toBe(
      'fli.cut.d13.json',
    );
    expect(must(noteTargetOf(el({ 'data-note-target': 'app' }), open)).entityId).toBe('flicut');
    expect(must(noteTargetOf(el({ 'data-note-target': 'segment:c-3' }), open)).entityId).toBe(
      'c-3',
    );
    expect(must(noteTargetOf(el({ 'data-note-target': 'cut:a:b' }), open)).entityId).toBe('a:b');
    expect(
      must(noteTargetOf(el({ 'data-note-target': 'recording:01-1.mov' }), open)).entityId,
    ).toBe('01-1.mov');
    expect(
      noteTargetOf(
        el({ 'data-note-target': 'word:take-1#4', 'data-note-label': 'girlfriend' }),
        open,
      ),
    ).toEqual({
      entityType: 'word',
      entityId: 'take-1#4',
      label: 'girlfriend',
      words: '',
    });
    expect(
      noteTargetOf(el({ 'data-note-target': ' cut : m1 ', 'data-note-field': ' f ' }), open),
    ).toMatchObject({
      entityType: 'cut',
      entityId: 'm1',
      field: 'f',
    });
    expect(noteTargetOf(el({}), open)).toBeNull();
    expect(noteEditId('/x/legacy-folder/', 'flicut')).toBe('legacy-folder');
    expect(noteEditId('/', 'flicut')).toBe('flicut');
    expect(noteEditId('C:\\p\\a01\\fli.cut.json', 'flicut')).toBe('fli.cut.json');
  });

  it('FliCut labels: tidy (collapsed, ≤ 80 with …), never aria-label, empty stays empty', () => {
    const o = FLICUT_TARGET(null);
    const t = must(
      noteTargetOf(
        el({ 'data-note-target': 'segment:c-3' }, '  my   girlfriend\n is not ' + 'x'.repeat(600)),
        o,
      ),
    );
    expect(t.label).toHaveLength(80);
    expect(t.label.endsWith('…')).toBe(true);
    expect(t.words).toHaveLength(500);
    expect(
      noteTargetOf(
        el({ 'data-note-target': 'recording:a', 'data-note-field': 'transcript' }, '  01   intro '),
        o,
      ),
    ).toMatchObject({
      field: 'transcript',
      label: '01 intro',
    });
    expect(must(noteTargetOf(el({ 'data-note-target': 'x:y', 'aria-label': 'no' }), o)).label).toBe(
      '',
    );
    expect(
      must(
        noteTargetOf(el({ 'data-note-target': 'x:y', 'aria-label': 'yes' }), {
          ...o,
          ariaLabel: true,
        }),
      ).label,
    ).toBe('yes');
  });

  it('describeNoteTarget: FliCut’s sentence form', () => {
    const names = {
      word: 'word',
      cut: 'cut',
      segment: 'kept segment',
      edit: 'this cut',
      app: 'FliCut',
    };
    const d = (entityType: string, label: string) =>
      describeNoteTarget({ entityType, label }, { names, quoted: ['word'] });
    expect(d('word', 'hi')).toBe('word “hi”');
    expect(d('cut', '0.42 s removed')).toBe('cut · 0.42 s removed');
    expect(d('edit', '')).toBe('this cut');
    expect(d('mystery', 'x')).toBe('mystery · x');
    expect(describeNoteTarget({ entityType: 'word', label: 'hi' })).toBe('word · hi');
  });
});

describe('the DOM side', () => {
  const dom = new JSDOM(`<!doctype html><body>
    <section data-note-project="a01-xmen" data-note-video="a01-1">
      <a id="link" data-note-target="project:a01-xmen"><span id="inner">X-Men</span></a>
      <p id="bad" data-note-target="nocolon">bad</p>
    </section>
    <div data-note-ui=""><textarea id="own" data-note-target="x:y"></textarea></div>
    <p id="plain">plain</p>
  </body>`);
  const doc = dom.window.document;
  const $ = (id: string) => doc.getElementById(id);
  vi.stubGlobal('Element', dom.window.Element);
  vi.stubGlobal('HTMLElement', dom.window.HTMLElement);

  it('finds the nearest target; never inside own UI; a malformed one only when parsing is not required', () => {
    expect(noteTargetElement($('inner'))).toBe($('link'));
    expect(noteTargetElement($('plain'))).toBeNull();
    expect(noteTargetElement(null)).toBeNull();
    expect(noteTargetElement($('own'), { own: '[data-note-ui]' })).toBeNull();
    expect(noteTargetElement($('own'))).toBe($('own'));
    expect(noteTargetElement($('bad'))).toBeNull();
    expect(noteTargetElement($('bad'), { mustParse: false })).toBe($('bad'));
  });

  it('noteWhereOf reads project and video from the element or an ancestor', () => {
    expect(noteWhereOf($('link') as Element)).toEqual({ project: 'a01-xmen', video: 'a01-1' });
    expect(noteWhereOf($('plain') as Element)).toEqual({ project: null, video: null });
  });

  it('with no DOM at all it answers null', () => {
    vi.unstubAllGlobals();
    expect(noteTargetElement({} as EventTarget)).toBeNull();
  });
});

describe('browser-safe', () => {
  it('imports types only (erased: no node:* or zod at run time), so the entry bundles for a window', () => {
    const source = readFileSync(new URL('../src/note-capture.ts', import.meta.url), 'utf8');
    const imports = source.match(/^import .*$/gm) ?? [];
    expect(imports).toEqual(["import type { NoteTarget } from './note-record.js';"]);
  });
});

describe('spoiledEmptyClick: sticky, ⌘⇧ down, spoiled, a click on empty space', () => {
  const state = run([{ type: 'sticky', on: true }, ...HOLD, down('z', true, true)], STUDIO);
  const empty = { type: 'click', onTarget: false };

  it('passes by default and is swallowed when asked, event by event', () => {
    expect(state).toEqual({ meta: true, shift: true, spoiled: true, sticky: true });
    for (const type of NOTE_SWALLOWED_EVENTS) {
      expect(clickAction(state, { ...empty, type })).toBe('pass');
      expect(clickAction(state, { ...empty, type }, { spoiledEmptyClick: 'pass' })).toBe('pass');
      expect(clickAction(state, { ...empty, type }, { spoiledEmptyClick: 'swallow' })).toBe(
        'swallow',
      );
    }
  });

  it('changes nothing else: a target, the app’s own UI, no sticky, no spoil, one key only', () => {
    const swallow: NoteGestureOptions = { spoiledEmptyClick: 'swallow' };
    expect(clickAction(state, { ...empty, onTarget: true }, swallow)).toBe('pick');
    expect(clickAction(state, { ...empty, own: true }, swallow)).toBe('pass');
    expect(clickAction({ ...state, sticky: false }, empty, swallow)).toBe('pass');
    expect(clickAction({ ...state, spoiled: false, meta: false }, empty, swallow)).toBe('pass');
    expect(clickAction({ ...state, shift: false }, empty, swallow)).toBe('pass');
  });

  it('reaches the window gesture through its options', () => {
    for (const [spoiledEmptyClick, stopped] of [
      ['pass', 0],
      ['swallow', 1],
    ] as const) {
      const heard = new Map<string, (e: NoteGestureDomEvent) => void>();
      let count = 0;
      const gesture = installNoteGesture<string>(
        {
          addEventListener: (type, fn) => void heard.set(type, fn),
          removeEventListener: (type) => void heard.delete(type),
        },
        { spoiledEmptyClick, targetOf: () => null, onHover: () => {}, onPick: () => {} },
      );
      const fire = (type: string, more: Partial<NoteGestureDomEvent> = {}) =>
        heard.get(type)?.({
          type,
          target: null,
          metaKey: true,
          shiftKey: true,
          preventDefault: () => void count++,
          stopImmediatePropagation: () => {},
          ...more,
        });
      gesture.setSticky(true);
      fire('keydown', { key: 'Meta' });
      fire('keydown', { key: 'z' });
      fire('click');
      expect(count, spoiledEmptyClick).toBe(stopped);
      gesture.dispose();
    }
  });
});
