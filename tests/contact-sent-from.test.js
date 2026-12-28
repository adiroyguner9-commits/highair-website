/* The contact form keeps where it was sent from, and no other form does (owner, 28 Dec 2026). */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import handler, { hebrewLeadEmail, foreignLeadEmail } from '../api/submit-lead.js';
import { sentFrom, sentFromText } from '../api/_lib/sent-from.js';

const HEADERS = { 'x-vercel-forwarded-for': '192.0.2.10', 'x-vercel-ip-city': 'Tel%20Aviv', 'x-vercel-ip-country': 'IL' };
const strip = h => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');

describe('where a contact form was sent from', () => {
  it('reads the address and the city', () => {
    const s = sentFrom({ headers: HEADERS }, 'Contact Form');
    expect(s).toEqual({ ip: '192.0.2.10', place: 'Tel Aviv, IL' });
    expect(sentFromText(s)).toBe('Tel Aviv, IL · 192.0.2.10');
  });
  it('is nothing for a trip page, and survives missing or strange headers', () => {
    expect(sentFrom({ headers: HEADERS }, 'Expedition Page - טיפוס לקילימנג׳רו')).toBe(null);
    expect(sentFrom({ headers: {} }, 'Contact Form')).toBe(null);
    expect(sentFrom({ headers: { ...HEADERS, 'x-vercel-ip-city': '%E0%A4%A' } }, 'Contact Form').ip).toBe('192.0.2.10');
    expect(sentFrom({ headers: { 'x-vercel-forwarded-for': '<b>x</b>', 'x-vercel-ip-city': '<script>' } }, 'Contact Form').ip).toBe('');
  });
  it('shows in the office email, in its language', () => {
    const f = { Name: 'ישראל ישראלי', Source: 'Contact Form', Message: 'שלום' };
    const from = { ip: '192.0.2.10', place: 'Tel Aviv, IL' };
    const he = strip(hebrewLeadEmail(f, {}, '', from).html);
    expect(he).toContain('נשלח מאזור'); expect(he).toContain('Tel Aviv, IL'); expect(he).toContain('כתובת IP'); expect(he).toContain('192.0.2.10');
    expect(strip(hebrewLeadEmail(f).html)).not.toContain('כתובת IP');
    const en = strip(foreignLeadEmail({ Name: 'Ana', Source: 'Contact Form' }, 'English', {}, '', from).html);
    expect(en).toContain('Sent from'); expect(en).toContain('IP address');
  });
});

describe('the form itself', () => {
  let calls, logs;
  const res = () => ({ code: 0, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; }, setHeader() {} });
  const send = async (source, extra = {}) => {
    const r = res();
    await handler({ method: 'POST', headers: { ...HEADERS, origin: 'https://www.highair-expeditions.com' }, body: { fields: { Name: 'ישראל ישראלי', Phone: '+972 0501234567', Email: 'a@example.com', Source: source, ...extra } } }, r);
    return r;
  };
  const created = () => { const c = calls.find(x => x.method === 'POST' && x.url.includes('Website%20Leads')); return JSON.parse(c.body).fields; };
  beforeEach(() => {
    calls = []; logs = [];
    vi.stubEnv('AIRTABLE_TOKEN', 't'); vi.stubEnv('AIRTABLE_BASE', 'b'); vi.stubEnv('RESEND_API_KEY', 'r');
    for (const k of ['log', 'warn', 'error']) vi.spyOn(console, k).mockImplementation((...a) => { logs.push(a.join(' ')); });
    vi.stubGlobal('fetch', async (url, o = {}) => {
      calls.push({ url: String(url), method: o.method || 'GET', body: o.body });
      return { ok: true, status: 200, json: async () => ({ id: 'recX', records: [] }) };
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('contact form: saved on the lead and in the email, never in the logs', async () => {
    expect((await send('Contact Form', { Message: 'שלום', 'Sent From': 'made up' })).code).toBe(200);
    expect(created()['Sent From']).toBe('Tel Aviv, IL · 192.0.2.10');
    expect(calls.find(c => c.url.includes('resend')).body).toContain('192.0.2.10');
    expect(logs.join('\n')).not.toContain('192.0.2.10');
  });
  it('a trip page: nothing kept, also when the body claims it', async () => {
    expect((await send('Expedition Page - טיפוס לקילימנג׳רו', { Expedition: 'טיפוס לקילימנג׳רו', 'Sent From': 'made up' })).code).toBe(200);
    expect(created()).not.toHaveProperty('Sent From');
    expect(calls.find(c => c.url.includes('resend')).body).not.toContain('192.0.2.10');
  });
});
