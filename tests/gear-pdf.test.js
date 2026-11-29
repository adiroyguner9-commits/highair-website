/* The gear list PDF for a name and an email (owner, 29 Nov 2026: "לייטבוקס כזה, רק עם שם ומייל, והם
   יקבלו את זה גם ישירות למייל. ואז ככה גם נוכל לדעת כמה אנשים מורידים ומי"). Airtable and Resend are
   stand-ins: nothing leaves the test. */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

process.env.AIRTABLE_TOKEN = 'tok';
process.env.AIRTABLE_BASE = 'appTEST';
process.env.RESEND_API_KEY = 're_test';
const { default: handler, gearEmail, GEAR_PDFS } = await import('../api/gear-pdf.js');

let calls;
const call = body => new Promise(done => {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { done({ code: this.code, body: b }); return this; }, end() { done({ code: this.code }); } };
  handler({ method: 'POST', body, headers: { 'x-vercel-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}` }, socket: {} }, res);
});
const good = (o = {}) => ({ name: 'נועה לוי', email: 'Noa@Example.com', dest: 'kilimanjaro', consent: true, utm: { utm_source: 'facebook', utm_campaign: 'kili' }, referrer: 'https://www.google.com/', ...o });

beforeEach(() => {
  calls = [];
  vi.stubGlobal('fetch', async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (String(url).includes('api.airtable.com') && init.method === 'POST') return new Response(JSON.stringify({ records: [{ id: 'recNEW00000000001' }] }), { status: 200 });
    return new Response('{}', { status: 200 });
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('POST /api/gear-pdf', () => {
  it('keeps who asked in "Gear Downloads", emails them the list, and answers with the PDF', async () => {
    const r = await call(good());
    expect(r).toMatchObject({ code: 200, body: { ok: true, pdf: '/docs/gear/kilimanjaro.pdf', emailed: true } });
    const row = calls.find(c => c.url.includes('/Gear%20Downloads') && c.method === 'POST').body.records[0].fields;
    expect(row).toMatchObject({ Name: 'נועה לוי', Email: 'noa@example.com', Destination: 'Kilimanjaro', Consent: true, 'UTM Source': 'facebook', 'UTM Campaign': 'kili', Referrer: 'https://www.google.com/' });
    const mail = calls.find(c => c.url === 'https://api.resend.com/emails').body;
    expect(mail.to).toEqual(['noa@example.com']);
    expect(mail.subject).toBe('רשימת הציוד לקילימנג׳רו | HighAir Expeditions');
    expect(mail.attachments).toEqual([{ filename: 'HighAir-Kilimanjaro-gear-list.pdf', path: 'https://www.highair-expeditions.com/docs/gear/kilimanjaro.pdf' }]);
    expect(calls.some(c => c.method === 'PATCH' && c.body.fields.Emailed === true)).toBe(true);
  });
  it('refuses without a name, a real email, the consent or a known list, and drops what a bot fills', async () => {
    expect((await call(good({ name: 'א' }))).body.error).toBe('name');
    expect((await call(good({ email: 'noa@' }))).body.error).toBe('email');
    expect((await call(good({ consent: false }))).body.error).toBe('consent');
    expect((await call(good({ dest: 'everest' }))).body.error).toBe('unknown_list');
    expect((await call(good({ _hp: 'x' }))).code).toBe(400);
    expect(calls).toHaveLength(0);
  });
  it('the visitor still gets the PDF when Airtable and the email both fail', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 500 }));
    expect((await call(good({ dest: 'ebc' })))).toMatchObject({ code: 200, body: { ok: true, pdf: '/docs/gear/ebc.pdf', emailed: false } });
  });
  it('the email is the site template, first name escaped, a button to the PDF', () => {
    const m = gearEmail({ first: '&lt;b&gt;', dest: 'aconcagua' });
    expect(m.html).toContain('היי &lt;b&gt;,');
    expect(m.html).toContain('https://www.highair-expeditions.com/docs/gear/aconcagua.pdf');
    expect(m.html).not.toMatch(/[—–]/);
    expect(Object.keys(GEAR_PDFS)).toEqual(['kilimanjaro', 'ebc', 'aconcagua']);
  });
});

describe('the window on the page', () => {
  const page = readFileSync(new URL('../src/components/web_v2/GearArticle.jsx', import.meta.url), 'utf8');
  const dlg = readFileSync(new URL('../src/components/web_v2/GearPdfDialog.jsx', import.meta.url), 'utf8');
  it('both the button and the cover open it the first time, straight to the PDF after that', () => {
    expect(page.match(/onClick=\{getPdf\}/g)).toHaveLength(2);
    expect(page).toContain('const getPdf = e => { if (askedBefore()) return; e.preventDefault(); setPdfAsk(true); };');
  });
  it('asks only for a name, an email and the site\'s own consent, and opens the PDF from its own link', () => {
    expect(dlg).toContain("field('name', 'שם מלא'");
    expect(dlg).toContain("field('email', 'מייל'");
    expect(dlg).toContain('אני מסכימ/ה למדיניות הפרטיות ולקבלת דיוור שיווקי');
    expect(dlg).toContain('<a href={pdf} target="_blank" rel="noopener" className="gpd-btn">פתיחת ה-PDF</a>');
  });
  it('the card is short: a title, one line, the button (owner: "נוריד שם את כל המלל הזה")', () => {
    expect(page).not.toMatch(/\{total\} פריטים בעמוד/);   // no item count on the card, it can put people off
    expect(page).not.toContain('gg-pdfkick');
  });
});
