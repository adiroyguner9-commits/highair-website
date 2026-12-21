/* Sentry triage, 9 Nov 2026: what the website reports and what it leaves out.
   A stale chunk the reload heals is the deploy working, and in-app browsers and
   third-party tags throw errors that are not ours. A chunk the reload cannot
   heal, and every error in our own code, still reports. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { isChunkError, shouldReport } from '../src/components/ErrorBoundary.jsx';
import { widgetNetworkFailure } from '../src/utils/sentryScrub.js';

const stale = new TypeError('Failed to fetch dynamically imported module: https://www.highair-expeditions.com/assets/base-BZX3k7YU.js');

describe('stale chunks after a deploy', () => {
  it('are recognised in every browser wording', () => {
    expect(isChunkError(stale)).toBe(true);
    expect(isChunkError(new TypeError('Importing a module script failed.'))).toBe(true);
    /* Firefox's wording, which the site did not know: a stale chunk there got
       the error screen instead of the healing reload (HIGHAIR-WEBSITE-17). */
    expect(isChunkError(new TypeError('error loading dynamically imported module: https://en.highair-expeditions.com/assets/AboutUs-ouAtkb2b.js'))).toBe(true);
    expect(isChunkError(new Error('Unable to preload CSS for /assets/x.css'))).toBe(true);
    expect(isChunkError(new TypeError("Cannot read properties of undefined (reading 'map')"))).toBe(false);
  });
  it('are not reported while the reload heals them, and are when it cannot', () => {
    expect(shouldReport(stale, true)).toBe(false);
    expect(shouldReport(stale, false)).toBe(true);
  });
  it('a bug of ours always reports', () => {
    expect(shouldReport(new TypeError("Cannot read properties of undefined (reading 'map')"), true)).toBe(true);
  });
});

describe('the Sentry filters in main.jsx', () => {
  const src = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  it('leave out the in-app browser and injected-script noise by its exact words', () => {
    for (const s of ['_META.IABInnerFrame', '[object HTMLScriptElement]', '[object XMLHttpRequest]', "Unexpected token 'else'", 'Java object is gone']) {
      expect(src).toContain(s);
    }
  });
  it('drop errors thrown inside third-party tags, and never a generic network failure', () => {
    expect(src).toMatch(/denyUrls: \[.*userway\\\.org.*doubleclick\\\.net/);
    expect(src).not.toMatch(/ignoreErrors:[^\]]*'Failed to fetch'/s);
  });
  /* 16 Nov 2026: Microsoft's link scanner (HIGHAIR-WEBSITE-1A) and Vercel's
     analytics script reaching a browser still compressed (HIGHAIR-WEBSITE-1B). */
  it("leave out Microsoft's link scanner and Vercel's analytics script, and nothing of ours", () => {
    expect(src).toContain("'Object Not Found Matching Id'");
    const line = src.split('\n').find(l => l.includes('denyUrls: ['));
    const deny = eval(line.trim().replace(/^denyUrls:\s*/, '').replace(/,\s*$/, ''));
    const denied = u => deny.some(re => re.test(u));
    expect(denied('https://en.highair-expeditions.com/_vercel/insights/script.js')).toBe(true);
    expect(denied('https://www.highair-expeditions.com/_vercel/speed-insights/script.js')).toBe(true);
    expect(denied('https://www.highair-expeditions.com/assets/index-ZLuPSN8F.js')).toBe(false);
    expect(denied('https://www.highair-expeditions.com/expedition/olympus')).toBe(false);
  });
});

/* 21 Dec 2026, the owner: "I keep getting Sentry mails". The accessibility widget's
   failed request, with our fetch wrapper on top of its stack (HIGHAIR-WEBSITE-1F). */
describe("the accessibility widget's own failed requests", () => {
  const ours = { abs_path: 'https://www.highair-expeditions.com/assets/index-BCMcUen3.js' };
  const widget = { abs_path: 'https://cdn.userway.org/widgetapp/2026-12-16-18-32-32/widget_app_base_1797445952413.js' };
  const ev = (value, frames) => ({ exception: { values: [{ type: 'TypeError', value, stacktrace: { frames } }] } });
  it('are left out, in Chrome, Safari and Firefox wording', () => {
    expect(widgetNetworkFailure(ev('Failed to fetch (api.userway.org)', [ours, widget, ours]))).toBe(true);
    expect(widgetNetworkFailure(ev('Load failed', [ours, widget, ours]))).toBe(true);
    expect(widgetNetworkFailure(ev('NetworkError when attempting to fetch resource.', [widget, ours]))).toBe(true);
    expect(widgetNetworkFailure(ev('Failed to fetch (api.userway.org)', []))).toBe(true);
  });
  it('our own failed request and a bug of ours still report, even through the widget', () => {
    expect(widgetNetworkFailure(ev('Failed to fetch', [ours]))).toBe(false);
    expect(widgetNetworkFailure(ev('Failed to fetch (en.highair-expeditions.com)', [ours]))).toBe(false);
    expect(widgetNetworkFailure(ev("Cannot read properties of undefined (reading 'map')", [ours, widget, ours]))).toBe(false);
    expect(widgetNetworkFailure({})).toBe(false);
  });
  it('main.jsx drops them before sending, and the injected EmptyRanges script', () => {
    const src = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/if \(widgetNetworkFailure\(event\)\) return null;/);
    expect(src).toContain(`"Can't find variable: EmptyRanges"`);
  });
});
