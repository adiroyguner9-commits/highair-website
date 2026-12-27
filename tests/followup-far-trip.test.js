/* The four-day message fits the trip (owner, 28 Dec 2026, the sales plan). "The groups are filling fast, the
   departure is guaranteed, we start ticketing in the coming days" went to people who want next summer, and to
   one who wants January 2028. A trip four months ahead or more has its own words, and nobody is written to
   while the agent has a day set to talk to them. */
import { describe, it, expect } from 'vitest';
import { travelMonths, farMonths, monthsHe, monthsEn } from '../api/_lib/travel-month.js';
import { followUpText, msgFollowUp } from '../api/_lib/followup.js';
import { followUpTextEn } from '../api/_lib/lead-en.js';
import { followUpDue, talkAhead } from '../api/lead-messaging.js';

const TODAY = '2026-12-28';
const log = months => `[27 Dec, 15:08] Programme emailed\n[27 Dec, 15:08] Programme sent · טיפוס + 3 ימי ספארי · 3 departures (${months})\nSent text: היי דנה\n[27 Dec, 15:07] Call summary: יעדכן`;
const lead = (months, extra = {}) => ({ Name: 'דנה כהן', Expedition: 'Kilimanjaro', 'Activity Log': months ? log(months) : '', ...extra });

describe('when the lead wants to travel', () => {
  it('is what the last programme said, in both ways the log wrote it', () => {
    expect(travelMonths(lead('06/2027, 07/2027'))).toEqual(['2027-06', '2027-07']);
    expect(travelMonths(lead('2027-07, 2027-06'))).toEqual(['2027-06', '2027-07']);
    expect(travelMonths({ 'Activity Log': `${log('01/2027')}\n${log('2027-09')}` })).toEqual(['2027-01']);   // the newest line is first
  });
  it('without a programme, the month chosen in the form, in Hebrew or English', () => {
    expect(travelMonths({ 'Preferred Month': 'יולי 2027' })).toEqual(['2027-07']);
    expect(travelMonths({ 'Preferred Month': 'July 2027' })).toEqual(['2027-07']);
    expect(travelMonths({ 'Preferred Month': 'גמיש / טרם החלטתי' })).toEqual([]);
  });
  it('is far only when every month is four months ahead or more', () => {
    expect(farMonths(lead('06/2027, 07/2027'), TODAY)).toEqual(['2027-06', '2027-07']);
    expect(farMonths(lead('02/2027, 06/2027'), TODAY)).toEqual([]);
    expect(farMonths(lead('03/2027'), TODAY)).toEqual([]);
    expect(farMonths(lead('04/2027'), TODAY)).toEqual(['2027-04']);
    expect(farMonths(lead('01/2028'), TODAY)).toEqual(['2028-01']);
    expect(farMonths(lead(''), TODAY)).toEqual([]);
  });
  it('reads as people say it', () => {
    expect(monthsHe(['2027-06'])).toBe('ביוני 2027');
    expect(monthsHe(['2027-06', '2027-07', '2027-08'])).toBe('ביוני, ביולי ובאוגוסט 2027');
    expect(monthsHe(['2027-10', '2028-01'])).toBe('באוקטובר 2027 ובינואר 2028');
    expect(monthsEn(['2027-06', '2027-07'])).toBe('June and July 2027');
  });
});

describe('the message', () => {
  it('a near trip gets the words it always got', () => {
    expect(followUpText(lead('01/2027, 02/2027'), TODAY)).toBe(msgFollowUp('דנה כהן', 'Kilimanjaro'));
    expect(followUpText(lead(''), TODAY)).toBe(msgFollowUp('דנה כהן', 'Kilimanjaro'));
  });
  it('a far trip gets what was discussed and one easy question, and no hurry', () => {
    const t = followUpText(lead('06/2027, 07/2027'), TODAY);
    expect(t).toBe('היי דנה, מה שלומך? 🙂\n\nדיברנו על הטיפוס לקילימנג׳רו ביוני וביולי 2027. ההרשמה כבר פתוחה, ואפשר לבחור תאריך בנחת 🏔️\n\nאיזה חודש הכי נוח לך?');
    expect(t).not.toMatch(/מתמלא|כרטוס|מובטחת|רלוונטי|—|–/);
    expect(followUpText(lead('01/2028'), TODAY)).toContain('תחילת החודש או סוף החודש?');
  });
  it('and the same in English', () => {
    const t = followUpTextEn({ ...lead('06/2027, 07/2027'), Name: 'John Smith' }, TODAY);
    expect(t).toContain('Hi John, how are you?');
    expect(t).toContain('in June and July 2027');
    expect(t).not.toMatch(/filling|guaranteed/);
  });
});

describe('the agent has a day set to talk', () => {
  const now = Date.parse('2026-12-28T10:00:00Z');
  const f = extra => ({ Stage: 'Call Done', 'Call Done At': '2026-12-22T10:00:00Z', 'Stage Changed At': '2026-12-22T10:00:00Z', ...extra });
  it('then the automatic message waits, and goes when the day has passed', () => {
    expect(followUpDue(f({}), now, TODAY)).toBe(true);
    expect(followUpDue(f({ Task: 'שיחה שנייה', 'Task Due': '2026-12-30' }), now, TODAY)).toBe(false);
    expect(followUpDue(f({ Task: 'שיחה שנייה', 'Task Due': '2026-12-28' }), now, TODAY)).toBe(false);
    expect(followUpDue(f({ Task: 'שיחה שנייה', 'Task Due': '2026-12-27' }), now, TODAY)).toBe(true);
  });
  it('a date with no reminder is nothing to wait for', () => { expect(talkAhead({ 'Task Due': '2026-12-30' }, TODAY)).toBe(false); });
});
