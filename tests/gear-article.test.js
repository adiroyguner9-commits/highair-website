/* The gear articles (owner, 29 Nov 2026: "להעלות כמאמר את הרשימת ציוד אינטרקטיבי ומדריך ציוד
   אינטרקטיבי לאתר", "כן עם התמונות זה בסדר", then "כן תעשה את שתיהם": links to them and the
   same article for Everest Base Camp and Aconcagua). Every page, post and text comes from the
   app's own data, and they all say the same thing. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GEAR_ARTICLES } from '../src/data/gear/gearArticles.js';
import { GEAR_ARTICLE_FOR_TRIP, GEAR_LINE } from '../src/data/gear/gearLinks.js';
import { POSTS } from '../src/data/blogData.js';
import { gearContent } from '../src/data/gear/gearPost.js';
import { HEBREW_ONLY_POSTS } from '../scripts/lib/vite-blog-split.mjs';
import { EXPS } from '../src/data/mockData.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const page = read('src/components/web_v2/GearArticle.jsx');
const main = read('src/main.jsx');
const trip = read('src/components/web_v2/ExpeditionDetail.jsx');

describe('the gear articles', () => {
  for (const [dest, a] of Object.entries(GEAR_ARTICLES)) {
    const post = POSTS.find(p => p.slug === a.slug);
    it(`${dest}: its own page at its own address, above /blog/:slug`, () => {
      expect(post?.customPage).toBe(true);
      const own = main.indexOf(`path="/blog/${a.slug}" element={<GearArticle dest="${dest}" />}`), any = main.indexOf('path="/blog/:slug"');
      expect(own).toBeGreaterThan(-1);
      expect(own).toBeLessThan(any);
    });
    it(`${dest}: the app's list, its photos and its PDF`, () => {
      expect(a.data.dest).toBe(dest);
      expect(a.data.sections.map(s => s.key)).toEqual(['clothing', 'gear', 'documents', 'personal', 'meds']);
      expect(Object.values(a.data.photos).every(u => u.startsWith('https://res.cloudinary.com/'))).toBe(true);
      expect(a.data.pdf).toBe(`/docs/gear/${dest}.pdf`);
    });
    it(`${dest}: the static page carries every item of the list as text, with no dash`, () => {
      const text = JSON.stringify(gearContent(dest));
      for (const s of a.data.sections) for (const i of s.items) expect(text).toContain(i.t);
      expect(text).not.toContain('דרך האפליקציה');
      for (const t of [post.title, post.headline, post.excerpt, ...a.summary, a.endText]) expect(t).not.toMatch(/[—–־]/);
    });
  }
  it('Everest Base Camp and Aconcagua stay on the Hebrew site until the app has their lists in English', () => {
    expect(HEBREW_ONLY_POSTS.has('everest-base-camp-gear-list')).toBe(true);
    expect(HEBREW_ONLY_POSTS.has('aconcagua-gear-list')).toBe(true);
    expect(HEBREW_ONLY_POSTS.has('kilimanjaro-gear-list')).toBe(false);
  });
  it("a reader of the site is not a customer: the app's rent and gift words are said for HighAir customers", () => {
    expect(page).toContain('ללקוחות HighAir: אפשר לשכור ולקבל בהגעה ל${place}');
    expect(page).toContain("'מקבלים במתנה': 'מתנה ללקוחות HighAir'");
  });
});

describe('the links to them', () => {
  it('each trip page links its "רשימת ציוד מפורטת" line, and every such trip has that line', () => {
    expect(trip).toContain('GEAR_ARTICLE_FOR_TRIP[exp.slug] && GEAR_LINE.test(item)');
    for (const [slug, article] of Object.entries(GEAR_ARTICLE_FOR_TRIP)) {
      const exp = EXPS.find(e => e.slug === slug);
      expect((exp.included || []).some(l => GEAR_LINE.test(l)), slug).toBe(true);
      expect(Object.values(GEAR_ARTICLES).some(a => a.slug === article)).toBe(true);
    }
  });
  it('the trip page does not carry the articles themselves', () => {
    expect(trip).not.toMatch(/gearArticles|gear\/(kilimanjaro|ebc|aconcagua)\.js/);
  });
  it('the guides on the same trips point to them', () => {
    const links = slug => POSTS.find(p => p.slug === slug).content.filter(b => b.type === 'cta').map(b => b.href);
    expect(links('kilimanjaro-climbing-guide')).toContain('/blog/kilimanjaro-gear-list');
    expect(links('kilimanjaro-climb-cost-guide')).toContain('/blog/kilimanjaro-gear-list');
    expect(links('everest-base-camp-trek-guide')).toContain('/blog/everest-base-camp-gear-list');
    expect(links('aconcagua-climbing-guide')).toContain('/blog/aconcagua-gear-list');
  });
});

describe('the opening', () => {
  it('no author, date or item count under the title (owner, 29 Nov 2026: "תסיר את זה בבקשה")', () => {
    const page = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
    expect(page).not.toMatch(/post\.author|post\.dateHe|gg-meta/);
  });
});

describe('the opening reads like a guide (owner, 29 Nov 2026: "שיהיה תיאור כמו שצריך כמדריך")', () => {
  it('every article opens with its own paragraphs, the same on the page and in the static text', async () => {
    const { GEAR_ARTICLES: A } = await import('../src/data/gear/gearArticles.js');
    const { gearContent: text } = await import('../src/data/gear/gearPost.js');
    for (const [dest, a] of Object.entries(A)) {
      expect(a.intro.length).toBeGreaterThanOrEqual(3);
      expect(text(dest).slice(0, a.intro.length).map(b => b.value)).toEqual(a.intro);
      for (const t of a.intro) expect(t).not.toMatch(/[—–־]|כובש/);
    }
  });
});

describe('the PDF card (owner, 29 Nov 2026: "אפשר לייצר משהו דומה ויפה?")', () => {
  it('shows the real first page of each PDF and downloads it', async () => {
    const { existsSync } = await import('node:fs');
    const { GEAR_ARTICLES: A } = await import('../src/data/gear/gearArticles.js');
    const src = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
    expect(src).toContain('<div id="pdf" className="gg-pdfcard">');
    expect(src).toContain('src={`/images/gear/${DATA.dest}-pdf.webp`}');
    for (const a of Object.values(A)) {
      expect(a.pdfTitle).toMatch(/^רשימת הציוד המושלמת ל/);
      expect(existsSync(new URL(`../public/images/gear/${a.data.dest}-pdf.webp`, import.meta.url))).toBe(true);
    }
  });
});

describe('one PDF button, at the list (owner, 29 Nov 2026: "לא נראלי שצריך את הכפתור בהתחלה")', () => {
  it('the opening has no PDF button; the card after the list does', () => {
    const src = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
    const nav = src.slice(src.indexOf('<nav className="gg-jump"'), src.indexOf('</nav>'));
    expect(nav).not.toContain('DATA.pdf');
    expect(src.match(/className="gg-pdfbtn"/g)).toHaveLength(1);
  });
});

describe('the list on a phone (owner, 29 Nov 2026: "כן תסגור")', () => {
  it('opens only the first group on a phone, every group on a computer', () => {
    const src = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
    expect(src).toContain("window.matchMedia('(max-width: 767.98px)')");
    expect(src).toContain('phoneWidth() ? [DATA.sections[0].key] : DATA.sections.map(s => s.key)');
  });
});

describe('the three buttons under the opening (owner, 29 Nov 2026: "שכולם יהיו באותה שורה במובייל")', () => {
  it('share one row on a phone', () => {
    const css = readFileSync(new URL('../src/components/web_v2/gearArticle.css', import.meta.url), 'utf8');
    const phone = css.slice(css.indexOf('@media(max-width:767.98px){\n  .gg-jump'));
    expect(phone).toContain('.gg-jump{flex-wrap:nowrap');
    expect(phone).toContain('.gg-jump a{flex:1 1 0');
    expect(phone).toContain('white-space:nowrap');
  });
});

describe('one sleeping bag for Aconcagua (owner, 29 Nov 2026: "מה שרשום ברשימת ציוד")', () => {
  it('the guide, its translations and the trip page say what the gear list says, Comfort -20°C', async () => {
    const { GEAR_ARTICLES: A } = await import('../src/data/gear/gearArticles.js');
    expect(A.aconcagua.data.sections.find(s => s.key === 'gear').items.map(i => i.t)).toContain('שק שינה (Comfort -20°C)');
    const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    expect(read('src/data/blogData.js')).toContain('שק שינה עם טמפרטורת נוחות של מינוס 20 מעלות');
    for (const f of ['src/data/blog-intl/de/aconcagua-climbing-guide.json', 'src/data/blog-intl/es/aconcagua-climbing-guide.json', 'src/data/blog-intl/en/aconcagua-climbing-guide.json']) {
      expect(read(f)).not.toMatch(/25 ?°C/);
    }
    expect(read('src/data/mockData.js')).toContain('a sleeping bag with a comfort rating of -20°C');
  });
});
