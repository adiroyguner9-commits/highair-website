/* Teaser trips (no page yet) open a waitlist form instead of a dead row (11 Dec 2026). */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { waitlistFields, formOnly } from '../src/website/waitlist.js';
import { EXPS } from '../src/data/mockData.js';
import { TRIPS, Q } from '../src/website/trekMatch.js';

/* the site's lists ask which site this is: the Hebrew one */
vi.stubGlobal('window', { location: { hostname: 'localhost' } });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, head: { appendChild() {} }, getElementById: () => null, createElement: () => ({ remove() {} }) });
const { HOME_CLIMBS, HOME_TREKS } = await import('../src/data/expeditionGroups.js');

const src = p => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

describe('waitlist for a trip with no page', () => {
  it('saves the lead the way a trip page\'s own waitlist does', () => {
    expect(waitlistFields({ nameHe: 'טיפוס למון בלאן', name: 'Mont Blanc' }))
      .toEqual({ Expedition: 'טיפוס למון בלאן', Source: 'Waitlist - טיפוס למון בלאן' });
    expect(src('components/web_v2/ExpeditionDetail.jsx')).toMatch(/'Waitlist - '/);
  });
  it('the dialog posts to the same lead endpoint and counts one lead', () => {
    const d = src('components/web_v2/WaitlistDialog.jsx');
    expect(d).toMatch(/fetch\('\/api\/submit-lead'/);
    expect(d).toMatch(/trackLead\(\{ source: 'waitlist'/);
  });
  it('every place that lists teasers opens it', () => {
    for (const f of ['Header', 'SiteFooter', 'ExpeditionExplorer']) expect(src(`components/web_v2/${f}.jsx`), f).toMatch(/openWaitlist\(/);
    expect(src('main.jsx')).toMatch(/<WaitlistHost \/>/);
  });
  it('there are teasers to open it for', () => {
    expect(EXPS.some(e => e.teaser && e.nameHe)).toBe(true);
  });
  /* Owner, 24 Dec 2026: "את כל הבקרוב תחזיר למקומות שלהם לפי הגובה ותסיר את התווית של הבקרוב, פשוט שמי שילחץ יפתח
     לו רק הטופס של ההרשמה מוקדמת". */
  it('a trip that is not open yet opens only the form: the two with no page', () => {
    const shown = EXPS.filter(e => e.live !== false && formOnly(e)).map(e => e.slug).sort();
    expect(shown).toEqual(['mont-blanc', 'rwenzori']);
    for (const f of ['Header', 'SiteFooter', 'ExpeditionExplorer']) expect(src(`components/web_v2/${f}.jsx`), f).toMatch(/formOnly\(/);
  });
  it('no "coming soon" tag on a card, in the menus, in the form or on a trip page', () => {
    for (const f of ['Header', 'SiteFooter', 'ExpeditionExplorer', 'WaitlistDialog']) {
      expect(src(`components/web_v2/${f}.jsx`), f).not.toMatch(/tx\("Coming soon"\)|'בקרוב'|ComingSoonTag/);
    }
    expect(src('components/web_v2/ExpeditionDetail.jsx')).not.toMatch(/exp\.comingSoon &&|תפורסם בקרוב/);
  });
  it('every list runs low to high, those trips among the others', () => {
    const card = src('components/web_v2/ExpeditionExplorer.jsx');
    expect(card).not.toMatch(/isSoon|LAST_SLUG/);
    for (const list of [HOME_CLIMBS, HOME_TREKS]) {
      const alt = list.map(e => e.elevNum);
      expect(alt).toEqual([...alt].sort((a, b) => a - b));
    }
    expect(HOME_TREKS[0].slug).toBe('peaks-of-balkan');
    expect(HOME_CLIMBS.some(e => e.slug === 'mont-blanc')).toBe(true);
  });
  /* Owner, 24 Dec 2026: "תסתיר את סיני בינתיים". */
  it('Sinai is hidden for now: in no list, no quiz, and no article links to it', () => {
    expect(EXPS.find(e => e.slug === 'sinai').live).toBe(false);
    expect([...HOME_CLIMBS, ...HOME_TREKS].some(e => e.slug === 'sinai')).toBe(false);
    expect(src('data/navData.js')).not.toMatch(/"slug": "sinai"/);
    expect(TRIPS.some(t => t.id === 'sinai')).toBe(false);
    expect(Q.flatMap(q => (q.opts || []).map(o => o[1]))).not.toContain('סיני');
    expect(src('data/blogData.js')).not.toMatch(/expedition\/sinai/);
  });
});
