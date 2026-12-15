/**
 * The waitlist email, once a day: GET /api/waitlist-notify (Vercel cron, vercel.json).
 *
 * Owner, 15 Dec 2026: a trip with no dates takes a waitlist, and the people on it "יקבלו מייל ברגע
 * שייפתחו תאריכים". Each run reads the waitlist leads not yet told ({Waitlist Notified} empty, an
 * email on the row), and every Groups row. A lead whose trip has a group the site shows that opened
 * after the lead joined gets one email (./_lib/waitlist.js), and its card gets the day and a line in
 * the Activity Log. A group added straight in Airtable counts the same as one added in the admin:
 * the run compares with Groups itself.
 *
 * The row is claimed before the send and released if the send fails, so two runs never mail twice.
 * It runs in the morning (vercel.json) and stops while lead messaging is paused (AppContent
 * lead_messaging_paused), like the other lead messages. An email is not held by the WhatsApp send
 * window (./_lib/iltime.js).
 *
 * ?dry=1 lists who would get it and sends nothing (still behind CRON_SECRET).
 *
 * SECURITY: requires CRON_SECRET (same pattern as send-reminders.js).
 */
import { WAITLIST_SKIP_STAGES, tripOfLead, openedGroups, waitlistEmail, waitlistLogLine, waitlistTrip } from './_lib/waitlist.js';

/* A first run, or a group of a popular trip opening, is a burst: the rest go the next day. */
const MAX_PER_RUN = 40;

function isAuthorizedCron(req) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.error('[waitlist-notify] CRON_SECRET env var not set — refusing all invocations');
    return false;
  }
  const m = /^Bearer\s+(.+)$/.exec(req.headers.authorization || '');
  if (!m) return false;
  const a = Buffer.from(m[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function allRows(url, headers) {
  const rows = [];
  let offset = '';
  do {
    const r = await fetch(`${url}${offset ? `&offset=${offset}` : ''}`, { headers });
    if (!r.ok) throw new Error(`Airtable ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    rows.push(...(j.records || []));
    offset = j.offset || '';
  } while (offset);
  return rows;
}

const israelYMD = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });

export default async function handler(req, res) {
  if (!isAuthorizedCron(req)) return res.status(401).json({ error: 'Unauthorized' });
  const TOKEN = process.env.AIRTABLE_TOKEN;
  const BASE = process.env.AIRTABLE_BASE;
  const RESEND = process.env.RESEND_API_KEY;
  if (!TOKEN || !BASE || !RESEND) return res.status(500).json({ error: 'Missing env vars' });
  const dry = String(req.query?.dry || '') === '1';
  const headers = { Authorization: `Bearer ${TOKEN}` };

  try {
    const pr = await fetch(`https://api.airtable.com/v0/${BASE}/AppContent?filterByFormula=${encodeURIComponent('{Key}="lead_messaging_paused"')}&fields[]=Value&maxRecords=1`, { headers });
    if (pr.ok) {
      const v = String((await pr.json()).records?.[0]?.fields?.Value || '').trim().toLowerCase();
      if (!dry && ['1', 'true', 'yes', 'on'].includes(v)) return res.json({ ok: true, paused: true });
    }
  } catch (e) { console.warn('[waitlist-notify] pause check non-fatal:', e.message); }

  const LEADS = `https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Website Leads')}`;
  const leadFields = ['Name', 'Email', 'Source', 'Expedition', 'Stage', 'Language', 'Activity Log'].map(f => `fields[]=${encodeURIComponent(f)}`).join('&');
  const formula = encodeURIComponent(`AND(FIND('Waitlist',{Source}&''),{Email}!='',NOT({Waitlist Notified}))`);
  const groupFields = ['Event', 'Departure', 'Return', 'Hidden'].map(f => `fields[]=${encodeURIComponent(f)}`).join('&');

  let leads, groups;
  try {
    [leads, groups] = await Promise.all([
      allRows(`${LEADS}?filterByFormula=${formula}&pageSize=100&${leadFields}`, headers),
      allRows(`https://api.airtable.com/v0/${BASE}/Groups?pageSize=100&${groupFields}`, headers),
    ]);
  } catch (e) {
    console.error('[waitlist-notify] read failed:', e.message);
    return res.status(502).json({ error: 'Airtable read failed' });
  }

  const today = israelYMD();
  const due = [];
  for (const lead of leads) {
    const f = lead.fields || {};
    if (WAITLIST_SKIP_STAGES.has(f.Stage)) continue;
    const exp = tripOfLead(f);
    if (!exp) continue;
    const opened = openedGroups(exp, groups, lead.createdTime, today);
    if (opened.length) due.push({ lead, exp, opened });
  }

  if (dry) {
    return res.json({ ok: true, dry: true, waiting: leads.length, due: due.map(d => ({
      id: d.lead.id, trip: waitlistTrip(d.lead.fields.Source) || d.lead.fields.Expedition, page: d.exp.slug,
      stage: d.lead.fields.Stage || '', language: d.lead.fields.Language || 'Hebrew', dates: d.opened.map(g => g.departure),
    })) });
  }

  let sent = 0, failed = 0;
  for (const { lead, exp, opened } of due.slice(0, MAX_PER_RUN)) {
    const f = lead.fields;
    const patch = async fields => fetch(`${LEADS}/${lead.id}`, {
      method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }),
    });
    /* Claim first: a second run sees the day and passes. */
    const claim = await patch({ 'Waitlist Notified': today }).catch(e => ({ ok: false, status: e.message }));
    if (!claim.ok) { failed++; console.error('[waitlist-notify] claim failed', lead.id, claim.status); continue; }
    const { subject, html } = waitlistEmail({ fields: f, exp, groups: opened });
    let ok = false;
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'HighAir Expeditions <noreply@highair-expeditions.com>', to: [String(f.Email).trim()], subject, html }),
      });
      ok = r.ok;
      if (!ok) console.error('[waitlist-notify] send failed', lead.id, r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error('[waitlist-notify] send failed', lead.id, e.message); }
    if (!ok) {
      failed++;
      await patch({ 'Waitlist Notified': null }).catch(() => {});
      continue;
    }
    sent++;
    const line = waitlistLogLine(opened);
    await patch({ 'Activity Log': f['Activity Log'] ? `${line}\n${f['Activity Log']}` : line })
      .catch(e => console.warn('[waitlist-notify] log line non-fatal:', e.message));
  }
  console.log(`[waitlist-notify] waiting ${leads.length}, due ${due.length}, sent ${sent}, failed ${failed}`);
  return res.json({ ok: true, waiting: leads.length, due: due.length, sent, failed });
}
