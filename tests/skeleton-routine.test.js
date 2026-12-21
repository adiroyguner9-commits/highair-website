/* Loading = the page's own shape in shimmer (owner, 21 Dec 2026: "בכל מקום באתר או באפליקציה
   ... שאם יש מקום שצריך להיטען או לחכות שיעלה אז שיהיה סקלטון מסודר"). Never a "טוען..." line,
   a spinner in a content area, or a blank fallback. The shapes live in
   src/components/web_v2/Skeleton.jsx; this test keeps the old ways from coming back. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const ROOT = resolve(__dirname, '..');
const read = p => readFileSync(resolve(ROOT, p), 'utf8');
function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.jsx$/.test(f)) out.push(p);
  }
  return out;
}
const FILES = walk(resolve(ROOT, 'src')).map(p => [p.slice(ROOT.length + 1), readFileSync(p, 'utf8')]);

describe('every wait on the site has its skeleton', () => {
  it('no Suspense waits on nothing', () => {
    const bad = FILES.filter(([, s]) => s.includes('fallback={null}')).map(([f]) => f);
    expect(bad).toEqual([]);
  });

  it('no "loading..." text in place of content', () => {
    const LOADING = /['"`](טוען[^'"`]*(\.\.\.|…)|Loading [a-z ]*(\.\.\.|…))['"`]/;
    const bad = FILES.filter(([f, s]) => !f.endsWith('Skeleton.jsx') && LOADING.test(s)).map(([f]) => f);
    expect(bad).toEqual([]);
  });

  it('no spinner in a content area', () => {
    const bad = FILES.filter(([f, s]) => !f.endsWith('Skeleton.jsx') && /rotate\(360deg\)|-spin\b/.test(s)).map(([f]) => f);
    expect(bad).toEqual([]);
  });

  it('the December places use their shapes', () => {
    expect(read('src/components/web_v2/ExpeditionDetail.jsx')).toContain('<SkDepartures isMobile={isMobile} />');
    expect(read('src/components/web_v2/IsraelDetail.jsx')).toContain('<SkDepartures isMobile={isMobile} />');
    expect(read('src/components/web_v2/IsraelDetail.jsx')).toContain('useState(hasAirtable)');
    expect(read('src/components/web_v2/BookingWidget.jsx')).toContain('<SkTimes />');
    expect(read('src/components/web_v2/WaitlistHost.jsx')).toContain('fallback={<SkDialog />}');
    expect(read('src/components/web_v2/NepalPage.jsx')).toContain('fallback={<SkReviews');
    expect(read('src/components/web_v2/HomeV2.jsx')).toContain('fallback={<SkCardsSection');
    expect(read('src/main.jsx')).toContain('<NavProgress />');
    expect(read('src/main.jsx')).not.toContain("return <div style={{ minHeight: '100vh' }} />");
    expect(read('src/components/ErrorBoundary.jsx')).toContain('if (this.state.recovering) return <SkPage />;');
  });

  it('a page with no pre-hero paints its shape before the code runs', () => {
    const shells = read('scripts/generate-html-shells.mjs');
    expect(shells).toContain("(meta.preHero || SKELETON_SHELL)");
    expect((shells.match(/<div id="root">\$\{SKELETON_SHELL\}<\/div>/g) || []).length).toBe(2);
    /* plain blocks only: no image may become the largest paint */
    const shell = shells.slice(shells.indexOf('const SKELETON_SHELL'), shells.indexOf("'<div class=\"g\">"));
    expect(shell).not.toMatch(/url\(|<img/);
  });
});
