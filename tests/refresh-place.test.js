/* Owner, 28 Dec 2026: a refresh stays on the same page of the site, at the same height. */
import { describe, it, expect, afterEach, vi } from 'vitest';
import fs from 'fs';
import { heightBefore } from '../src/utils/refreshPlace.js';

let store;
const world = (type, was) => {
  store = new Map(was ? [['ha-scroll-on-refresh', JSON.stringify(was)]] : []);
  vi.stubGlobal('sessionStorage', { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) });
  vi.stubGlobal('performance', { getEntriesByType: () => [{ type }] });
};
afterEach(() => vi.unstubAllGlobals());

describe('a refresh stays where it was', () => {
  it('the same page: back to the same height, once', () => {
    world('reload', { path: '/expedition/kilimanjaro', top: 1800 });
    expect(heightBefore('/expedition/kilimanjaro')).toBe(1800);
    expect(heightBefore('/expedition/kilimanjaro')).toBe(0);
  });
  it('a link, the back button, another page: from the top', () => {
    for (const type of ['navigate', 'back_forward']) { world(type, { path: '/treks', top: 900 }); expect(heightBefore('/treks')).toBe(0); expect(store.size).toBe(0); }
    world('reload', { path: '/treks', top: 900 }); expect(heightBefore('/climbs')).toBe(0);
    world('reload', null); expect(heightBefore('/')).toBe(0);
  });
  it('a broken note never stops the page', () => {
    world('reload', null); store.set('ha-scroll-on-refresh', '{'); expect(heightBefore('/')).toBe(0);
  });
  it('the site starts it, after the browser\'s own memory is switched off', () => {
    const main = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
    expect(main.indexOf("history.scrollRestoration = 'manual'")).toBeGreaterThan(0);
    expect(main.indexOf('stayPutOnRefresh();')).toBeGreaterThan(main.indexOf("history.scrollRestoration = 'manual'"));
  });
});
