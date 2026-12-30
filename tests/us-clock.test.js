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

const { theirZone, clockName, toTheirs, toIsrael, goodHours, callHours, theirWhen, deviceZone, clockOf, israeliNumber, isAbroad } = await import('../api/_lib/us-clock.js');
const { leadTimeZone, inLeadWindow, minutesIn, onOwnClock, mayWriteNow, clockOfLead, OWN_CLOCK_FORMULA, msgBookedEn, msgReminderEn, msgRescheduleEn } = await import('../api/_lib/lead-en.js');
const { default: slots } = await import('../api/slots.js');
const { default: bookSlot, msgBooked } = await import('../api/book-slot.js');
const { default: sendReminders, eveReminder, msgReminder } = await import('../api/send-reminders.js');
const { default: notifyReschedule, msgReschedule } = await import('../api/notify-reschedule.js');
const { default: submitLead } = await import('../api/submit-lead.js');
const { default: leadMessaging, msgNudge2 } = await import('../api/lead-messaging.js');

const NY = '+12125550123', CHICAGO = '+13125550123', LA = '+16505550123', IL = '+972501234567', UK = '+447700900123';
const DAY = '2027-01-04';                            // a Monday
const GRID = Array.from({ length: 18 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

describe('whose clock', () => {
  it('goes by the area code, whatever way the number is written', () => {
    expect(theirZone('+1 (212) 555-0123')).toBe('America/New_York');
    expect(theirZone('0016505550123')).toBe('America/Los_Angeles');
    expect([CHICAGO, '+13035550123', '+16025550123', '+18085550123', '+19075550123'].map(p => theirZone(p)))
      .toEqual(['America/Chicago', 'America/Denver', 'America/Phoenix', 'Pacific/Honolulu', 'America/Anchorage']);
    expect(['+14165550123', '+16045550123', '+15145550123', '+17095550123'].map(p => theirZone(p)))
      .toEqual(['America/Toronto', 'America/Vancouver', 'America/Toronto', 'America/St_Johns']);
    for (const p of [IL, UK, '0501234567', '501234567', '', 'abc', '+123']) expect(theirZone(p), p).toBe('');
  });
  it('is the zone every message window uses', () => {
    expect(leadTimeZone(LA)).toBe('America/Los_Angeles');
    expect(leadTimeZone('+18005550123')).toBe('America/New_York');   // no place in it
    expect(leadTimeZone(UK)).toBe('Europe/London');
  });
  it('turns the hour both ways, also in the weeks when only one side has moved its clock', () => {
    expect(toTheirs(theirZone(NY), DAY, '16:30')).toEqual({ date: DAY, time: '09:30' });
    expect(toTheirs(theirZone(NY), '2027-03-16', '16:30')).toEqual({ date: '2027-03-16', time: '10:30' });
    expect(toTheirs(theirZone(LA), DAY, '09:00')).toEqual({ date: '2027-01-03', time: '23:00' });
    for (const p of [NY, CHICAGO, LA]) for (const d of [DAY, '2027-03-14', '2027-03-26', '2027-10-31', '2027-11-07']) for (const t of goodHours(theirZone(p), d, GRID)) {
      const a = toTheirs(theirZone(p), d, t);
      expect(toIsrael(theirZone(p), a.date, a.time)).toEqual({ date: d, time: t });
    }
  });
});

describe('the hours they are offered', () => {
  it('ours that are a decent hour for them', () => {
    expect(goodHours(theirZone(NY), DAY, GRID)).toEqual(['15:00', '15:30', '16:00', '16:30', '17:00', '17:30']);
    expect(goodHours(theirZone(CHICAGO), DAY, GRID)).toEqual(['16:00', '16:30', '17:00', '17:30']);
    expect(goodHours(theirZone(LA), DAY, GRID)).toEqual(['17:00', '17:30']);                  // 07:00 and 07:30: all our day leaves them
    expect(callHours(theirZone(NY), DAY)).toEqual({ date: DAY, from: '08:00', to: '11:00' });
  });
  it('every zone has some, in every season', () => {
    for (const area of ['212', '312', '303', '602', '650', '907', '808', '787', '416', '204', '306', '403', '604', '902', '709']) {
      for (const d of [DAY, '2027-03-16', '2027-07-05', '2027-11-03']) {
        const zone = theirZone(`+1${area}5550123`), good = goodHours(zone, d, GRID);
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
    expect(r.data.clock).toMatchObject({ he: 'שעון ניו יורק', en: 'Eastern Time' });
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

/* Owner, 31 Dec 2026: first the clock of the device the form was filled on, the number only when there is none. */
const HOME = 'America/New_York', ISRAEL = 'Asia/Jerusalem';
describe('the clock of the device', () => {
  it('only a real place counts', () => {
    expect(deviceZone(' America/New_York ')).toBe(HOME);
    expect(deviceZone('Asia/Tel_Aviv')).toBe(ISRAEL);
    for (const v of ['UTC', 'Etc/GMT+5', 'EST', 'Atlantic/Reykjavik', 'America/Nowhere', 'America/New_York"),1', '<b>', '', null, undefined, {}, 5]) expect(deviceZone(v), String(v)).toBe('');
  });
  it('every name a device in the USA or Canada gives keeps the hour of the clock we call it by', () => {
    const src = readFileSync('api/_lib/us-clock.js', 'utf8');
    const names = [...src.matchAll(/^ {2}\['([A-Za-z/_]+)', '((?:America|US|Canada|Pacific)\/[^']+)'\]/gm)].flatMap(m => m[2].split(' ').map(n => [m[1], n]));
    expect(names.length).toBeGreaterThan(60);
    const hour = (zone, at) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' }).format(new Date(at));
    const apart = new Set();
    for (const [ours, name] of names) {
      expect(theirZone(name), name).toBe(ours);
      for (const at of ['2027-01-15T12:00:00Z', '2027-07-15T12:00:00Z']) if (hour(ours, at) !== hour(name, at)) apart.add(name);
    }
    expect([...apart]).toEqual([]);                                        // the few with a clock of their own (Yukon, Adak) are called by it
    expect(theirZone('America/Whitehorse')).toBe('America/Whitehorse');
  });
  it('the device comes before the number, wherever one of them is in the USA', () => {
    expect(theirZone(clockOf(IL, HOME))).toBe(HOME);                       // an Israeli in New York
    expect(theirZone(clockOf(LA, HOME))).toBe(HOME);                       // a Californian number there
    expect(clockOf(NY, ISRAEL)).toBe(ISRAEL);                           // an American number in Tel Aviv
    expect(theirZone(clockOf(NY, ISRAEL))).toBe('');
    expect(theirZone(clockOf(NY, 'UTC'))).toBe(HOME);                      // it said nothing: the number
    expect(theirZone(clockOf(NY, ''))).toBe(HOME);
    expect([clockOf(IL, ISRAEL), clockOf(IL, 'Asia/Bangkok'), clockOf(UK, ISRAEL), clockOf(UK), clockOf(IL)]).toEqual([ISRAEL, 'Asia/Bangkok', ISRAEL, UK, IL]);
    expect(theirZone(UK)).toBe('');                                     // a foreign number alone, but for +1: Israel's clock, as it was
  });
  it('who is on Israel\'s clock', () => {
    for (const p of [IL, '972501234567', '0501234567', '501234567', '00972501234567', '03-1234567']) expect([israeliNumber(p), isAbroad(p)], p).toEqual([true, false]);
    for (const p of [NY, UK, '0016505550123', '447700900123']) expect([israeliNumber(p), isAbroad(p)], p).toEqual([false, true]);
    expect([isAbroad(ISRAEL), isAbroad(HOME), isAbroad('Europe/London')]).toEqual([false, true, true]);
    expect(leadTimeZone(ISRAEL)).toBe(ISRAEL);
    expect(leadTimeZone('US/Pacific')).toBe('America/Los_Angeles');
    expect(leadTimeZone('Europe/London')).toBe('Europe/London');
  });

  describe('the form keeps it', () => {
    const send = (timeZone, more = {}) => run(submitLead, { body: { fields: { Name: 'דנה כהן', Phone: '050-1234567', Expedition: 'Kilimanjaro', Source: 'Expedition Page', ...more }, timeZone } });
    const saved = method => calls.find(c => table(c.u) === 'Website Leads' && c.method === method)?.body.fields;
    it('on a new card', async () => {
      await send(HOME);
      expect(saved('POST')).toMatchObject({ 'Time Zone': HOME, Stage: 'New Lead' });
    });
    it('and on the card they already have', async () => {
      answer = u => (table(u) === 'Website Leads' ? { records: [{ id: 'recLEAD0000000001', fields: { Name: 'דנה כהן', Phone: IL, Stage: 'New Lead', Expedition: 'Kilimanjaro', 'Time Zone': ISRAEL } }] } : { records: [] });
      await send(HOME);
      expect(saved('POST')).toBeUndefined();
      expect(saved('PATCH')).toMatchObject({ 'Time Zone': HOME });
    });
    it('not when the device said nothing, and never from the fields of the form', async () => {
      await send('UTC', { 'Time Zone': 'made up' });
      expect(saved('POST')).not.toHaveProperty('Time Zone');
    });
    it('every form sends it: they all send getAttribution()', () => {
      expect(readFileSync('src/utils/attribution.js', 'utf8')).toContain('timeZone: deviceTimeZone(),');
      for (const f of ['ExpeditionDetail', 'CTASection', 'ContactPage', 'TrekMatchPage', 'WaitlistDialog']) expect(readFileSync(`src/components/web_v2/${f}.jsx`, 'utf8'), f).toContain('...getAttribution()');
    });
  });

  describe('the calendar and the booking', () => {
    beforeEach(() => vi.setSystemTime(new Date('2027-01-03T08:00:00Z')));
    const card = (Phone, zone) => u => (table(u) === 'Website Leads' ? { records: [{ id: 'recLEAD0000000001', fields: { Name: 'דנה כהן', Phone, Stage: 'New Lead', Expedition: 'Kazbek', 'Time Zone': zone } }] } : { records: [] });
    const ask = async (body) => (await run(slots, { body: { date: DAY, expedition: 'Kazbek', ...body } })).data;
    it('an Israeli in New York is offered our afternoon', async () => {
      const d = await ask({ phone: IL, tz: HOME });
      expect(d.slots[0]).toBe('15:00');
      expect(d.theirs['16:30'].time).toBe('09:30');
    });
    it('an American number in Tel Aviv sees the hours everybody sees', async () => {
      expect(await ask({ phone: NY, tz: ISRAEL })).toEqual({ slots: GRID });
    });
    it('a link that says nothing about its device goes by the card', async () => {
      answer = card(IL, HOME);
      expect((await ask({ lead: 'abc234' })).clock.he).toBe('שעון ניו יורק');
      expect(await ask({ lead: 'abc234', tz: ISRAEL })).toEqual({ slots: GRID });    // and they are home again
    });
    it('the booking: said on their clock, kept on the call and on the card', async () => {
      answer = (u, m) => (table(u) === 'Appointments' && m === 'POST' ? { id: 'recAPPT0000000001', fields: {} } : card(IL, '')(u));
      await run(bookSlot, { body: { date: DAY, time: '16:30', name: 'דנה כהן', phone: IL, expedition: 'Kazbek', tz: HOME }, headers: { origin: 'https://www.highair-expeditions.com' } });
      expect(green()[0].body.message).toContain('09:30 שעון ניו יורק (16:30 בישראל)');
      const patches = calls.filter(c => c.method === 'PATCH');
      expect(patches.find(c => table(c.u) === 'Appointments').body.fields['Time Zone']).toBe(HOME);
      expect(patches.find(c => table(c.u) === 'Website Leads').body.fields).toMatchObject({ Stage: 'Call Scheduled', 'Time Zone': HOME });
    });
    it('an agent books from Israel: the card\'s clock, never the agent\'s', async () => {
      answer = (u, m) => (table(u) === 'Appointments' && m === 'POST' ? { id: 'recAPPT0000000001', fields: {} } : card(IL, HOME)(u));
      await run(bookSlot, { body: { date: DAY, time: '16:30', name: 'דנה כהן', phone: IL, expedition: 'Kazbek', staff: true, tz: ISRAEL }, headers: { origin: 'https://www.highair-expeditions.com', 'x-hook-key': 'hook' } });
      expect(green()[0].body.message).toContain('09:30 שעון ניו יורק (16:30 בישראל)');
      const patches = calls.filter(c => c.method === 'PATCH');
      expect(patches.find(c => table(c.u) === 'Appointments').body.fields['Time Zone']).toBe(HOME);
      expect(patches.find(c => table(c.u) === 'Website Leads').body.fields).not.toHaveProperty('Time Zone');
    });
    it('a moved call is said on the same clock', async () => {
      answer = u => (table(u) === 'Appointments' ? { records: [{ id: 'recAPPT0000000001', fields: { Phone: IL } }] } : card(IL, HOME)(u));
      await run(notifyReschedule, { body: { phone: IL, name: 'דנה', expedition: 'Kazbek', date: DAY, time: '17:00' }, headers: { 'x-hook-key': 'hook' } });
      expect(green()[0].body.message).toContain('10:00 שעון ניו יורק (17:00 בישראל)');
    });
  });

  /* Owner, 31 Dec 2026: "יש גם לקוחות שנמצאים במקומות אחרים בעולם". */
  describe('anywhere in the world', () => {
    const ZONES = Intl.supportedValuesOf('timeZone').filter(z => deviceZone(z) && theirZone(z));
    const SEASONS = ['2027-01-04', '2027-04-12', '2027-07-05', '2027-11-01'];
    it('its own clock, by the device', () => {
      expect(theirZone(clockOf(IL, 'Asia/Bangkok'))).toBe('Asia/Bangkok');
      expect(theirWhen('Asia/Bangkok', DAY, '10:00')).toEqual({ date: DAY, time: '15:00 שעון תאילנד (10:00 בישראל)' });
      expect(theirWhen('Europe/Berlin', DAY, '10:00', 'en').time).toBe('09:00 Germany Time (10:00 in Israel)');
      expect(ZONES.length).toBeGreaterThan(350);
    });
    it('where the hour is Israel\'s, nothing is turned and no clock is named', () => {
      for (const z of ['Europe/Athens', 'Europe/Bucharest', 'Europe/Helsinki', 'Asia/Nicosia', ISRAEL]) expect(theirZone(z), z).toBe('');
      expect(theirWhen('Europe/Athens', DAY, '10:00')).toEqual({ date: DAY, time: '10:00' });
      for (const z of ['Asia/Tel_Aviv', 'Asia/Hebron', 'Asia/Gaza']) expect(deviceZone(z)).toBe(ISRAEL);
      expect(theirZone('Africa/Cairo')).toBe('Africa/Cairo');            // an hour apart in April
      expect([theirWhen('Africa/Cairo', DAY, '10:00').time, theirWhen('Africa/Cairo', '2027-04-12', '10:00').time]).toEqual(['10:00', '09:00 שעון מצרים (10:00 בישראל)']);
    });
    it('every clock has a name we can say, in Hebrew and in English', () => {
      for (const z of ZONES) {
        expect(clockName(z), z).toMatch(/^שעון [֐-׿]/);
        expect(clockName(z), z).not.toMatch(/[A-Za-z()]/);
        expect(clockName(z, 'en'), z).toMatch(/ [Tt]ime$/);
        expect(clockName(z, 'de'), z).toBeTruthy();
      }
      expect(['Europe/London', 'Asia/Dubai', 'Asia/Hong_Kong', 'Pacific/Auckland', 'America/Mexico_City'].map(z => clockName(z))).toEqual(['שעון בריטניה', 'שעון דובאי', 'שעון הונג קונג', 'שעון ניו זילנד', 'שעון מקסיקו סיטי']);
      expect(clockName('America/Mexico_City', 'en')).toBe('Mexico City Time');
    });
    it('everybody is offered at least one hour of a working day, and none in their night', () => {
      for (const z of ZONES) for (const d of SEASONS) {
        const good = goodHours(z, d, GRID).map(t => toTheirs(z, d, t).time);
        expect(good.length, `${z} ${d}`).toBeGreaterThan(0);
        expect(good.every(t => t >= '07:00' && t <= '22:00'), `${z} ${d}`).toBe(true);
        expect(callHours(z, d).from >= '07:00', z).toBe(true);
      }
      const hours = z => goodHours(z, DAY, GRID).map(t => toTheirs(z, DAY, t).time);
      expect(hours('Europe/Berlin')).toHaveLength(18);
      expect([hours('Asia/Bangkok')[0], hours('Asia/Bangkok').at(-1)]).toEqual(['14:00', '22:00']);
      expect([hours('Australia/Sydney')[0], hours('Australia/Sydney').at(-1)]).toEqual(['18:00', '22:00']);
      expect([hours('America/Argentina/Buenos_Aires')[0], hours('America/Argentina/Buenos_Aires').at(-1)]).toEqual(['08:00', '12:30']);
    });
    it('an Israeli number can be written to every working day, wherever it is', () => {
      const HALVES = ['19:30', '09:00', '09:30', '10:00', '11:00', '13:00', '15:00', '17:00', '18:30'];
      const open = (z, d, off) => HALVES.some(t => mayWriteNow({ Phone: IL, 'Time Zone': z }, true, new Date(`${d}T${t}:00${off}`)));
      for (const z of ZONES) for (const [d, off] of [['2027-01-04', '+02:00'], ['2027-07-05', '+03:00']]) expect(open(z, d, off), `${z} ${d}`).toBe(true);
    }, 20000);
    it('the calendar page says whose hours they are, on every site', async () => {
      vi.setSystemTime(new Date('2027-01-03T08:00:00Z'));
      const d = (await run(slots, { body: { date: DAY, expedition: 'Kazbek', phone: IL, tz: 'Asia/Bangkok' } })).data;
      expect(d.clock).toEqual({ he: 'שעון תאילנד', en: 'Thailand Time', de: 'Thailand', es: 'hora de Tailandia' });
      expect(d.slots.at(-1)).toBe('17:00');
      expect((await run(slots, { body: { date: DAY, expedition: 'Kazbek', phone: IL, tz: 'Europe/Athens' } })).data).toEqual({ slots: GRID });
      expect(readFileSync('src/components/web_v2/BookingWidget.jsx', 'utf8')).toContain('(their.clock[currentLang()] || their.clock.en)');
    });
    it('a call at eight in the morning in London: the evening before, there', () => {
      const eve = (phone, now) => eveReminder({ phone, device: 'Europe/London', date: DAY, time: '10:00', createdTime: '2027-01-01T10:00:00Z', now: new Date(now) });
      expect([eve(UK, '2027-01-03T18:30:00Z'), eve(UK, '2027-01-04T06:00:00Z')]).toEqual([true, false]);
      expect([eve(IL, '2027-01-03T17:30:00Z'), eve(IL, '2027-01-03T19:30:00Z')]).toEqual([true, false]);
      expect(eveReminder({ phone: IL, device: 'Asia/Bangkok', date: DAY, time: '10:00', now: new Date('2027-01-03T17:30:00Z') })).toBe(null);   // 15:00 there: two hours ahead
    });
    /* 31 Dec 2026, before it went live: 21:30 on a Saturday in New York is half past four in the morning in Israel. */
    it('after a Saturday or a festival an Israeli number is reminded on the day, an hour ahead', () => {
      const SUN = '2027-01-10', eve = (place, time, now, date = SUN) => eveReminder({ phone: IL, device: place, date, time, createdTime: '2027-01-05T10:00:00Z', now: new Date(now) });
      expect([eve(HOME, '16:00', '2027-01-10T02:30:00Z'), eve(HOME, '16:00', '2027-01-09T18:00:00Z')]).toEqual([false, false]);   // 04:30, and Saturday evening, in Israel
      expect([eve(HOME, '16:00', '2027-01-10T12:45:00Z'), eve(HOME, '16:00', '2027-01-10T13:00:00Z'), eve(HOME, '16:00', '2027-01-10T14:00:00Z')]).toEqual([false, 'today', false]);
      expect([eve('America/Los_Angeles', '17:00', '2027-01-10T14:15:00Z'), eve('America/Los_Angeles', '17:00', '2027-01-10T14:30:00Z')]).toEqual([false, 'today']);   // 06:30 there
      expect(eve(HOME, '16:00', '2027-10-17T12:15:00Z', '2027-10-17')).toBe('today');
      expect(eveReminder({ phone: UK, device: 'Europe/London', date: SUN, time: '10:00', now: new Date('2027-01-09T21:45:00Z') })).toBe(true);   // a number from there: after dark, there
    });
    it('the Sunday the clock goes back in Alaska: no hour of ours, and nothing breaks', async () => {
      expect(goodHours('America/Anchorage', '2027-11-07', GRID)).toEqual([]);
      expect(callHours('America/Anchorage', '2027-11-07')).toEqual({ ...callHours('America/Anchorage', '2027-11-08'), date: '2027-11-06' });   // ten at night there, the day before ours
      expect(toTheirs(theirZone('America/Adak'), '2027-07-05', '09:00').time).toBe('21:00');   // not Hawaii's clock
      for (const z of ZONES) for (let i = 0; i < 365; i += 1) { if (z.length % 7 !== i % 7) continue; const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); expect(callHours(z, d).from >= '07:00', `${z} ${d}`).toBe(true); }
    }, 20000);
    it('a moved call: the reminder will read the clock this notice was said on', async () => {
      const card = (Phone, zone) => u => (table(u) === 'Website Leads' ? { records: [{ id: 'recLEAD0000000001', fields: { Name: 'דנה כהן', Phone, Stage: 'Call Scheduled', Expedition: 'Kazbek', 'Time Zone': zone } }] } : { records: [] });
      answer = u => (table(u) === 'Appointments' ? { records: [{ id: 'recAPPT0000000009', fields: { Phone: IL, Date: '2027-01-11', Time: '17:00' } }, { id: 'recAPPT0000000001', fields: { Phone: IL, Date: DAY, Time: '17:00', 'Time Zone': 'Asia/Bangkok' } }] } : card(IL, HOME)(u));
      await run(notifyReschedule, { body: { phone: IL, name: 'דנה', expedition: 'Kazbek', date: DAY, time: '17:00' }, headers: { 'x-hook-key': 'hook' } });
      expect(green()[0].body.message).toContain('10:00 שעון ניו יורק');
      expect(calls.filter(c => c.method === 'PATCH').map(c => [c.u.split('/').pop(), c.body.fields])).toEqual([['recAPPT0000000001', { 'Time Zone': HOME }]]);
      answer = u => (table(u) === 'Appointments' ? { records: [{ id: 'recAPPT0000000001', fields: { Phone: IL, Date: DAY, Time: '17:00', 'Time Zone': HOME } }] } : card(IL, '')(u)); calls = [];
      await run(notifyReschedule, { body: { phone: IL, name: 'דנה', expedition: 'Kazbek', date: DAY, time: '17:00' }, headers: { 'x-hook-key': 'hook' } });
      expect(green()[0].body.message).toContain('10:00 שעון ניו יורק');
      expect(calls.filter(c => c.method === 'PATCH')).toEqual([]);
    });
    it('the reminder to register says good morning by their day', () => {
      expect(readFileSync('api/_lib/register-reminder.js', 'utf8')).toContain("msgRegisterReminder(f.Name, minutesIn(theirZone(clockOfLead(f)) || 'Asia/Jerusalem'), url)");
      expect(minutesIn(theirZone(LA), new Date('2027-01-04T17:00:00Z'))).toBe(540);
    });
    it('while Israel sleeps, a foreign number with a clock of its own is read too', () => {
      expect(OWN_CLOCK_FORMULA).toContain("AND({Time Zone}!='',LEFT(REGEX_REPLACE({Phone}&'','[^0-9]',''),3)!='972')");
      const au = { Phone: '+61412345678', 'Time Zone': 'Australia/Sydney' };
      expect(mayWriteNow(au, false, new Date('2027-01-04T00:00:00Z'))).toBe(true);    // 11:00 there, two in the morning here
      expect(mayWriteNow(au, true, new Date('2027-01-04T12:00:00Z'))).toBe(false);    // 23:00 there
    });
  });

  it('an Israeli number that was there is written to only when the hour is fine in both', () => {
    const f = { Phone: IL, 'Time Zone': HOME }, at = s => new Date(s);
    expect([onOwnClock(f), clockOfLead(f)]).toEqual([true, HOME]);
    expect(mayWriteNow(f, true, at('2027-01-04T12:00:00Z'))).toBe(false);    // 14:00 here, seven there
    expect(mayWriteNow(f, true, at('2027-01-04T15:00:00Z'))).toBe(true);     // 17:00 and 10:00
    expect(mayWriteNow(f, false, at('2027-01-04T20:00:00Z'))).toBe(false);   // 22:00 here: they may be home
    expect(mayWriteNow({ Phone: NY }, false, at('2027-01-04T20:00:00Z'))).toBe(true);
    expect(mayWriteNow({ Phone: NY, 'Time Zone': ISRAEL }, true, at('2027-01-04T08:00:00Z'))).toBe(true);    // an American number in Tel Aviv: like an Israeli
    expect(mayWriteNow({ Phone: NY, 'Time Zone': ISRAEL }, false, at('2027-01-04T20:00:00Z'))).toBe(false);
  });
});

describe('the reminder', () => {
  it('an Israeli number that was in New York: seven to nine in the evening before, here', () => {
    const at = now => eveReminder({ phone: IL, device: HOME, date: DAY, time: '16:30', createdTime: '2027-01-01T10:00:00Z', now: new Date(now) });
    expect(at('2027-01-03T17:05:00Z')).toBe(true);                   // 19:05 here, 12:05 there
    expect(at('2027-01-03T16:50:00Z')).toBe(false);
    expect(at('2027-01-03T19:05:00Z')).toBe(false);
    expect(at('2027-01-03T23:05:00Z')).toBe(false);                  // 18:05 there is one in the morning here
    expect(eveReminder({ phone: NY, device: ISRAEL, date: DAY, time: '16:30', now: new Date('2027-01-03T17:05:00Z') })).toBe(null);
  });
  it('a whole run that evening reaches tomorrow\'s call, once, and no other of tomorrow', async () => {
    const row = (id, phone, zone) => ({ id, createdTime: '2027-01-01T10:00:00Z', fields: { Name: 'דנה', Phone: phone, Date: DAY, Time: '16:30', Expedition: 'Kazbek', 'Time Zone': zone } });
    let asked = '';
    answer = u => { if (table(u) !== 'Appointments') return { records: [] }; if (u.includes('filterByFormula')) asked = decodeURIComponent(u); return { records: [row('recIL00000000001', IL, HOME), row('recIL00000000002', '+972501234568', ISRAEL), row('recNY00000000001', NY, HOME)] }; };
    vi.setSystemTime(new Date('2027-01-03T17:15:00Z'));
    await run(sendReminders, { method: 'GET', headers: { authorization: 'Bearer cron' } });
    expect(asked).toContain('OR(DATESTR({Date})="2027-01-03",AND(DATESTR({Date})="2027-01-04",{Time Zone}!=""))');
    expect(green().map(c => c.body.chatId)).toEqual(['972501234567@c.us']);
    expect(green()[0].body.message).toContain('מחר בשעה 09:30 שעון ניו יורק (16:30 בישראל)');
  });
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
