/* The four-day message fits the trip (owner, 28 Dec 2026, the sales plan). "The groups are filling fast, the
   departure is guaranteed, we start ticketing in the coming days" went to people who want next summer, and to
   one who wants January 2028. A trip four months ahead or more has its own words, and nobody is written to
   while the agent has a day set to talk to them. */
import { describe, it, expect } from 'vitest';
import { travelMonths, farMonths, monthsHe, monthsEn } from '../api/_lib/travel-month.js';
import { followUpText, fillingUp, msgFollowUp } from '../api/_lib/followup.js';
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
  /* A departure has a row per package, both with the count of the whole group, as buildDepartures gives them. */
  const dep = (group, day, count, event = 'Kilimanjaro') => ({ fields: { Event: event, 'Group Name': group, Departure: day }, count });
  const SEATS = [
    dep('Kili_01_07_27', '2027-07-01', 3), dep('Kili_01_07_27', '2027-07-01', 3, 'Kilimanjaro_with_Safari'),
    dep('Kili_02_06_27', '2027-06-02', 0), dep('Kili_02_08_27', '2027-08-02', 0), dep('Kili_19_07_28', '2028-07-19', 1), dep('Kili_19_07_28', '2028-07-19', 1, 'Kilimanjaro_with_Safari'),
    dep('Kili_09_07_27_R', '2027-08-09', 9, 'Kilimanjaro_Kosher'), dep('Elb_03_08_27', '2027-08-03', 7, 'Elbrus'),
  ];
  it('a far trip where people are registered says the places are starting to fill, and asks one easy question', () => {
    const t = followUpText(lead('06/2027, 07/2027'), TODAY, SEATS);
    expect(t).toBe('היי דנה, מה שלומך? 🙂\n\nדיברנו על הטיפוס לקילימנג׳רו ביוני וביולי 2027. ההרשמה כבר פתוחה והמקומות מתחילים להתמלא, אז כדאי לשריין מקום כבר עכשיו 🏔️\n\nאיזה חודש הכי נוח לך?');
    expect(t).not.toMatch(/בנחת|כרטוס|מובטחת|רלוונטי|—|–/);
    expect(followUpText(lead('01/2028'), TODAY, SEATS)).toContain('תחילת החודש או סוף החודש?');
  });
  it('and where nobody is, or nobody could count, it presses with what is always true', () => {
    for (const seats of [SEATS, null, []]) {
      const t = followUpText(lead('08/2027'), TODAY, seats);
      expect(t).toContain('ההרשמה כבר פתוחה ומספר המקומות בכל קבוצה מוגבל, אז כדאי לשריין מקום כבר עכשיו');
      expect(t).not.toMatch(/מתחילים להתמלא|בנחת/);
    }
  });
  it('counts a group once, and only this trip in these months', () => {
    expect(fillingUp('Kilimanjaro', ['2027-07'], SEATS)).toBe(true);
    expect(fillingUp('Kilimanjaro', ['2028-07'], SEATS)).toBe(false);   // one person, in two rows
    expect(fillingUp('Kilimanjaro', ['2027-08'], SEATS)).toBe(false);   // the kosher group and Elbrus are not this trip
    expect(fillingUp('Elbrus', ['2027-08'], SEATS)).toBe(true);
  });
  it('and the same in English', () => {
    const f = { ...lead('06/2027, 07/2027'), Name: 'John Smith' };
    const t = followUpTextEn(f, TODAY, SEATS);
    expect(t).toContain('Hi John, how are you?');
    expect(t).toContain('in June and July 2027');
    expect(t).toContain('the places are starting to fill');
    expect(followUpTextEn(f, TODAY)).toContain('the number of places in each group is limited');
    expect(t).not.toMatch(/guaranteed|own time/);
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
