/* The Kilimanjaro gear article (owner, 29 Nov 2026: "להעלות כמאמר את הרשימת ציוד אינטרקטיבי
   ומדריך ציוד אינטרקטיבי לאתר", "כן עם התמונות זה בסדר"): the page, its post and its text all
   come from the app's own data, and say the same thing. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import KILI from '../src/data/gear/kilimanjaro.js';
import { POSTS } from '../src/data/blogData.js';
import { gearContent } from '../src/data/gear/gearPost.js';

const page = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
const post = POSTS.find(p => p.slug === 'kilimanjaro-gear-list');

describe('the gear article', () => {
  it('has its own page at its own address, above /blog/:slug', () => {
    expect(post.customPage).toBe(true);
    const own = main.indexOf('path="/blog/kilimanjaro-gear-list"'), any = main.indexOf('path="/blog/:slug"');
    expect(own).toBeGreaterThan(-1);
    expect(own).toBeLessThan(any);
  });
  it("is the app's list: every section, every item, the photos and the PDF", () => {
    expect(KILI.sections.map(s => s.key)).toEqual(['clothing', 'gear', 'documents', 'personal', 'meds']);
    expect(KILI.sections.reduce((n, s) => n + s.items.length, 0)).toBeGreaterThan(60);
    expect(Object.values(KILI.photos).every(u => u.startsWith('https://res.cloudinary.com/'))).toBe(true);
    expect(KILI.pdf).toBe('/docs/gear/kilimanjaro.pdf');
  });
  it('the static page carries every item of the list as text', () => {
    const text = JSON.stringify(gearContent());
    for (const s of KILI.sections) for (const i of s.items) expect(text).toContain(i.t);
  });
  it('a reader of the site is not a customer: the app\'s "rent it in the app" is said for HighAir customers', () => {
    expect(page).toContain("RENT_NOTE = 'ללקוחות HighAir: אפשר לשכור ולקבל בהגעה לטנזניה'");
    expect(JSON.stringify(gearContent())).not.toContain('דרך האפליקציה');
  });
  it('no dash in the article\'s own words', () => {
    for (const t of [post.title, post.headline, post.excerpt, JSON.stringify(gearContent().slice(0, 2))]) expect(t).not.toMatch(/[—–־]/);
  });
});
