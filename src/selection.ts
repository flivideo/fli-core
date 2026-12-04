/// <reference lib="dom" />
import type { TellOpen, TellPosition } from './tell.js';

/**
 * Selection, one feature for every Fli app's window (v0.54.0):
 *
 * 1. selecting isn't clicking: a click that ends a drag-selection never reaches the app;
 * 2. copy on select: highlighted words go to the clipboard when the mouse lets go, if the person has it on;
 * 3. the selection is the pointer: the app is told what is highlighted, in Point and tell's `open` + `position`.
 *
 * Start `watchSelection` once per window; no screen is wired by itself. Inputs and edit boxes are left alone.
 * Browser-safe. Where the on/off setting is kept: `selection-setting.ts` (node).
 */

export { SELECTION_SETTING_DEFAULT, SelectionSetting } from './selection-shape.js';

/** How far the mouse must travel between down and up for it to have been a drag, in CSS pixels. */
export const DRAG_SLOP_PX = 3;

const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

export type Selected = {
  text: string;
  /** The highlighted span; its ends say where on the page it is. */
  range: Range;
};

export interface WatchSelectionOptions {
  /** Only highlights that begin inside this element are copied or reported. Left out: the whole window. */
  within?: () => Element | null;
  /** Is copy on select on? Asked each time something has just been highlighted. */
  copyOnSelect?: () => boolean | Promise<boolean>;
  /** Put the words on the clipboard. Left out: nothing is ever copied. */
  copy?: (selected: Selected) => void | Promise<void>;
  /** What is highlighted now, or null once nothing is. Called only when it changes. */
  onSelection?: (selected: Selected | null) => void;
}

interface Spot {
  start: Node;
  startOffset: number;
  end: Node;
  endOffset: number;
}

const spotOf = (r: Range): Spot => ({
  start: r.startContainer,
  startOffset: r.startOffset,
  end: r.endContainer,
  endOffset: r.endOffset,
});

const sameSpot = (a: Spot | null, b: Spot | null): boolean =>
  a === null || b === null
    ? a === b
    : a.start === b.start &&
      a.startOffset === b.startOffset &&
      a.end === b.end &&
      a.endOffset === b.endOffset;

const elementOf = (n: EventTarget | Node | null): Element | null => {
  if (!n || !('nodeType' in n)) return null;
  const node = n as Node;
  return node.nodeType === 1 ? (node as Element) : node.parentElement;
};

const editable = (n: EventTarget | Node | null): boolean => !!elementOf(n)?.closest(EDITABLE);

/**
 * Watch one window. The click guard covers the whole window; `within` narrows only copying and reporting. Returns the
 * way to stop.
 */
export function watchSelection(win: Window, o: WatchSelectionOptions = {}): () => void {
  const doc = win.document;
  /** The button is down: what was highlighted as it went down, and where. */
  let press: { spot: Spot | null; x: number; y: number; shift: boolean; editable: boolean } | null =
    null;
  /** The click about to arrive ended a selection. */
  let swallow = false;
  let said: { spot: Spot; text: string } | null = null;
  let pending: ReturnType<typeof setTimeout> | undefined;

  /** What is highlighted, anywhere outside an edit box. */
  const highlighted = (): Selected | null => {
    const s = win.getSelection();
    if (!s || s.isCollapsed || s.rangeCount === 0) return null;
    if (editable(s.anchorNode) || editable(s.focusNode)) return null;
    const text = s.toString();
    return text.trim() ? { text, range: s.getRangeAt(0) } : null;
  };

  /** The same, only if it begins where this watcher is looking. */
  const mine = (): Selected | null => {
    const now = highlighted();
    if (!now || !o.within) return now;
    return o.within()?.contains(win.getSelection()?.anchorNode ?? null) ? now : null;
  };

  const report = (): void => {
    const now = mine();
    const spot = now ? spotOf(now.range) : null;
    if (now ? said && sameSpot(said.spot, spot) && said.text === now.text : !said) return;
    said = now && spot ? { spot, text: now.text } : null;
    o.onSelection?.(now);
  };

  const copyIfWanted = async (was: Selected): Promise<void> => {
    if (!o.copy) return;
    if (o.copyOnSelect && !(await o.copyOnSelect())) return;
    await o.copy(was);
  };

  const down = (e: MouseEvent): void => {
    swallow = false;
    if (e.button !== 0) return;
    const now = highlighted();
    press = {
      spot: now ? spotOf(now.range) : null,
      x: e.clientX,
      y: e.clientY,
      shift: e.shiftKey,
      editable: editable(e.target),
    };
  };

  const up = (e: MouseEvent): void => {
    const began = press;
    press = null;
    if (!began || e.button !== 0) return;
    const now = highlighted();
    const fresh = now !== null && !sameSpot(began.spot, spotOf(now.range));
    if (!began.editable && fresh) {
      const dragged = Math.hypot(e.clientX - began.x, e.clientY - began.y) >= DRAG_SLOP_PX;
      swallow = dragged || (began.shift && began.spot !== null);
    }
    // After the click and double-click handlers: a double-click that opens an editor has taken the highlight with it.
    clearTimeout(pending);
    pending = setTimeout(() => {
      report();
      const still = mine();
      if (!began.editable && fresh && still) void copyIfWanted(still).catch(() => undefined);
    }, 0);
  };

  const click = (e: MouseEvent): void => {
    if (!swallow) return;
    swallow = false;
    // `detail` 0 is a click made by the keyboard or by code, never the end of a drag.
    if (e.detail === 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  /** Keyboard highlighting and highlights that go away. While the button is down, the mouse-up reports. */
  const change = (): void => {
    if (!press) report();
  };

  /** The button came up somewhere that never told us (another window): forget the press. */
  const lost = (): void => {
    press = null;
  };

  win.addEventListener('mousedown', down, true);
  win.addEventListener('mouseup', up, true);
  win.addEventListener('click', click, true);
  win.addEventListener('blur', lost);
  win.addEventListener('dragend', lost, true);
  doc.addEventListener('selectionchange', change);
  return () => {
    clearTimeout(pending);
    win.removeEventListener('mousedown', down, true);
    win.removeEventListener('mouseup', up, true);
    win.removeEventListener('click', click, true);
    win.removeEventListener('blur', lost);
    win.removeEventListener('dragend', lost, true);
    doc.removeEventListener('selectionchange', change);
    if (said) o.onSelection?.(null);
    said = null;
  };
}

/** How many characters of the highlighted words the pointer's label carries; the rest are read with the app's verbs. */
export const SELECTION_LABEL_CHARS = 120;

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

const shortened = (s: string, max: number): string =>
  s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s;

/**
 * The highlight as Point and tell's pair. `open` is the nearest thing around it marked as a note target
 * (`data-note-target="<kind>:<id>"`, labelled by `data-note-label`), else the page. `position` counts its characters and
 * names it: "paragraph 3, selected “…”", the place being the nearest `data-note-region`.
 */
export function selectionPointer(
  selected: Selected,
  page: { id: string; label?: string },
): { open: TellOpen; position: TellPosition } {
  const around = elementOf(selected.range.commonAncestorContainer);
  const target = around?.closest('[data-note-target]');
  const marked = target?.getAttribute('data-note-target') ?? '';
  const colon = marked.indexOf(':');
  const label = target?.getAttribute('data-note-label')?.trim();
  const open: TellOpen =
    colon > 0 && colon < marked.length - 1
      ? { kind: marked.slice(0, colon), id: marked.slice(colon + 1), ...(label ? { label } : {}) }
      : {
          kind: 'page',
          id: page.id || '/',
          ...(page.label?.trim() ? { label: page.label.trim() } : {}),
        };
  const region = around?.closest('[data-note-region]')?.getAttribute('data-note-region')?.trim();
  const words = shortened(oneLine(selected.text), SELECTION_LABEL_CHARS);
  return {
    open,
    position: {
      unit: 'selection',
      value: selected.text.length,
      label: `${region ? `${shortened(region, 40)}, ` : ''}selected “${words}”`,
    },
  };
}
