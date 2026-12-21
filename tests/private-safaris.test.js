/* The private Tanzania safaris, sold on their own (owner, 19 Dec 2026): a page for each programme,
   in the template of every other trip, and /safari lists them like /treks and /climbs. */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { EXPS } from '../src/data/mockData.js';
import { destKey, destInfo, tripIcon, callAbout } from '../api/_lib/dest.js';
import { waTripMessage } from '../src/utils/waIntent.js';
import { FAQ_BY_SLUG } from '../src/data/faqData.js';
import { GOOGLE_REVIEWS_BY_SLUG } from '../src/data/googleReviews.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const SAFARIS = EXPS.filter(e => e.prices);
const live = SAFARIS.filter(e => e.live !== false);
/* The two programmes on sale, 5 days and the 7 days in Ndutu. Both are HIDDEN from the site
   for now (owner, 21 Dec 2026: "תסתיר בבקשה את הספארי באתר עד שנסיים אותו כמו שצריך ואגיד
   לך שאפשר לעלות חזרה"). Their pages are still checked here, so they are ready on the day he says
   they go back up: then set live: true on both, run sync-nav + split-trips, and put
   ['safari-5-days', 'safari-7-days-calving'] back as the live list below. */
const READY = ['safari-5-days', 'safari-7-days-calving'].map(slug => SAFARIS.find(e => e.slug === slug));

/* expeditionGroups.js reads the site's language once, when it loads */
async function groupsFor(language) {
  vi.resetModules();
  vi.doMock('../src/i18n.js', () => ({ default: { language } }));
  const g = await import('../src/data/expeditionGroups.js');
  vi.doUnmock('../src/i18n.js');
  return g;
}

describe('the private safaris', () => {
  it('each programme is its own trip, short to long, in the safari lists only', async () => {
    expect(live.map(e => e.slug)).toEqual([]);   // hidden for now, see READY
    const g = await groupsFor('he');
    expect(g.HOME_SAFARIS.map(e => e.slug)).toEqual(live.map(e => e.slug));
    expect(g.MENU_SAFARIS.flatMap(x => x.exps.map(e => e.slug))).toEqual(live.map(e => e.slug));
    for (const e of [...g.HOME_CLIMBS, ...g.HOME_TREKS, ...g.HOME_COURSES]) expect(e.type).not.toBe('Safari');
  });
  it('the page is complete: days, lists, months, questions, reviews, and nothing left to fill in', () => {
    for (const e of READY) {
      expect(e.itinerary, e.slug).toHaveLength(parseInt(e.days, 10));
      for (const k of ['included', 'notIncluded', 'months', 'highlights', 'seasons']) expect(e[k].length, `${e.slug} ${k}`).toBeGreaterThan(0);
      expect(FAQ_BY_SLUG[e.slug].he.length, e.slug).toBeGreaterThan(4);
      expect(GOOGLE_REVIEWS_BY_SLUG[e.slug], e.slug).toBeTruthy();
      expect(JSON.stringify(e), e.slug).not.toMatch(/למילוי|TO FILL|undefined/);
    }
  });
  it('the price goes down as the jeep fills, and "from" is the lowest of them', () => {
    for (const e of READY) {
      /* the 7 days went up before the supplier's price (owner, 20 Dec 2026): then no price is written anywhere */
      if (!e.prices.length) { expect([e.price, e.priceStr], e.slug).toEqual([0, '']); expect(JSON.stringify([e.desc, e.seoDescription]), e.slug).not.toContain('$'); continue; }
      expect(e.prices.map(p => p[0]), e.slug).toEqual([2, 3, 4, 5, 6]);
      const usd = e.prices.map(p => p[1]);
      expect([...usd].sort((a, b) => b - a), e.slug).toEqual(usd);
      expect(e.price, e.slug).toBe(Math.min(...usd));
      expect(e.priceStr, e.slug).toBe(`$${e.price}`);
    }
  });
  it('a lead keeps the programme it asked about', () => {
    for (const e of SAFARIS) expect(destInfo(e.nameHe).slug, e.slug).toBe(e.slug);
    expect(destKey('ספארי בטנזניה')).toBe('Safari');
  });
  it('Hebrew site only, until there is an English text', async () => {
    for (const lang of ['en', 'de', 'es']) {
      const g = await groupsFor(lang);
      for (const e of SAFARIS) expect(g.HIDDEN_ON_EN.has(e.slug), e.slug).toBe(true);
      expect(g.HOME_SAFARIS, lang).toEqual([]);
      expect(g.MENU_SAFARIS, lang).toEqual([]);
    }
  });
  it('/safari is a list page like /treks, with the same hero in the page and in its static copy', () => {
    expect(read('src/main.jsx')).toContain('<Route path="/safari"            element={<WorldExpeditionsPage type="safari" />} />');
    const inPage = read('src/components/web_v2/WorldExpeditionsPage.jsx').match(/safari: \{\s*heroImg:\s*'([^']+)'/)?.[1];
    const inShell = read('scripts/generate-html-shells.mjs').match(/path:\s*'safari',\s*heroImage:\s*'([^']+)'/)?.[1];
    expect(inPage).toBeTruthy();
    expect(inShell).toBe(inPage);
    const v = JSON.parse(read('vercel.json'));   // no longer kept out of search, nor served by the app shell
    for (const x of [...v.headers, ...v.rewrites]) expect(x.source, x.source).not.toContain('safari');
  });
});

/* Owner, 19 Dec 2026: the phone menu said "צפו בכל הטרקים בעולם" over the safaris */
describe('a safari is never called a trek or an expedition', () => {
  it('the phone menu has a line of its own for every section', () => {
    const line = read('src/components/web_v2/Header.jsx').match(/link\.megaType === 'safari'\s*\? '([^']+)'/)?.[1];
    expect(line).toBe('צפו בכל טיולי הספארי');
  });
  it('what Google reads: its own description, under the safari list', () => {
    const page = read('src/components/web_v2/ExpeditionDetail.jsx');
    expect(page).toContain("programme ? 'ספארי פרטי הכולל ג׳יפ, נהג-מדריך, לינה וארוחות'");
    expect(page).toContain("programme ? { name: 'ספארי בטנזניה', url: '/safari' }");
    expect(read('scripts/generate-html-shells.mjs')).toContain("position: 2, name: 'ספארי בטנזניה', item: `${BASE_URL}/safari`");
  });
  it('the messages: no mountain, and the call is about the safari', () => {
    for (const e of READY) {
      expect(tripIcon(e.nameHe), e.slug).toBe('🦁');
      expect(tripIcon(destKey(e.nameHe)), e.slug).toBe('🦁');
      expect(callAbout(destInfo(e.nameHe).he), e.slug).toMatch(/^שיחה לגבי ספארי/);
      /* the WhatsApp text names a trip only while its page is live (a hidden page gets the general one) */
      if (e.live !== false) expect(waTripMessage(`/expedition/${e.slug}`), e.slug).toBe(`היי! אני מעוניין/ת לשמוע עוד על ${e.nameHe} 🦁`);
    }
    expect(waTripMessage('/safari')).toBe('היי! אני מעוניין/ת לשמוע עוד על ספארי בטנזניה 🦁');
    for (const k of ['Kilimanjaro', 'טיפוס לקזבק', 'Swiss Alps', '']) expect(tripIcon(k), k).toBe('🏔️');
    expect(callAbout('טיפוס לקזבק')).toBe('שיחה לגבי משלחת: טיפוס לקזבק');
    expect(waTripMessage('/expedition/kazbek')).toContain('🏔️');
  });
});

describe('the reviews on the safari pages', () => {
  it('leave out the one about kosher food, and keep at least two', () => {
    for (const e of READY) expect(GOOGLE_REVIEWS_BY_SLUG[e.slug].filter(r => !r.kosher).length, e.slug).toBeGreaterThan(1);
    expect(GOOGLE_REVIEWS_BY_SLUG['safari-5-days'].filter(r => /כשר/.test(r.text)).every(r => r.kosher)).toBe(true);
    expect(read('src/components/web_v2/ExpeditionDetail.jsx')).toContain('filter(r => !(programme && r.kosher))');
  });
  /* While the safari is hidden, /safari is gone, so the old addresses go home (owner, 21 Dec 2026: "כן").
     When the safari goes back up, point both back to /safari. */
  it('a general safari link opens the list page, or the home page while the safari is hidden', () => {
    const redirects = JSON.parse(read('vercel.json')).redirects;
    for (const source of ['/expedition/safari', '/expedition/safari-6-days']) {
      const r = redirects.find(x => x.source === source);
      expect(r?.destination, source).toBe(live.length ? '/safari' : '/');
    }
  });
});
