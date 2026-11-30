/* The magazine by destination (owner, 30 Nov 2026: "במגזין לעשות קטגוריה של כל יעד וכל הדברים שלו
   בפנים ... במקום המדריכים", then "כן מעולה"). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { POSTS } from '../src/data/blogData.js';
import { readIntl, postLangs } from '../scripts/lib/vite-blog-split.mjs';
import { DESTINATIONS, POST_DEST, postSection, inSection, postBadge, magazineSections, relatedPosts } from '../src/data/blogSections.js';

const INTL = readIntl();
/* the index as the site reads it: each post with the languages it is published in */
const posts = POSTS.map(({ content, contentEn, ...p }) => ({ ...p, langs: postLangs(p.slug, INTL) }));
const bySlug = Object.fromEntries(posts.map(p => [p.slug, p]));
const keys = (lang) => magazineSections(posts.filter(p => p.langs.includes(lang)), lang, 'ALL').map(s => s.key);

describe('the magazine by destination', () => {
  it('every guide sits under a destination or under Preparation, and every line names a real post', () => {
    const loose = posts.filter(p => p.category === 'מדריכים' && !postSection(p)).map(p => p.slug);
    expect(loose).toEqual([]);
    for (const slug of Object.keys(POST_DEST)) expect(bySlug[slug], slug).toBeTruthy();
  });

  it('"Guides" is gone; a chip per destination, Preparation, then News and the diaries', () => {
    const he = magazineSections(posts, 'he', 'הכל');
    expect(he.map(s => s.label)).toEqual(['הכל', 'קילימנג׳רו', 'נפאל', 'אקונקגואה', 'אלברוס', 'קזבק', 'אתיופיה', 'פסגות הבלקן', 'אולימפוס', 'לנין פיק', 'סיני', 'הכנה למסע', ...he.slice(12).map(s => s.label)]);
    expect(he.slice(12).map(s => s.key)).toEqual(['חדשות', 'יומן מסע']);
    expect(he.map(s => s.label)).not.toContain('מדריכים');
  });

  it('Kilimanjaro holds everything about it, and News stays whole', () => {
    const kili = posts.filter(p => inSection(p, 'kilimanjaro')).map(p => p.slug).sort();
    expect(kili).toEqual(['kilimanjaro-best-time-to-climb', 'kilimanjaro-climb-cost-guide', 'kilimanjaro-climbing-guide', 'kilimanjaro-gear-list', 'kilimanjaro-routes-compared',
      'kosher-kilimanjaro-shabbat-guide', 'tanzania-currency-money-guide', 'tanzania-day-trips', 'tanzania-vaccinations-guide', 'tanzania-visa-guide']);
    /* a Nepal news post and the Everest diary are under Nepal AND under their own category */
    for (const slug of ['tali-varshavsky-ama-dablam-second-israeli-woman', 'everest-base-camp-gokyo-diary']) {
      expect(inSection(bySlug[slug], 'nepal'), slug).toBe(true);
      expect(inSection(bySlug[slug], bySlug[slug].category), slug).toBe(true);
    }
    expect(posts.filter(p => inSection(p, 'חדשות')).length).toBe(posts.filter(p => p.category === 'חדשות').length);
    /* nothing is lost: every post is under at least one chip other than All */
    const chips = keys('he').filter(k => k !== 'all');
    expect(posts.filter(p => !chips.some(k => inSection(p, k))).map(p => p.slug)).toEqual([]);
  });

  it('a card says its destination; news and diaries keep their own label', () => {
    expect(postBadge(bySlug['kilimanjaro-routes-compared'], 'he')).toBe('קילימנג׳רו');
    expect(postBadge(bySlug['kilimanjaro-routes-compared'], 'de')).toBe('Kilimandscharo');
    expect(postBadge(bySlug['nepal-visa-guide'], 'en')).toBe('Nepal');
    expect(postBadge(bySlug['trek-training-guide'], 'he')).toBe('הכנה למסע');
    expect(postBadge(bySlug['tali-varshavsky-ama-dablam-second-israeli-woman'], 'he')).toBe('חדשות');
  });

  it('a foreign site shows only the destinations it has posts for', () => {
    for (const lang of ['en', 'de', 'es']) {
      const shown = keys(lang);
      for (const d of DESTINATIONS) {
        const any = posts.some(p => p.langs.includes(lang) && inSection(p, d.key));
        expect(shown.includes(d.key), `${lang} ${d.key}`).toBe(any);
      }
    }
    expect(keys('en')).not.toContain('sinai');   // the Sinai guide is Hebrew only
  });

  it("a guide's related posts start with its own destination; News still shows News", () => {
    const rel = relatedPosts(bySlug['kilimanjaro-routes-compared'], posts, 'he');
    expect(rel).toHaveLength(3);
    for (const p of rel) expect(postSection(p), p.slug).toBe('kilimanjaro');
    for (const p of relatedPosts(bySlug['kami-rita-32-everest-summit-2026'], posts, 'he')) expect(p.category).toBe('חדשות');
    /* one guide on its destination: its own first, then other guides */
    const elbrus = relatedPosts(bySlug['elbrus-climbing-guide'], posts, 'he');
    expect(elbrus.every(p => p.category === 'מדריכים')).toBe(true);
  });

  it('the magazine page, the homepage row and the post page read the sections', () => {
    const blog = readFileSync('src/components/web_v2/Blog.jsx', 'utf8');
    expect(blog).toContain('magazineSections(posts, lang, allLabel)');
    expect(blog).toContain('posts.filter(p => inSection(p, activeCategory))');
    expect(readFileSync('src/components/web_v2/BlogPreview.jsx', 'utf8')).toContain('postBadge(post, lang)');
    const page = readFileSync('src/components/web_v2/BlogPost.jsx', 'utf8');
    expect(page).toContain('postBadge(post, lang)');
    expect(page).toContain('relatedPosts(post, POSTS, lang)');
  });
});
