import { useRef } from 'react';

/* A swipe in a full-screen photo viewer moves to the next or previous photo, the way
   a photo app does. In Hebrew the next photo comes in from the left, so a swipe to the
   right moves on (the same rule as PhotoGallery). Every viewer on the site uses this,
   so they all swipe alike (owner, 12 Dec 2026). Spread the result on the viewer. */
export default function useSwipe({ rtl, onNext, onPrev }) {
  const start = useRef(null);
  return {
    onTouchStart: e => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY }; },
    onTouchEnd: e => {
      const s0 = start.current; start.current = null;
      if (!s0) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      const forward = rtl ? dx > 0 : dx < 0;
      if (forward) onNext(); else onPrev();
    },
  };
}
