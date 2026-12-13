/* Every date a person reads is day first (owner, 13 Dec 2026: "שכל מקום שיכול להיות בו תאריך שיהיה
   בתבנית הזו שלנו", 01/02/2027). Airtable keeps 2027-02-01; only what is shown turns. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dmy, israelStamp } from '../api/_lib/iltime.js';

describe('dmy, day first', () => {
  it('turns a stored date round', () => {
    expect(dmy('2027-02-01')).toBe('01/02/2027');
    expect(dmy('2026-12-31')).toBe('31/12/2026');
  });
  it('reads an israelStamp on its Israel day', () => {
    expect(dmy(israelStamp(new Date('2026-12-13T23:30:00Z')))).toBe('14/12/2026');
  });
  it('leaves what is not a date as it was', () => {
    expect(dmy('')).toBe('');
    expect(dmy(undefined)).toBe('');
    expect(dmy('01/02/2027')).toBe('01/02/2027');
  });
  it('the lead card lines the team reads use it', () => {
    expect(readFileSync(new URL('../api/book-slot.js', import.meta.url), 'utf8')).toContain('Call scheduled · ${dmy(date)} at ${time}');
    expect(readFileSync(new URL('../api/submit-lead.js', import.meta.url), 'utf8')).toContain('[פנייה נוספת ${dayFirst(israelTime)}]');
  });
});
