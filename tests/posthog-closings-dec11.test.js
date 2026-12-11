/* Lead ↔ closing in PostHog (owner, 11 Dec 2026: "כן" to ranking expedition pages and campaigns by
   closings, not only leads). The page identifies the visitor by the Lead Center's ID for the lead (never
   a name, phone or email), and marks the lead "posthog: yes" only when PostHog runs in that visit; the
   Lead Center then sends a `closed` event with the same ID. */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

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
  if (u.includes('/Website Leads')) return json({ id: 'recNEW0000000000A' });
  return json({});
}));

const { default: submitLead, POSTHOG_LINE, hasPostHogLine } = await import('../api/submit-lead.js');
const { identifyLead, identifyFromResponse, postHogActive } = await import('../src/utils/posthog.js');

let n = 0;
async function send(fields, attribution) {
  n += 1;
  const res = { code: 0, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  await submitLead({ method: 'POST', headers: { origin: 'https://highair-expeditions.com', 'x-real-ip': `10.1.0.${n}`, 'x-forwarded-for': `10.1.0.${n}` }, body: { fields, ...(attribution ? { attribution } : {}) } }, res);
  return res;
}
const created = () => calls.filter(c => c.method === 'POST' && c.u.includes('/Website Leads'));
const patched = () => calls.filter(c => c.method === 'PATCH' && c.u.includes('/Website Leads'));
const form = Name => ({ Name, Phone: '050-1234567', Expedition: 'Kilimanjaro', Source: 'Expedition Page - טיפוס לקילימנג׳רו' });

beforeEach(() => { cards = []; calls = []; });

describe('the server', () => {
  it('answers with the new lead\'s ID', async () => {
    const r = await send(form('דנה'));
    expect(r.code).toBe(200);
    expect(r.body).toEqual({ ok: true, leadId: 'recNEW0000000000A' });
  });
  it('marks the lead only when the page says PostHog runs (a real true)', async () => {
    await send(form('דנה'), { gclid: 'Cj0KCQiA1234567890abcdef', posthog: true });
    expect(created()[0].body.fields.Attribution).toBe(`gclid: Cj0KCQiA1234567890abcdef\n${POSTHOG_LINE}`);
    calls = [];
    for (const v of [false, 'true', 1, undefined]) {
      await send(form('דנה'), { gclid: 'Cj0KCQiA1234567890abcdef', posthog: v });
    }
    for (const c of created()) expect(c.body.fields.Attribution).toBe('gclid: Cj0KCQiA1234567890abcdef');
  });
  it('a second enquiry on an open card: the card\'s ID, and the mark is added once', async () => {
    const card = (Attribution) => ({ id: 'recOPEN000000000A', fields: { Name: 'דנה לוי', Expedition: 'Kilimanjaro', Stage: 'Call Scheduled', 'Created Time': '2026-11-20T10:00:00+02:00', Experience: 'קודם', ...(Attribution ? { Attribution } : {}) } });
    cards = [card('מגע ראשון: Google')];
    const r = await send(form('דנה'), { posthog: true });
    expect(r.body).toEqual({ ok: true, linked: true, leadId: 'recOPEN000000000A' });
    expect(patched()[0].body.fields.Attribution).toBe(`מגע ראשון: Google\n${POSTHOG_LINE}`);
    calls = []; cards = [card(`מגע ראשון: Google\n${POSTHOG_LINE}`)];
    await send(form('דנה'), { posthog: true });
    expect(patched()[0].body.fields.Attribution).toBeUndefined();
    calls = []; cards = [card('מגע ראשון: Google')];
    await send(form('דנה'));
    expect(patched()[0].body.fields.Attribution).toBeUndefined();
  });
  it('the mark is read as a whole line only', () => {
    expect(hasPostHogLine(`a\n${POSTHOG_LINE}`)).toBe(true);
    expect(hasPostHogLine(POSTHOG_LINE)).toBe(true);
    expect(hasPostHogLine('referrer: x.com/?posthog: yes')).toBe(false);
    expect(hasPostHogLine('')).toBe(false);
  });
});

describe('the page', () => {
  it('before PostHog runs nothing is identified, and an answer is never used up', async () => {
    expect(postHogActive()).toBe(false);
    expect(() => identifyLead('recNEW0000000000A')).not.toThrow();
    const res = json({ ok: true, leadId: 'recNEW0000000000A' });
    identifyFromResponse(res);
    expect(await res.json()).toEqual({ ok: true, leadId: 'recNEW0000000000A' });   // the form can still read it
    expect(() => identifyFromResponse(null)).not.toThrow();
  });
  it('only a Lead Center ID is ever sent to PostHog, never a person', () => {
    const ph = readFileSync(new URL('../src/utils/posthog.js', import.meta.url), 'utf8');
    expect(ph).toMatch(/const LEAD_ID = \/\^rec\[A-Za-z0-9\]\{14\}\$\//);
    expect(ph).toMatch(/LEAD_ID\.test\(String\(id \|\| ''\)\)\) ph\.identify\(String\(id\)\)/);
    expect(ph).not.toMatch(/ph\.identify\([^)]*,/);   // the ID alone, never with person properties
  });
  it('every lead form identifies the visitor after a saved lead, and the forms send the flag', () => {
    for (const f of ['ExpeditionDetail', 'ContactPage', 'SafariPage', 'CTASection', 'WaitlistDialog', 'TrekMatchPage']) {
      const s = readFileSync(new URL(`../src/components/web_v2/${f}.jsx`, import.meta.url), 'utf8');
      expect(s, f).toMatch(/identifyFromResponse\(res\);/);
      expect(s, f).toMatch(/getAttribution\(\)/);
    }
    expect(readFileSync(new URL('../src/utils/attribution.js', import.meta.url), 'utf8')).toMatch(/posthog:\s+postHogActive\(\)/);
  });
});
