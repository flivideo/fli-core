import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SELECTION_LABEL_CHARS,
  selectionPointer,
  watchSelection,
  type Selected,
  type WatchSelectionOptions,
} from '../src/selection.js';
import { TellOpen, TellPosition } from '../src/tell.js';

const PAGE = `<!doctype html><body>
  <div id="thread">
    <section id="sec" data-note-target="story-script:d01/project" data-note-label="Story">
      <p id="para" data-note-region="paragraph 3"><span id="word">And what I want is pretty simple</span></p>
    </section>
    <textarea id="box">typed words</textarea>
    <div id="edit" contenteditable="true">editable words</div>
  </div>
  <p id="outside">outside the thread</p>
</body>`;

let stop: (() => void) | undefined;
afterEach(() => stop?.());

function page(options: WatchSelectionOptions = {}) {
  const dom = new JSDOM(PAGE);
  const win = dom.window as unknown as Window & typeof globalThis;
  const doc = win.document;
  const el = (id: string) => doc.getElementById(id) as HTMLElement;
  const copied: string[] = [];
  const said: (string | null)[] = [];
  const clicks = vi.fn();
  el('sec').addEventListener('click', clicks);
  el('outside').addEventListener('click', clicks);
  el('box').addEventListener('click', clicks);
  stop = watchSelection(win, {
    copy: (s) => void copied.push(s.text),
    onSelection: (s) => void said.push(s?.text ?? null),
    ...options,
  });
  const mouse = (target: Element, type: string, init: MouseEventInit = {}) =>
    target.dispatchEvent(
      new win.MouseEvent(type, { bubbles: true, cancelable: true, detail: 1, ...init }),
    );
  const select = (id: string, from: number, to: number) => {
    const text = el(id).firstChild as Node;
    const range = doc.createRange();
    range.setStart(text, from);
    range.setEnd(text, to);
    (win.getSelection() as Selection).removeAllRanges();
    (win.getSelection() as Selection).addRange(range);
  };
  const unselect = () => (win.getSelection() as Selection).removeAllRanges();
  /** Down at 0, the browser highlights while the mouse travels, up at `x`, then the click it fires. */
  const drag = async (id: string, from: number, to: number, x = 80, shift = false) => {
    const target = el(id);
    mouse(target, 'mousedown', { clientX: 0, shiftKey: shift });
    select(id, from, to);
    mouse(target, 'mouseup', { clientX: x, shiftKey: shift });
    const let_through = mouse(target, 'click', { clientX: x, shiftKey: shift });
    await new Promise((r) => setTimeout(r, 5));
    return let_through;
  };
  const plainClick = async (id: string) => {
    mouse(el(id), 'mousedown', { clientX: 10 });
    unselect();
    mouse(el(id), 'mouseup', { clientX: 10 });
    mouse(el(id), 'click', { clientX: 10 });
    await new Promise((r) => setTimeout(r, 5));
  };
  return { win, doc, el, copied, said, clicks, mouse, select, unselect, drag, plainClick };
}

describe('selecting is not clicking', () => {
  it('a click that ends a drag-selection reaches nobody, and is not a default action', async () => {
    const p = page();
    expect(await p.drag('word', 4, 15)).toBe(false);
    expect(p.clicks).not.toHaveBeenCalled();
  });

  it('a plain click passes, before and after a drag', async () => {
    const p = page();
    await p.plainClick('word');
    await p.drag('word', 4, 15);
    await p.plainClick('word');
    expect(p.clicks).toHaveBeenCalledTimes(2);
  });

  it('a jitter that highlights nothing new, and a double-click’s word, pass', async () => {
    const p = page();
    await p.drag('word', 4, 8, 1); // highlighted without travelling: a double-click's word
    expect(p.clicks).toHaveBeenCalledTimes(1);
    p.unselect();
    p.mouse(p.el('word'), 'mousedown', { clientX: 0 });
    p.mouse(p.el('word'), 'mouseup', { clientX: 20 });
    p.mouse(p.el('word'), 'click', { clientX: 20 });
    expect(p.clicks).toHaveBeenCalledTimes(2);
  });

  it('Shift-click that stretches a highlight is selecting; with nothing highlighted it is a click', async () => {
    const p = page();
    p.select('word', 0, 3);
    await p.drag('word', 0, 12, 0, true);
    expect(p.clicks).not.toHaveBeenCalled();
    p.unselect();
    await p.drag('word', 0, 12, 0, true);
    expect(p.clicks).toHaveBeenCalledTimes(1);
  });

  it('a keyboard click is never swallowed', async () => {
    const p = page();
    p.mouse(p.el('word'), 'mousedown', { clientX: 0 });
    p.select('word', 0, 8);
    p.mouse(p.el('word'), 'mouseup', { clientX: 60 });
    p.mouse(p.el('word'), 'click', { detail: 0 });
    expect(p.clicks).toHaveBeenCalledTimes(1);
  });
});

describe('copy on select', () => {
  it('copies what a drag highlighted', async () => {
    const p = page();
    await p.drag('word', 4, 15);
    expect(p.copied).toEqual(['what I want']);
  });

  it('off: nothing is copied, the click is still swallowed and the highlight still reported', async () => {
    const p = page({ copyOnSelect: async () => false });
    await p.drag('word', 4, 15);
    expect(p.copied).toEqual([]);
    expect(p.clicks).not.toHaveBeenCalled();
    expect(p.said).toEqual(['what I want']);
  });

  it('does not copy again for a click beside the highlight', async () => {
    const p = page();
    await p.drag('word', 4, 15);
    p.mouse(p.el('outside'), 'mousedown');
    p.mouse(p.el('outside'), 'mouseup');
    await new Promise((r) => setTimeout(r, 5));
    expect(p.copied).toHaveLength(1);
  });

  it('copies nothing when the highlight is gone before the dust settles (a double-click opened an editor)', async () => {
    const p = page();
    p.mouse(p.el('word'), 'mousedown');
    p.select('word', 0, 3);
    p.mouse(p.el('word'), 'mouseup');
    p.unselect();
    await new Promise((r) => setTimeout(r, 5));
    expect(p.copied).toEqual([]);
  });

  it('leaves inputs and edit boxes alone', async () => {
    const p = page();
    await p.drag('edit', 0, 8);
    p.mouse(p.el('box'), 'mousedown');
    p.select('word', 0, 3);
    p.mouse(p.el('box'), 'mouseup', { clientX: 50 });
    p.mouse(p.el('box'), 'click', { clientX: 50 });
    await new Promise((r) => setTimeout(r, 5));
    expect(p.copied).toEqual([]);
    expect(p.clicks).toHaveBeenCalledTimes(1);
  });

  it('keeps to the region it was given, while the guard covers the window', async () => {
    const p = page({ within: () => null });
    p.el('outside');
    await p.drag('outside', 0, 7);
    expect(p.copied).toEqual([]);
    expect(p.said).toEqual([]);
    expect(p.clicks).not.toHaveBeenCalled();
  });
});

describe('the highlight is reported', () => {
  it('once when made, and once when gone; keyboard highlights too', async () => {
    const p = page();
    await p.drag('word', 4, 15);
    p.unselect();
    p.doc.dispatchEvent(new p.win.Event('selectionchange'));
    p.select('word', 0, 3);
    p.doc.dispatchEvent(new p.win.Event('selectionchange'));
    expect(p.said).toEqual(['what I want', null, 'And']);
    stop?.();
    stop = undefined;
    expect(p.said.at(-1)).toBeNull();
  });

  it('is not reported mid-drag, and a lost mouse-up does not stick', () => {
    const p = page();
    p.mouse(p.el('word'), 'mousedown');
    p.select('word', 0, 3);
    p.doc.dispatchEvent(new p.win.Event('selectionchange'));
    expect(p.said).toEqual([]);
    p.win.dispatchEvent(new p.win.Event('blur'));
    p.doc.dispatchEvent(new p.win.Event('selectionchange'));
    expect(p.said).toEqual(['And']);
  });
});

describe('the pointer', () => {
  const made = (id: string, from: number, to: number): Selected => {
    const p = page();
    p.select(id, from, to);
    const s = p.win.getSelection() as Selection;
    return { text: s.toString(), range: s.getRangeAt(0) };
  };

  it('is Point and tell’s pair: the marked thing around it, and the words', () => {
    const pointer = selectionPointer(made('word', 4, 15), { id: '/b/x' });
    expect(pointer).toEqual({
      open: { kind: 'story-script', id: 'd01/project', label: 'Story' },
      position: { unit: 'selection', value: 11, label: 'paragraph 3, selected “what I want”' },
    });
    expect(TellOpen.safeParse(pointer.open).success).toBe(true);
    expect(TellPosition.safeParse(pointer.position).success).toBe(true);
  });

  it('with nothing marked, the open thing is the page', () => {
    expect(selectionPointer(made('outside', 0, 7), { id: '/b/x', label: 'X' }).open).toEqual({
      kind: 'page',
      id: '/b/x',
      label: 'X',
    });
  });

  it('a long highlight is cut short in the label', () => {
    const selected = made('word', 0, 3);
    const long = { ...selected, text: 'word '.repeat(100) };
    const { position } = selectionPointer(long, { id: '/' });
    expect(position.value).toBe(500);
    expect((position.label as string).length).toBeLessThan(SELECTION_LABEL_CHARS + 40);
    expect(position.label).toMatch(/…”$/);
  });
});
