/* The team books a call for a lead whose agent does not sell that trip by default: Eldar Solomon is out of
   the Kilimanjaro queue, and a lead of his that turns to Kilimanjaro stays his (owner, 20 Dec 2026: "הוא יכול
   רק להעביר לידים שלו לקילימנג׳רו ולעשות להם שיחה"). With everyone on the queue on a call, the booking was
   refused although he was free. The real /api/book-slot against a stand-in Airtable in memory. */
import { describe, it, expect, vi, beforeEach } from 'vitest';

process.env.AIRTABLE_BASE = 'appTEST';
process.env.AIRTABLE_TOKEN = 'tok';
process.env.PUSH_HOOK_SECRET = 'shared-secret';
for (const k of ['log', 'warn', 'error']) vi.spyOn(console, k).mockImplementation(() => {});

const { default: bookSlot } = await import('../api/book-slot.js');

const agent = (id, Name, ...Destinations) => ({ id, fields: { Name, Type: 'Sales', Destinations } });
const AGENTS = [agent('a1', 'Tomer Lan', 'Kilimanjaro'), agent('a2', 'Tomer Harush', 'Kilimanjaro'), agent('a3', 'Raz Ohana', 'Kilimanjaro'), agent('a4', 'Eldar Solomon', 'Kazbek')];
const QUEUE = ['Tomer Lan', 'Tomer Harush', 'Raz Ohana'];
let busy, owner, patches, created, answer;
const json = d => new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
const stand = () => vi.fn(async (input, init = {}) => {
  const u = decodeURIComponent(String(input)), m = (init.method || 'GET').toUpperCase();
  if (!u.includes('api.airtable.com')) return json({ ok: true });
  if (u.includes('/Agents')) return json({ records: AGENTS });
  if (u.includes('/Website Leads/') && m === 'PATCH') { patches.push(JSON.parse(init.body).fields); return json({ id: 'recL', fields: {} }); }
  if (u.includes('/Website Leads')) return json({ records: u.includes('{Phone}') ? [{ id: 'recL', createdTime: '2026-12-19T18:00:00.000Z', fields: { Name: 'דנה לוי', Phone: '+972500000001', Expedition: 'Kilimanjaro', 'Assigned Agent': owner, Stage: 'New Lead', 'Created Time': '2026-12-19T18:00:00.000Z' } }] : [] });
  if (u.includes('/Appointments/') && m === 'PATCH') { stamped.push(JSON.parse(init.body).fields); return json({ id: 'recCALL1', fields: {} }); }
  if (u.includes('/Appointments') && m === 'POST') { created.push(JSON.parse(init.body)); return json({ id: 'recCALL1', fields: {} }); }
  if (u.includes('/Appointments') && m === 'GET') return json({ records: busy.map((b, i) => ({ id: `recB${i}`, fields: { Time: b.hour || '10:00', Agent: b.agent ?? b, Expedition: 'Kilimanjaro' } })) });
  return json({ records: [] });
});
let stamped;
let n = 0;
async function book(staff) {
  let status = 200;
  const res = { status(s) { status = s; return this; }, json(b) { answer = b; return this; }, end() { return this; }, setHeader() { return this; } };
  await bookSlot({ method: 'POST', headers: { 'x-vercel-forwarded-for': `10.8.0.${n++ % 250}`, ...(staff ? { 'x-hook-key': 'shared-secret' } : {}) }, socket: {},
    body: { date: '2027-03-07', time: '10:00', name: 'דנה לוי', phone: '0500000001', expedition: 'Kilimanjaro', ...(staff ? { staff: true } : {}) } }, res);
  return status;
}
beforeEach(() => { stamped = []; answer = null; patches = []; created = []; owner = 'Eldar Solomon'; busy = QUEUE; vi.stubGlobal('fetch', stand()); });

describe('a lead keeps its own agent for the call, whatever the trip', () => {
  it('the team books at an hour when the whole queue is on calls and he is free', async () => {
    expect(await book(true)).toBe(200);
    expect(created).toHaveLength(1);
    expect(patches.some(p => 'Assigned Agent' in p)).toBe(false);           // still his
  });
  it('the customer gets the same answer', async () => { expect(await book(false)).toBe(200); });
  it('refused when he is on a call too', async () => {
    busy = [...QUEUE, 'Eldar Solomon'];
    expect(await book(true)).toBe(409);
    expect(created).toHaveLength(0);
  });
  it('refused for a lead of nobody, as before', async () => {
    owner = '';
    expect(await book(true)).toBe(409);
  });
});

/* Tomer Lan, 29 Dec 2026 (sent on by the owner): he set a call for a quarter past his other one, and the lead
   went to Tomer Harush by itself. Two leads on 27 and 28 Dec, taken back by hand. */
describe('the team sets an hour: the lead never changes agent', () => {
  const at = (agent, hour) => ({ agent, hour });
  beforeEach(() => { owner = 'Tomer Lan'; });
  for (const [hour, what] of [['09:45', 'started a quarter of an hour before'], ['10:15', 'starts a quarter of an hour after']]) {
    it(`their other call ${what}: booked, with the same agent`, async () => {
      busy = [at('Tomer Lan', hour)];
      expect(await book(true)).toBe(200);
      expect(created).toHaveLength(1);
      expect(patches.length).toBeGreaterThan(0);
      expect(patches.some(p => 'Assigned Agent' in p)).toBe(false);
      expect(stamped.map(f => f.Agent)).toEqual(['Tomer Lan']);
    });
  }
  it('also when they are the only one who sells the trip (Peleg, Everest Base Camp)', async () => {
    busy = [at('Tomer Lan', '09:45'), at('Tomer Harush', '10:00'), at('Raz Ohana', '10:00')];
    expect(await book(true)).toBe(200);
    expect(patches.some(p => 'Assigned Agent' in p)).toBe(false);
  });
  it('the very same hour: refused by name, nobody else gets the lead', async () => {
    busy = [at('Tomer Lan', '10:00')];
    expect(await book(true)).toBe(409);
    expect(answer).toEqual({ error: 'agent_busy', agent: 'Tomer Lan' });
    expect(created).toHaveLength(0);
    expect(patches).toHaveLength(0);
  });
  it('a lead of nobody still goes to somebody who is free then', async () => {
    owner = '';
    busy = [at('Tomer Lan', '09:45'), at('Raz Ohana', '10:00')];
    expect(await book(true)).toBe(200);
    expect(patches.map(p => p['Assigned Agent']).filter(Boolean)).toEqual(['Tomer Harush']);
  });
  it('a customer is still never put on an agent who is mid-call', async () => {
    busy = [at('Tomer Lan', '09:45')];
    expect(await book(false)).toBe(409);
    expect(created).toHaveLength(0);
  });
});
