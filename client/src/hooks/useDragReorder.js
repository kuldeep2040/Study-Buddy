// Hold the ≡ handle and drag a row up or down to reorder a list. Built on plain "pointer events"
// (they cover mouse, finger and pen alike), so no library is needed (owner, 2026-12-20).
// - While dragging, the row follows the finger and the other rows slide out of its way.
// - Near the top / bottom edge of the scrolling box (e.g. the popup) the box scrolls by itself.
// - The keyboard works too: focus the handle and press ↑ / ↓.
// onDrop(from, to) is called once, when the finger is lifted on a new place.
import { useCallback, useEffect, useRef, useState } from 'react';

const EDGE_PX = 56; // how close to the edge auto-scroll starts
const SCROLL_STEP = 8; // px per frame

// The nearest parent that scrolls (the popup); the page itself when there is none.
function scrollParentOf(element) {
  for (let node = element?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement;
}

export function useDragReorder(onDrop) {
  const listRef = useRef(null);
  const live = useRef(null); // the drag in progress (changes every frame, so not React state)
  const [drag, setDrag] = useState(null); // { from, to, dy, height }: what the rows need to draw

  const update = useCallback(() => {
    const d = live.current;
    if (!d) return;
    // How far the row has moved = finger movement + how much the box scrolled meanwhile.
    const dy = d.y - d.startY + (d.scroller.scrollTop - d.startScroll);
    const start = d.rects[d.from];
    const centre = start.top + start.height / 2 + dy;
    // New place = how many OTHER rows have their middle above the dragged row's middle.
    d.to = d.rects.filter((r, i) => i !== d.from && r.top + r.height / 2 < centre).length;
    setDrag({ from: d.from, to: d.to, dy, height: start.height });
  }, []);

  const stop = useCallback(() => {
    const d = live.current;
    if (!d) return;
    cancelAnimationFrame(d.frame);
    live.current = null;
    setDrag(null);
    if (d.to !== d.from) onDrop(d.from, d.to);
  }, [onDrop]);

  useEffect(() => () => live.current && cancelAnimationFrame(live.current.frame), []);

  function autoScroll() {
    const d = live.current;
    if (!d) return;
    const box = d.scroller === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : d.scroller.getBoundingClientRect();
    const before = d.scroller.scrollTop;
    if (d.y < box.top + EDGE_PX) d.scroller.scrollTop -= SCROLL_STEP;
    else if (d.y > box.bottom - EDGE_PX) d.scroller.scrollTop += SCROLL_STEP;
    if (d.scroller.scrollTop !== before) update();
    d.frame = requestAnimationFrame(autoScroll);
  }

  function start(index, event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault(); // no text selection while dragging
    event.currentTarget.setPointerCapture(event.pointerId); // keep getting moves even off the handle
    const rects = [...listRef.current.children].map((row) => row.getBoundingClientRect());
    const scroller = scrollParentOf(listRef.current);
    live.current = { from: index, to: index, startY: event.clientY, y: event.clientY, rects, scroller, startScroll: scroller.scrollTop };
    setDrag({ from: index, to: index, dy: 0, height: rects[index].height });
    live.current.frame = requestAnimationFrame(autoScroll);
  }

  function onKeyDown(index, event) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    const to = index + (step ?? 0);
    if (!step || to < 0 || to >= listRef.current.children.length) return;
    event.preventDefault();
    onDrop(index, to);
    // The row moved in the page; put the keyboard focus back on its handle.
    requestAnimationFrame(() => listRef.current?.children[to]?.querySelector('[data-drag-handle]')?.focus());
  }

  const handleProps = (index) => ({
    'data-drag-handle': '',
    onPointerDown: (event) => start(index, event),
    onPointerMove: (event) => {
      if (!live.current) return;
      live.current.y = event.clientY;
      update();
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onKeyDown: (event) => onKeyDown(index, event),
  });

  // Where each row is drawn while dragging: the dragged one follows the finger, the rows it
  // passes slide one row-height the other way. Nothing changes in the real list until the drop.
  function rowStyle(index) {
    if (!drag) return undefined;
    const { from, to, dy, height } = drag;
    if (index === from) return { transform: `translateY(${dy}px)`, position: 'relative', zIndex: 10 };
    let shift = 0;
    if (from < to && index > from && index <= to) shift = -height;
    if (from > to && index >= to && index < from) shift = height;
    return { transform: `translateY(${shift}px)`, transition: 'transform 150ms ease' };
  }

  return { listRef, handleProps, rowStyle, draggingIndex: drag?.from ?? -1 };
}
