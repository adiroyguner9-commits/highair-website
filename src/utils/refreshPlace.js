/**
 * A refresh stays where it was on the page (owner, 28 Dec 2026: "אפילו באתר, שאני עושה רענון אני רוצה שזה יישאר לי באותו
 * הדף שאני נמצא"). The address already keeps the page; this keeps how far down it was. The browser's own memory of it is
 * off (main.jsx), and every page scrolls to its top when it opens, so the place is looked for while the page fills, held
 * until it stops moving, and left alone at the first touch or the first move to another page.
 */
const KEY = 'ha-scroll-on-refresh';
const GIVE_UP_MS = 6000, STILL_MS = 700, STEP_MS = 100;
const HANDS = ['pointerdown', 'wheel', 'touchstart', 'keydown', 'ha:navstart'];

/** The height to go back to, or 0. Read once: it is good for the refresh that follows and for nothing else. */
export function heightBefore(pathname = location.pathname) {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const was = JSON.parse(raw || 'null');
    const refresh = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    return refresh && was?.path === pathname && was.top > 0 ? was.top : 0;
  } catch { return 0; }
}

export function stayPutOnRefresh() {
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, top: Math.round(window.scrollY) })); } catch { /* private window */ }
  });
  const top = heightBefore();
  if (!top) return;
  const until = Date.now() + GIVE_UP_MS;
  let since = 0;
  const stop = () => { clearInterval(timer); HANDS.forEach(h => window.removeEventListener(h, stop)); };
  const timer = setInterval(() => {
    const now = Date.now(), page = document.documentElement;
    if (now > until) { stop(); return; }
    if (page.scrollHeight - window.innerHeight < top) { since = 0; return; }   // still filling
    if (Math.abs(window.scrollY - top) > 2) { window.scrollTo({ top, left: 0, behavior: 'instant' }); since = now; return; }
    if (!since) since = now; else if (now - since > STILL_MS) stop();
  }, STEP_MS);
  HANDS.forEach(h => window.addEventListener(h, stop, { passive: true }));
}

/** The page leaves its picture for a refresh (public/same-picture.js). Brought after the page has loaded, so no visitor waits for it. */
export function keepPictureForRefresh() {
  const bring = () => {
    if (window.__haPicture) return;
    const s = document.createElement('script');
    s.src = '/same-picture.js'; s.async = true; s.setAttribute('data-keep', 'tab');
    document.head.appendChild(s);
  };
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(bring, { timeout: 2000 }) : setTimeout(bring, 300));
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
}
