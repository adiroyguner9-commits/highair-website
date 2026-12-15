/* A trip with no dates takes a waitlist, not a call, and the waitlist gets one email when dates
   open (owner, 15 Dec 2026: "יעדים שאין להם כרגע תאריך ... לא לתת להם לקבוע פגישה אלא רק להיכנס
   לרשימת המתנה והם יקבלו מייל ברגע שייפתחו תאריכים"). Made-up people only. */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { EXPS } from '../src/data/mockData.js';
import {
  waitlistTrip, tripOfLead, openedGroups, waitlistEmail, waitlistLogLine, WAITLIST_SKIP_STAGES, MAX_DATES,
} from '../api/_lib/waitlist.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const exp = slug => EXPS.find(e => e.slug === slug);
const TODAY = '2026-12-15';
const group = (Event, Departure, createdTime, extra = {}) => ({ createdTime, fields: { Event, Departure, ...extra } });

describe('which trip a waitlist lead is on', () => {
  it('reads the Hebrew name from the Source, without what follows it', () => {
    expect(waitlistTrip('Waitlist - טיפוס למנסלו')).toBe('טיפוס למנסלו');
    expect(waitlistTrip('Waitlist - טיפוס לקילימנג׳רו · קבוצת נשים (עדי טנא)')).toBe('טיפוס לקילימנג׳רו');
    expect(waitlistTrip('Expedition Page - טיפוס למנסלו')).toBe('');
  });
  it('the Manaslu climb and the Manaslu trek are two trips', () => {
    expect(tripOfLead({ Source: 'Waitlist - טיפוס למנסלו' }).slug).toBe('manaslu');
    expect(tripOfLead({ Source: 'Waitlist - טרק סובב מנסלו' }).slug).toBe('manaslu-circuit');
  });
  it('an older name of the trip still finds its page', () => {
    expect(tripOfLead({ Source: 'Waitlist - טרק לפסגת האולימפוס' }).slug).toBe('olympus');
  });
  it('a teaser has no page and no dates: no match', () => {
    expect(tripOfLead({ Source: 'Waitlist - טיפוס למון בלאן' })).toBe(null);
  });
});

describe('which dates count as opened', () => {
  const kili = exp('kilimanjaro');
  const joined = '2026-12-01T10:00:00.000Z';
  it('a group the site shows, created after the lead joined', () => {
    const rows = [
      group('Kilimanjaro', '2027-03-05', '2026-12-10T08:00:00.000Z', { Return: '2027-03-14' }),
      group('Kilimanjaro_with_Safari', '2027-03-05', '2026-12-10T08:00:00.000Z'),   // same day: one row
      group('Kilimanjaro', '2027-04-02', '2026-11-01T08:00:00.000Z'),               // there before the lead
      group('Kilimanjaro', '2027-05-07', '2026-12-10T08:00:00.000Z', { Hidden: true }), // a private group
      group('Kilimanjaro', '2026-12-20', '2026-12-10T08:00:00.000Z'),               // under 14 days
      group('Elbrus', '2027-06-15', '2026-12-10T08:00:00.000Z'),                    // another trip
    ];
    expect(openedGroups(kili, rows, joined, TODAY)).toEqual([{ departure: '2027-03-05', returnDate: '2027-03-14' }]);
  });
  it('Sinai is joinable up to the day, like its page', () => {
    const rows = [group('Sinai', '2026-12-18', '2026-12-10T08:00:00.000Z')];
    expect(openedGroups(exp('sinai'), rows, joined, TODAY)).toHaveLength(1);
  });
  it('a trip page with no Airtable event has nothing to open', () => {
    expect(openedGroups(exp('manaslu'), [group('Manaslu_Circut', '2027-04-02', '2026-12-10T08:00:00.000Z')], joined, TODAY)).toEqual([]);
  });
  it('a customer, a cancelled card and a lost one are not written to', () => {
    for (const s of ['Deposit A Paid', 'Cancelled', 'Not Relevant']) expect(WAITLIST_SKIP_STAGES.has(s)).toBe(true);
    for (const s of ['New Lead', 'No Answer', 'Call Scheduled']) expect(WAITLIST_SKIP_STAGES.has(s)).toBe(false);
  });
});

describe('the email', () => {
  const groups = [{ departure: '2027-03-05' }, { departure: '2027-04-02' }];
  it('Hebrew: the trip, the dates day first, the page, one emoji at the end of the subject', () => {
    const { subject, html } = waitlistEmail({ fields: { Name: 'דנה לוי', Language: 'Hebrew' }, exp: exp('olympus'), groups });
    expect(subject).toBe(`נפתחו תאריכים ל${exp('olympus').nameHe} 🗓️`);
    expect(html).toContain('שלום דנה,');
    expect(html).toContain('05/03/2027');
    expect(html).toContain('02/04/2027');
    expect(html).toContain('https://www.highair-expeditions.com/expedition/olympus?utm_source=waitlist');
    expect(html).toContain('זה המייל היחיד שיישלח על כך');
    expect(html).not.toMatch(/[–—]/);
  });
  it('English for a lead of the English site, on its own site', () => {
    const { subject, html } = waitlistEmail({ fields: { Name: 'Dana Levi', Language: 'English' }, exp: exp('olympus'), groups });
    expect(subject).toMatch(/^Dates Are Open for .+ 🗓️$/u);
    expect(html).toContain('Hi Dana,');
    expect(html).toContain('https://en.highair-expeditions.com/expedition/olympus');
    expect(html).not.toMatch(/[֐-׿]{3}/);
  });
  it('a long list stops at a few dates and points to the page', () => {
    const many = Array.from({ length: MAX_DATES + 3 }, (_, i) => ({ departure: `2027-0${(i % 9) + 1}-10` }));
    const { html } = waitlistEmail({ fields: { Name: 'דנה' }, exp: exp('kilimanjaro'), groups: many });
    expect(html).toContain('ועוד 3 תאריכים בעמוד המסע');
  });
  it('the card says it was sent, with the dates', () => {
    expect(waitlistLogLine(groups, new Date('2026-12-15T07:15:00Z'))).toMatch(/Waitlist email sent: dates opened \(05\/03\/2027, 02\/04\/2027\)$/);
  });
});

describe('the daily run', () => {
  const calls = [];
  let lead;
  beforeEach(() => {
    calls.length = 0;
    process.env.CRON_SECRET = 'secret';
    process.env.AIRTABLE_TOKEN = 't';
    process.env.AIRTABLE_BASE = 'appX';
    process.env.RESEND_API_KEY = 'r';
    lead = { id: 'recLEAD', createdTime: '2026-12-01T10:00:00.000Z', fields: { Name: 'דנה לוי', Email: 'dana@example.com', Source: 'Waitlist - טרק לאולימפוס', Stage: 'New Lead', 'Activity Log': '[01 Dec] older line' } };
    vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
      const u = String(url);
      calls.push({ url: u, opts });
      const json = body => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) });
      if (u.includes('AppContent')) return json({ records: [] });
      if (u.includes('Website%20Leads') && !opts.method) return json({ records: [lead] });
      if (u.includes('/Groups')) return json({ records: [group('Olympus', '2027-06-10', '2026-12-12T08:00:00.000Z')] });
      return json({ id: 'ok' });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const run = async (query = {}) => {
    const { default: handler } = await import('../api/waitlist-notify.js');
    let out;
    const res = { status() { return this; }, json(b) { out = b; return this; } };
    await handler({ headers: { authorization: 'Bearer secret' }, query }, res);
    return out;
  };

  it('claims the card, sends one email, and writes the line on the card', async () => {
    const out = await run();
    expect(out).toMatchObject({ due: 1, sent: 1, failed: 0 });
    const patches = calls.filter(c => c.opts.method === 'PATCH').map(c => JSON.parse(c.opts.body).fields);
    expect(patches[0]).toEqual({ 'Waitlist Notified': expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    expect(patches[1]['Activity Log']).toMatch(/^\[.+\] Waitlist email sent: dates opened \(10\/06\/2027\)\n\[01 Dec\] older line$/);
    const mail = calls.find(c => c.url.includes('resend'));
    expect(JSON.parse(mail.opts.body)).toMatchObject({ to: ['dana@example.com'], subject: expect.stringContaining('🗓️') });
  });
  it('reads only the leads not yet told', async () => {
    await run();
    const read = calls.find(c => c.url.includes('Website%20Leads') && !c.opts.method);
    expect(decodeURIComponent(read.url)).toContain("NOT({Waitlist Notified})");
  });
  it('dry run: who would get it, nothing sent or written', async () => {
    const out = await run({ dry: '1' });
    expect(out.due).toEqual([expect.objectContaining({ id: 'recLEAD', page: 'olympus', dates: ['2027-06-10'] })]);
    expect(calls.some(c => c.opts.method === 'PATCH' || c.url.includes('resend'))).toBe(false);
  });
  it('a failed send gives the card back for the next day', async () => {
    const ok = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (url, opts) => (String(url).includes('resend') ? { ok: false, status: 500, text: async () => 'down' } : ok(url, opts))));
    const out = await run();
    expect(out).toMatchObject({ sent: 0, failed: 1 });
    const patches = calls.filter(c => c.opts.method === 'PATCH').map(c => JSON.parse(c.opts.body).fields);
    expect(patches).toEqual([{ 'Waitlist Notified': expect.any(String) }, { 'Waitlist Notified': null }]);
  });
  it('a lead already a customer is not written to', async () => {
    lead.fields.Stage = 'Deposit A Paid';
    const out = await run();
    expect(out).toMatchObject({ due: 0, sent: 0 });
  });
  it('refuses without the cron secret, and runs every morning', async () => {
    const { default: handler } = await import('../api/waitlist-notify.js');
    let code;
    await handler({ headers: {}, query: {} }, { status(c) { code = c; return this; }, json() { return this; } });
    expect(code).toBe(401);
    expect(JSON.parse(read('vercel.json')).crons).toContainEqual({ path: '/api/waitlist-notify', schedule: '15 7 * * *' });
  });
});

describe('no call for a waitlist', () => {
  it('the trip page: a trip with no dates (once they loaded) or a waitlist button is a waitlist lead with no calendar after it', () => {
    const d = read('src/components/web_v2/ExpeditionDetail.jsx');
    expect(d).toContain('const waitlistMode = isWaitlist || (noDates && datesKnown);');
    expect(d).toContain("const datesKnown = !hasAirtable || (!groupsLoading && !groupsError);");
    expect(d).toContain("'Source': (waitlistMode ? 'Waitlist - ' : 'Expedition Page - ')");
    expect(d).toContain('const callFollows = !waitlistMode && !isPayFlow');
    expect(d).toMatch(/\{waitlistMode \? \(\s*<div[^]*?נרשמתם לרשימת ההמתנה[^]*?\) : callSkipped/);
  });
  it('the booking WhatsApps skip a waitlist lead, in both nudges', () => {
    const m = read('api/lead-messaging.js');
    expect(m).toContain("const NOT_WAITLIST = `NOT(FIND('Waitlist',{Source}&'')),`;");
    expect(m.split('NOT_WAITLIST').length - 1).toBe(3);
  });
});
