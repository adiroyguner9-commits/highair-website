/* Review of 1 Dec 2026, step 6: the last findings on the website.
   15  a personal booking link whose card is gone failed on every time ("שגיאה בתיאום")
   16  a time the calendar offered was refused in a loop for a customer who has an agent
   18  the call reminder had one chance in one run
   —   the lead messages read only the first 100 leads of each query
   12  foreign pages with no heading or text, legal pages whose canonical was the homepage,
       Hebrew pages that did not name their translations */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';

process.env.AIRTABLE_BASE = 'appTEST';
process.env.AIRTABLE_TOKEN = 'tok';
process.env.PUSH_HOOK_SECRET = 'shared-secret';
process.env.GREENAPI_INSTANCE = '7100000000';
process.env.GREENAPI_TOKEN = 'green';
process.env.CRON_SECRET = 'cron-secret-for-tests';

const calls = [];
let answer = () => ({});
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), method = init.method || 'GET';
  let body = null; try { body = init.body ? JSON.parse(init.body) : null; } catch { body = init.body; }
  calls.push({ u, method, body });
  const out = await answer(u, method, body);
  if (out instanceof Response) return out;
  return new Response(typeof out === 'string' ? out : JSON.stringify(out ?? {}), { status: 200, headers: { 'content-type': 'application/json' } });
};
const table = u => decodeURIComponent((/\/v0\/appTEST\/([^/?]+)/.exec(u) || [])[1] || '');
const green = () => calls.filter(c => /greenapi|green-api/.test(c.u) && /sendMessage/.test(c.u));
vi.spyOn(console, 'log').mockImplementation(() => {});
vi.spyOn(console, 'warn').mockImplementation(() => {});

const { default: bookSlot } = await import('../api/book-slot.js');
const { default: reminders, REMIND_FROM_MIN, REMIND_UNTIL_MIN, bookedJustNow, JUST_BOOKED_MS } = await import('../api/send-reminders.js');
const { QUERY_PAGES } = await import('../api/lead-messaging.js');
const { isYomTov } = await import('../api/_lib/iltime.js');
const { plainText, wrapText } = await import('../scripts/lib/text-layer.mjs');
const { englishShellPath } = await import('../middleware.js');
const SITES = await import('../src/website/sites.js');
const read = f => fs.readFileSync(f, 'utf8');

let ipN = 0;
async function run(handler, { method = 'POST', body, query, headers = {} } = {}) {
  let status = 200, data;
  const res = { status(s) { status = s; return this; }, json(d) { data = d; return this; }, end() { return this; }, setHeader() { return this; } };
  await handler({ method, headers: { 'x-vercel-forwarded-for': `10.9.${Math.floor(ipN / 250)}.${ipN++ % 250}`, ...headers }, socket: {}, body, query }, res);
  return { status, data };
}
const openDay = (() => {
  const d = new Date(Date.now() + 40 * 86400000);
  for (;;) { const ymd = d.toISOString().slice(0, 10); if (![5, 6].includes(new Date(`${ymd}T00:00:00`).getDay()) && !isYomTov(ymd)) return ymd; d.setUTCDate(d.getUTCDate() + 1); }
})();
const notFound = () => new Response(JSON.stringify({ error: 'NOT_FOUND' }), { status: 404 });
beforeEach(() => { calls.length = 0; answer = () => ({ records: [] }); });

describe('15. a personal booking link whose card is gone', () => {
  const posted = () => calls.filter(c => c.method === 'POST' && table(c.u) === 'Appointments');

  it('the card of a Book Code is gone: the booking says so, and books nothing', async () => {
    const r = await run(bookSlot, { body: { date: openDay, time: '10:00', lead: 'abc123', expedition: 'Kilimanjaro' } });
    expect(r).toEqual({ status: 410, data: { error: 'link_expired' } });
    expect(posted()).toHaveLength(0);
    expect(calls.some(c => c.u.includes('{Book Code}="abc123"') || decodeURIComponent(c.u).includes('{Book Code}="abc123"'))).toBe(true);
  });
  it('the same for an old record-id link whose record was deleted', async () => {
    answer = u => (/Website%20Leads\/recGONE0000000001/.test(u) ? notFound() : { records: [] });
    const r = await run(bookSlot, { body: { date: openDay, time: '10:00', lead: 'recGONE0000000001' } });
    expect(r).toEqual({ status: 410, data: { error: 'link_expired' } });
  });
  it('a lookup that failed is not "gone": the old answer, so the customer tries again', async () => {
    answer = (u, m) => (table(u) === 'Website Leads' && m === 'GET' ? new Response('{}', { status: 503 }) : { records: [] });
    const r = await run(bookSlot, { body: { date: openDay, time: '10:00', lead: 'abc123' } });
    expect(r.status).toBe(400);
    expect(r.data.error).toBe('Missing required fields');
  });
  it('with the name and the phone the page then asks for, the call is booked', async () => {
    answer = (u, m) => (m === 'POST' && table(u) === 'Appointments' ? { id: 'recAPPT000000001' } : { records: [] });
    const r = await run(bookSlot, { body: { date: openDay, time: '10:00', lead: 'abc123', name: 'דנה לוי', phone: '050-1234567', expedition: 'Kilimanjaro' } });
    expect(r.status).toBe(200);
    expect(posted()).toHaveLength(1);
    expect(posted()[0].body.fields).toMatchObject({ Name: 'דנה לוי', Phone: '+972501234567', Date: openDay, Time: '10:00' });
  });
  it('the page asks for the details instead of failing, and stops sending the dead code', () => {
    const page = read('src/components/web_v2/BookCall.jsx'), widget = read('src/components/web_v2/BookingWidget.jsx');
    expect(widget).toContain("} else if (data.error === 'link_expired' && onLinkExpired) {");
    expect(page).toContain('onLinkExpired={() => { setLinkGone(true); setStep(\'details\'); }}');
    expect(page).toContain("const token = linkGone ? '' : leadToken;");
    expect(page).toContain('leadToken={token}');
    expect(page).toContain("'הקישור הזה כבר לא פעיל. מלאו את הפרטים ונקבע את השיחה.'");
    const key = "This link is no longer active. Fill in your details and we'll book the call.";
    expect(page).toContain(`tx("${key}")`);
    for (const l of ['de', 'es']) expect(JSON.parse(read(`src/i18n/ui-${l}.json`))[key], l).toBeTruthy();
  });
});

describe('16. a customer who has an agent books any time that agent is free', () => {
  const AGENTS = { records: [
    { id: 'recAGENT000000001', fields: { Name: 'Tomer', 'Last Name': 'Lan', Destinations: ['Kilimanjaro'] } },
    { id: 'recAGENT000000002', fields: { Name: 'Dana', 'Last Name': 'Levi', Destinations: ['Annapurna'] } },
  ] };
  const world = ({ leadAgent, busy }) => (u, m) => {
    const t = table(u);
    if (t === 'Agents') return AGENTS;
    if (t === 'Appointments' && m === 'GET') return { records: [{ id: 'recBUSY000000001', fields: { Date: openDay, Time: '10:00', Status: 'confirmed', Agent: busy, Expedition: 'Kilimanjaro', Phone: '+972509999999', Name: 'אחר' } }] };
    if (t === 'Appointments' && m === 'POST') return { id: 'recAPPT000000002' };
    if (t === 'Website Leads' && m === 'GET') return { records: leadAgent === null ? [] : [{ id: 'recLEAD000000001', fields: { Name: 'דנה לוי', Phone: '+972501234567', Expedition: 'Kilimanjaro', Stage: 'New Lead', 'Assigned Agent': leadAgent, 'Created Time': '2026-11-20T10:00:00+02:00' } }] };
    return { records: [] };
  };
  const book = () => run(bookSlot, { body: { date: openDay, time: '10:00', name: 'דנה לוי', phone: '050-1234567', expedition: 'Kilimanjaro' }, headers: { origin: 'https://www.highair-expeditions.com' } });

  it('her own agent is free, the only agent who covers the trip is on a call: booked (it was refused, again and again)', async () => {
    answer = world({ leadAgent: 'Dana Levi', busy: 'Tomer Lan' });
    const r = await book();
    expect(r.status).toBe(200);
    expect(calls.filter(c => c.method === 'POST' && table(c.u) === 'Appointments')).toHaveLength(1);
  });
  it('her own agent is the one on a call: refused, as before', async () => {
    answer = world({ leadAgent: 'Tomer Lan', busy: 'Tomer Lan' });
    expect(await book()).toEqual({ status: 409, data: { error: 'slot_taken' } });
  });
  it('nobody is her agent yet, and everyone who covers the trip is busy: refused, as before', async () => {
    answer = world({ leadAgent: null, busy: 'Tomer Lan' });
    expect(await book()).toEqual({ status: 409, data: { error: 'slot_taken' } });
  });
  it('the calendar offers her own agent’s free times, so the two now agree', () => {
    expect(read('api/slots.js')).toContain('if (ownAgent) {');
    expect(read('api/book-slot.js')).toContain('if (!isStaffBooking && !anyoneFree && !ownAgent) {');
  });
});

describe('18. the call reminder', () => {
  const NOW = new Date('2026-12-02T08:00:00Z');        // 10:00 in Israel
  const cron = () => run(reminders, { method: 'GET', headers: { authorization: 'Bearer cron-secret-for-tests' } });
  const appt = (id, Time, extra = {}) => ({ id, createdTime: '2026-12-01T09:00:00.000Z', fields: { Date: '2026-12-02', Time, Name: 'דנה לוי', Phone: '+972501234567', Expedition: 'Kilimanjaro', Status: 'confirmed' }, ...extra });
  let list = [], greenOk = true, patchOk = true;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    list = []; greenOk = true; patchOk = true;
    answer = (u, m) => {
      if (/green/.test(u)) return greenOk ? { idMessage: 'MSG1' } : {};
      if (table(u) === 'Appointments' && m === 'GET') return { records: list };
      if (table(u) === 'Appointments' && m === 'PATCH') return patchOk ? { id: 'x' } : new Response('{}', { status: 503 });
      return { records: [] };
    };
  });
  afterEach(() => vi.useRealTimers());
  const patches = () => calls.filter(c => c.method === 'PATCH' && table(c.u) === 'Appointments').map(c => c.body.fields.ReminderSent);

  it('goes from 130 down to 75 minutes ahead: four runs see a call, not one', () => {
    expect([REMIND_FROM_MIN, REMIND_UNTIL_MIN]).toEqual([75, 130]);
    const inWindow = minutesAhead => minutesAhead >= REMIND_FROM_MIN && minutesAhead <= REMIND_UNTIL_MIN;
    /* a call on the half hour, seen by the run every 15 minutes */
    expect([135, 120, 105, 90, 75, 60].filter(inWindow)).toEqual([120, 105, 90, 75]);
  });
  it('a call two hours ahead: claimed, then sent, once', async () => {
    list = [appt('recA', '12:00')];
    const r = await cron();
    expect(r.status).toBe(200);
    expect(green()).toHaveLength(1);
    expect(patches()).toEqual(['true']);
    const order = calls.filter(c => (c.method === 'PATCH' && table(c.u) === 'Appointments') || /sendMessage/.test(c.u)).map(c => (c.method === 'PATCH' ? 'claim' : 'send'));
    expect(order).toEqual(['claim', 'send']);
  });
  it('a call an hour and a half ahead still gets it (the run two hours ahead had failed)', async () => {
    list = [appt('recA', '11:30')];
    await cron();
    expect(green()).toHaveLength(1);
  });
  it('an hour ahead is too late, and so is a call booked in the last half hour', async () => {
    list = [appt('recA', '11:00'), appt('recB', '12:00', { createdTime: new Date(NOW.getTime() - 10 * 60000).toISOString() })];
    await cron();
    expect(green()).toHaveLength(0);
    expect(patches()).toEqual([]);
    expect(bookedJustNow(new Date(NOW.getTime() - JUST_BOOKED_MS + 1000).toISOString(), NOW.getTime())).toBe(true);
    expect(bookedJustNow(new Date(NOW.getTime() - JUST_BOOKED_MS - 1000).toISOString(), NOW.getTime())).toBe(false);
    expect(bookedJustNow('', NOW.getTime())).toBe(false);
  });
  it('Green did not take it: the claim is given back, so the next run tries again', async () => {
    list = [appt('recA', '12:00')]; greenOk = false;
    await cron();
    expect(patches()).toEqual(['true', '']);
  });
  it('a claim that is not stored sends nothing', async () => {
    list = [appt('recA', '12:00')]; patchOk = false;
    await cron();
    expect(green()).toHaveLength(0);
  });
});

describe('the lead messages read every page of their query', () => {
  it('up to ten pages of a hundred, following the offset', () => {
    const src = read('api/lead-messaging.js');
    expect(QUERY_PAGES).toBe(10);
    expect(src).toContain("&pageSize=100${offset ? `&offset=${encodeURIComponent(offset)}` : ''}");
    expect(src).toContain('if (!offset) break;');
    expect(src).not.toMatch(/pageSize=100`, \{ headers: authHeaders \}\);\s*const j = await r\.json\(\)\.catch\(\(\) => \(\{\}\)\);\s*return j\.records/);
  });
});

describe('12. what a search engine reads', () => {
  it('a foreign page gets a heading, a sentence, and on the listing pages its trips', () => {
    const html = plainText({ h1: 'World Treks', sub: 'All of our treks.', items: [{ href: '/expedition/annapurna', name: 'Annapurna Circuit' }, { href: '/expedition/a&b', name: 'A <b> & C' }] });
    expect(html).toBe('<article><h1>World Treks</h1><p>All of our treks.</p><ul><li><a href="/expedition/annapurna">Annapurna Circuit</a></li><li><a href="/expedition/a&amp;b">A &lt;b&gt; &amp; C</a></li></ul></article>');
    expect(plainText({ h1: 'Our Story', sub: 'Who we are.' })).toBe('<article><h1>Our Story</h1><p>Who we are.</p></article>');
    expect(wrapText(plainText({ h1: 'x', sub: '' }))).toContain('id="ha-text"');
  });
  it('the build writes it for the English, German and Spanish pages, and a page for each legal page', () => {
    const src = read('scripts/generate-html-shells.mjs');
    expect(src).toContain("alternatesPath: `/${pg.path}`, text: foreignText('en', pg) }, EN_DIST);");
    expect(src).toContain('text: foreignText(lng, local) }, path.join(DIST, lng));');
    expect(src).toContain("const LEGAL_EN = [['terms', 'Terms & Conditions'], ['privacy', 'Privacy Policy'], ['cancellation', 'Cancellation Policy'], ['accessibility', 'Accessibility Statement']];");
    /* the same titles the pages set once React loads */
    for (const [file, title] of [['Terms', 'Terms & Conditions'], ['PrivacyPolicy', 'Privacy Policy'], ['CancellationPolicy', 'Cancellation Policy'], ['Accessibility', 'Accessibility Statement']]) {
      const f = fs.readdirSync('src/components/web_v2').find(n => n.startsWith(file) && n.endsWith('.jsx'));
      expect(read(`src/components/web_v2/${f}`), file).toMatch(new RegExp(`tx\\(['"]${title.replace(/[&]/g, '\\$&')}['"]\\)`));
    }
  });
  it('each foreign site serves its own legal page, and its sitemap may list it', () => {
    for (const l of ['en', 'de', 'es']) for (const p of SITES.LEGAL_PATHS) {
      expect(englishShellPath(`${l}.highair-expeditions.com`, p), `${l}${p}`).toBe(`/${l}${p}/index.html`);
    }
    expect(read('middleware.js')).toContain('const LEGAL = new Set(LEGAL_PATHS.map(p => p.slice(1)));');
  });
  it('the Hebrew pages that have translations name them', () => {
    const src = read('scripts/generate-html-shells.mjs');
    expect(src).toContain("const HE_HAS_TRANSLATIONS = new Set(['about', 'contact', 'annual-plan', 'treks', 'climbs', 'courses', 'app', 'blog']);");
    expect(src).toContain("...(HE_HAS_TRANSLATIONS.has(page.path) ? { alternatesPath: `/${page.path}` } : {}),");
    /* every one of them is a page the other sites really have */
    for (const p of ['about', 'contact', 'annual-plan', 'treks', 'climbs', 'app']) expect(SITES.CORE_PATHS, p).toContain(`/${p}`);
    /* the course page (15 Dec 2026) is on the English site only: German and Spanish carry no course */
    expect(SITES.CORE_PATHS).not.toContain('/courses');
    expect(src).toContain("{ path: 'courses', title: 'Mountaineering Courses & Training | HighAir Expeditions',");
  });
});
