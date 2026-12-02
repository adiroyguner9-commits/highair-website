/* /nepal, the landing page of the Nepal ads (owner, 2 Dec 2026: "דף נחיתה למודעות שלנו בנפאל
   שישלב את כל הטרקים ואת כל הטיפוסים רק בנפאל בלבד"). Built from the site's own parts, fed by
   the trip records, three groups by level. No form of its own, not in the menu, open to search. */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { EXPS } from '../src/data/mockData.js';
import { CARD_EXPS } from '../src/data/navData.js';
import { nepalGroups, isNepalTrip, EXPEDITION_SLUGS, NEPAL_COPY } from '../src/website/nepalTrips.js';
import { POST_DEST } from '../src/data/blogSections.js';
import { POSTS } from '../src/data/blogData.js';

const read = f => fs.readFileSync(f, 'utf8');
const slugs = list => list.map(e => e.slug);

describe('the trips on the Nepal page', () => {
  const g = nepalGroups(EXPS);
  it('every open trip in Nepal, and nothing from anywhere else', () => {
    const shown = [...g.treks, ...g.peaks, ...g.expeditions];
    const open = EXPS.filter(e => isNepalTrip(e) && e.slug && e.live !== false && !e.teaser && !e.comingSoon);
    expect(slugs(shown).sort()).toEqual(slugs(open).sort());
    expect(shown.every(isNepalTrip)).toBe(true);
    expect(shown.length).toBeGreaterThanOrEqual(9);
    for (const e of EXPS.filter(x => !isNepalTrip(x))) expect(slugs(shown), e.slug).not.toContain(e.slug);
  });
  it('three groups: the treks, the 6,000 m peaks, the month-long expeditions, each from the lowest summit up', () => {
    expect(slugs(g.treks)).toEqual(['manaslu-circuit', 'annapurna', 'everest-base-camp']);
    expect(slugs(g.peaks)).toEqual(['lobuche-peak', 'island-peak', 'mera-peak']);
    expect(slugs(g.expeditions)).toEqual(['ama-dablam', 'himlung-himal', 'manaslu']);
    for (const list of Object.values(g)) expect(list.map(e => e.elevNum)).toEqual([...list.map(e => e.elevNum)].sort((a, b) => a - b));
  });
  it('an expedition is a climb of about a month: the named list agrees with the trips’ own lengths', () => {
    const climbs = EXPS.filter(e => isNepalTrip(e) && /climb/i.test(e.type || '') && e.live !== false && !e.teaser);
    for (const e of climbs) {
      const days = parseInt(e.days, 10);
      expect(EXPEDITION_SLUGS.includes(e.slug), `${e.slug} (${e.days})`).toBe(days >= 25);
    }
  });
  it('the page’s cards give the same groups as the full records', () => {
    const cards = nepalGroups(CARD_EXPS);
    for (const k of ['treks', 'peaks', 'expeditions']) expect(slugs(cards[k]), k).toEqual(slugs(g[k]));
  });
  it('a trip that is hidden, a teaser or coming soon stays out', () => {
    const t = { country: 'Nepal', type: 'Trekking', elevNum: 4000 };
    expect(nepalGroups([{ ...t, slug: 'a', live: false }, { ...t, slug: 'b', teaser: true }, { ...t, slug: 'c', comingSoon: true }, { ...t }]).treks).toEqual([]);
    expect(slugs(nepalGroups([{ ...t, slug: 'new-trek' }]).treks)).toEqual(['new-trek']);      // a new trip appears by itself
    expect(slugs(nepalGroups([{ countryHe: 'נפאל', type: 'Climbing', slug: 'new-peak', elevNum: 6300 }]).peaks)).toEqual(['new-peak']);
  });
});

describe('the words of the Nepal page', () => {
  const text = JSON.stringify(NEPAL_COPY);
  it('names the trips the way the site does, with no dash and no "conquer"', () => {
    expect(text).not.toMatch(/[—–]/);
    expect(text).not.toMatch(/כובש|לכבוש/);
    expect(text).toContain('אוורסט בייס קמפ');
    expect(text).not.toContain('בסיס האוורסט');
    /* every trip named in the copy is spelled as its own page spells it */
    for (const name of ['אמא דאבלם', 'הימלונג הימאל', 'מנסלו']) {
      expect(NEPAL_COPY.groups.find(x => x.key === 'expeditions').line).toContain(name);
      expect(EXPS.some(e => (e.nameHe || '').includes(name)), name).toBe(true);
    }
  });
  it('what the 6,000 m line promises is in those trips’ own included lists', () => {
    expect(NEPAL_COPY.groups.find(x => x.key === 'peaks').line).toContain('מדריך טיפוס אישי לכל מטפס ביום הפסגה');
    for (const e of nepalGroups(EXPS).peaks) expect(e.included, e.slug).toContain('מדריך טיפוס אישי לכל מטפס ביום הפסגה');
  });
  it('the three guides exist and are Nepal guides', () => {
    expect(NEPAL_COPY.guides).toHaveLength(3);
    for (const slug of NEPAL_COPY.guides) {
      expect(POSTS.some(p => p.slug === slug), slug).toBe(true);
      expect(POST_DEST[slug], slug).toBe('nepal');
    }
  });
});

describe('where the Nepal page lives', () => {
  const page = read('src/components/web_v2/NepalPage.jsx');
  it('has its route, and is built from the site’s own cards and sections', () => {
    expect(read('src/main.jsx')).toContain('<Route path="/nepal"             element={<NepalPage />} />');
    expect(page).toContain("import { ExpCard } from './ExpeditionExplorer.jsx';");
    expect(page).toContain("import { BlogCard } from './BlogPreview.jsx';");
    expect(page).toContain("lazy(() => import('./ReviewsSection.jsx'))");
    expect(page).toContain('nepalGroups([...HOME_TREKS, ...HOME_CLIMBS])');
  });
  it('has no form of its own, and is Hebrew only', () => {
    expect(page).not.toMatch(/<form|submit-lead|PhoneField/);
    expect(page).toContain('if (!hebrew) return <Navigate to="/treks" replace />;');
  });
  it('is not in the menu', () => {
    expect(read('src/components/web_v2/Header.jsx')).not.toMatch(/['"`]\/nepal['"`]/);
  });
  it('is open to search and not in the menu (owner, 2 Dec 2026: hidden at first, opened to Google the same night)', () => {
    expect(NEPAL_COPY.hidden).toBe(false);
    const shells = read('scripts/generate-html-shells.mjs');
    expect(shells).toContain("path:  'nepal',");
    expect(shells).toContain('textExps: () => nepalExps,');
    /* nowhere a visitor would stumble on it: the ads bring them */
    for (const f of ['Header.jsx', 'SiteFooter.jsx', 'HomeV2.jsx']) expect(read(`src/components/web_v2/${f}`), f).not.toMatch(/['"`]\/nepal['"`]/);
  });
  it('one flag hides it again, and the flag and the header in vercel.json always go together', () => {
    /* hidden = noindex on the page and its static page, no sitemap line, no structured data, AND the header */
    expect(page).toContain('noIndex:       C.hidden,');
    const shells = read('scripts/generate-html-shells.mjs');
    expect(shells).toContain('noIndex: NEPAL.NEPAL_COPY.hidden,');
    expect(shells).toContain('jsonLd: NEPAL.NEPAL_COPY.hidden ? undefined : NEPAL_JSONLD,');
    expect(read('scripts/generate-sitemap.mjs')).toContain("...(NEPAL_HIDDEN ? [] : [{ path: '/nepal', priority: '0.9', changefreq: 'weekly' }]),");
    const header = JSON.parse(read('vercel.json')).headers.find(h => h.source === '/nepal');
    expect(!!header).toBe(NEPAL_COPY.hidden);
  });
  it('an ad opens the page at one group through the address, whatever the platform appends to it', async () => {
    const { groupAsked } = await import('../src/website/nepalTrips.js');
    expect(groupAsked('?g=peaks', '')).toBe('peaks');
    expect(groupAsked('?utm_source=fb&g=expeditions&utm_campaign=Nepal%20%7C%20Nastia', '')).toBe('expeditions');
    expect(groupAsked('?g=TREKS', '')).toBe('treks');
    expect(groupAsked('', '#peaks')).toBe('peaks');
    expect(groupAsked('?g=peaks', '#treks')).toBe('peaks');            // the query wins
    expect(groupAsked('?utm_source=fb', '')).toBe('');
    expect(groupAsked('?g=kilimanjaro', '#whatever')).toBe('');
    expect(groupAsked()).toBe('');
    expect(page).toContain('const id = groupAsked(search, hash);');
    /* the ids the address names are the ids of the three sections */
    expect(NEPAL_COPY.groups.map(g => g.key)).toEqual(['treks', 'peaks', 'expeditions']);
    expect(page).toContain('<section key={g.key} id={g.key}');
  });
  it('a phone gets its own slice of the hero photo', () => {
    const heroes = JSON.parse(read('src/website/phoneHeroes.json'));
    expect(heroes.list[NEPAL_COPY.heroImg]).toBe('/images/phone/list/cards/EBC.webp');
    expect(fs.existsSync('public/images/phone/list/cards/EBC.webp')).toBe(true);
    expect(fs.existsSync(`public${NEPAL_COPY.heroImg}`)).toBe(true);
  });
  it('on the foreign sites the address gets that site’s shell, not the Hebrew page', async () => {
    const { englishShellPath, config } = await import('../middleware.js');
    expect(config.matcher).toContain('/nepal');
    for (const l of ['en', 'de', 'es']) expect(englishShellPath(`${l}.highair-expeditions.com`, '/nepal')).toBe(`/${l}/spa.html`);
    expect(englishShellPath('www.highair-expeditions.com', '/nepal')).toBeNull();
  });
});
