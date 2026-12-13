/* Review of 1 Dec 2026, step 2: what the lead forms store.

   13. A visitor abroad types the national number beside the country picker and the field sends
       "+49 0151 23456789". The forms stored the 0 after the code (+49 0151…), a number WhatsApp
       cannot open; the call booking already joined it properly. One rule now (api/_lib/phone.js).
   14. A second person on a shared number (a spouse, a parent booking for a child) asking about the
       same trip was added as a line of text to the first person's card: no card, no agent, no
       alert. The same person = the same first name on the number (owner, 24 Nov 2026). */
import { describe, it, expect, vi, beforeEach } from 'vitest';

process.env.AIRTABLE_TOKEN = 'tok';
process.env.AIRTABLE_BASE = 'appTEST';
delete process.env.RESEND_API_KEY;

let cards = [];
let calls = [];
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
  const u = decodeURIComponent(String(url));
  const method = opts.method || 'GET';
  calls.push({ u, method, body: opts.body ? JSON.parse(opts.body) : null });
  if (u.includes('/Agents') || u.includes('/AppContent')) return json({ records: [] });
  if (u.includes('/Website Leads') && method === 'GET') return json({ records: cards });
  if (u.includes('/Website Leads')) return json({ id: 'recNEW' });
  return json({});
}));

const { fieldPhone, normalizePhone } = await import('../api/_lib/phone.js');
const { cardToAppend } = await import('../api/_lib/active-lead.js');
const { default: submitLead, canonPhone } = await import('../api/submit-lead.js');
const { bookingPhone } = await import('../api/book-slot.js');

let n = 0;
async function send(fields) {
  n += 1;
  const res = { code: 0, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  await submitLead({ method: 'POST', headers: { origin: 'https://highair-expeditions.com', 'x-real-ip': `10.0.0.${n}`, 'x-forwarded-for': `10.0.0.${n}` }, body: { fields } }, res);
  return res;
}
const created = () => calls.filter(c => c.method === 'POST' && c.u.includes('/Website Leads'));
const patched = () => calls.filter(c => c.method === 'PATCH' && c.u.includes('/Website Leads'));
const card = (id, Name, Expedition, Stage, extra = {}) => ({ id, fields: { Name, Expedition, Stage, 'Created Time': '2026-11-20T10:00:00+02:00', ...extra } });

beforeEach(() => { cards = []; calls = []; });

describe('13. the phone a lead form stores', () => {
  it('a number from abroad is joined the way it is dialled: without the 0 in front of the national part', () => {
    expect(canonPhone('+49 0151 23456789')).toBe('+4915123456789');
    expect(canonPhone('+44 07911 123456')).toBe('+447911123456');
    expect(canonPhone('+61 0412 345 678')).toBe('+61412345678');
    expect(canonPhone('+1 201-555-0123')).toBe('+12015550123');      // no 0 to drop; the 0 inside stays
    expect(canonPhone('+39 06 1234567')).toBe('+39061234567');       // Italy keeps its 0
    expect(canonPhone('+4915123456789')).toBe('+4915123456789');     // one piece, as typed
  });
  it('an Israeli number is stored exactly as before', () => {
    for (const raw of ['050-1234567', '+972 050-1234567', '+972 50-1234567', '0501234567', '972501234567', '03-1234567', '+972 03-1234567']) {
      expect(canonPhone(raw), raw).toBe(normalizePhone(raw));
    }
    expect(canonPhone('+972 050-1234567')).toBe('+972501234567');
  });
  it('the booking and the forms are one rule', () => {
    expect(bookingPhone).toBe(fieldPhone);
    expect(fieldPhone('0151 23456789', '+49')).toBe('+4915123456789');
  });
  it('never an empty phone for a number the old rule would have stored', () => {
    expect(canonPhone('+1 0000000000')).toBe(normalizePhone('+1 0000000000'));
    expect(canonPhone('')).toBe('');
  });
  it('the handler saves the joined number', async () => {
    const r = await send({ Name: 'Hans Meier', Phone: '+49 0151 23456789', Expedition: 'Kilimanjaro', Source: 'Expedition Page' });
    expect(r.code).toBe(200);
    expect(created()).toHaveLength(1);
    expect(created()[0].body.fields.Phone).toBe('+4915123456789');
  });
});

describe('14. the card a second enquiry is added to', () => {
  const open = card('recOPEN', 'דנה לוי', 'Kilimanjaro', 'Call Scheduled');
  it('the same person, the same trip, an open card: that card', () => {
    expect(cardToAppend([open], { name: 'דנה', expedition: 'קילימנג׳רו' })?.id).toBe('recOPEN');
    expect(cardToAppend([open], { name: 'דנה לוי-כהן', expedition: 'Kilimanjaro' })?.id).toBe('recOPEN');
    expect(cardToAppend([card('a', 'דנה לוי', 'Kilimanjaro', '')], { name: 'דנה', expedition: 'Kilimanjaro' })?.id).toBe('a');   // a blank stage is a new lead
    expect(cardToAppend([open], { name: 'דנה', expedition: 'Kilimanjaro Kosher' })?.id).toBe('recOPEN');                          // one trip (owner, 1 Dec 2026)
  });
  it('another person on the number: a card of their own', () => {
    expect(cardToAppend([open], { name: 'יוסי לוי', expedition: 'Kilimanjaro' })).toBeNull();
    expect(cardToAppend([card('a', '', 'Kilimanjaro', 'New Lead')], { name: 'דנה', expedition: 'Kilimanjaro' })).toBeNull();
  });
  it('another trip, a closed card, or a trip with no name: a card of their own', () => {
    expect(cardToAppend([open], { name: 'דנה', expedition: 'Elbrus' })).toBeNull();
    for (const stage of ['Deposit A Paid', 'Not Relevant', 'Cancelled', 'לקוח רשום']) {
      expect(cardToAppend([card('c', 'דנה לוי', 'Kilimanjaro', stage)], { name: 'דנה', expedition: 'Kilimanjaro' }), stage).toBeNull();
    }
    expect(cardToAppend([open], { name: 'דנה', expedition: '' })).toBeNull();
    expect(cardToAppend([], { name: 'דנה', expedition: 'Kilimanjaro' })).toBeNull();
  });
  it('among several, this person’s open card for this trip wins, newest first', () => {
    const list = [
      card('other', 'יוסי לוי', 'Kilimanjaro', 'New Lead', { 'Created Time': '2026-11-30T10:00:00+02:00' }),
      card('closed', 'דנה לוי', 'Kilimanjaro', 'Not Relevant', { 'Created Time': '2026-11-29T10:00:00+02:00' }),
      card('elbrus', 'דנה לוי', 'Elbrus', 'New Lead', { 'Created Time': '2026-11-28T10:00:00+02:00' }),
      card('old', 'דנה לוי', 'Kilimanjaro', 'No Answer', { 'Created Time': '2026-10-01T10:00:00+02:00' }),
      card('new', 'דנה לוי', 'Kilimanjaro', 'Call Done', { 'Created Time': '2026-11-10T10:00:00+02:00' }),
    ];
    expect(cardToAppend(list, { name: 'דנה', expedition: 'Kilimanjaro' })?.id).toBe('new');
  });
});

describe('14. the handler', () => {
  const form = Name => ({ Name, Phone: '050-1234567', Expedition: 'Kilimanjaro', Source: 'Expedition Page', Experience: 'שאלה' });
  it('the same person again: a line on their open card, no new card', async () => {
    cards = [card('recOPEN', 'דנה לוי', 'Kilimanjaro', 'Call Scheduled', { Experience: 'קודם' })];
    const r = await send(form('דנה'));
    expect(r.body).toEqual({ ok: true, linked: true, leadId: 'recOPEN' });
    expect(created()).toHaveLength(0);
    expect(patched()).toHaveLength(1);
    expect(patched()[0].u).toContain('/recOPEN');
    expect(patched()[0].body.fields.Experience).toMatch(/^קודם\n---\n\[פנייה נוספת \d{2}\/\d{2}\/\d{4}\] Kilimanjaro: שאלה$/);
  });
  it('a second person on the same number, the same trip: their own card, and the first card is not touched', async () => {
    cards = [card('recOPEN', 'דנה לוי', 'Kilimanjaro', 'Call Scheduled', { Experience: 'קודם' })];
    const r = await send(form('יוסי לוי'));
    expect(r.body).toEqual({ ok: true, leadId: 'recNEW' });
    expect(patched()).toHaveLength(0);
    expect(created()).toHaveLength(1);
    expect(created()[0].body.fields).toMatchObject({ Name: 'יוסי לוי', Phone: '+972501234567', Expedition: 'Kilimanjaro', Stage: 'New Lead' });
  });
  it('the lookup reads the name and the text of every card on the number', async () => {
    await send(form('דנה'));
    const read = calls.find(c => c.method === 'GET' && c.u.includes('/Website Leads'));
    for (const f of ['Name', 'Experience', 'Expedition', 'Stage']) expect(read.u).toContain(`fields[]=${f}`);
    expect(read.u).toContain('"501234567"');
  });
  it('the same person on a closed card, or for another trip: a new card, as before', async () => {
    cards = [card('recPAID', 'דנה לוי', 'Kilimanjaro', 'Deposit A Paid'), card('recELB', 'דנה לוי', 'Elbrus', 'New Lead')];
    await send(form('דנה'));
    expect(patched()).toHaveLength(0);
    expect(created()).toHaveLength(1);
  });
  it('a lookup that fails still saves the lead', async () => {
    cards = null;   // records: null → no cards
    const r = await send(form('דנה'));
    expect(r.code).toBe(200);
    expect(created()).toHaveLength(1);
  });
});
