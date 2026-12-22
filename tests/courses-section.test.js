/* The mountaineering course gets its own section (owner, 15 Dec 2026: the alpine course is not
   under "טיפוס הרים" but in a new section, "קורס טיפוס הרים", called "קורסים והכשרות" since 22 Dec): a header link, a home page section
   and its own page, /courses, like the climbs and the treks. The Swiss course (swiss-alps) is
   type Course, so it is in no climbs list anywhere. */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/* The two things src/i18n.js touches when it loads: the host and the page
   (the same stubs as tests/audit-w21-foreign-sites.test.js) */
const els = {};
vi.stubGlobal('window', { location: { hostname: 'localhost' } });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', {
  documentElement: {},
  head: { appendChild(el) { els[el.id] = el; } },
  getElementById: id => els[id] || null,
  createElement: () => ({ remove() { delete els[this.id]; } }),
});

const read = p => readFileSync(resolve(__dirname, '..', p), 'utf8');
const slugs = list => list.map(e => e.slug);
const menuSlugs = groups => groups.flatMap(g => g.exps.map(e => e.slug));

/* expeditionGroups.js reads the site's language once, when it loads */
async function groupsFor(language) {
  vi.resetModules();
  vi.doMock('../src/i18n.js', () => ({ default: { language } }));
  const g = await import('../src/data/expeditionGroups.js');
  vi.doUnmock('../src/i18n.js');
  return g;
}

describe('the course is a type of its own', () => {
  it('swiss-alps is type Course in the source and in the generated files', async () => {
    const { EXPS } = await import('../src/data/mockData.js');
    const { NAV_EXPS, CARD_EXPS } = await import('../src/data/navData.js');
    for (const list of [EXPS, NAV_EXPS, CARD_EXPS]) {
      const e = list.find(x => x.slug === 'swiss-alps');
      expect(e.type).toBe('Course');
      expect(e.typeHe).toBe('קורס');
    }
    for (const f of ['base', 'de', 'es']) {
      expect(JSON.parse(read(`src/data/trips/${f}.json`)).find(x => x.slug === 'swiss-alps').type, f).toBe('Course');
    }
  });

  it('Hebrew and English: in the course lists, in no climbs or treks list', async () => {
    for (const lang of ['he', 'en']) {
      const g = await groupsFor(lang);
      expect(slugs(g.HOME_COURSES), lang).toContain('swiss-alps');
      expect(menuSlugs(g.MENU_COURSES), lang).toContain('swiss-alps');
      expect(slugs(g.FOOTER_COURSES), lang).toContain('swiss-alps');
      for (const k of ['HOME_CLIMBS', 'FOOTER_CLIMBS', 'HOME_TREKS', 'FOOTER_TREKS']) expect(slugs(g[k]), `${lang} ${k}`).not.toContain('swiss-alps');
      for (const k of ['MENU_CLIMBS', 'MENU_TREKS']) expect(menuSlugs(g[k]), `${lang} ${k}`).not.toContain('swiss-alps');
      /* every other trip is where it was: a climb is never a course */
      expect(g.HOME_COURSES.every(e => e.type === 'Course'), lang).toBe(true);
      expect(g.HOME_CLIMBS.length, lang).toBeGreaterThan(5);
    }
  });

  it('German and Spanish carry no course, so they get no section, link or page', async () => {
    for (const lang of ['de', 'es']) {
      const g = await groupsFor(lang);
      expect(g.HOME_COURSES, lang).toEqual([]);
      expect(g.MENU_COURSES, lang).toEqual([]);
      expect(slugs(g.HOME_CLIMBS), lang).not.toContain('swiss-alps');
    }
  });
});

describe('where the course shows', () => {
  it('the header links to /courses right after the treks, only where there is a course', async () => {
    const header = read('src/components/web_v2/Header.jsx');
    const treks = header.indexOf("{ key: 'treks', href: '/treks'");
    const courses = header.indexOf("...(MENU_COURSES.length ? [{ key: 'courses', href: '/courses', isPage: true }] : []),");
    const annual = header.indexOf("{ key: 'annualPlan', href: '/annual-plan'");
    expect(treks).toBeGreaterThan(0);
    expect(courses).toBeGreaterThan(treks);
    expect(annual).toBeGreaterThan(courses);
    const { default: i18n } = await vi.importActual('../src/i18n.js');
    expect(i18n.getResource('he', 'translation', 'nav.courses')).toBe('קורסים והכשרות');
    expect(i18n.getResource('en', 'translation', 'nav.courses')).toBe('Courses & Training');
    expect(i18n.getResource('he', 'translation', 'footer.courses')).toBe('קורסים והכשרות');
  });

  it('the desktop header still has room at 768px: the link type never drops under 10px', () => {
    const header = read('src/components/web_v2/Header.jsx');
    const min = JSON.parse(header.match(/const NAV_MIN = (\{[^}]+\})/)[1].replace(/(\w+):/g, '"$1":'));
    const max = JSON.parse(header.match(/const NAV_MAX = (\{[^}]+\})/)[1].replace(/(\w+):/g, '"$1":'));
    expect(header).toContain('Math.min(1, Math.max(-0.3, k))');
    expect(min.font - 0.3 * (max.font - min.font)).toBeGreaterThanOrEqual(10);
    expect(min.gap - 0.3 * (max.gap - min.gap)).toBeGreaterThan(0);
  });

  it('the home page shows its section right after the treks, with the owner\'s heading', () => {
    const home = read('src/components/web_v2/HomeV2.jsx');
    const treks = home.indexOf('<FadeIn><ExpeditionExplorer type="treks" /></FadeIn>');
    const courses = home.indexOf('<FadeIn><ExpeditionExplorer type="courses" /></FadeIn>');
    expect(treks).toBeGreaterThan(0);
    expect(courses).toBeGreaterThan(treks);
    expect(home).toContain('{HOME_COURSES.length > 0 && (<>');
    const explorer = read('src/components/web_v2/ExpeditionExplorer.jsx');
    expect(explorer).toContain("(isRtl ? 'קורסים והכשרות' : tx(\"Courses & Training\"))");
    expect(explorer).toContain("type === 'courses' ? HOME_COURSES");
  });

  it('/courses is a page like /treks: route, hero, static page, English page, sitemap', async () => {
    expect(read('src/main.jsx')).toContain('<Route path="/courses"           element={<WorldExpeditionsPage type="courses" />} />');
    const page = read('src/components/web_v2/WorldExpeditionsPage.jsx');
    expect(page).toContain("h1He:      'קורסים והכשרות',");
    const shells = read('scripts/generate-html-shells.mjs');
    const inPage = page.match(/courses: \{\s*heroImg:\s*'([^']+)'/)?.[1];
    const inShell = shells.match(/path:\s*'courses',\s*heroImage:\s*'([^']+)'/)?.[1];
    expect(inPage).toBe('/images/hero/swiss-alps-ice.webp');
    expect(inShell).toBe(inPage);
    expect(JSON.parse(read('src/website/phoneHeroes.json')).list[inPage]).toBeTruthy();
    const { englishShellPath, config } = await import('../middleware.js');
    expect(config.matcher).toContain('/courses');
    expect(englishShellPath('en.highair-expeditions.com', '/courses')).toBe('/en/courses/index.html');
    expect(englishShellPath('www.highair-expeditions.com', '/courses')).toBeNull();
    const sitemap = read('scripts/generate-sitemap.mjs');
    expect(sitemap).toContain("{ path: '/courses', priority: '0.9', changefreq: 'weekly' }");
    expect(sitemap).toContain("...(EN_COURSE ? ['/courses'] : [])");
    const { hasPage } = await import('../src/website/lang.js');
    expect(['he', 'en', 'de', 'es'].map(l => hasPage(l, '/courses'))).toEqual([true, true, false, false]);
  });

  it('the footer lists the course under its own heading', () => {
    const footer = read('src/components/web_v2/SiteFooter.jsx');
    expect(footer.match(/<ColHeading>\{t\('footer\.courses'\)\}<\/ColHeading>/g)).toHaveLength(2);   // phone and computer
    expect(footer).toContain('const COURSES = FOOTER_COURSES;');
  });

  it('the English trip page says "course" in its group line and keeps "Climbing" as the activity', async () => {
    const { GROUP_NOUN, activityEn } = await import('../src/website/tripNotes.js');
    expect(GROUP_NOUN.Course).toBe('course');
    expect(activityEn({ type: 'Course' })).toBe('Climbing');
    expect(activityEn({ type: 'Trekking' })).toBe('Trekking');
    expect(activityEn({ type: 'Climbing' })).toBe('Climbing');
  });
});
