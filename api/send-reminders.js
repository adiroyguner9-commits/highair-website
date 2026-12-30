/**
 * GET /api/send-reminders
 * Called by Vercel Cron every 30 minutes.
 * Finds appointments starting in ~2 hours and sends a WhatsApp reminder.
 *
 * SECURITY: Requires CRON_SECRET. Vercel's cron infra automatically sends
 * `Authorization: Bearer <CRON_SECRET>` when the env var is set on the project.
 * The endpoint MUST also be registered under `crons` in vercel.json.
 */

export const config = { api: { bodyParser: false } };

import { israelNow, isYomTov } from './_lib/iltime.js';
import { setSecurityHeaders } from './_security.js';
import { destHe, tripIcon } from './_lib/dest.js';
import { hiHe } from './_lib/name.js';   // WhatsApp greeting — first name only
import { greenFetch } from './_lib/green.js';
import { fetchActiveLead } from './_lib/active-lead.js';   // resolve the lead's Hebrew name by phone
import { messagingPaused, whatsappVerdict, isEnglishLead, CHANNEL_FIELDS } from './_lib/lead-channel.js';
import { msgReminderEn } from './_lib/lead-en.js';
import { theirZone, clockOf, israeliNumber, toTheirs, nowIn, theirWhen } from './_lib/us-clock.js';

/* Normalise any stored phone to Israeli intl form ("972XXXXXXXXX") for the
   Green API chatId — handles 0…, +972…, "+972 0…", and the missing-leading-0
   case (e.g. "509892562" → "972509892562"). Same helper as book-slot.js so
   reminders can never silently fail on a badly-formatted number. */
function toIntlIL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972') && d[3] === '0') d = '972' + d.slice(4);
  else if (d.startsWith('0')) d = '972' + d.slice(1);
  else if (d.length === 9 && d[0] === '5') d = '972' + d;
  return d;
}

function isAuthorizedCron(req) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.error('[reminders] CRON_SECRET env var not set — refusing all invocations');
    return false;
  }
  const auth = req.headers.authorization || '';
  const m = /^Bearer\s+(.+)$/.exec(auth);
  if (!m) return false;
  const a = Buffer.from(m[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/* How long before a call its reminder may go (minutes), and how fresh a booking gets none. */
export const REMIND_FROM_MIN = 75;
export const REMIND_UNTIL_MIN = 130;
export const JUST_BOOKED_MS = 30 * 60 * 1000;
export const bookedJustNow = (createdTime, nowMs) => {
  const t = Date.parse(createdTime || '');
  return Number.isFinite(t) && nowMs - t < JUST_BOOKED_MS;
};
/** {ReminderSent} on one call ('true' = claimed, '' = free again). True when Airtable stored it. */
async function markReminder(base, token, id, value) {
  try {
    const r = await fetch(`https://api.airtable.com/v0/${base}/Appointments/${id}`, {
      method:  'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body:    JSON.stringify({ fields: { ReminderSent: value } }),
    });
    return r.ok;
  } catch { return false; }
}

/* A lead abroad (owner, 30 Dec 2026). In the USA our afternoon is their early morning, and two hours before a
   call at 08:00 it is six there. A call before ten in their morning is reminded of the evening before, between 18:00
   and 20:00 of their own day; any later one two hours ahead, like everybody's. Booked that same day, the
   confirmation is the reminder. When that evening is a Saturday or a festival it goes after dark, 21:30 to 22:15:
   in summer it is still Shabbat there at 20:00. An Israeli number whose device was there may be home by now: its
   evening before is 19:00 to 21:00 in Israel, noon or later over there, so the hour is fine in both. After a Saturday
   or a festival no hour of that evening is (21:30 in New York is half past four in Israel, 31 Dec 2026): it is reminded
   on the day, an hour ahead, from 06:30 there. */
export const EVE_FRESH_MS = 6 * 60 * 60 * 1000;
const dayAfter = ymd => new Date(Date.parse(`${ymd}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
const dayBefore = ymd => new Date(Date.parse(`${ymd}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
const minutes = hm => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const rests = ymd => new Date(`${ymd}T12:00:00Z`).getUTCDay() === 6 || isYomTov(ymd);
/** null when it is reminded two hours ahead; else whether now is the time for it: true the evening before, 'today' on the
    day, false not now. */
export function eveReminder({ phone, device = '', date, time, createdTime = '', now = new Date() }) {
  const zone = theirZone(clockOf(phone, device));
  if (!zone) return null;
  const call = toTheirs(zone, date, time);
  if (call.time >= '10:00') return null;
  const at = nowIn(zone, now), here = nowIn('Asia/Jerusalem', now);
  const booked = Date.parse(createdTime);
  if (now.getTime() - booked < EVE_FRESH_MS) return false;
  if (israeliNumber(phone)) {
    if (!rests(dayBefore(date))) return here.date === dayBefore(date) && here.time >= '19:00' && here.time < '21:00';
    const left = minutes(call.time) - minutes(at.time);
    return at.date === call.date && at.time >= '06:30' && left >= 15 && left <= 60 && 'today';
  }
  const [from, to] = rests(at.date) ? ['21:30', '22:15'] : ['18:00', '20:00'];
  return dayAfter(at.date) === call.date && at.time >= from && at.time < to;
}

/** The reminder on the day of the call, in Hebrew; `tomorrow`: the evening before it. */
export function msgReminder(name, expedition, time, { phone = '', date = '', tomorrow = false } = {}) {
  return `${hiHe(name)}, מה שלומך? 🙂\n\nתזכורת קטנה לשיחה שלנו ${tomorrow ? 'מחר' : 'היום'} בשעה ${theirWhen(phone, date, time).time}${expedition ? ` לגבי ${destHe(expedition)} ${tripIcon(expedition)}` : ''}\n\nנשמח לאישור שלך ב- 👍🏼`;
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);
  if (req.method !== 'GET') return res.status(405).end();
  if (!isAuthorizedCron(req)) return res.status(401).json({ error: 'Unauthorized' });

  const TOKEN       = process.env.AIRTABLE_TOKEN;
  const BASE        = process.env.AIRTABLE_BASE;
  const GA_INSTANCE = process.env.GREENAPI_INSTANCE;
  const GA_TOKEN    = process.env.GREENAPI_TOKEN;

  if (!TOKEN || !BASE || !GA_INSTANCE || !GA_TOKEN) {
    return res.status(500).json({ error: 'Missing env vars' });
  }

  /* The global pause covers this too: a staff-booked call made during a
     pause got no confirmation but still got this reminder (22 Oct 2026). */
  if (await messagingPaused({ base: BASE, token: TOKEN })) return res.status(200).json({ ok: true, paused: true });

  /* Israel wall clock from the shared helper. The hand-rolled rule switched
     on the last SUNDAY of March; Israel switches on the Friday before, so on
     those two days reminders went out an hour late (22 Oct 2026). */
  const { ymd: ilYmd, minutes: nowMinutes } = israelNow();

  /* Window: calls starting 75 to 130 minutes from now. The reminder still goes about two hours
     ahead, at the first run that sees the call. It used to be 110 to 130, and with a run every
     15 minutes a call on the half-hour grid was inside the window in exactly ONE run: if that
     run failed (Green did not answer, Airtable was busy), there was no second try and no
     reminder (review, 1 Dec 2026). Now four runs see it, and {ReminderSent} keeps it to one. */
  const windowStart = nowMinutes + REMIND_FROM_MIN;
  const windowEnd   = nowMinutes + REMIND_UNTIL_MIN;

  // Today's date in Israel time
  const dateStr = ilYmd;

  // Query Airtable for confirmed appointments today.
  // dateStr is built from the system clock (no user input), but defence-in-depth:
  // hard regex-validate before interpolating.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return res.status(500).json({ error: 'Internal date format error' });
  }
  /* ReminderSent is a TEXT column. The flag used to be written as a boolean,
     which Airtable rejects on a text field, so it was never set (empty on all
     707 calls, 22 Oct 2026) and a call at an off-quarter time (09:55) fell in
     two runs' windows and got two reminders. Written as 'true' now, and read
     as "empty". A reschedule in the Lead Center clears it, so the new time
     gets its own reminder. */
  /* DATESTR: {Date} is a real date column since 13 Dec 2026, and a date never equals a text; DATESTR reads the text column too. */
  /* Tomorrow's too, for a customer whose device was abroad: the evening before may still be today here (eveReminder). */
  const formula = encodeURIComponent(`AND(OR(DATESTR({Date})="${dateStr}",AND(DATESTR({Date})="${dayAfter(dateStr)}",{Time Zone}!="")),{Status}="confirmed",NOT({ReminderSent}))`);
  let records = [];
  try {
    const atRes  = await fetch(
      `https://api.airtable.com/v0/${BASE}/Appointments?filterByFormula=${formula}`,
      { headers: { Authorization: `Bearer ${TOKEN}` } }
    );
    const atData = await atRes.json();
    records = atData.records || [];
  } catch (e) {
    console.error('[reminders] Airtable fetch error:', e.message);
    return res.status(500).json({ error: e.message });
  }

  const results = [];

  for (const record of records) {
    const { Time, Name, Phone, Expedition, 'Time Zone': device = '' } = record.fields;
    if (!Time || !Phone) continue;

    const [h, m]      = Time.split(':').map(Number);
    const slotMinutes = h * 60 + m;

    const day = String(record.fields.Date || dateStr).slice(0, 10);
    const eve = eveReminder({ phone: Phone, device, date: day, time: Time, createdTime: record.createdTime });
    if (day !== dateStr && !eve) continue;
    if (eve === null ? slotMinutes < windowStart || slotMinutes > windowEnd : !eve) continue;
    /* Booked in the last half hour (the team may book a call for 90 minutes from now): the
       confirmation they just received is the reminder. A later run still sees an earlier booking. */
    if (bookedJustNow(record.createdTime, Date.now())) continue;

    // Send WhatsApp reminder
    const clientNum = toIntlIL(Phone);
    if (!clientNum) continue;

    // Greet with the lead's Hebrew name (correctable in the Lead Center), not the
    // English name frozen on the appointment at booking time — so a name fixed any
    // time before the call shows correctly here. Falls back to the appointment name.
    let greetName = Name;
    let lead = null;
    try {
      lead = await fetchActiveLead({ base: BASE, token: TOKEN, phone: Phone, fields: ['Name', ...CHANNEL_FIELDS] });
      const ln = String(lead?.fields?.Name || '').trim();
      if (ln) greetName = ln;
    } catch { /* keep the appointment name */ }
    /* A lead from the foreign sites gets no WhatsApp, this Hebrew reminder
       included (./_lib/lead-channel.js; it was sent to them until 11 Nov 2026).
       The flag is left alone: nothing was sent, and the call is theirs to keep. */
    if (!whatsappVerdict({ lead: lead?.fields || null }).send) {
      results.push({ name: Name, time: Time, status: 'skipped', reason: 'lead from abroad: email only' });
      continue;
    }

    /* The English site's lead reads it in English, the hour said to be Israel's (17 Nov 2026). */
    const when      = { phone: clockOf(Phone, device), date: day, tomorrow: eve === true };
    const message   = isEnglishLead(lead?.fields || {}) ? msgReminderEn(greetName, Expedition, Time, when) : msgReminder(greetName, Expedition, Time, when);

    /* Claimed BEFORE it goes, like every once-only message: with four runs seeing the call, a
       flag written after the send and refused by Airtable would mean a reminder in each of them.
       A claim that is not stored sends nothing; a send that fails gives the claim back, so the
       next run tries again. */
    const claim = await markReminder(BASE, TOKEN, record.id, 'true');
    if (!claim) { results.push({ name: Name, time: Time, status: 'error', error: 'the reminder could not be claimed' }); continue; }

    try {
      const waRes  = await greenFetch(
        'sendMessage',
        {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ chatId: `${clientNum}@c.us`, message }),
        },
        '', { kind: 'call_reminder' }
      );
      const waData = await waRes.json().catch(() => ({}));
      console.log(`[reminders] Sent to ${clientNum}:`, waData?.idMessage);
      /* Green answers 200 with no idMessage when it did not take the message.
         Then the claim is given back, so the next run (15 minutes on, still inside
         the window) tries again, and it is reported as failed, not "sent". */
      if (!waRes.ok || !waData?.idMessage) {
        await markReminder(BASE, TOKEN, record.id, '');
        results.push({ name: Name, time: Time, status: 'error', error: `Green did not accept the message (${waRes.status})` });
        continue;
      }
      results.push({ name: Name, time: Time, status: 'sent' });
    } catch (e) {
      console.warn('[reminders] WhatsApp error:', e.message);
      await markReminder(BASE, TOKEN, record.id, '');
      results.push({ name: Name, time: Time, status: 'error', error: e.message });
    }
  }

  console.log(`[reminders] Done. Processed ${results.length} reminder(s).`);
  return res.json({ ok: true, sent: results.filter(r => r.status === 'sent').length, results });
}
