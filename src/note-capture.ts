/// <reference lib="dom" />
import type { NoteTarget } from './note-record.js';

/**
 * fli-notes capture, one copy for every Fli app's window (`@flivideo/core/notes`, Unreleased).
 *
 * Before this, FliStudio (`client/src/components/noteGesture.ts`) and FliCut (`src/renderer/src/note-gesture.ts` +
 * `notes-target.ts`) each built the same spec on 1 Nov 2026 (fli-notes v2 §2, David's Option A). The two copies are
 * kept here as one, and where they differed each way is an option (listed in the CHANGELOG):
 *
 *   hold ⌘ + ⇧   → armed: whatever can take a note (nearest `[data-note-target]`) highlights under the pointer.
 *   click        → while held EVERY click is swallowed (pointerdown … dblclick, capture phase); over a target the
 *                  `click` picks it. The app's own note UI is never swallowed.
 *   release      → either key up, blur or the page hidden: disarmed; the window is as it was.
 *   another key while held (⌘⇧Z, ⌘⇧4) → spoiled until the hold ends, so a shortcut never lights the page.
 *   sticky       → the quiet ✎ icon: armed without holding; then only a click over a target is taken over.
 *
 * The rules are pure (`stepNoteGesture`, `clickAction`), so each app keeps its own store (a React external store in
 * FliStudio, `installNoteGesture` over a window in FliCut). The note box itself stays in each app.
 *
 * A target is `data-note-target="<entityType>:<entityId>"` (only the FIRST colon splits; the id may hold more), with
 * optional `data-note-field`, `data-note-region`, `data-note-label`; the nearest ancestor that has one wins.
 * `data-note-project` / `data-note-video` on it or an ancestor say where it lives. Browser-safe: its one import is a type (erased), so nothing reaches node or zod at run time.
 */

export const NOTE_TARGET_ATTR = 'data-note-target';
export const NOTE_FIELD_ATTR = 'data-note-field';
export const NOTE_REGION_ATTR = 'data-note-region';
export const NOTE_LABEL_ATTR = 'data-note-label';
export const NOTE_PROJECT_ATTR = 'data-note-project';
export const NOTE_VIDEO_ATTR = 'data-note-video';

/** Every event of a click that the gesture takes over while armed. */
export const NOTE_SWALLOWED_EVENTS = [
  'pointerdown',
  'mousedown',
  'pointerup',
  'mouseup',
  'click',
  'auxclick',
  'dblclick',
] as const;

// ---------------------------------------------------------------------------------------------------------------------
// The gesture (pure)
// ---------------------------------------------------------------------------------------------------------------------

export type NoteGestureState = {
  meta: boolean;
  shift: boolean;
  /** Another key went down during the hold: a shortcut, not a note. */
  spoiled: boolean;
  /** The ✎ icon's mode: armed without holding. */
  sticky: boolean;
};

export const NOTE_GESTURE_IDLE: NoteGestureState = Object.freeze({
  meta: false,
  shift: false,
  spoiled: false,
  sticky: false,
});

/**
 * What the gesture is told. Modifier flags are read when present; a missing flag keeps what the state already says
 * (FliCut's fake events leave them out).
 */
export type NoteGestureEvent =
  | { type: 'keydown' | 'keyup'; key: string; metaKey?: boolean; shiftKey?: boolean }
  /** The pointer moved, or any mouse event: its own flags are the truth (a keyup missed in another app). */
  | { type: 'move'; metaKey?: boolean; shiftKey?: boolean }
  | { type: 'blur' }
  /** The page was hidden. Same as blur. */
  | { type: 'hidden' }
  | { type: 'sticky'; on: boolean }
  /** A target was picked. */
  | { type: 'pick' };

/** Where FliStudio and FliCut built the same spec differently. Defaults are FliStudio's. */
export interface NoteGestureOptions {
  /**
   * When another key spoils the hold.
   * `both` (FliStudio): only while ⌘ AND ⇧ are down, and the hold is clean again as soon as either is let go.
   * `either` (FliCut): while ⌘ OR ⇧ is down (⌘C then ⇧ does not arm), clean again only when both are let go.
   */
  spoil?: 'both' | 'either';
  /**
   * A ⌘ or ⇧ key event also reads the OTHER key's flag. FliStudio: yes (true). FliCut: no, a Meta key event sets only
   * ⌘ (false). Non-modifier keys and pointer events read both flags either way.
   */
  modifierKeyReadsFlags?: boolean;
  /** Blur or a hidden page also ends sticky mode. FliStudio: yes (everything drops). FliCut: no (its app ends sticky
   *  on a hidden page itself). */
  blurEndsSticky?: boolean;
  /** A pick ends sticky mode. FliCut: yes, one note then back to normal. FliStudio: no, its box ends it on save. */
  pickEndsSticky?: boolean;
  /**
   * A click on empty space while sticky is on AND ⌘⇧ are down on a spoiled hold. FliStudio: `swallow` (holding the keys
   * never clicks). FliCut: `pass` (the default).
   */
  spoiledEmptyClick?: 'pass' | 'swallow';
}

type Resolved = Required<NoteGestureOptions>;
const resolve = (o: NoteGestureOptions = {}): Resolved => ({
  spoil: o.spoil ?? 'both',
  modifierKeyReadsFlags: o.modifierKeyReadsFlags ?? true,
  blurEndsSticky: o.blurEndsSticky ?? true,
  pickEndsSticky: o.pickEndsSticky ?? false,
  spoiledEmptyClick: o.spoiledEmptyClick ?? 'pass',
});

const flag = (v: boolean | undefined, was: boolean): boolean => (typeof v === 'boolean' ? v : was);
const holding = (s: NoteGestureState, spoil: Resolved['spoil']): boolean =>
  spoil === 'both' ? s.meta && s.shift : s.meta || s.shift;

/** A spoiled hold ends when the hold does. */
const settle = (s: NoteGestureState, o: Resolved): NoteGestureState =>
  s.spoiled && !holding(s, o.spoil) ? { ...s, spoiled: false } : s;

const same = (a: NoteGestureState, b: NoteGestureState): boolean =>
  a.meta === b.meta && a.shift === b.shift && a.spoiled === b.spoiled && a.sticky === b.sticky;

/** Pure: the next state. Returns the SAME object when nothing changed (a store can skip its listeners). */
export function stepNoteGesture(
  s: NoteGestureState,
  e: NoteGestureEvent,
  options?: NoteGestureOptions,
): NoteGestureState {
  const o = resolve(options);
  let next: NoteGestureState;
  switch (e.type) {
    case 'blur':
    case 'hidden':
      next = {
        meta: false,
        shift: false,
        spoiled: false,
        sticky: o.blurEndsSticky ? false : s.sticky,
      };
      break;
    case 'sticky':
      next = { ...s, sticky: e.on };
      break;
    case 'pick':
      next = o.pickEndsSticky ? { ...s, sticky: false } : s;
      break;
    case 'move':
      next = settle({ ...s, meta: flag(e.metaKey, s.meta), shift: flag(e.shiftKey, s.shift) }, o);
      break;
    case 'keydown':
    case 'keyup': {
      const down = e.type === 'keydown';
      const modifier = e.key === 'Meta' || e.key === 'Shift';
      const reads = !modifier || o.modifierKeyReadsFlags;
      const meta = e.key === 'Meta' ? down : reads ? flag(e.metaKey, s.meta) : s.meta;
      const shift = e.key === 'Shift' ? down : reads ? flag(e.shiftKey, s.shift) : s.shift;
      const was = settle({ ...s, meta, shift }, o);
      next = {
        ...was,
        spoiled: was.spoiled || (down && !modifier && holding(was, o.spoil)),
        sticky: down && e.key === 'Escape' ? false : s.sticky,
      };
      break;
    }
  }
  return same(next, s) ? s : next;
}

/** Armed: sticky, or both keys held and not spoiled. */
export const isNoteGestureArmed = (s: NoteGestureState): boolean =>
  s.sticky || (s.meta && s.shift && !s.spoiled);

/** Both keys held, not spoiled (sticky aside). */
export const isNoteGestureHeld = (s: NoteGestureState): boolean => s.meta && s.shift && !s.spoiled;

export type NoteClickAction = 'pass' | 'swallow' | 'pick';

/**
 * Pure: what to do with one event of a click (`NOTE_SWALLOWED_EVENTS`). Pass the state already brought up to date with
 * this event's own flags (`stepNoteGesture(s, { type: 'move', … })`).
 *
 * - On the app's own note UI (`own`): always `pass`.
 * - Not armed: `pass`.
 * - Held: every event is swallowed, on a target or not; the `click` on a target (primary button) is the `pick`.
 * - Sticky but not held: only events over a target are swallowed, so the icon mode can never trap the page. The one
 *   choice (`spoiledEmptyClick`): sticky with ⌘⇧ down on a spoiled hold, off a target.
 */
export function clickAction(
  s: NoteGestureState,
  click: { type: string; onTarget: boolean; own?: boolean; button?: number },
  options?: NoteGestureOptions,
): NoteClickAction {
  if (click.own || !isNoteGestureArmed(s)) return 'pass';
  if (!click.onTarget && !isNoteGestureHeld(s)) {
    const spoiledHold = s.meta && s.shift && s.spoiled;
    if (!spoiledHold || resolve(options).spoiledEmptyClick === 'pass') return 'pass';
  }
  return click.type === 'click' && click.onTarget && (click.button ?? 0) === 0 ? 'pick' : 'swallow';
}

// ---------------------------------------------------------------------------------------------------------------------
// The gesture on a window (FliCut's shape: DOM-free, so it runs in node tests with a fake host)
// ---------------------------------------------------------------------------------------------------------------------

export type NoteGestureDomEvent = {
  type: string;
  target: unknown;
  metaKey?: boolean;
  shiftKey?: boolean;
  key?: string;
  button?: number;
  clientX?: number;
  clientY?: number;
  preventDefault(): void;
  stopImmediatePropagation(): void;
};

export type NoteGestureHost = {
  addEventListener(type: string, fn: (e: NoteGestureDomEvent) => void, capture: boolean): void;
  removeEventListener(type: string, fn: (e: NoteGestureDomEvent) => void, capture: boolean): void;
};

export interface InstallNoteGestureOptions<T> extends NoteGestureOptions {
  /** The note target at an event target (usually its nearest `[data-note-target]`), or null. */
  targetOf(target: unknown): T | null;
  /** The app's own note UI (the box, the ✎): never swallowed, never picked. */
  isOwn?(target: unknown): boolean;
  onHover(target: T | null): void;
  onPick(target: T, at: { x: number; y: number }): void;
  onArmed?(armed: boolean): void;
}

export type NoteGestureHandle = {
  dispose(): void;
  setSticky(on: boolean): void;
  isArmed(): boolean;
  state(): NoteGestureState;
};

/**
 * Listen on a window-like host (capture phase) and run the gesture. Keys, blur, `visibilitychange` (its target's
 * `visibilityState`), `mousemove` and every `NOTE_SWALLOWED_EVENTS` event. Returns a handle; `dispose` removes it all.
 */
export function installNoteGesture<T>(
  host: NoteGestureHost,
  options: InstallNoteGestureOptions<T>,
): NoteGestureHandle {
  let state = NOTE_GESTURE_IDLE;
  let armed = false;

  const apply = (e: NoteGestureEvent): void => {
    state = stepNoteGesture(state, e, options);
    const next = isNoteGestureArmed(state);
    if (next === armed) return;
    armed = next;
    if (!armed) options.onHover(null);
    options.onArmed?.(armed);
  };
  const flags = (e: NoteGestureDomEvent) => ({
    ...(typeof e.metaKey === 'boolean' ? { metaKey: e.metaKey } : {}),
    ...(typeof e.shiftKey === 'boolean' ? { shiftKey: e.shiftKey } : {}),
  });

  const key = (e: NoteGestureDomEvent): void =>
    apply({ type: e.type as 'keydown' | 'keyup', key: e.key ?? '', ...flags(e) });
  const blur = (): void => apply({ type: 'blur' });
  const visibility = (e: NoteGestureDomEvent): void => {
    const doc = e.target as { visibilityState?: string } | null;
    if (!doc || doc.visibilityState !== 'visible') apply({ type: 'hidden' });
  };
  const move = (e: NoteGestureDomEvent): void => {
    apply({ type: 'move', ...flags(e) });
    if (armed) options.onHover(options.targetOf(e.target));
  };
  const swallow = (e: NoteGestureDomEvent): void => {
    apply({ type: 'move', ...flags(e) });
    const own = options.isOwn?.(e.target) ?? false;
    const t = own ? null : options.targetOf(e.target);
    const click = {
      type: e.type,
      onTarget: t !== null,
      own,
      ...(typeof e.button === 'number' ? { button: e.button } : {}),
    };
    const action = clickAction(state, click, options);
    if (action === 'pass') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (action === 'pick' && t !== null) {
      apply({ type: 'pick' });
      options.onPick(t, { x: e.clientX ?? 0, y: e.clientY ?? 0 });
    }
  };

  const listeners: Array<[string, (e: NoteGestureDomEvent) => void]> = [
    ['keydown', key],
    ['keyup', key],
    ['blur', blur],
    ['visibilitychange', visibility],
    ['mousemove', move],
    ...NOTE_SWALLOWED_EVENTS.map((t) => [t, swallow] as [string, (e: NoteGestureDomEvent) => void]),
  ];
  for (const [t, fn] of listeners) host.addEventListener(t, fn, true);

  return {
    dispose: () => {
      for (const [t, fn] of listeners) host.removeEventListener(t, fn, true);
    },
    setSticky: (on) => apply({ type: 'sticky', on }),
    isArmed: () => armed,
    state: () => state,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The target (pure; an element is anything with getAttribute + textContent)
// ---------------------------------------------------------------------------------------------------------------------

export type NoteTargetKey = { entityType: string; entityId: string };

/** A stored note's `target` (`NoteTarget`) carries these fields as they are parsed here, plus its `app`. */
export type NoteTargetRef = NoteTargetKey &
  Pick<NoteTarget, 'field' | 'region'> & {
    /** What the person pointed at, for the box's heading. */
    label: string;
    /** The words on the thing itself (whitespace collapsed, ≤ 500), so the note keeps what it was about. */
    words: string;
  };

export type NoteTargetElement = {
  getAttribute(name: string): string | null;
  textContent: string | null;
};

/** Where FliStudio and FliCut parse a target differently. Defaults are FliStudio's. */
export interface NoteTargetOptions {
  /** Trim the attribute values (FliCut). FliStudio reads them as written. */
  trim?: boolean;
  /**
   * A target with no id (`"player"`, `"edit"`, or `"word:"`) gets this id. FliCut: the open edit's file name (or
   * `flicut` for `app`, see `noteEditId`). Left out (FliStudio): a target with no id is not a target.
   */
  idless?: (entityType: string) => string;
  /**
   * How the label is made.
   * `as-written` (FliStudio): `data-note-label`, else `aria-label` (see `ariaLabel`), else the first 80 characters of
   * the words; the attribute is used as written; an empty label becomes "<entityType> <entityId>".
   * `tidy` (FliCut): `data-note-label` else the words, whitespace collapsed; over 80 characters it is cut to 79 + "…";
   * an empty label stays empty.
   */
  label?: 'as-written' | 'tidy';
  /** Read `aria-label` before the words. Default: true with `as-written`, false with `tidy`. */
  ariaLabel?: boolean;
}

export const NOTE_LABEL_MAX = 80;
export const NOTE_WORDS_MAX = 500;

const collapse = (t: string | null | undefined): string => (t ?? '').replace(/\s+/g, ' ').trim();

/** Parse `entityType:entityId` (only the first colon splits). `null` when it is not a target. */
export function parseNoteTarget(
  raw: string | null | undefined,
  options: NoteTargetOptions = {},
): NoteTargetKey | null {
  const text = options.trim ? raw?.trim() : raw;
  if (!text) return null;
  const at = text.indexOf(':');
  const typePart = at < 0 ? text : text.slice(0, at);
  const idPart = at < 0 ? '' : text.slice(at + 1);
  const entityType = options.trim ? typePart.trim() : typePart;
  const id = options.trim ? idPart.trim() : idPart;
  if (!entityType) return null;
  if (id) return { entityType, entityId: id };
  return options.idless ? { entityType, entityId: options.idless(entityType) } : null;
}

/** The full target of an element that carries `data-note-target`, or `null`. */
export function noteTargetOf(
  el: NoteTargetElement,
  options: NoteTargetOptions = {},
): NoteTargetRef | null {
  const key = parseNoteTarget(el.getAttribute(NOTE_TARGET_ATTR), options);
  if (!key) return null;
  const attr = (name: string): string | undefined => {
    const v = el.getAttribute(name);
    return (options.trim ? v?.trim() : v) || undefined;
  };
  const field = attr(NOTE_FIELD_ATTR);
  const region = attr(NOTE_REGION_ATTR);
  const words = collapse(el.textContent).slice(0, NOTE_WORDS_MAX);
  const style = options.label ?? 'as-written';
  const aria = options.ariaLabel ?? style === 'as-written';
  const given = el.getAttribute(NOTE_LABEL_ATTR) ?? (aria ? el.getAttribute('aria-label') : null);
  let label: string;
  if (style === 'tidy') {
    const l = collapse(given ?? words);
    label = l.length > NOTE_LABEL_MAX ? `${l.slice(0, NOTE_LABEL_MAX - 1)}…` : l;
  } else {
    label = (given ?? words.slice(0, NOTE_LABEL_MAX)) || `${key.entityType} ${key.entityId}`;
  }
  return { ...key, ...(field ? { field } : {}), ...(region ? { region } : {}), label, words };
}

/** FliCut's id for a target with no id: the open edit's file name (`/x/a01/fli.cut.d13.json` → `fli.cut.d13.json`, a
 *  legacy folder → its name), or `fallback` with nothing open. */
export function noteEditId(dir: string | null | undefined, fallback: string): string {
  if (!dir) return fallback;
  return (
    dir
      .replace(/[\\/]+$/, '')
      .split(/[\\/]/)
      .pop() || fallback
  );
}

/**
 * How a target reads in a sentence ("Note kept on …"): its kind's name, then the label.
 * `word “girlfriend”` for a quoted kind, `cut · 0.42 s removed` otherwise, the bare name with no label.
 */
export function describeNoteTarget(
  t: Pick<NoteTargetRef, 'entityType' | 'label'>,
  options: { names?: Readonly<Record<string, string>>; quoted?: readonly string[] } = {},
): string {
  const name = options.names?.[t.entityType] ?? t.entityType;
  if (!t.label) return name;
  return options.quoted?.includes(t.entityType) ? `${name} “${t.label}”` : `${name} · ${t.label}`;
}

/** The box heading's tail: ` · field · region`, leaving out any the label already says ("Story Pilot · Script"). */
export function noteTargetDetail(t: Pick<NoteTargetRef, 'label' | 'field' | 'region'>): string {
  const label = t.label.toLowerCase();
  return [t.field, t.region]
    .filter((x): x is string => !!x && !label.includes(x.toLowerCase()))
    .map((x) => ` · ${x}`)
    .join('');
}

// ---------------------------------------------------------------------------------------------------------------------
// The DOM side (needs a real Element)
// ---------------------------------------------------------------------------------------------------------------------

/** FliStudio marks its own note UI `data-note-ui`; FliCut `data-note-capture-ui`. */
export interface NoteTargetElementOptions extends NoteTargetOptions {
  /** A selector for the app's own note UI: nothing inside it is a target. */
  own?: string;
  /** Only an element whose `data-note-target` parses counts (FliStudio, default). FliCut: false (any element with the
   *  attribute; the parse comes at the pick). */
  mustParse?: boolean;
}

/** The nearest note target at or above `node`, or `null` (never inside the app's own note UI). */
export function noteTargetElement(
  node: EventTarget | null,
  options: NoteTargetElementOptions = {},
): HTMLElement | null {
  if (typeof Element === 'undefined' || !(node instanceof Element)) return null;
  if (options.own && node.closest(options.own)) return null;
  const found = node.closest(`[${NOTE_TARGET_ATTR}]`);
  if (!(found instanceof HTMLElement)) return null;
  if (options.mustParse === false) return found;
  return parseNoteTarget(found.getAttribute(NOTE_TARGET_ATTR), options) ? found : null;
}

/** Where a target lives when the route does not say: `data-note-project` / `data-note-video` on it or an ancestor. */
export function noteWhereOf(el: Element): { project: string | null; video: string | null } {
  return {
    project: el.closest(`[${NOTE_PROJECT_ATTR}]`)?.getAttribute(NOTE_PROJECT_ATTR) ?? null,
    video: el.closest(`[${NOTE_VIDEO_ATTR}]`)?.getAttribute(NOTE_VIDEO_ATTR) ?? null,
  };
}
