/**
 * POST /api/notify-reschedule   { phone, name, expedition, date, time }
 *
 * Sends the customer a WhatsApp the moment an admin moves their booked call to a
 * new date/time in the Lead Center. Cross-origin from app.highair-expeditions.com
 * (CORS via setSecurityHeaders, same as book-slot / notify-deposit). Best-effort:
 * a bad phone / missing Green API config just returns a skip, never an error.
 */
import { setSecurityHeaders, checkRateLimit, escFml } from './_security.js';
import { destHe } from './_lib/dest.js';
import { hiHe } from './_lib/name.js';   // WhatsApp greeting — first name only

const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
import { greenFetch } from './_lib/green.js';
import { hookAllowed } from './_lib/hook-auth.js';
import { fetchActiveLead } from './_lib/active-lead.js';
import { messagingPaused, whatsappVerdict, isEnglishLead, CHANNEL_FIELDS } from './_lib/lead-channel.js';
import { msgRescheduleEn } from './_lib/lead-en.js';
import { theirWhen, clockOf } from './_lib/us-clock.js';
const HE_DAYS   = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function formatDateHe(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  if (isNaN(d)) return dateStr;
  return `יום ${HE_DAYS[d.getDay()]}, ${d.getDate()} ב${HE_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function toIntlIL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972') && d[3] === '0') d = '972' + d.slice(4);
  else if (d.startsWith('0')) d = '972' + d.slice(1);
  else if (d.length === 9 && d[0] === '5') d = '972' + d;
  return d;
}

/** The call has moved, in Hebrew. `phone`: a number of the USA or Canada, or a place (clockOf), reads its own day and hour. */
export function msgReschedule(name, expedition, date, time, phone = '') {
  const at = theirWhen(phone, date, time);
  return `${hiHe(name)} 🙂\n\n`
    + `רצינו לעדכן שמועד השיחה שלנו${expedition ? ` בנוגע ל${destHe(expedition)}` : ''} עודכן 🗓️\n\n`
    + `🗓️ מתי? ${formatDateHe(at.date)}\n⏰ שעה: ${at.time}\n\n`
    + `נתקשר אליך במועד החדש. נתראה! 😁`;
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!hookAllowed(req)) return res.status(401).json({ error: 'Unauthorized' });
  // Rate limit: this endpoint sends WhatsApp from the company number, so cap abuse.
  if (!checkRateLimit(req, 'notify-reschedule')) return res.status(429).json({ error: 'Too many requests' });

  const GA_INSTANCE = process.env.GREENAPI_INSTANCE, GA_TOKEN = process.env.GREENAPI_TOKEN;
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const { phone, name, expedition, date, time } = body;
  if (!phone || !date || !time) return res.status(400).json({ error: 'phone, date, time required' });

  const chatId = toIntlIL(phone);
  if (!chatId || !GA_INSTANCE || !GA_TOKEN) return res.status(200).json({ skipped: 'no send config' });

  // SECURITY: only notify a phone that actually has an appointment on file. Without
  // this, the endpoint (public/CORS-only) would send a HighAir-branded WhatsApp to
  // ANY number a caller supplies — a spam/phishing primitive. We message only known
  // booked customers.
  const TOKEN = process.env.AIRTABLE_TOKEN, BASE = process.env.AIRTABLE_BASE;
  let call = null;   // the moved call itself
  if (TOKEN && BASE) {
    try {
      const last9 = chatId.slice(-9);
      const f = encodeURIComponent(`RIGHT(REGEX_REPLACE({Phone},"[^0-9]",""),9)="${escFml(last9)}"`);
      const chk = await fetch(`https://api.airtable.com/v0/${BASE}/Appointments?filterByFormula=${f}&fields[]=Phone&fields[]=Date&fields[]=Time&fields[]=Time%20Zone&pageSize=100`, { headers: { Authorization: `Bearer ${TOKEN}` } });
      const cd = await chk.json().catch(() => ({}));
      if (!chk.ok || !(cd.records || []).length) return res.status(200).json({ skipped: 'no appointment for this phone' });
      call = cd.records.find(r => String(r.fields?.Date || '').slice(0, 10) === date && r.fields?.Time === time) || null;
    } catch {
      return res.status(200).json({ skipped: 'verify failed' });   // fail closed: don't send if we can't verify
    }
  } else {
    return res.status(200).json({ skipped: 'no airtable config' }); // fail closed
  }

  /* The channel rule every automatic WhatsApp asks (./_lib/lead-channel.js): a
     lead from the foreign sites is written to by email only, and the pause
     switch silences this notice like the rest. It asked neither (11 Nov 2026). */
  let clock = phone;     // whose clock the hour is said on (./_lib/us-clock.js)
  let english = false;   // the English site's lead reads it in English (17 Nov 2026)
  {
    const [lead, paused] = await Promise.all([
      fetchActiveLead({ base: BASE, token: TOKEN, phone, fields: ['Time Zone', ...CHANNEL_FIELDS] }),
      messagingPaused({ base: BASE, token: TOKEN }),
    ]);
    const verdict = whatsappVerdict({ lead: lead?.fields || null, paused });
    if (!verdict.send) return res.status(200).json({ skipped: verdict.why === 'foreign' ? 'lead from abroad: email only' : 'messaging is paused' });
    english = isEnglishLead(lead?.fields || {});
    const place = lead?.fields?.['Time Zone'] || '', was = call?.fields?.['Time Zone'] || '';
    clock = clockOf(phone, place || was);
    /* The reminder and a cancellation read the call's own: it keeps the clock said here. */
    if (call && place && place !== was) await fetch(`https://api.airtable.com/v0/${BASE}/Appointments/${call.id}`, {
      method: 'PATCH', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { 'Time Zone': place } }),
    }).catch(e => console.error('[notify-reschedule] time zone', e.message));
  }

  const msg = english ? msgRescheduleEn(name, expedition, date, time, clock) : msgReschedule(name, expedition, date, time, clock);

  try {
    const r = await greenFetch('sendMessage', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: `${chatId}@c.us`, message: msg }),
    }, '', { kind: 'call_rescheduled' });
    const d = await r.json().catch(() => ({}));
    /* "sent" only on a real idMessage. This used to answer sent:true whatever
       Green said, so a refused message still showed the agent "Customer
       notified of the new time" (the same flaw the deposit welcome had until
       15 Oct 2026). The Outbox records the same verdict independently. */
    if (r.ok && d?.idMessage) return res.status(200).json({ sent: true, id: d.idMessage });
    return res.status(200).json({ sent: false, error: `green ${r.status} ${JSON.stringify(d).slice(0, 140)}` });
  } catch (e) {
    console.error('[notify-reschedule]', e.message);
    return res.status(200).json({ error: e.message });
  }
}
