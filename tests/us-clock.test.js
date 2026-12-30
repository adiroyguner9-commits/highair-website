/* Leads from the USA and Canada, by their own clock (owner, 30 Dec 2026: "לידים מארהב צריך לתאם להם שיחות לפי שעון
   ארהב ולהתאים את השעות של ההודעות האוטומטיות"): the hours they are offered, what the confirmation, the reminder and the
   moved-call notice say, and when a message we start may go. The people and numbers are made up. */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

process.env.AIRTABLE_BASE = 'appTEST';
process.env.AIRTABLE_TOKEN = 'tok';
process.env.PUSH_HOOK_SECRET = 'hook';
process.env.CRON_SECRET = 'cron';
process.env.GREENAPI_INSTANCE = '7100000000';
process.env.GREENAPI_TOKEN = 'green';
process.env.RESEND_API_KEY = 're_test';

const { usZone, clockName, toTheirs, toIsrael, goodHours, callHours, theirWhen } = await import('../api/_lib/us-clock.js');
const { leadTimeZone, inLeadWindow, onOwnClock, msgBookedEn, msgReminderEn, msgRescheduleEn } = await import('../api/_lib/lead-en.js');
const { default: slots } = await import('../api/slots.js');
const { default: bookSlot, msgBooked } = await import('../api/book-slot.js');
const { default: sendReminders, eveReminder, msgReminder } = await import('../api/send-reminders.js');
const { msgReschedule } = await import('../api/notify-reschedule.js');
const { default: leadMessaging, msgNudge2 } = await import('../api/lead-messaging.js');

const NY = '+12125550123', CHICAGO = '+13125550123', LA = '+16505550123', IL = '+972501234567', UK = '+447700900123';
const DAY = '2027-01-04';                            // a Monday
const GRID = Array.from({ length: 18 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

describe('whose clock', () => {
  it('goes by the area code, whatever way the number is written', () => {
    expect(usZone('+1 (212) 555-0123')).toBe('America/New_York');
    expect(usZone('0016505550123')).toBe('America/Los_Angeles');
    expect([CHICAGO, '+13035550123', '+16025550123', '+18085550123', '+19075550123'].map(p => usZone(p)))
      .toEqual(['America/Chicago', 'America/Denver', 'America/Phoenix', 'Pacific/Honolulu', 'America/Anchorage']);
    expect(['+14165550123', '+16045550123', '+15145550123', '+17095550123'].map(p => usZone(p)))
      .toEqual(['America/Toronto', 'America/Vancouver', 'America/Toronto', 'America/St_Johns']);
    for (const p of [IL, UK, '0501234567', '501234567', '', 'abc', '+123']) expect(usZone(p), p).toBe('');
  });
  it('is the zone every message window uses', () => {
    expect(leadTimeZone(LA)).toBe('America/Los_Angeles');
    expect(leadTimeZone('+18005550123')).toBe('America/New_York');   // no place in it
    expect(leadTimeZone(UK)).toBe('Europe/London');
  });
  it('turns the hour both ways, also in the weeks when only one side has moved its clock', () => {
    expect(toTheirs(usZone(NY), DAY, '16:30')).toEqual({ date: DAY, time: '09:30' });
    expect(toTheirs(usZone(NY), '2027-03-16', '16:30')).toEqual({ date: '2027-03-16', time: '10:30' });
    expect(toTheirs(usZone(LA), DAY, '09:00')).toEqual({ date: '2027-01-03', time: '23:00' });
    for (const p of [NY, CHICAGO, LA]) for (const d of [DAY, '2027-03-14', '2027-03-26', '2027-10-31', '2027-11-07']) for (const t of goodHours(usZone(p), d, GRID)) {
      const a = toTheirs(usZone(p), d, t);
      expect(toIsrael(usZone(p), a.date, a.time)).toEqual({ date: d, time: t });
    }
  });
});

describe('the hours they are offered', () => {
  it('ours that are a decent hour for them', () => {
    expect(goodHours(usZone(NY), DAY, GRID)).toEqual(['15:00', '15:30', '16:00', '16:30', '17:00', '17:30']);
    expect(goodHours(usZone(CHICAGO), DAY, GRID)).toEqual(['16:00', '16:30', '17:00', '17:30']);
    expect(goodHours(usZone(LA), DAY, GRID)).toEqual(['17:00', '17:30']);                  // 07:00 and 07:30: all our day leaves them
    expect(callHours(usZone(NY), DAY)).toEqual({ date: DAY, from: '08:00', to: '11:00' });
  });
  it('every zone has some, in every season', () => {
    for (const area of ['212', '312', '303', '602', '650', '907', '808', '787', '416', '204', '306', '403', '604', '902', '709']) {
      for (const d of [DAY, '2027-03-16', '2027-07-05', '2027-11-03']) {
        const zone = usZone(`+1${area}5550123`), good = goodHours(zone, d, GRID);
        expect(good.length, `${area} ${d}`).toBeGreaterThan(0);
        for (const t of good) { const h = Number(toTheirs(zone, d, t).time.slice(0, 2)); expect(h >= 7 && h <= 22, `${area} ${d} ${t}`).toBe(true); }
      }
    }
  });
});

describe('what they read', () => {
  it('the confirmation: their day and hour, the name of the clock, and the hour in Israel', () => {
    expect(msgBooked('דנה', 'הטיפוס לקילימנג׳רו', DAY, '16:30', NY)).toContain('⏰ שעה: 09:30 שעון ניו יורק (16:30 בישראל)');
    expect(msgBookedEn('Dan', 'Kilimanjaro', DAY, '17:00', LA)).toContain('⏰ Time: 07:00 Pacific Time (17:00 in Israel)');
    expect(msgBooked('דנה', 'הטיפוס לקילימנג׳רו', DAY, '09:00', '+18085550123')).toMatch(/3 בינואר 2027\n⏰ שעה: 21:00 שעון הוואי/);   // the evening before
  });
  it('the moved call and the reminder', () => {
    expect(msgReschedule('דנה', 'Kilimanjaro', DAY, '17:30', CHICAGO)).toContain('09:30 שעון שיקגו (17:30 בישראל)');
    expect(msgRescheduleEn('Dan', 'Kilimanjaro', DAY, '17:30', CHICAGO)).toContain('09:30 Central Time (17:30 in Israel)');
    expect(msgReminder('דנה', 'Kilimanjaro', '16:00', { phone: NY, date: DAY, tomorrow: true })).toContain('תזכורת קטנה לשיחה שלנו מחר בשעה 09:00 שעון ניו יורק (16:00 בישראל) לגבי');
    expect(msgReminderEn('Dan', 'Kilimanjaro', '17:30', { phone: NY, date: DAY })).toContain('our call today at 10:30 Eastern Time (17:30 in Israel)');
  });
  it('an Israeli reads what they always did, and any other country is still told it is Israel time', () => {
    for (const p of [undefined, IL, UK]) expect(msgBooked('דנה', 'הטיפוס לקילימנג׳רו', DAY, '16:30', p)).toContain('⏰ שעה: 16:30\n');
    expect(msgReminder('דנה', 'Kilimanjaro', '16:00', { phone: IL, date: DAY })).toBe(msgReminder('דנה', 'Kilimanjaro', '16:00'));
    expect(msgBookedEn('Emma', 'Kilimanjaro', DAY, '16:30', UK)).toContain('⏰ Time: 16:30 (Israel time)');
  });
});

/* ── The website itself, against a pretend Airtable ─────────────────────────── */
let calls, answer;
const table = u => decodeURIComponent((/\/v0\/appTEST\/([^/?]+)/.exec(u) || [])[1] || '');
const green = () => calls.filter(c => /green-?api/.test(c.u) && /sendMessage/.test(c.u));
beforeEach(() => {
  calls = []; answer = () => ({ records: [] });
  for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const u = String(url), method = init.method || 'GET';
    let body = null; try { body = init.body ? JSON.parse(init.body) : null; } catch { body = init.body; }
    calls.push({ u, method, body });
    if (/green-?api/.test(u)) return new Response('{"idMessage":"M1"}', { status: 200 });
    return new Response(JSON.stringify(answer(u, method, body) ?? { records: [] }), { status: 200 });
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
let ip = 0;
async function run(handler, { method = 'POST', body, query, headers = {} } = {}) {
  let status = 200, data;
  const res = { status(s) { status = s; return this; }, json(d) { data = d; return this; }, end() { return this; }, setHeader() { return this; } };
  await handler({ method, headers: { 'x-vercel-forwarded-for': `10.9.${Math.floor(ip / 250)}.${ip++ % 250}`, ...headers }, socket: {}, body, query }, res);
  return { status, data };
}

describe('the calendar', () => {
  beforeEach(() => vi.setSystemTime(new Date('2027-01-03T08:00:00Z')));
  it('offers a New York number our afternoon, and says what it is there', async () => {
    const r = await run(slots, { body: { date: DAY, expedition: 'Kilimanjaro', phone: NY } });
    expect(r.data.slots).toEqual(['15:00', '15:30', '16:00', '16:30', '17:00', '17:30']);
    expect(r.data.clock).toEqual({ he: 'שעון ניו יורק', en: 'Eastern Time' });
    expect(r.data.theirs['16:30']).toEqual({ date: DAY, time: '09:30' });
  });
  it('knows the number behind a personal link', async () => {
    answer = u => (table(u) === 'Website Leads' ? { records: [{ id: 'recLEAD0000000001', fields: { Phone: LA, Stage: 'New Lead', Expedition: 'Kilimanjaro' } }] } : { records: [] });
    const r = await run(slots, { body: { date: DAY, expedition: 'Kilimanjaro', lead: 'abc234' } });
    expect(r.data.theirs).toEqual({ '17:00': { date: DAY, time: '07:00' }, '17:30': { date: DAY, time: '07:30' } });
  });
  it('is the same as ever for everybody else', async () => {
    for (const phone of [IL, UK, '']) {
      const r = await run(slots, { body: { date: DAY, expedition: 'Kilimanjaro', phone } });
      expect(r.data).toEqual({ slots: GRID });
    }
  });
  it('the screen shows their hour and books Israel\'s', () => {
    const w = readFileSync('src/components/web_v2/BookingWidget.jsx', 'utf8');
    expect(w).toContain('{at(selDate, s).time}');
    expect(w).toContain('JSON.stringify({ date: selDate, time: selSlot,');
    expect(w).toContain("`בחרו שעה${their ? ` (${clockLabel})` : ''}`");
  });
  it('the booking: the table keeps Israel\'s hour, the customer reads theirs, the office both', async () => {
    answer = (u, method) => (table(u) === 'Appointments' && method === 'POST' ? { id: 'recAPPT0000000001', fields: {} } : { records: [] });
    await run(bookSlot, { body: { date: DAY, time: '16:30', name: 'דנה כהן', phone: NY, email: 'dana@example.com', expedition: 'Kilimanjaro' }, headers: { origin: 'https://www.highair-expeditions.com' } });
    const row = calls.find(c => table(c.u) === 'Appointments' && c.method === 'POST');
    expect([row.body.fields.Date, row.body.fields.Time]).toEqual([DAY, '16:30']);
    expect(green()[0].body.message).toContain('09:30 שעון ניו יורק (16:30 בישראל)');
    const mail = to => calls.filter(c => c.u.includes('api.resend.com')).map(c => c.body).find(m => [].concat(m.to).includes(to));
    expect(mail('dana@example.com').subject).toContain('בשעה 09:30 שעון ניו יורק (16:30 בישראל)');
    expect(mail('info@highair-expeditions.com').html).toMatch(/אצל הלקוח[\s\S]{0,400}09:30 שעון ניו יורק/);
  });
});

describe('the reminder', () => {
  const eve = (time, now, more = {}) => eveReminder({ phone: NY, date: DAY, time, createdTime: '2027-01-01T10:00:00Z', now: new Date(now), ...more });
  it('a call before ten in their morning: the evening before, 18:00 to 20:00 there', () => {
    expect(eve('16:30', '2027-01-03T23:05:00Z')).toBe(true);        // 18:05 in New York
    expect(eve('16:30', '2027-01-03T22:50:00Z')).toBe(false);
    expect(eve('16:30', '2027-01-04T01:05:00Z')).toBe(false);       // 20:05
    expect(eve('16:30', '2027-01-04T12:30:00Z')).toBe(false);       // two hours before, 07:30 there: silence
  });
  it('a Sunday call: not while it is still Shabbat there', () => {
    const sun = now => eveReminder({ phone: NY, date: '2027-06-20', time: '16:30', createdTime: '2027-06-17T10:00:00Z', now: new Date(now) });
    expect(sun('2027-06-19T22:30:00Z')).toBe(false);                 // Saturday, 18:30 in New York
    expect(sun('2027-06-20T01:30:00Z')).toBe(true);                  // 21:30
    expect(sun('2027-06-20T02:15:00Z')).toBe(false);
  });
  it('one booked that same day has the confirmation', () => {
    expect(eve('16:30', '2027-01-03T23:05:00Z', { createdTime: '2027-01-03T18:00:00Z' })).toBe(false);
    expect(eve('16:30', '2027-01-03T23:05:00Z', { createdTime: '2027-01-03T14:00:00Z' })).toBe(true);
  });
  it('from ten on, and for every other number, two hours ahead as before', () => {
    expect(eve('17:00', '2027-01-03T23:05:00Z')).toBe(null);
    expect(eve('16:30', '2027-01-03T23:05:00Z', { phone: IL })).toBe(null);
    expect(eve('16:30', '2027-01-03T23:05:00Z', { phone: UK })).toBe(null);
  });
  it('a whole run: at 01:15 in Israel the New York call of 16:30 is reminded, and nobody else', async () => {
    const row = (id, phone, time) => ({ id, createdTime: '2027-01-01T10:00:00Z', fields: { Name: 'דנה', Phone: phone, Date: DAY, Time: time, Expedition: 'Kilimanjaro' } });
    answer = u => (table(u) === 'Appointments' ? { records: [row('recNY00000000001', NY, '16:30'), row('recIL00000000001', IL, '16:30'), row('recNY00000000002', '+12125550199', '17:30')] } : { records: [] });
    vi.setSystemTime(new Date('2027-01-03T23:15:00Z'));
    const go = () => run(sendReminders, { method: 'GET', headers: { authorization: 'Bearer cron' } });
    await go();
    expect(green().map(c => c.body.chatId)).toEqual(['12125550123@c.us']);
    expect(green()[0].body.message).toContain('מחר בשעה 09:30 שעון ניו יורק (16:30 בישראל)');
    calls = [];
    vi.setSystemTime(new Date('2027-01-04T13:35:00Z'));              // 15:35 in Israel: the 17:30, as always
    await go();
    expect(green().map(c => c.body.chatId)).toEqual(['12125550199@c.us']);
    expect(green()[0].body.message).toContain('היום בשעה 10:30 שעון ניו יורק (17:30 בישראל)');
  });
});

describe('when a message we start may go', () => {
  it('a Hebrew lead on a number of the USA: nine to eight in the evening of their own day', () => {
    expect(onOwnClock({ Phone: LA, Language: 'Hebrew' })).toBe(true);
    expect(onOwnClock({ Phone: IL, Language: 'Hebrew' })).toBe(false);
    expect(onOwnClock({ Phone: UK, Language: 'Hebrew' })).toBe(false);
    expect(onOwnClock({ Phone: UK, Language: 'English' })).toBe(true);
    expect(inLeadWindow(LA, new Date('2027-01-04T15:00:00Z'))).toBe(false);   // 17:00 in Israel, seven in California
    expect(inLeadWindow(LA, new Date('2027-01-04T17:30:00Z'))).toBe(true);
  });
  it('the greeting is that of their hour', () => {
    const at = new Date('2027-01-04T17:30:00Z');                     // 19:30 in Israel, 09:30 in California
    expect(msgNudge2('דנה', 'Kilimanjaro', LA, at)).toContain('בוקר טוב');
    expect(msgNudge2('דנה', 'Kilimanjaro', IL, at)).toContain('ערב טוב');
  });
  it('a whole run at 17:00 in Israel writes to New York and not to California; at 20:30 to both', async () => {
    const card = (id, phone) => ({ id, fields: { Name: 'דנה', Phone: phone, Language: 'Hebrew', Stage: 'New Lead', 'Nudge Sent': true, Expedition: 'Kilimanjaro', 'Created Time': '2027-01-03T06:00:00.000Z' } });
    const asked = [];
    answer = (u, method) => {
      const f = decodeURIComponent((u.split('filterByFormula=')[1] || '').split('&')[0]);
      if (table(u) !== 'Website Leads' || method !== 'GET' || !f.includes('{Nudge 2 Sent}!=TRUE()')) return { records: [] };
      asked.push(f);
      return { records: [card('recNY00000000001', NY), card('recLA00000000001', LA)] };
    };
    const go = async now => { calls = []; vi.setSystemTime(new Date(now)); await run(leadMessaging, { method: 'GET', headers: { authorization: 'Bearer cron' } }); return green().map(c => c.body.chatId); };
    expect(await go('2027-01-04T15:00:00Z')).toEqual(['12125550123@c.us']);
    expect((await go('2027-01-04T18:30:00Z')).sort()).toEqual(['12125550123@c.us', '16505550123@c.us']);
    expect(asked[1]).toContain("LEFT(REGEX_REPLACE({Phone}&'','[^0-9]',''),1)='1'");        // Israel's night: they are asked for too
  });
});

it('the names of the clocks', () => {
  expect(clockName('America/Los_Angeles')).toBe('שעון לוס אנג׳לס');
  expect(clockName('America/Phoenix', 'en')).toBe('Arizona time');
  expect(theirWhen('', DAY, '16:30')).toEqual({ date: DAY, time: '16:30' });
});
