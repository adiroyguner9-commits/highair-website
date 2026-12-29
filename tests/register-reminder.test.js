/* Paid Deposit A, and a day later still not registered in the app: one WhatsApp, in the
   words the owner sent by hand on 20 Dec 2026, with the registration link. */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

process.env.CRON_SECRET = 'cron-secret';
process.env.AIRTABLE_BASE = 'appTEST';
process.env.AIRTABLE_TOKEN = 'tok';
process.env.GREENAPI_INSTANCE = '7107596827';
process.env.GREENAPI_TOKEN = 'gtok';

const { default: handler } = await import('../api/lead-messaging.js');
const { isRegistered, tripOf, msgRegisterReminder } = await import('../api/_lib/register-reminder.js');
const { msgRegisterReminderEn } = await import('../api/_lib/lead-en.js');

const PAID = '2026-12-22T08:00:00.000Z';            // Tuesday 10:00 Israel
const lead = (id, extra = {}) => ({ id, fields: {
  Name: 'ניסים אלקובי', Phone: '+972501234567', Email: 'n@x.com', Stage: 'Deposit A Paid', Expedition: 'Kilimanjaro',
  'Stage Changed At': PAID, 'Last Modified': PAID, 'Deposit A Notified': true, 'Activity Log': '[22 Dec, 10:00] closed', ...extra } });
const file = (fields, createdTime = '2026-12-22T09:00:00.000Z') => ({ id: 'recC', createdTime, fields });

let rows, customers, welcomed, paused, green, sent, patches, customersDown, customerReads;
beforeEach(() => {
  rows = []; customers = []; welcomed = null; paused = false; green = 200; sent = []; patches = []; customersDown = false; customerReads = 0;
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-23T08:05:00Z'));   // Wednesday 10:05 Israel, a day and five minutes later
  const ok = records => new Response(JSON.stringify({ records }), { status: 200 });
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const u = decodeURIComponent(String(url)), get = !init.method || init.method === 'GET';
    if (/green-?api\.com/.test(u)) {
      if (green !== 200) return new Response('{"error":"no"}', { status: green });
      sent.push(JSON.parse(init.body)); return new Response('{"idMessage":"BAE5"}', { status: 200 });
    }
    if (u.includes('/Website Leads')) {
      if (!get) { patches.push({ id: u.split('/').pop(), ...JSON.parse(init.body).fields }); return new Response('{}', { status: 200 }); }
      return ok(u.includes("{Stage}='Deposit A Paid',IS_AFTER") ? rows : []);
    }
    if (u.includes('/Outbox') && get) return ok(!welcomed || welcomed.some(id => u.includes(id)) ? [{ id: 'o', fields: {} }] : []);
    if (u.includes('/AppContent') && u.includes('register_reminder_paused')) return ok(paused ? [{ id: 'a', fields: { Value: '1' } }] : []);
    if (/\/Customers\?/.test(u)) { customerReads++; return customersDown ? new Response('{}', { status: 503 }) : ok(customers); }
    return ok([]);
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const run = () => new Promise(resolve => {
  const res = { setHeader() {}, status() { return res; }, json(b) { resolve(b); return res; }, end() { resolve(); return res; } };
  handler({ method: 'GET', headers: { authorization: 'Bearer cron-secret' } }, res);
});
const flags = () => patches.filter(p => 'Register Reminder' in p).map(p => [p.id, p['Register Reminder']]);

describe('the registration reminder', () => {
  it('a day after the deposit, with no registration: one message, the link, the flag first, a line on the card', async () => {
    rows = [lead('recN')];
    const b = await run();
    expect(b.registerReminder).toMatchObject({ sent: 1 });
    expect(sent).toEqual([{ chatId: '972501234567@c.us', message: 'היי ניסים, בוקר טוב 🙂\n\nתזכורת להשלמת ההרשמה בלינק כדי שנוכל להתקדם בתהליך 👇🏼\nhttps://app.highair-expeditions.com/register' }]);
    expect(patches[0]).toEqual({ id: 'recN', 'Register Reminder': 'Sent' });
    expect(patches[1]['Activity Log']).toMatch(/^\[.+\] Registration reminder WhatsApp sent \(auto\)\n\[22 Dec, 10:00\] closed$/);
  });
  /* Owner, 29 Dec 2026: "שזה יתנהג בדיוק כמו שזה היה עד היום במקדמה שלב א׳, רק שיש שלב אחד לפני". */
  it('a held place is reminded in the same words, a day after its message, with its own link', async () => {
    const held = o => lead('recH', { Stage: 'Awaiting Deposit A', 'Stage Changed At': '2026-11-20T08:00:00Z', Hold: JSON.stringify({ paid: '2026-12-21', seats: 2, told: '2026-12-22', files: [], ...o }) });
    rows = [held({ told: undefined })]; await run(); expect(sent).toEqual([]);
    rows = [held({ files: ['recC'] })]; await run(); expect(sent).toEqual([]); expect(flags()).toEqual([['recH', 'Registered']]);
    rows = [held()]; await run();
    expect(sent.map(s => s.message)).toEqual(['היי ניסים, בוקר טוב 🙂\n\nתזכורת להשלמת ההרשמה בלינק כדי שנוכל להתקדם בתהליך 👇🏼\nhttps://app.highair-expeditions.com/register?hold=recH']);
  });
  it('whoever registered is stamped and never written to', async () => {
    rows = [lead('recN')]; customers = [file({ Phone: '050-123-4567', Event: 'Kilimanjaro_with_Safari', Departure: '2027-10-13' })];
    await run();
    expect(sent).toEqual([]); expect(flags()).toEqual([['recN', 'Registered']]);
  });
  it('not before a day has passed, not after a week, not twice, and not a deal from before it was built', async () => {
    rows = [
      lead('recYoung', { 'Stage Changed At': '2026-12-22T09:00:00.000Z' }),
      lead('recOld', { 'Stage Changed At': '2026-12-16T07:50:00.000Z' }),
      lead('recDone', { 'Register Reminder': 'Sent', Phone: '+972500000009' }),
      lead('recReg', { 'Register Reminder': 'Registered' }),
    ];
    await run();
    expect(sent).toEqual([]); expect(flags()).toEqual([]); expect(customerReads).toBe(0);
  });
  it('in the evening and on the weekend it waits, and Sunday at nine it goes', async () => {
    rows = [lead('recN')];
    vi.setSystemTime(new Date('2026-12-23T18:30:00Z')); await run();   // 20:30
    vi.setSystemTime(new Date('2026-12-25T13:30:00Z')); await run();   // Friday 15:30
    vi.setSystemTime(new Date('2026-12-26T10:00:00Z')); await run();   // Saturday noon
    expect(sent).toEqual([]);
    vi.setSystemTime(new Date('2026-12-27T07:01:00Z')); await run();   // Sunday 09:01
    expect(sent).toHaveLength(1);
  });
  it('Israel, Sinai and the email-only sites are skipped, like the welcome itself', async () => {
    rows = [lead('rec1', { Expedition: 'Sinai' }), lead('rec2', { Expedition: 'טיולים בישראל' }), lead('rec3', { Language: 'German' })];
    await run();
    expect(sent).toEqual([]); expect(flags()).toEqual([]);
  });
  it('a deal whose welcome was never sent stays silent, and costs no read of the customers', async () => {
    rows = [lead('recN')]; welcomed = [];
    await run();
    expect(sent).toEqual([]); expect(customerReads).toBe(0);
  });
  it('a card someone touched in the last hour waits', async () => {
    rows = [lead('recN', { 'Last Modified': '2026-12-23T07:40:00.000Z' })];
    await run();
    expect(sent).toEqual([]);
  });
  it('a refused send is released and not called sent', async () => {
    rows = [lead('recN')]; green = 466;
    const b = await run();
    expect(b.registerReminder).toMatchObject({ sent: 0, failed: 1 });
    expect(flags()).toEqual([['recN', 'Sent'], ['recN', null]]);
  });
  it('a family on one phone gets one message', async () => {
    rows = [lead('rec1'), lead('rec2', { Name: 'ג׳ודי אלקובי' })];
    await run();
    expect(sent).toHaveLength(1); expect(flags()).toEqual([['rec1', 'Sent'], ['rec2', 'Sent']]);
  });
  it('when the customers cannot be read, nobody is written to', async () => {
    rows = [lead('recN')]; customersDown = true;
    const b = await run();
    expect(sent).toEqual([]); expect(flags()).toEqual([]);
    expect(b.errors.join()).toContain('registerReminder');
  });
  it('its own switch stops it', async () => {
    rows = [lead('recN')]; paused = true;
    const b = await run();
    expect(sent).toEqual([]); expect(b.registerReminder.held).toBe('paused');
  });
});

describe('who has registered', () => {
  const L = lead('recN'), today = '2026-12-23';
  const old = '2026-01-05T09:00:00.000Z';
  it('the same phone or email, or the same name on another phone', () => {
    expect(isRegistered(L, [file({ Phone: '0501234567' })], 1, today)).toBe(true);
    expect(isRegistered(L, [file({ Phone: '0529999999', Email: 'N@x.com ' })], 1, today)).toBe(true);
    expect(isRegistered(L, [file({ Phone: '0529999999', 'Full Name Hebrew': 'ניסים  אלקובי' })], 1, today)).toBe(true);
    expect(isRegistered(L, [file({ Phone: '0529999999', 'Full Name Hebrew': 'מישהו אחר' })], 1, today)).toBe(false);
  });
  it('an old trip of a returning customer is not this registration', () => {
    expect(isRegistered(L, [file({ Phone: '0501234567', Event: 'Kilimanjaro', Departure: '2026-02-01' }, old)], 1, today)).toBe(false);
    expect(isRegistered(L, [file({ Phone: '0501234567', Event: 'Elbrus', Departure: '2027-07-01' }, old)], 1, today)).toBe(false);
    expect(isRegistered(L, [file({ Phone: '0501234567', Event: 'Kilimanjaro_Kosher_with_Safari', Departure: '2027-07-01' }, old)], 1, today)).toBe(true);
  });
  it('two paid on one phone and one registered: the other is still missing', () => {
    const judi = [file({ Phone: '0501234567', 'Full Name Hebrew': 'ג׳ודי אלקובי' })];
    expect(isRegistered(L, judi, 2, today)).toBe(false);
    expect(isRegistered(lead('recJ', { Name: 'ג׳ודי אלקובי' }), judi, 2, today)).toBe(true);
  });
  it('a lead and a customer file name the trip the same way', () => {
    for (const [a, b] of [['Kilimanjaro Kosher', 'Kilimanjaro_Kosher_with_Safari'], ['Everest Base Camp', 'EBC + Gokyo'], ['Annapurna', 'Annapurna_Circut_Kosher'],
      ['Manaslu', 'Manaslu_Circut'], ['Safari', 'Safari 7 Days'], ['Ethiopia', 'Ethiopia_with_Tribes'], ['Swiss Alps', 'Swiss_Alps'], ['Mestia Ushguli', 'Mestia_Ushguli'], ['Toubkal', 'Toubkal'], ['Peaks of Balkan', 'Peaks_of_Balkan'],
      ['Mera Peak', 'Mera_Peak'], ['Olympus', 'Olympus'], ['Lenin Peak', 'Lenin_Peak']]) expect([a, tripOf(a)]).toEqual([a, tripOf(b)]);
  });
});

describe('the words', () => {
  it('greets by the hour, and a name it cannot write in Hebrew is left out', () => {
    expect(msgRegisterReminder('ג׳יל רודריגז', 9 * 60)).toMatch(/^היי ג׳יל, בוקר טוב 🙂\n\nתזכורת/);
    expect(msgRegisterReminder('ג׳יל רודריגז', 13 * 60)).toMatch(/^היי ג׳יל, צהריים טובים 🙂\n\nתזכורת/);
    expect(msgRegisterReminder('ג׳יל רודריגז', 17 * 60)).toMatch(/^היי ג׳יל, אחה״צ טובים 🙂\n\nתזכורת/);
    expect(msgRegisterReminder('ג׳יל רודריגז', 19 * 60)).toMatch(/^היי ג׳יל, ערב טוב 🙂\n\nתזכורת/);
    expect(msgRegisterReminder('Xqzw Abc', 9 * 60)).toMatch(/^היי, בוקר טוב 🙂\n\n/);
  });
  it('the English site\'s customer reads it in English', () => {
    expect(msgRegisterReminderEn('Jill Smith', 'https://x/register')).toBe('Hi Jill, how are you? 🙂\n\nA quick reminder to complete your registration here, so we can move ahead 👇🏼\nhttps://x/register');
  });
});
