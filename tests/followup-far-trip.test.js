/* The four-day message fits the trip (owner, 28 Dec 2026, the sales plan). "The groups are filling fast, the
   departure is guaranteed, we start ticketing in the coming days" went to people who want next summer, and to
   one who wants January 2028. A trip four months ahead or more has its own words, and nobody is written to
   while the agent has a day set to talk to them.
   And the words are held against the real departures (owner, the same day): a lead of Elbrus in July was asked
   "the beginning of the month or the end of it?" when July has one group, on the 13th. */
import { describe, it, expect } from 'vitest';
import { travelMonths, programmeDates, monthsHe, monthsEn } from '../api/_lib/travel-month.js';
import { followUpText, followUpPlan, openDepartures, msgFollowUp } from '../api/_lib/followup.js';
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
  it('and the very dates that stood in the text, over a month and over a year too', () => {
    const f = { Expedition: 'Kilimanjaro', 'Activity Log': '[27 Dec, 15:08] Programme sent · טיפוס · 3 departures (06/2027, 07/2027, 12/2027)\nSent text: היי דנה | שולחים לך תכנית מפורטת לטיפוס הר קילימנג׳רו בטנזניה | תאריכים לטיפוס 🗓️ | 13-22/07/27: טיפוס | 25/06-06/07/27: טיפוס | 26/12-06/01/28: טיפוס | עלות' };
    expect(programmeDates(f)).toEqual(['2027-06-25', '2027-07-13', '2027-12-26']);
  });
  it('a programme of another mountain says nothing about this trip', () => {
    const ebc = '[24 Dec, 18:25] Programme sent · טרק · 1 departures (09/2027)\nSent text: היי | תכנית מפורטת לטרק אוורסט בייס קמפ וגוקיו בנפאל | 12-30/09/27: טרק';
    const kili = '[23 Dec, 11:35] Programme sent · טיפוס · 1 departures (06/2027)\nSent text: היי | תכנית מפורטת לטיפוס הר קילימנג׳רו בטנזניה | 02-12/06/27: טיפוס';
    expect(travelMonths({ Expedition: 'Kilimanjaro', 'Activity Log': `${ebc}\n${kili}` })).toEqual(['2027-06']);
    expect(travelMonths({ Expedition: 'Everest Base Camp', 'Activity Log': `${ebc}\n${kili}` })).toEqual(['2027-09']);
    expect(travelMonths({ Expedition: 'Kilimanjaro (Religious)', 'Activity Log': kili, 'Preferred Month': 'אוגוסט 2027' })).toEqual(['2027-08']);
  });
  it('dates taken out of the text by hand: the month the customer asked for comes first', () => {
    const f = { Expedition: 'Annapurna', 'Preferred Month': 'ספטמבר 2027', 'Activity Log': '[27 Dec, 11:33] Programme sent · טרק · 1 departures (10/2027) · text edited by hand\nSent text: היי | תכנית מפורטת לטרק סובב אנאפורנה בנפאל | נשלח בקרוב תאריך' };
    expect(travelMonths(f)).toEqual(['2027-09']);
    expect(travelMonths({ ...f, 'Preferred Month': '' })).toEqual(['2027-10']);
  });
  it('reads as people say it', () => {
    expect(monthsHe(['2027-06'])).toBe('ביוני 2027');
    expect(monthsHe(['2027-06', '2027-07', '2027-08'])).toBe('ביוני, ביולי ובאוגוסט 2027');
    expect(monthsHe(['2027-10', '2028-01'])).toBe('באוקטובר 2027 ובינואר 2028');
    expect(monthsEn(['2027-06', '2027-07'])).toBe('June and July 2027');
  });
});

describe('the message', () => {
  /* A departure has a row per package, both with the count of the whole group, as buildDepartures gives them. */
  const dep = (group, day, count, event = 'Kilimanjaro', cap = 15) => ({ fields: { Event: event, 'Group Name': group, Departure: day, Capacity: cap }, count });
  const SEATS = [
    dep('Kili_12_01_27', '2027-01-12', 9), dep('Kili_10_02_27', '2027-02-10', 4),
    dep('Kili_02_06_27', '2027-06-02', 0), dep('Kili_20_06_27', '2027-06-20', 0),
    dep('Kili_01_07_27', '2027-07-01', 3), dep('Kili_01_07_27', '2027-07-01', 3, 'Kilimanjaro_with_Safari'), dep('Kili_10_07_27', '2027-07-10', 3), dep('Kili_19_07_27', '2027-07-19', 1),
    dep('Kili_02_08_27', '2027-08-02', 0), dep('Kili_20_08_27', '2027-08-20', 1), dep('Kili_20_08_27', '2027-08-20', 1, 'Kilimanjaro_with_Safari'),
    dep('Kili_20_08_27_R', '2027-08-20', 9, 'Kilimanjaro_Kosher'),
    dep('Elb_15_06_27', '2027-06-15', 0, 'Elbrus', 12), dep('Elb_13_07_27', '2027-07-13', 0, 'Elbrus', 12), dep('Elb_03_08_27', '2027-08-03', 7, 'Elbrus', 12),
    dep('Eth_17_01_27', '2027-01-17', 21, 'Ethiopia', 21), dep('Eth_05_12_27', '2027-12-05', 0, 'Ethiopia'), dep('Eth_26_12_27', '2027-12-26', 0, 'Ethiopia_with_Tribes'),
  ];
  const elbrus = (months, extra) => ({ ...lead(months, extra), Expedition: 'Elbrus' });
  const PRESS = 'ההרשמה כבר פתוחה ומספר המקומות בכל קבוצה מוגבל, אז כדאי לשריין מקום כבר עכשיו 🏔️';

  it('one group in that month: its date, and whether it suits', () => {
    expect(followUpText(elbrus('07/2027'), TODAY, SEATS)).toBe(`היי דנה, מה שלומך? 🙂\n\nדיברנו על הטיפוס לאלברוס ביולי 2027. ${PRESS.replace('בכל קבוצה', 'בקבוצה')}\n\nהקבוצה שלנו יוצאת ב-13/07/2027. התאריך הזה מתאים לך?`);
  });
  it('a few dates: the dates themselves', () => {
    expect(followUpText(elbrus('06/2027, 07/2027, 08/2027'), TODAY, SEATS)).toContain('התאריכים שלנו הם 15/06/2027, 13/07/2027 ו-03/08/2027. איזה תאריך הכי נוח לך?');
    expect(followUpText(lead('08/2027'), TODAY, SEATS)).toContain('התאריכים שלנו הם 02/08/2027 ו-20/08/2027. איזה תאריך');
  });
  it('many dates over a few months: which month', () => {
    const t = followUpText(lead('06/2027, 07/2027'), TODAY, SEATS);
    expect(t).toBe('היי דנה, מה שלומך? 🙂\n\nדיברנו על הטיפוס לקילימנג׳רו ביוני וביולי 2027. ההרשמה כבר פתוחה והמקומות מתחילים להתמלא, אז כדאי לשריין מקום כבר עכשיו 🏔️\n\nאיזה חודש הכי נוח לך?');
    expect(t).not.toMatch(/בנחת|כרטוס|מובטחת|רלוונטי|—|–/);
  });
  it('a trek is "טרק סובב אנאפורנה", with no ה; and a customer who got every month is not read the calendar', () => {
    const act = [dep('ACT_12_09_27', '2027-09-12', 0, 'Annapurna_Circut', 10)];
    expect(followUpText({ ...lead('09/2027'), Expedition: 'Annapurna' }, TODAY, act)).toContain('דיברנו על טרק סובב אנאפורנה בספטמבר 2027.');
    const all = ['06', '07', '08', '09', '10'].map(m => dep(`K${m}`, `2027-${m}-02`, 0));
    expect(followUpText(lead('06/2027, 07/2027, 08/2027, 09/2027, 10/2027'), TODAY, all)).toContain('דיברנו על הטיפוס לקילימנג׳רו. ההרשמה');
  });
  it('never the beginning or the end of the month', () => {
    for (const f of [elbrus('07/2027'), lead('07/2027'), lead('01/2028'), lead('06/2027, 07/2027, 08/2027')]) expect(followUpText(f, TODAY, SEATS)).not.toMatch(/תחילת החודש|סוף החודש/);
  });
  it('the very dates of the programme they got, not the whole month', () => {
    const f = { Name: 'דנה כהן', Expedition: 'Kilimanjaro', 'Activity Log': '[27 Dec, 15:08] Programme sent · טיפוס · 1 departures (07/2027)\nSent text: היי דנה | תכנית מפורטת לטיפוס הר קילימנג׳רו בטנזניה | 01-11/07/27: טיפוס + 3 ימי ספארי' };
    expect(followUpText(f, TODAY, SEATS)).toContain('הקבוצה שלנו יוצאת ב-01/07/2027.');
  });
  it('a month with no group: the nearest dates that are open, and the month is not repeated', () => {
    const t = followUpText(elbrus('', { 'Preferred Month': 'אפריל 2027' }), TODAY, SEATS);
    expect(t).toContain('דיברנו על הטיפוס לאלברוס. ההרשמה כבר פתוחה');
    expect(t).toContain('התאריכים שלנו הם 15/06/2027, 13/07/2027 ו-03/08/2027.');
    expect(t).not.toContain('אפריל');
  });
  it('a group that is full is not offered', () => {
    const t = followUpText({ ...lead('01/2027'), Expedition: 'Ethiopia' }, TODAY, SEATS);
    expect(t).toContain('התאריכים שלנו הם 05/12/2027 ו-26/12/2027.');
    expect(t).not.toMatch(/ינואר|מובטחת/);
  });
  it('a near trip gets the words it always got', () => {
    expect(followUpText(lead('01/2027, 02/2027'), TODAY, SEATS)).toBe(msgFollowUp('דנה כהן', 'Kilimanjaro'));
    expect(followUpText(lead(''), TODAY, SEATS)).toBe(msgFollowUp('דנה כהן', 'Kilimanjaro'));
  });
  it('nobody knows when, and the trip only leaves in the summer: not "we start ticketing in the coming days"', () => {
    const t = followUpText(elbrus(''), TODAY, SEATS);
    expect(t).not.toMatch(/כרטוס|מובטחת/);
    expect(t).toContain('15/06/2027');
  });
  it('no open departure, or departures that could not be read: no message', () => {
    expect(followUpText({ ...lead('07/2027'), Expedition: 'Scardus' }, TODAY, SEATS)).toBe('');
    expect(followUpText(lead('07/2027'), TODAY, null)).toBe('');
    expect(followUpTextEn(lead('07/2027'), TODAY, null)).toBe('');
  });
  it('"filling" only where two people are registered, a group counted once', () => {
    expect(followUpPlan(lead('08/2027'), TODAY, SEATS).filling).toBe(false);   // one person, in two rows; the kosher group is not this trip
    expect(followUpPlan(elbrus('08/2027'), TODAY, SEATS).filling).toBe(true);
    expect(followUpText(lead('08/2027'), TODAY, SEATS)).toContain(PRESS);
    expect(openDepartures('Kilimanjaro', SEATS, TODAY).filter(d => d.day === '2027-07-01')).toEqual([{ day: '2027-07-01', count: 3 }]);
  });
  it('and the same in English', () => {
    const f = { ...lead('06/2027, 07/2027'), Name: 'John Smith' };
    const t = followUpTextEn(f, TODAY, SEATS);
    expect(t).toContain('Hi John, how are you?');
    expect(t).toContain('in June and July 2027');
    expect(t).toContain('the places are starting to fill');
    expect(t).toContain('Which month suits you best?');
    expect(t).not.toMatch(/guaranteed|own time/);
    const one = followUpTextEn({ ...elbrus('07/2027'), Name: 'John Smith' }, TODAY, SEATS);
    expect(one).toContain('the number of places in the group is limited');
    expect(one).toContain('Our group leaves on 13/07/2027. Does that date suit you?');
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
