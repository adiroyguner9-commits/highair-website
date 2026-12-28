/* A Hebrew message greets in Hebrew letters only (owner's rule, 11 Aug 2026). A lead who typed his name
   in English got "היי Yaniv" in the site's automatic WhatsApp (owner, 6 Dec 2026, chat upgrades). Made-up
   people only. */
import { describe, it, expect } from 'vitest';
import { hiHe, firstName } from '../api/_lib/name.js';
import { heFirstName, HEB_FIRST_NAMES } from '../api/_lib/hebFirstNames.js';
import { msgDepositA } from '../api/_lib/deposit-welcome.js';
import { msgNoAnswer } from '../api/_lib/no-answer.js';
import { gearEmail } from '../api/gear-pdf.js';

describe('hiHe: the Hebrew greeting', () => {
  it('a name typed in English that the table knows is written in Hebrew', () => {
    expect(hiHe('Yaniv Testman')).toBe('היי יניב');
    expect(hiHe('yaniv')).toBe('היי יניב');
  });
  it('a Hebrew name stays as typed, first word only', () => {
    expect(hiHe('יניב טסטמן')).toBe('היי יניב');
  });
  it('a Latin name the table does not know is left out, never written in Latin', () => {
    expect(hiHe('Zorblax Testman')).toBe('היי');
    expect(hiHe('')).toBe('היי');
    expect(hiHe(null)).toBe('היי');
  });
  it('another opening word', () => {
    expect(hiHe('Yaniv Testman', 'שלום')).toBe('שלום יניב');
    expect(hiHe('Zorblax', 'שלום')).toBe('שלום');
  });
  it('the English messages keep the name as typed', () => {
    expect(firstName('Yaniv Testman')).toBe('Yaniv');
  });
  it('the table answers in Hebrew letters only', () => {
    for (const [en, he] of Object.entries(HEB_FIRST_NAMES)) {
      expect(en, en).toMatch(/^[a-z]+$/);
      expect(he, en).toMatch(/^[֐-׿'״׳" -]+$/);
    }
    expect(heFirstName('Zorblax')).toBe('');
  });
});

describe('the messages themselves', () => {
  it('Deposit A welcome', () => {
    expect(msgDepositA('Yaniv Testman').startsWith('היי יניב 🙂\n\nאיזה כיף')).toBe(true);
    expect(msgDepositA('Zorblax Testman').startsWith('היי 🙂\n\nאיזה כיף')).toBe(true);
  });
  it('no answer', () => {
    const m = msgNoAnswer('Zorblax Testman', 'Kilimanjaro', 'דנה', '+972500000000');
    expect(m.startsWith('היי 🙂')).toBe(true);
    expect(m).not.toMatch(/[A-Za-z]{3,}.*🙂/);
  });
  it('the gear list email', () => {
    expect(gearEmail({ first: '', dest: 'aconcagua' }).html).toContain('היי,');
  });
});
