/* The homepage "HighAir בתקשורת" row is a slider with all our TV pieces (owner, 30 Nov 2026:
   "להוסיף לשם את כל הסרטוני יוטיוב שלנו של חן וצחי ושרונה בסליידר בדף בית בנוסף לשלושה שיש
   כרגע"), title 2 lines and text 3 lines at most ("שהכותרת תהיה מוגבלת ל2 שורות בלבד והתיאור ל3
   שורות בלבד"). The live list comes from Airtable (Press); the items Airtable does not have yet
   come from the file, one card per video. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PRESS_ITEMS, mergePress, getYouTubeId } from '../src/components/web_v2/PressSection.jsx';

const src = readFileSync(new URL('../src/components/web_v2/PressSection.jsx', import.meta.url), 'utf8');
const ids = list => list.map(it => getYouTubeId(it.href));

/* The three rows in Airtable on 30 Nov 2026 (wording shortened) */
const AIRTABLE = [
  { outlet: 'N12',     headline: 'בוריס (Airtable)', href: 'https://www.youtube.com/watch?v=tuxv0s1zzbk' },
  { outlet: 'פודקאסט', headline: 'פודקאסט (Airtable)', href: 'https://www.youtube.com/watch?v=3wV2ckjnnKc' },
  { outlet: 'ערוץ 13', headline: 'חן (Airtable)', href: 'https://www.youtube.com/watch?v=8fE5LqCGG2M&t=1s' },
];

describe('the press slider', () => {
  it('Chen on Kan 11 (newest), Tzachi on Kan 11 and Channel 13 and Sharona on Kan 11 are added to the three', () => {
    const all = mergePress(AIRTABLE);
    expect(ids(all)).toEqual(['tuxv0s1zzbk', '3wV2ckjnnKc', '8fE5LqCGG2M', 'obu1Bo53_q8', '4zgliUglxPs', '0xxxYbu7qA8', 'Ui-k7k2_UGg']);
  });
  it('one card per video, and the Airtable wording wins', () => {
    const all = mergePress(AIRTABLE);
    expect(new Set(ids(all)).size).toBe(all.length);
    expect(all[2].headline).toBe('חן (Airtable)');
  });
  it('a video added to Airtable later is not shown twice', () => {
    const later = [...AIRTABLE, { outlet: 'כאן 11', href: 'https://www.youtube.com/watch?v=Ui-k7k2_UGg' }];
    expect(ids(mergePress(later)).filter(id => id === 'Ui-k7k2_UGg')).toHaveLength(1);
  });
  it('without Airtable the file alone shows all seven', () => {
    expect(PRESS_ITEMS).toHaveLength(7);
    for (const it of PRESS_ITEMS) expect(getYouTubeId(it.href)).toMatch(/^[\w-]{11}$/);
  });
  it('title 2 lines, text 3 lines, and the player loads only on a press', () => {
    expect(src).toContain('...clamp(2, 1.4)');
    expect(src).toContain('...clamp(3, 1.65)');
    expect(src).toContain('WebkitLineClamp: lines');
    expect(src).not.toMatch(/<iframe[^>]*\n?[^>]*loading="lazy"/);
    expect(src).toContain('{on ? (');
  });
  it('the copy follows the wording rules: מעפילים, never כובשים; no em dash', () => {
    const copy = PRESS_ITEMS.map(it => `${it.headline} ${it.excerpt}`).join(' ');
    expect(copy).not.toMatch(/כבש|כובש/);
    expect(src).not.toContain('—');
  });
});
