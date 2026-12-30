/* The opened day of a trip's programme (owner, 30 Dec 2026, "design 5"): the day's photo
   beside its story, the figures under it with their names above them. */
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dayFigures, dayPhoto, climbText } from '../src/website/dayFigures.js';
import { HIDDEN_ABROAD } from '../src/website/galleryAbroad.js';
import photos from '../src/website/dayPhotos.json';
import * as data from '../src/data/mockData.js';

const trips = Object.values(data).find(v => Array.isArray(v) && v[0]?.itinerary);
const read = f => readFileSync(f, 'utf8');
const LISTS = ['itinerary', 'safariItinerary', 'extensionItinerary'];
const STORY = ['desc', 'distance', 'duration', 'elevationGain', 'elevationLoss', 'accommodation', 'travelTime', 'meals'];

describe('figures of a day', () => {
  it('the label says the word, so the value is the plain figure', () => {
    expect(climbText('+800 מ׳ עלייה')).toBe('800 מ׳');
    expect(climbText('-400 מ׳ ירידה')).toBe('400 מ׳');
    expect(climbText('+910 מ׳ עלייה, ברכבלים')).toBe('910 מ׳, ברכבלים');
    expect(climbText('+800m gain')).toBe('800 m');
    expect(climbText('-400m loss')).toBe('400 m');
    expect(climbText('+800 m Aufstieg')).toBe('800 m');
    expect(climbText('-800 m de descenso')).toBe('800 m');
  });
  it('no sign and no word is left in any trip, in any language', () => {
    const left = [];
    for (const t of trips) for (const l of LISTS) for (const s of ['', 'En', 'De', 'Es']) for (const d of t[l + s] || []) {
      for (const f of dayFigures(d)) if (['up', 'down'].includes(f.key) && !/^\d[\d,.]* ?(מ׳|m)(, .+)?$/.test(f.value)) left.push(`${t.slug} ${s} ${d.day}: ${f.value}`);
    }
    expect(left).toEqual([]);
  });
  it('"walking time" only on a day that walks', () => {
    expect(dayFigures({ duration: 'כ-4 שעות' })[0].key).toBe('length');
    expect(dayFigures({ distance: '5 ק"מ', duration: '4 שעות' })[1].key).toBe('walk');
  });
  it('words take a line of their own', () => {
    expect(dayFigures({ duration: 'כשעתיים וחצי עד הפסגה, ועוד כשעה לבקתה' })[0].long).toBe(true);
    expect(dayFigures({ duration: 'כ-12-14 שעות' })[0].long).toBe(false);
  });
  it('the labels exist in German and Spanish', () => {
    for (const l of ['de', 'es']) {
      const dict = JSON.parse(read(`src/i18n/ui-${l}.json`));
      for (const k of ['Distance', 'Walking time', 'Duration', 'Ascent', 'Descent', 'Overnight', 'All {0} photos']) expect(dict[k], `${l} ${k}`).toBeTruthy();
    }
  });
});

describe('photo of a day (run: node scripts/gen-day-photos.mjs)', () => {
  const rows = Object.entries(photos).flatMap(([slug, days]) => Object.entries(days).map(([day, r]) => ({ slug, day, ...r })));
  it('every photo exists and is light', () => {
    expect(rows.length).toBeGreaterThan(150);
    const bad = rows.filter(r => !existsSync(`public${r.src}`) || statSync(`public${r.src}`).size > 360 * 1024);
    expect(bad).toEqual([]);
  });
  it('no file is left without a day', () => {
    const used = new Set(rows.map(r => r.src));
    expect(readdirSync('public/images/days').filter(f => !used.has(`/images/days/${f}`))).toEqual([]);
  });
  /* No photo we may use was found for two of the southern tribes' days in Ethiopia */
  const WITHOUT = ['ethiopia s3', 'ethiopia s6'];
  it('every day that opens has its photo', () => {
    const missing = [];
    for (const t of trips) if (photos[t.slug]) {
      const days = [...t.itinerary.map(d => [String(d.day), d]), ...(t.safariItinerary || t.extensionItinerary || []).map((d, i) => [`s${i + 1}`, d])];
      for (const [day, d] of days) if (STORY.some(f => d[f]) && !photos[t.slug][day]) missing.push(`${t.slug} ${day}`);
    }
    expect(missing).toEqual(WITHOUT);
  });
  it("the safari days are not the climb's days of the same number", () => {
    expect(dayPhoto('kilimanjaro', 9).src).not.toBe(dayPhoto('kilimanjaro', 9, { extension: 1 }).src);
  });
  it('a photo with an Israeli flag stays on the Hebrew site', () => {
    for (const r of rows) if (HIDDEN_ABROAD.has(r.src.replace('/thumbs/', '/'))) {
      expect(dayPhoto(r.slug, r.day)).toBeTruthy();
      expect(dayPhoto(r.slug, r.day, { lang: 'en' })).toBeNull();
    }
  });
  it('a photo that asks for a credit carries it', () => {
    for (const day of [8, 9]) expect(dayPhoto('rwenzori', day).credit).toMatch(/Rafał Kozubek, CC BY-SA/);
    expect(read('src/components/web_v2/TripDay.jsx')).toMatch(/photo\.credit/);
  });
  it('is asked for only once the day is opened', () => {
    expect(read('src/components/web_v2/TripDay.jsx')).toMatch(/\{seen && \(\s*<img/);
  });
});

describe('gallery: one large photo and four beside it', () => {
  const src = read('src/components/web_v2/PhotoGallery.jsx');
  it('shows five and a button to all of them', () => {
    expect(src).toMatch(/images\.slice\(0, 5\)/);
    expect(src).toMatch(/לכל \$\{images\.length\} התמונות/);
  });
  it('fewer than five photos keep the columns', () => {
    expect(src).toMatch(/images\.length >= 5 \? \(/);
  });
});
