/* Teaser trips (no page yet) open a waitlist form instead of a dead row (11 Dec 2026). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { waitlistFields } from '../src/website/waitlist.js';
import { EXPS } from '../src/data/mockData.js';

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
});
