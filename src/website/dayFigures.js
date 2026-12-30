/* The figures of a programme day, as the trip pages show them (owner, 30 Dec 2026,
   "design 5"): a small label over a plain value. The data keeps the words inside
   the value ("+800 מ׳ עלייה", "-400m loss", "+800 m Aufstieg"), and the label says
   them now, so the sign and the word go; a remark after a comma stays
   ("910 מ׳, ברכבלים"). Pure: tests/day-figures.test.js runs it over every trip. */
import dayPhotos from './dayPhotos.json';
import { HIDDEN_ABROAD } from './galleryAbroad.js';

const CLIMB_WORDS = /\s*(?:עלייה|ירידה|gain|loss|ascent|descent|Aufstieg|Abstieg|de ascenso|de descenso)(?=\s*(?:,|$))/i;

export const climbText = v => String(v || '')
  .replace(/^\s*[+\-\u2212\u2013]\s*/, '')
  .replace(CLIMB_WORDS, '')
  .replace(/(\d)m\b/, '$1 m')
  .trim();

/** [{ key, value, long }] in the order they are read. `long`: words, not a figure
    ("two and a half hours to the summit, and another hour to the hut"), which takes
    a line of its own. "Walking time" only on a day that walks: a canyoning day has a
    length, not a walk. */
export function dayFigures(item = {}) {
  const rows = [
    ['distance', String(item.distance || '').trim()],
    [item.distance || item.elevationGain ? 'walk' : 'length', String(item.duration || '').trim()],
    ['up', climbText(item.elevationGain)],
    ['down', climbText(item.elevationLoss)],
  ];
  return rows.filter(([, value]) => value).map(([key, value]) => ({ key, value, long: value.length > 22 }));
}

/* Which photo stands on a day: scripts/day-photos.json, made into dayPhotos.json by
   scripts/gen-day-photos.mjs. The days of the longer version (safari, southern tribes)
   are s1, s2 ... because they follow the climb's days and share their numbers. The
   foreign sites leave out the photos with Israeli markers, as in the galleries. */
export function dayPhoto(slug, day, { extension = 0, lang = 'he' } = {}) {
  const row = dayPhotos[slug]?.[extension ? `s${extension}` : String(day)];
  if (!row) return null;
  if (lang !== 'he' && HIDDEN_ABROAD.has(row.src.replace('/thumbs/', '/'))) return null;
  return row;
}
