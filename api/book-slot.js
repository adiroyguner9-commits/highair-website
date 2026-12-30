/**
 * POST /api/book-slot
 * Books a 30-min call slot, saves to Airtable "Appointments",
 * sends confirmation email (+ .ics attachment) to client,
 * sends admin notification with WhatsApp link + Google Calendar button.
 */

export const config = { api: { bodyParser: true } };

const HE_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני',
                   'יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const HE_DAYS   = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];

const HE_MONTHS_SHORT = ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'];
const EN_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateHe(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return `יום ${HE_DAYS[d.getDay()]}, ${d.getDate()} ב${HE_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/* Normalise any phone the client typed to a valid international IL number
   ("972XXXXXXXXX") for the Green API chatId — handles 0…, +972…, "+972 0…",
   and the missing-leading-0 case (e.g. "509892562" → "972509892562"). */
function toIntlIL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972') && d[3] === '0') d = '972' + d.slice(4);   // 9720… → 972…
  else if (d.startsWith('0')) d = '972' + d.slice(1);                // 0… → 972…
  else if (d.length === 9 && d[0] === '5') d = '972' + d;            // 5XXXXXXXX (dropped leading 0)
  return d;
}

/* Stored format comes from the shared normaliser: "+972501234567". This file
   used to keep its own copy that saved the LOCAL "0XXXXXXXXX" form, so every
   call booked through the site re-dirtied the base — 11 appointments drifted
   back in a single day before this was found (Aug 2 2026). */
const canonPhone = normalizePhone;

/* RFC 5545 §3.3.11 TEXT escaping for all user-supplied ICS values.
   Escapes backslash, semicolon, comma, and CR/LF — without this, attacker
   input in name/expedition can break out of an ICS line and inject new
   properties (ATTENDEE, DESCRIPTION, etc.) — a phishing primitive served
   from the company's own domain. */
function icsEscape(s, max = 200) {
  return String(s ?? '')
    .slice(0, max)
    .replace(/\\/g,   '\\\\')
    .replace(/;/g,    '\\;')
    .replace(/,/g,    '\\,')
    .replace(/\r?\n/g, '\\n')
    .replace(/[\x00-\x1F\x7F]/g, '');
}

/* ── ICS helpers ── */
/* The call's hour is Israel's wall clock; the shared helper turns it into UTC.
   This used to carry its own summer-time rule, an hour out on the Friday and
   Saturday before the last Sunday of March (W29, see api/_lib/iltime.js). */
export function icsDateTimes(date, time) {
  return {
    ...israelCallStamps(date, time),
    uid:     `${date}T${time.replace(':', '')}@highair-expeditions.com`,
  };
}

/* Client ICS — METHOD:PUBLISH */
function generateICS({ date, time, name, expedition, en = false }) {
  const { dtStart, dtEnd, uid } = icsDateTimes(date, time);
  const safeExpedition = icsEscape(expedition);
  const desc = en
    ? (safeExpedition ? `Call about: ${safeExpedition}` : 'Call with HighAir Expeditions')
    : (safeExpedition ? callAbout(safeExpedition) : 'שיחה עם HighAir Expeditions');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HighAir Expeditions//IL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    en ? 'SUMMARY:Call with HighAir Expeditions' : 'SUMMARY:שיחה עם HighAir Expeditions',
    `DESCRIPTION:${desc}`,
    `UID:${uid}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/* Admin ICS — METHOD:REQUEST → iOS Mail shows Accept/Decline banner automatically */
/* uid: the Appointment record id (appt-<id>@…), shared with the webapp's
   reschedule and cancel invites (api/_lib/call-ics.js) so a change replaces
   this event. The date+time UID it used made two calls at the same hour one
   event in info@'s calendar (22 Oct 2026). */
function generateAdminICS({ date, time, name, expedition, attendeeEmail, attendeeName, uid: callUid }) {
  const { dtStart, dtEnd, uid: slotUid } = icsDateTimes(date, time);
  const uid = callUid || slotUid;
  const safeName       = icsEscape(name);
  const safeExpedition = icsEscape(expedition);
  const desc = [`לקוח: ${safeName}`, safeExpedition ? `משלחת: ${safeExpedition}` : ''].filter(Boolean).join('\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HighAir Expeditions//IL',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:שיחה עם ${safeName}`,
    `DESCRIPTION:${desc}`,
    'ORGANIZER;CN=HighAir Expeditions:mailto:info@highair-expeditions.com',
    `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=${icsEscape(attendeeName || 'HighAir Admin', 60)}:mailto:${icsEscape(attendeeEmail || 'info@highair-expeditions.com', 120)}`,
    `UID:${uid}`,
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/* ── Google Calendar URL ── */
function googleCalUrl({ date, time, name, expedition, en = false }) {
  const pad = n => String(n).padStart(2, '0');
  const [h, m] = time.split(':').map(Number);
  const [yr, mo, dy] = date.split('-').map(Number);

  const dtStart = `${yr}${pad(mo)}${pad(dy)}T${pad(h)}${pad(m)}00`;
  const endTotalMin = h * 60 + m + 30;
  const dtEnd = `${yr}${pad(mo)}${pad(dy)}T${pad(Math.floor(endTotalMin / 60))}${pad(endTotalMin % 60)}00`;

  const params = new URLSearchParams({
    action:  'TEMPLATE',
    /* The customer's own calendar: the call is WITH us. It was titled with
       the customer's own name, and with an em dash (22 Oct 2026). */
    text:    en ? 'Call with HighAir Expeditions' : 'שיחה עם HighAir Expeditions',
    dates:   `${dtStart}/${dtEnd}`,
    ctz:     'Asia/Jerusalem',
    details: expedition ? (en ? `Expedition: ${expedition}` : isSafari(expedition) ? callAbout(expedition) : `משלחת: ${expedition}`) : 'HighAir Expeditions',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/* The lead's own agent gets the call in their calendar (owner, July 21 2026 —
   Eldar asked for it). Opt-in per agent: an agent with no Email on their Agents
   row simply gets nothing, so adding an address is all it takes to switch on.
   Returns '' on any problem — a calendar invite must never break a booking. */
async function lookupAgentEmail(fullName, BASE, TOKEN) {
  const want = String(fullName || '').trim();
  if (!want || !BASE || !TOKEN) return '';
  try {
    const url = `https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Agents')}?maxRecords=100`
      + `&fields[]=${encodeURIComponent('Name')}&fields[]=${encodeURIComponent('Last Name')}&fields[]=${encodeURIComponent('Email')}`;
    const r = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) return '';
    const hit = ((await r.json()).records || []).find(x =>
      [(x.fields?.Name || '').trim(), (x.fields?.['Last Name'] || '').trim()].filter(Boolean).join(' ') === want);
    return String(hit?.fields?.Email || '').trim();
  } catch (e) { console.warn('[book-slot] agent email lookup non-fatal:', e.message); return ''; }
}

/* ── Send email via Resend ── */
async function sendEmail(key, { to, subject, html, attachments }) {
  try {
    const body = {
      from:    'HighAir Expeditions <noreply@highair-expeditions.com>',
      to:      [to],
      subject,
      html,
    };
    if (attachments?.length) body.attachments = attachments;

    const r = await fetch('https://api.resend.com/emails', {
      method:  'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
    if (!r.ok) console.error('[book-slot] email error:', await r.text());
  } catch (e) { console.warn('[book-slot] email non-fatal:', e.message); }
}

import {
  escapeHtml,
  sanitiseFields,
  isValidDate,
  isValidTime,
  isValidEmail,
  isValidName,
  checkRateLimit,
  setSecurityHeaders,
} from './_security.js';
import { fetchActiveLead, bookingAgent, tripKey, last9, cardsOnPhone, returningAgentOf } from './_lib/active-lead.js';
import { fetchCallAgents, busyByTime, someoneFreeAt, freeCoversAt, coversFor, agentKey, callsOverlap, timeToMin } from './_lib/callAgents.js';
import { whatsappVerdict, isEnglishLead, siteLanguageOf, ENGLISH_LEAD_AGENT, CHANNEL_FIELDS } from './_lib/lead-channel.js';
import { msgBookedEn, formatDateEn } from './_lib/lead-en.js';
import { usZone, clockOf, deviceZone, clockName, toTheirs, theirWhen } from './_lib/us-clock.js';
import { KILI_ROTA_FIELD, nextKiliAgent, kiliRotaStamp, callsAgentFor } from './_lib/kiliRota.js';
import { normalizePhone, phoneIsValid, phoneError, fieldPhone } from './_lib/phone.js';
import { destHe, destInfo, destEn, tripIcon, callAbout, isSafari } from './_lib/dest.js';
import { withFlag } from './_lib/dest-flag.js';
import { hiHe } from './_lib/name.js';   // WhatsApp greeting — first name only
import { israelNow, yomTovName, halfDayName, HALF_DAY_END, israelCallStamps, dmy } from './_lib/iltime.js';
import { loadAvailability, dayGrid, isDefaultAvailability } from './slots.js';   // same hours and leadMin the slot list uses
import { hookAllowed } from './_lib/hook-auth.js';
import { greenFetch } from './_lib/green.js';
import { emailShell, p, strong, link, details, when, signoff, whatsapp, greeting, SITE } from './_lib/email-shell.js';

/* ════════════════════════════════════════════ */
/* A destination name and nothing else: short, no link, no long number. */
export function safeTopic(v) {
  const t = String(v || '').trim();
  if (!t || t.length > 60) return '';
  if (/https?|www\.|[@/\\:<>]|\.\S|\d{5,}/i.test(t)) return '';
  return t;
}

/* The number a booking stores: the phone field's country and national number,
   joined the way the number is dialled from abroad (./_lib/phone.js fieldPhone,
   the one rule the lead forms use too). */
export const bookingPhone = fieldPhone;

/* The calls a new booking replaces: the same phone's OTHER confirmed calls for
   the same trip that are still ahead. Booking again used to leave the first
   call standing: two reminders, two slots held, and an agent ringing at a time
   the customer had moved away from (11 Nov 2026). A call for another trip is
   another conversation and stays. `nowMin` is Israel's wall clock in minutes. */
export function callsToReplace(appointments, { phone, expedition, newId = '', todayYMD, nowMin = 0 }) {
  const who = last9(phone);
  if (who.length !== 9) return [];
  const trip = tripKey(expedition);
  return (appointments || []).filter(r => {
    const f = r?.fields || {};
    if (!r?.id || r.id === newId) return false;
    if (String(f.Status || '').toLowerCase() !== 'confirmed') return false;
    if (last9(f.Phone) !== who) return false;
    const day = String(f.Date || '').slice(0, 10);
    const ahead = day > todayYMD || (day === todayYMD && timeToMin(f.Time) > nowMin);
    return ahead && tripKey(f.Expedition) === trip;
  });
}

/* The cancelled call, for the calendars that hold its invite (info@ and its
   agent). Same UID as the invite, a higher SEQUENCE: the event is removed. */
function generateCancelICS({ date, time, name, uid, attendeeEmail, attendeeName }) {
  const { dtStart, dtEnd } = icsDateTimes(date, time);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HighAir Expeditions//IL', 'CALSCALE:GREGORIAN', 'METHOD:CANCEL',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `SEQUENCE:${Math.floor(Date.now() / 1000)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:שיחה עם ${icsEscape(name)}`,
    'ORGANIZER;CN=HighAir Expeditions:mailto:info@highair-expeditions.com',
    `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;CN=${icsEscape(attendeeName || 'HighAir Admin', 60)}:mailto:${icsEscape(attendeeEmail || 'info@highair-expeditions.com', 120)}`,
    'STATUS:CANCELLED',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

/** The confirmation of a call, in Hebrew. `expeditionHe`: the trip as the message says it. `phone`: a number of the
    USA or Canada reads its own day and hour (./_lib/us-clock.js). */
export function msgBooked(name, expeditionHe, date, time, phone = '') {
  const at = theirWhen(phone, date, time);
  return `${hiHe(name)} 🙂\n\nהשיחה שלך לגבי ${expeditionHe} שוריינה בהצלחה! ${tripIcon(expeditionHe)}\n\n🗓️ מתי? ${formatDateHe(at.date)}\n⏰ שעה: ${at.time}\n\nאנחנו נתקשר אליך בזמן שנקבע. מצפים לשוחח איתך! 😁`;
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  /* ── Rate limiting ── */
  if (!checkRateLimit(req, 'book-slot')) {
    return res.status(429).json({ error: 'Too many requests — please wait a moment' });
  }

  const raw = sanitiseFields(req.body || {});
  let { date, time, name, email, expedition } = raw;

  /* A STAFF booking skips every guard below: any hour, a festival, an occupied
     slot, no lead time. That is the Lead Center's "any hour", and it was granted
     to whoever put `staff: true` in the request: this is the public booking
     endpoint, so that was anybody (11 Nov 2026). The mark now counts only when
     the request carries the secret our two servers share, which the webapp adds
     after checking the staff session (its api/lead-action.js). Refused rather
     than quietly booked as a customer: a customer booking messages the lead. */
  const isStaffBooking = raw.staff === true || raw.staff === 'true';
  /* The English site (owner, 17 Nov 2026): its visitors book with Tomer Lan, and a
     visitor with no card yet is still known by the site the request came from. */
  const siteLang = siteLanguageOf(req.headers);
  const englishSite = !isStaffBooking && siteLang === 'English';
  if (isStaffBooking && !hookAllowed(req)) {
    console.warn('[book-slot] a staff booking without the server key: refused');
    return res.status(403).json({ error: 'staff_auth' });
  }
  /* Whose words the "expedition" is. A staff booking's and a lead's own (the
     token lookup below) are ours; a visitor's are echoed in the WhatsApp we send
     to the number they also typed, so see safeTopic where the message is built. */
  let topicTrusted = isStaffBooking;
  /* The clock of the device the customer books on (./_lib/us-clock.js). An agent's device says nothing about them. */
  const device = isStaffBooking ? '' : deviceZone(raw.tz);
  let linkZone = '';   // the one their card holds
  let phone = bookingPhone(raw.phone, raw.dial);   // one stored form, +<country><number> (see bookingPhone)

  const TOKEN = process.env.AIRTABLE_TOKEN;
  const BASE  = process.env.AIRTABLE_BASE;
  if (!TOKEN || !BASE) return res.status(500).json({ error: 'Server config error' });

  /* ── Tokenized booking ──────────────────────────────────────────────────
     A lead-specific link (/book/<slug>/<code>) carries only a short opaque
     Book Code — never the client's name/phone in the URL. We already have
     their details from the form they filled, so look them up server-side and
     let the client go straight to the slot picker without re-entering. */
  const tok = String(raw.lead || '').trim();
  /* The link's card is gone: the lookup answered, and there is no such card. A card is deleted
     when it is merged into the person's other card (one person, one card per trip), and the link
     already sent to the customer then opened a calendar on which every time answered "שגיאה
     בתיאום": the link carries no name or phone of its own (review, 1 Dec 2026). */
  let linkGone = false;
  if (tok) {
    try {
      const F = 'fields[]=Name&fields[]=Phone&fields[]=Email&fields[]=Expedition&fields[]=Time%20Zone';
      let lf = null;
      if (/^rec[A-Za-z0-9]{14}$/.test(tok)) {          // legacy record-id token
        const lr = await fetch(
          // No ?fields[]: the single-record endpoint answers 422 to it (22 Oct 2026).
          `https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Website Leads')}/${tok}`,
          { headers: { Authorization: `Bearer ${TOKEN}` } });
        if (lr.ok) lf = (await lr.json()).fields || null;
        else if (lr.status === 404 || lr.status === 403) linkGone = true;
      } else if (/^[a-z0-9]{4,12}$/.test(tok)) {        // short Book Code
        const f = encodeURIComponent(`{Book Code}="${tok}"`);
        const lr = await fetch(
          `https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Website Leads')}?filterByFormula=${f}&maxRecords=1&${F}`,
          { headers: { Authorization: `Bearer ${TOKEN}` } });
        if (lr.ok) { lf = (await lr.json()).records?.[0]?.fields || null; if (!lf) linkGone = true; }
      }
      if (lf) {
        // The lead's Name (the Hebrew one, corrected in the Lead Center) WINS
        // over whatever the booking form carried — same reason the Expedition
        // below wins: an English Facebook/autofill name must never end up in the
        // customer's confirmation. Falls back to the form name only if the lead
        // has none.
        name       = (lf.Name || '').trim() || name;
        email      = email      || (lf.Email || '').trim();
        phone      = phone      || canonPhone(lf.Phone);
        linkZone   = lf['Time Zone'] || '';
        // The lead's own Expedition (the destination they enquired about) wins
        // over whatever the link carried — a generic "call"/"שיחת ייעוץ" slug
        // must never end up in the confirmation. So a Kilimanjaro lead's call
        // reads "…לגבי טיפוס לקילימנג׳רו", an Annapurna lead's "…טרק סובב אנאפורנה".
        if ((lf.Expedition || '').trim()) topicTrusted = true;
        expedition = (lf.Expedition || '').trim() || expedition;
      }
    } catch (e) { console.warn('[book-slot] lead token lookup non-fatal:', e.message); }
  }

  /* ── Input validation ── */
  /* A link whose card is gone, and nothing else to book with: said as what it is, so the page can
     ask for the name and the phone and book the call anyway (BookCall.jsx). */
  if (linkGone && (!name || !phone)) {
    return res.status(410).json({ error: 'link_expired' });
  }
  if (!date || !time || !name || !phone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'Invalid date format' });
  }
  if (!isValidTime(time)) {
    return res.status(400).json({ error: 'Invalid time format' });
  }
  if (!isValidName(name)) {
    return res.status(400).json({ error: 'Invalid name' });
  }
  if (!phoneIsValid(phone)) {
    return res.status(400).json({ error: phoneError(phone) || 'Invalid phone number' });
  }
  if (email && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  /* ── Lead-time guard (customer self-bookings only) ─────────────────────
     The slot list alone is not enough: a tab left open serves stale slots,
     and until July 16, 2026 the list itself was computed in UTC — a customer
     booked today's 10:30 at 10:35 Israel because the server thought it was
     07:35. So the SERVER re-checks at the moment of booking, in Israel time:
     nothing in the past, nothing closer than leadMin (owner's 2h rule).
     Staff stay unrestricted — the Lead Center's custom-time booking is
     deliberately allowed to schedule a call minutes ahead. */
  if (!isStaffBooking) {
    /* A festival day is closed, and /api/slots already returns nothing for it —
       but that is exactly the tab-left-open case this block exists for, so the
       day is re-checked at the moment of booking too. Staff are not stopped:
       the Lead Center's custom-time booking is deliberately allowed to put a
       call anywhere, festival included, if that is what an agent means to do. */
    const chag = yomTovName(date);
    if (chag) {
      console.warn(`[book-slot] rejected ${date} ${time} — ${chag}`);
      return res.status(409).json({ error: 'slot_closed', reason: chag });
    }
    /* Same guard for the half days: the day is open, but an afternoon on it is
       not, and a stale tab still holds the times from before we closed early. */
    const halfDay = halfDayName(date);
    if (halfDay) {
      const [hh, mm] = String(time).split(':').map(Number);
      const [ch, cm] = HALF_DAY_END.split(':').map(Number);
      if (hh * 60 + mm >= ch * 60 + cm) {
        console.warn(`[book-slot] rejected ${date} ${time} — ${halfDay}, we close at ${HALF_DAY_END}`);
        return res.status(409).json({ error: 'slot_closed', reason: `${halfDay} (until ${HALF_DAY_END})` });
      }
    }
    const il = israelNow();
    const [sh, sm] = time.split(':').map(Number);
    const slotMinutes = sh * 60 + sm;
    let leadMin = 120;
    let avail = null;
    try { avail = await loadAvailability(TOKEN, BASE); leadMin = Number(avail.leadMin) || 120; } catch { /* keep default */ }
    /* On the grid. A customer could ask for 03:17, or for an hour past closing:
       the list they are shown never offers it, but nothing here checked. Skipped
       when the hours in hand are only the built-in defaults (the settings could
       not be read), so a real evening slot is never refused over a hiccup. */
    if (avail && !isDefaultAvailability(avail) && !dayGrid(avail, date).includes(time)) {
      console.warn(`[book-slot] rejected ${date} ${time}: not one of the day's times`);
      return res.status(409).json({ error: 'slot_closed' });
    }
    if (date < il.ymd || (date === il.ymd && slotMinutes < il.minutes + leadMin)) {
      console.warn(`[book-slot] rejected too-soon slot ${date} ${time} (IL now ${il.ymd} ${Math.floor(il.minutes/60)}:${String(il.minutes%60).padStart(2,'0')}, leadMin ${leadMin})`);
      return res.status(409).json({ error: 'slot_past' });
    }
  }

  // 1. Race-condition guard — double-check slot availability right before writing.
  /* The same rule /api/slots shows the customer, re-checked here against the
     table: the slot is taken only if every agent who covers this destination is
     already on a call at it. A 09:00 Aconcagua booking is Chen's; it does not
     stop a 09:00 Kilimanjaro call, which is one of the Tomers'.

     Who is on what at this time is read for STAFF bookings too, even though a
     staff booking may still take an occupied slot (the Lead Center's "any
     hour"): their lead's agent must not get two calls at one hour, and a lead
     of nobody goes to somebody who is actually free. Reading it only for
     customers is what let one agent hold two 17:30 calls. */
  let callAgents = [];
  let busyNow = new Map();
  let ownAgent = '';
  try {
    /* The day's calls, then the ones that OVERLAP this time: a call the team
       put at 09:55 is in the way of 09:30 and of 10:00. This asked for calls at
       exactly `time`, so those went unseen (11 Nov 2026). On the grid a call
       overlaps only its own slot, as before. */
    /* DATESTR: {Date} is a real date column since 13 Dec 2026, and a date never equals a text; DATESTR reads the text column too. */
    const formula = encodeURIComponent(`AND(DATESTR({Date})="${date}",{Status}="confirmed")`);
    const chk = await fetch(
      `https://api.airtable.com/v0/${BASE}/Appointments?filterByFormula=${formula}`
        + `&fields[]=Time&fields[]=Agent&fields[]=${encodeURIComponent('Expedition')}`,
      { headers: { Authorization: `Bearer ${TOKEN}` } }
    );
    if (!chk.ok) throw new Error(`Airtable check failed: ${chk.status}`);
    const chkData = await chk.json();
    const taken = (chkData.records || []).filter(r => callsOverlap(time, r.fields?.Time));
    if (taken.length > 0) {
      /* Something is booked at this time. Whether it matters depends on who
         it belongs to — and if we cannot find that out, we refuse rather than
         risk putting two customers on one person. */
      try {
        callAgents = await fetchCallAgents(BASE, TOKEN);
      } catch (e) {
        console.warn('[book-slot] agent lookup failed:', e.message);
        if (!isStaffBooking) return res.status(409).json({ error: 'slot_taken' });
        throw e;                                   // staff: book on, with no map
      }
      busyNow = busyByTime(taken, callAgents, { slots: [time] });   // every overlapping call counts at this time
      /* A customer who already has an agent books with that agent or not at
         all (owner, 22 Sep 2026; /api/slots offers only their agent's free
         times, and this re-checks it at the moment of booking). A stale list
         or a lead given out while the customer was choosing ends here with
         slot_taken, and the widget reloads the list, instead of the call and
         the lead moving to whoever is free. Staff keep the Lead Center's
         "any hour" (below). */
      if (!isStaffBooking) {
        ownAgent = (await bookingAgent({ base: BASE, token: TOKEN, phone })) || (englishSite ? ENGLISH_LEAD_AGENT : '');
        if (ownAgent && (busyNow.get(time)?.unknown || busyNow.get(time)?.owners.has(agentKey(ownAgent)))) {
          console.log(`[book-slot] ${date} ${time} refused: the customer's agent ${ownAgent} is on another call then`);
          return res.status(409).json({ error: 'slot_taken' });
        }
      }
      const anyoneFree = someoneFreeAt({ time, expedition, agents: callAgents, busy: busyNow });
      /* A customer who has an agent talks to that agent whatever the trip (the call's agent is
         the lead's agent, always), so that agent being free, checked just above, is enough.
         This asked for it on the English site only. Everywhere else a time the calendar had
         offered (/api/slots offers the own agent's free times) was refused here whenever every
         agent who COVERS the trip was busy, although the customer's own agent was free: the list
         reloaded, offered the same time, and refused it again (review, 1 Dec 2026). */
      if (!isStaffBooking && !anyoneFree && !ownAgent) {
        return res.status(409).json({ error: 'slot_taken' });
      }
      /* A STAFF booking may take an occupied slot — that is what the Lead
         Center's "any hour" is for, and two calls at one time are fine when
         they belong to two different people. What it may NOT do is put one
         person on two calls at the same hour.

         A lead that has an agent stays with that agent, whatever hour the team
         picks (Tomer Lan, 29 Dec 2026, sent on by the owner: he set a call for
         a quarter past his other one and the lead went to Tomer Harush by
         itself). So:
           the agent's other call starts at the very same hour → refused, by name;
           it only overlaps (09:30 and 09:45) → booked, with the same agent. The
           agent chose that hour and sees the other call in the window; a
           customer is still never offered it.
         The agent sells the trip or not, it does not matter: an agent may hold a
         call about a trip they are not on the list for (Eldar Solomon and
         Kilimanjaro, owner, 20 Dec 2026). */
      const staffOwn = isStaffBooking ? await bookingAgent({ base: BASE, token: TOKEN, phone }) : '';
      if (staffOwn) {
        const sameHour = busyByTime(taken.filter(r => timeToMin(r.fields?.Time) === timeToMin(time)), callAgents, { slots: [time] }).get(time);
        if (sameHour?.owners.has(agentKey(staffOwn))) {
          console.warn(`[book-slot] staff booking refused: ${staffOwn} already has a call at ${date} ${time}`);
          return res.status(409).json({ error: 'agent_busy', agent: staffOwn });
        }
        if (sameHour?.unknown) return res.status(409).json({ error: 'agents_all_busy' });
      } else if (isStaffBooking && !anyoneFree && coversFor(callAgents, expedition).length) {
        /* A lead of nobody. Refused only when we can PROVE the clash: a destination nobody covers
           (an unusual expedition string, a lead with none) tells us nothing about who is free. */
        console.warn(`[book-slot] staff booking refused: every agent covering ${expedition} is on a call at ${date} ${time}`);
        return res.status(409).json({ error: 'agents_all_busy' });
      }
    }
  } catch (e) {
    console.warn('[book-slot] availability check failed:', e.message);
    // Do not proceed if we can't verify — prevents overbooking on check failure.
    // A staff booking is deliberate and goes through; it simply loses the
    // free-agent routing below and keeps the lead's own agent.
    if (!isStaffBooking) return res.status(503).json({ error: 'Unable to verify slot availability — please try again' });
    callAgents = []; busyNow = new Map();
  }

  // 2. Write to Airtable
  const atRes = await fetch(`https://api.airtable.com/v0/${BASE}/Appointments`, {
    method:  'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        Date:       date,
        Time:       time,
        Name:       name,
        Phone:      phone,
        Email:      email      || '',
        Expedition: expedition || '',
        Status:     'confirmed',
      },
    }),
  });
  if (!atRes.ok) {
    const err = await atRes.json();
    console.error('[book-slot] Airtable error:', err);
    return res.status(500).json({ error: 'Booking failed' });
  }
  /* Kept so the agent can be stamped on the row once the lead lookup below
     resolves who it is. Availability is read off that field from then on. */
  const apptId = (await atRes.clone().json().catch(() => ({})))?.id || '';

  // 2b. Advance the matching Website Lead to "Call Scheduled" (by phone, last 9
  //     digits) — but only if it hasn't progressed past the call step yet. Also
  //     grab its Assigned Agent so the alert goes only to that agent.
  let assignedAgent = '';
  let leadFields = null;   // the active card, for the channel rule further down
  try {
    {
      /* The ACTIVE card. Matching on phone alone took whichever row came back
         first, so a returning customer's closed trip won and the booking landed
         on the wrong lead — or on none (Aug 13 2026). */
      const rec = await fetchActiveLead({
        base: BASE, token: TOKEN, phone,
        fields: ['Name', 'Email', 'Assigned Agent', 'Activity Log', 'Expedition', 'Time Zone', ...CHANNEL_FIELDS],
      });
      leadFields = rec?.fields || null;
      {
        const stage = rec?.fields?.Stage || '';
        assignedAgent = (rec?.fields?.['Assigned Agent'] || '').trim();
        /* Booking a call ALWAYS puts the lead in "Call Scheduled" (owner, July 21
           2026: "לא משנה באיזה סטייג הוא נמצא"). Awaiting-Deposit-A and
           Not-Relevant used to be skipped; they are not anymore. Re-running it on
           a lead already at Call Scheduled is intentional too — the stage write is
           a no-op but the Activity Log entry and the Kilimanjaro re-assignment
           below still need to happen for a re-booking.
           ONE exception: "Deposit A Paid". Payroll counts a closing by its STAGE,
           so demoting a won deal would silently delete the agent's commission
           (4 closed leads currently have calls; $370 of July pay sits on them).
           A post-sale call must not cost an agent their money. */
        if (rec && stage !== 'Deposit A Paid') {
          // Record the booking in the lead's Activity Log (newest first) so the
          // team can see who booked when, with full oversight.
          const stamp = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
          const entry = `[${stamp}] Call scheduled · ${dmy(date)} at ${time}`;
          const prevLog = rec.fields?.['Activity Log'] || '';
          /* Leaving "No Answer" by a booking re-arms the no-answer notice, as
             the Lead Center does on a drag: a booked call missed again was
             otherwise never followed by "ניסינו להשיג אותך" (22 Oct 2026). */
          const patch = { Stage: 'Call Scheduled', 'Nudge Sent': true, 'No Answer Notified': false, 'Activity Log': prevLog ? `${entry}\n${prevLog}` : entry };
          if (device && device !== rec.fields?.['Time Zone']) patch['Time Zone'] = device;   // where they are now

          /* ── Kilimanjaro: the one queue (owner, 22 Sep 2026) ─────────────────
             A Kilimanjaro lead who books a call while nobody has them yet takes
             the next turn of the single Kilimanjaro queue: Tomer Lan 4, Tomer
             Harush 1, Raz Ohana 1, in that order, the same queue the
             webapp's lead-notify gives the rest from. If the one whose turn it
             is already has a call at this hour, the next free agent takes it and
             the following lead repays the turn. The queue and its tally live in
             ./_lib/kiliRota.js, byte for byte the same file as the webapp's
             api/_lib/kiliRota.js.

             lead-notify gives a Kilimanjaro lead out on its next minute, so this
             runs for a customer who books straight after the form. One who books
             later already has an agent and keeps them; ONE AGENT, ONE CALL below
             still moves the call when that agent is busy. */
          const isKili = /קילימנ|kilimanjaro/i.test(String(rec.fields?.Expedition || ''));
          /* A returning customer goes back to the agent they had (owner, 14 Nov
             2026: "אם הליד חזר הוא צריך לחזור לאותו סוכן"), with no turn of the
             queue: the same person on this number (./_lib/active-lead.js
             samePerson), an earlier card with an agent who sells this trip. The
             webapp's lead-notify gives the same answer a minute later; a customer
             who booked first used to get the queue's turn instead (one card on 14
             Nov 2026, back to nobody she knew). /api/slots offered this agent's
             free times only (bookingAgent), so they are free now. */
          /* The English site's leads go to Tomer Lan only (owner, 17 Nov 2026: "ושהלידים באתר
             באנגלית יגיעו רק לתומר לן"): before the returning agent and the Kilimanjaro queue, and
             the swap below never moves them. /api/slots offered his free times only. A card that
             already has an agent keeps them. */
          const english = isEnglishLead(rec.fields) || englishSite;
          if (english && !assignedAgent) {
            patch['Assigned Agent'] = ENGLISH_LEAD_AGENT;
            patch['Assigned At']    = new Date().toISOString();
            patch['Activity Log']   = `[${stamp}] English site: assigned to ${ENGLISH_LEAD_AGENT}.\n${patch['Activity Log']}`;
            assignedAgent = ENGLISH_LEAD_AGENT;
          }
          let back = '';
          if (isKili && !assignedAgent) {
            /* The agents are read above only when the time is already taken by someone. */
            const team = callAgents.length ? callAgents : await fetchCallAgents(BASE, TOKEN).catch(() => []);
            if (team.length) {
              back = returningAgentOf(await cardsOnPhone({ base: BASE, token: TOKEN, phone }), rec,
                name => coversFor(team, rec.fields?.Expedition).some(n => agentKey(n) === agentKey(name)));
            }
          }
          if (back) {
            patch['Assigned Agent'] = back;
            patch['Assigned At']    = new Date().toISOString();
            patch['Activity Log']   = `[${stamp}] Returning customer: back to ${back}, who handled them before.\n${patch['Activity Log']}`;
            assignedAgent = back;
            console.log(`[book-slot] returning customer: back to ${back}`);
          }
          if (isKili && !assignedAgent) {
            const now = new Date();
            const turn = await nextKiliAgent(BASE, TOKEN, now);
            const ownersNow = busyNow.get(time)?.owners;
            const winner = callsAgentFor(turn, n => !!ownersNow?.has(agentKey(n)));
            if (winner !== turn) console.log(`[book-slot] kili queue: ${turn} is on a call at ${date} ${time}, ${winner} takes it`);
            patch['Assigned Agent'] = winner;
            patch['Assigned At']    = now.toISOString();
            patch[KILI_ROTA_FIELD]  = kiliRotaStamp(winner, now);
            assignedAgent = winner;   // so the staff alert + invite go to the right agent
          }

          /* ── ONE AGENT, ONE CALL ─────────────────────────────────────────
             Since 22 Sep 2026 a CUSTOMER never gets here with a busy agent: the
             slot list offers only their own agent's free times and step 1
             refuses the rest. A STAFF booking never moves a lead either (29 Dec
             2026): step 1 refused the same hour, and an hour that only overlaps
             is the agent's own choice. What is left is a lead with no agent yet
             (the Kilimanjaro queue above already picked a free one) and a race
             in the same second. The rule below still guards those.
             The slot list opens a time as soon as ANY agent who covers the
             destination is free — so the free one is not necessarily the agent
             this lead already belongs to. Tomer Lan ended up holding both
             17:30 calls on Sunday 23 Aug 2026 for exactly that reason: the
             swap above only ever ran for a lead with NO agent yet, and by the
             time a customer books, the assignment cron has already stamped one
             (3 to 30 seconds after the lead is created). So a lead already on
             Lan kept Lan, and Lan was booked twice.

             Whoever is free takes the call, and the lead moves with it —
             the person who makes the call is the person who works the deal, so
             splitting them would credit one agent for another's conversation.
             The Kilimanjaro rota is a tie-breaker, not a reason to put two
             customers on one phone; it catches up on the next lead.
             (Owner, Aug 22 2026: "אסור שדבר כזה יקרה אף פעם ואם יש לתומר שיחה
             בשעה הזו תעביר אותה לסוכן קילימנג׳רו הבא".)

             Two deliberate limits. Only a POSITIVE clash moves anything: an
             owner we could not name leaves the assignment alone, because
             guessing would reassign leads over nothing. And a lead that has
             already paid keeps its agent no matter what — a won deal carries a
             commission, and no scheduling rule is worth taking that away (this
             branch never runs for "Deposit A Paid" anyway, which is where that
             is enforced). */
          const ownersAt = busyNow.get(time)?.owners;
          if (assignedAgent && !english && !isStaffBooking && ownersAt?.has(agentKey(assignedAgent))) {
            const free = freeCoversAt({
              time, expedition: rec.fields?.Expedition || expedition,
              agents: callAgents, busy: busyNow,
            });
            if (free.length) {
              console.log(`[book-slot] ${assignedAgent} is already on a call at ${date} ${time} — ${free[0]} takes this one`);
              patch['Assigned Agent'] = free[0];
              patch['Assigned At']    = new Date().toISOString();
              assignedAgent           = free[0];
            } else {
              console.warn(`[book-slot] DOUBLE BOOKED: ${assignedAgent} at ${date} ${time} and nobody else covers ${rec.fields?.Expedition || expedition}`);
            }
          }

          await fetch(`https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Website Leads')}/${rec.id}`, {
            method:  'PATCH',
            headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
            // Also suppress the "book a call" nudge — they just booked one. (The
            // nudge cron independently re-checks for an appointment as a backstop
            // in case this lookup raced a just-created lead and found nothing.)
            body:    JSON.stringify({ fields: patch }),
          });
        }
      }
    }
  } catch (e) { console.warn('[book-slot] lead stage update non-fatal:', e.message); }
  /* A visitor of the English site with no card yet: the call is still Tomer Lan's. */
  if (!assignedAgent && !leadFields && englishSite) assignedAgent = ENGLISH_LEAD_AGENT;

  /* Whose clock this call is said on, to the customer and to us. */
  const place = device || leadFields?.['Time Zone'] || linkZone;
  const clock = clockOf(phone, place);

  /* 2c. Stamp the agent, and the customer's clock, onto the appointment.
     This is what lets the next customer share the time: /api/slots reads this
     field to know WHOSE 09:00 is taken, rather than treating every booking as
     everybody's. It runs after the lead lookup because that is where the name
     comes from — including the Kilimanjaro winner picked just above.
     Non-fatal: a row without it still falls back to its destination's coverers,
     which is the old, safely over-blocking behaviour. */
  if (apptId && (assignedAgent || place)) {
    try {
      await fetch(`https://api.airtable.com/v0/${BASE}/Appointments/${apptId}`, {
        method:  'PATCH',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fields: { ...(assignedAgent ? { Agent: assignedAgent } : {}), ...(place ? { 'Time Zone': place } : {}) } }),
      });
    } catch (e) { console.warn('[book-slot] agent stamp non-fatal:', e.message); }
  }

  /* 2d. One open call per person per trip: this booking replaces the earlier
     one (callsToReplace). Only the row's status changes here. The customer is
     told about the NEW call below, exactly as before, and nothing more; the
     calendars that hold the old invite get its cancellation further down. */
  let replaced = [];
  try {
    const il = israelNow();
    const f = encodeURIComponent(`AND({Status}="confirmed",RIGHT(REGEX_REPLACE({Phone}&"","[^0-9]",""),9)="${last9(phone)}")`);
    const r = await fetch(
      `https://api.airtable.com/v0/${BASE}/Appointments?filterByFormula=${f}&pageSize=50`
        + ['Date', 'Time', 'Phone', 'Status', 'Expedition', 'Agent', 'Name'].map(x => `&fields[]=${encodeURIComponent(x)}`).join(''),
      { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (r.ok && apptId) {
      const old = callsToReplace((await r.json()).records || [], { phone, expedition, newId: apptId, todayYMD: il.ymd, nowMin: il.minutes });
      for (const prev of old) {
        const done = await fetch(`https://api.airtable.com/v0/${BASE}/Appointments/${prev.id}`, {
          method:  'PATCH',
          headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
          body:    JSON.stringify({ fields: { Status: 'cancelled' } }),
        });
        if (done.ok) { replaced.push(prev); console.log(`[book-slot] ${prev.fields?.Date} ${prev.fields?.Time} replaced by ${date} ${time}`); }
      }
    }
  } catch (e) { console.warn('[book-slot] replacing the earlier call non-fatal:', e.message); }

  /* The Make.com appointment webhook was removed with GoHighLevel (owner,
     Jul 30 2026): it existed only to push a GHL stage update. The lead's own
     stage is already advanced directly above this. */

    // A STAFF booking (from the admin Lead Center) during the global messaging pause
  // is SILENT: the appointment is created + the lead advanced above (so the call
  // lands in the calendar), but no client/staff messages go out. A real website
  // booking (no `staff` flag) always confirms, even while paused.
  let silent = false;
  if (raw.staff === true || raw.staff === 'true') {
    try {
      const pr = await fetch(`https://api.airtable.com/v0/${BASE}/AppContent?filterByFormula=${encodeURIComponent('{Key}="lead_messaging_paused"')}&fields[]=Value&maxRecords=1`, { headers: { Authorization: `Bearer ${TOKEN}` } });
      const pv = String((await pr.json()).records?.[0]?.fields?.Value || '').trim().toLowerCase();
      if (pv === '1' || pv === 'true' || pv === 'yes' || pv === 'on') silent = true;   // match the cron's truthiness
    } catch (e) { console.warn('[book-slot] pause check non-fatal:', e.message); }
  }

  // Destination in HEBREW for every customer-facing message (never "Kilimanjaro").
  /* A name we know is shown as we spell it. An unknown one from a visitor is
     shown only if it is a plain name: no link, no phone number. */
  const expeditionHe = destHe(topicTrusted || destInfo(expedition).slug !== 'call' ? expedition : safeTopic(expedition));

  // 4. WhatsApp confirmation to client via Green API
  const GA_INSTANCE = process.env.GREENAPI_INSTANCE;
  const GA_TOKEN    = process.env.GREENAPI_TOKEN;
  /* A lead from the English, German or Spanish site is written to by email
     only (./_lib/lead-channel.js). This Hebrew WhatsApp went to them too until
     11 Nov 2026; their confirmation is the email below. */
  /* With no card, the site the booking came from decides (a bare /book on de. used to get the
     Hebrew text). The English site's lead gets the English confirmation (17 Nov 2026). */
  const channelLead = leadFields || (siteLang && siteLang !== 'Hebrew' ? { Language: siteLang } : null);
  const englishLead = !!channelLead && isEnglishLead(channelLead);
  const waOk = whatsappVerdict({ lead: channelLead }).send;
  if (!waOk) console.log('[book-slot] no WhatsApp confirmation: lead from abroad, email only');
  if (!silent && waOk && GA_INSTANCE && GA_TOKEN && phone) {
    try {
      const clientNum = toIntlIL(phone);
      const waMessage = englishLead
        ? msgBookedEn(name, expedition, date, time, clock)   // names only a destination it knows (./_lib/lead-en.js)
        : msgBooked(name, expeditionHe, date, time, clock);
      const gaRes = await greenFetch(
        'sendMessage',
        {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: `${clientNum}@c.us`, message: waMessage }),
        },
        '', { kind: 'call_booked' }
      );
      const gaData = await gaRes.json();
      console.log('[book-slot] WhatsApp status:', gaRes.status, gaData?.idMessage || gaData);
    } catch (e) {
      console.warn('[book-slot] WhatsApp non-fatal:', e.message);
    }
  }

  // 4b. Staff alert — tell the team a call was booked.
  //     PUSH-FIRST via the webapp's push-hook (owners+admins always, the assigned
  //     agent / destination coverer when it's theirs; WhatsApp only as a fallback
  //     for a recipient with no push device yet — handled inside the hook).
  //     If PUSH_HOOK_SECRET isn't configured, fall back to the legacy Green alert.
  if (!silent) {
    const staffMsg =
      `‏ליד קבע שיחה! 📅\nשם: ${name || '—'}\nטלפון: ${phone || '—'}` +
      (expedition ? `\nיעד: ${expeditionHe}` : '') +
      `\nמתי: ${formatDateHe(date)} בשעה ${time}` +
      (assignedAgent ? `\nמשויך ל: ${assignedAgent}` : '');
    const HOOK_SECRET = process.env.PUSH_HOOK_SECRET || '';
    if (HOOK_SECRET) {
      await fetch(`https://app.highair-expeditions.com/api/push-hook?key=${encodeURIComponent(HOOK_SECRET)}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          kind: 'call_booked',   // text/icon owner-editable via AppContent "push_templates"
          name: name || phone || '—', phone: phone || '',
          destination: expedition || '', date: formatDateHe(date), time: time || '',
          assignedAgent, waText: staffMsg, tag: `call-${phone}`,
        }),
      }).then(r => r.json())
        .then(d => console.log('[book-slot] push-hook alert', d))
        .catch(e => console.warn('[book-slot] push-hook non-fatal:', e.message));
    }
    // Staff alerts are PUSH-ONLY now (WhatsApp retired at the owner's request);
    // the legacy Green-API staff-WhatsApp fallback has been removed.
  }

  // 5. Build shared assets
  const RESEND_KEY = process.env.RESEND_API_KEY;
  const dateHe     = formatDateHe(date);
  const clientNum  = toIntlIL(phone);
  const waText     = encodeURIComponent(
    `${hiHe(name, 'שלום')}!\nהשיחה שלך עם HighAir Expeditions אושרה 🏔️\n📅 ${dateHe}\n🕐 ${time}\nנשמח לדבר איתך בקרוב!`
  );
  const waLink  = `https://wa.me/${clientNum}?text=${waText}`;
  const gcalUrl = googleCalUrl({ date, time, name, expedition: expeditionHe });

  // ICS for client — PUBLISH format (regular event)
  const icsContent = generateICS({ date, time, name, expedition: expeditionHe });
  const icsBase64  = Buffer.from(icsContent, 'utf-8').toString('base64');
  const icsAttachment = [{
    filename:     'highair-meeting.ics',
    content:      icsBase64,
    content_type: 'text/calendar; charset=utf-8; method=PUBLISH',
  }];

  // ICS for admin — REQUEST format (iOS shows Accept/Decline banner automatically)
  const callUid = apptId ? `appt-${apptId}@highair-expeditions.com` : '';
  const adminIcsContent = generateAdminICS({ date, time, name, expedition: expeditionHe, uid: callUid });
  const adminIcsBase64  = Buffer.from(adminIcsContent, 'utf-8').toString('base64');
  const adminIcsAttachment = [{
    filename:     'highair-meeting.ics',
    content:      adminIcsBase64,
    content_type: 'text/calendar; charset=utf-8; method=REQUEST',
  }];

  // Direct ICS link — for iOS/macOS (opens Calendar app directly). On the
  // site's own domain: it pointed at the hosting address, vercel.app (W29).
  const icsParams  = new URLSearchParams({ date, time, name: name || '', expedition: expeditionHe || '' });
  const icsLink    = `${SITE}/api/calendar-invite?${icsParams}`;

  if (!silent && RESEND_KEY) {

    // ── Client email ─────────────────────────────────────────────────────
    /* The English site's customer reads it in English, the hour said to be Israel's,
       and the calendar files say the same (17 Nov 2026). */
    /* A customer of the USA or Canada reads the day and the hour of their own clock (30 Dec 2026). */
    const zone = usZone(clock), at = theirWhen(clock, date, time, englishLead ? 'en' : 'he');
    if (email && englishLead) {
      const expEn  = destInfo(expedition).slug !== 'call' ? destEn(expedition) : '';
      const dateEn = formatDateEn(at.date);
      const enIcs  = Buffer.from(generateICS({ date, time, name, expedition: expEn, en: true }), 'utf-8').toString('base64');
      const enIcsLink = `${SITE}/api/calendar-invite?${new URLSearchParams({ date, time, name: name || '', expedition: expEn, lang: 'en' })}`;
      const enGcal = googleCalUrl({ date, time, name, expedition: expEn, en: true });
      const first  = escapeHtml(String(name || '').trim().split(/\s+/)[0] || '');
      await sendEmail(RESEND_KEY, {
        to:          email,
        subject:     `Your call is booked for ${dateEn}, ${at.time} ✅`,
        attachments: [{ ...icsAttachment[0], content: enIcs }],
        html: emailShell({
          lang: 'en',
          title: 'Your call is booked!', subtitle: expEn ? withFlag(escapeHtml(expEn), expedition) : '',
          preheader: `${dateEn}, ${at.time}`,
          body: [
            p(first ? `Hi ${first},` : 'Hi,', 4),
            p('We have booked a call for you with our team, and we will call you at this time:'),
            when({ day: Number(at.date.slice(8, 10)), month: EN_MONTHS_SHORT[Number(at.date.slice(5, 7)) - 1], date: dateEn, ...(zone ? { time: at.time } : { time, note: 'Israel time' }) }),
            p(`${link(enGcal, 'Add to Google Calendar')}<br>${link(enIcsLink, 'Add to Apple Calendar')}<br>The attached file works with any other calendar.`),
            p(`If the time does not suit you, write to us on ${whatsapp('WhatsApp')} and we will find another one.`),
            p(`Looking forward to talking with you!<br>${strong('The HighAir Expeditions team')}`, 0),
          ].join(''),
        }),
      });
    } else if (email) {
      await sendEmail(RESEND_KEY, {
        to:          email,
        subject:     `השיחה שלך נקבעה ל${formatDateHe(at.date)}, בשעה ${at.time} ✅`,
        attachments: icsAttachment,
        html: emailShell({
          title: 'השיחה נקבעה!', subtitle: expedition ? withFlag(escapeHtml(expeditionHe), expeditionHe) : '',
          preheader: `${formatDateHe(at.date)}, ${at.time}`,
          body: [
            p(greeting(escapeHtml(name)), 4),
            p('קבענו לך שיחה עם הצוות שלנו, ואנחנו נתקשר אליך במועד הזה:'),
            when({ day: Number(at.date.slice(8, 10)), month: HE_MONTHS_SHORT[Number(at.date.slice(5, 7)) - 1], date: formatDateHe(at.date), time: at.time }),
            p(`${link(gcalUrl, 'הוספה ל-Google Calendar')}<br>${link(icsLink, 'הוספה ל-Apple Calendar')}<br>הקובץ המצורף מתאים לכל יומן אחר.`, 0),
            signoff('נשמח לדבר איתך!', `אם המועד לא מתאים, אפשר לכתוב לנו ב${whatsapp('וואטסאפ')} ונמצא מועד אחר.`),
          ].join(''),
        }),
      });
    }

    // ── Admin email — to info@ only. Employees are alerted via WhatsApp
    //    (Green API → STAFF_NOTIFY_PHONES) instead. ──────────────────────────
    await sendEmail(RESEND_KEY, {
      to:          'info@highair-expeditions.com',
      subject:     `נקבעה שיחה חדשה: ${name} 📞`,
      attachments: adminIcsAttachment,
      html: emailShell({
        title: 'שיחה חדשה נקבעה',
        body: [
          details(callRows({ name, phone, email, expedition, dateHe, time, date, clock })),
          p(`${link(gcalUrl, 'הוספה ל-Google Calendar')}<br>${link(icsLink, 'הוספה ל-Apple Calendar')}`, 8),
          p('ב-iPhone: המייל אמור להציג כפתור "קבל" ישירות בראש ההודעה', 0),
        ].join(''),
      }),
    });

    /* ── The call(s) this booking replaced leave the calendars they were in ── */
    for (const prev of replaced) {
      try {
        const pf = prev.fields || {};
        if (!isValidDate(pf.Date) || !isValidTime(pf.Time)) continue;
        const prevAgent = String(pf.Agent || '').trim();
        const to = [['info@highair-expeditions.com', 'HighAir Admin']];
        const agentMail = prevAgent ? await lookupAgentEmail(prevAgent, BASE, TOKEN) : '';
        if (agentMail && agentMail.toLowerCase() !== 'info@highair-expeditions.com') to.push([agentMail, prevAgent]);
        for (const [addr, who] of to) {
          const ics = generateCancelICS({ date: pf.Date, time: pf.Time, name, uid: `appt-${prev.id}@highair-expeditions.com`, attendeeEmail: addr, attendeeName: who });
          await sendEmail(RESEND_KEY, {
            to:      addr,
            subject: `השיחה הקודמת עם ${name} בוטלה 🚫`,
            attachments: [{ filename: 'highair-meeting.ics', content: Buffer.from(ics, 'utf-8').toString('base64'), content_type: 'text/calendar; charset=utf-8; method=CANCEL' }],
            html: emailShell({
              title: 'השיחה הקודמת בוטלה',
              body: p(`${escapeHtml(name)} קבע/ה שיחה חדשה ל${dateHe} בשעה ${time}, ולכן השיחה שנקבעה ל${formatDateHe(pf.Date)} בשעה ${escapeHtml(pf.Time)} בוטלה. היומן מתעדכן מהקובץ המצורף.`, 0),
            }),
          });
        }
      } catch (e) { console.warn('[book-slot] cancel invite non-fatal:', e.message); }
    }

    /* ── The lead's own agent gets the same invite, in their calendar ──
       Opt-in: only agents with an Email on their Agents row. The ICS names THEM
       as the attendee (not info@), so Accept/Decline is theirs. Best-effort —
       wrapped so a failed invite can never fail the booking itself. */
    try {
      const agentTo = await lookupAgentEmail(assignedAgent, BASE, TOKEN);
      if (agentTo) {
        const agentIcs = generateAdminICS({
          date, time, name, expedition: expeditionHe,
          attendeeEmail: agentTo, attendeeName: assignedAgent, uid: callUid,
        });
        await sendEmail(RESEND_KEY, {
          to:      agentTo,
          subject: `שיחה חדשה עם ${name} 📞`,
          attachments: [{
            filename:     'highair-meeting.ics',
            content:      Buffer.from(agentIcs, 'utf-8').toString('base64'),
            content_type: 'text/calendar; charset=utf-8; method=REQUEST',
          }],
          html: emailShell({
            title: 'נקבעה לך שיחה',
            body: details(callRows({ name, phone, email, expedition, dateHe, time, date, clock }))
              + p('הזימון מצורף למייל, אישור יוסיף אותו ליומן שלך', 0),
          }),
        });
      }
    } catch (e) { console.warn('[book-slot] agent invite non-fatal:', e.message); }
  }

  return res.json({ ok: true });
}

/* The call, as label and value rows for the office and for the agent. */
function callRows({ name, phone, email, expedition, dateHe, time, date, clock }) {
  const zone = usZone(clock);
  return [['שם', name], ['טלפון', phone], ['מייל', email], ['משלחת', expedition], ['תאריך', dateHe], ['שעה', time],
    ['אצל הלקוח', zone ? `${toTheirs(zone, date, time).time} ${clockName(zone)}` : '']]
    .filter(([, v]) => v).map(([label, v]) => [label, escapeHtml(String(v))]);
}
