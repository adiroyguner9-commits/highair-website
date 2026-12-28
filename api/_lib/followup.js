/**
 * The 4-day follow-up message + the one true way to send it.
 *
 * Shared by the cron (api/lead-messaging.js, #4) and the admin's manual
 * "send now" button (api/send-followup.js) so the customer receives the EXACT
 * same message either way — a copy in two places would drift on the first edit.
 */
import { destInfo, destKey } from './dest.js';
import { hiHe } from './name.js';
import { greenFetch } from './green.js';
import { FAR_MONTHS, monthsApart, monthsHe, programmeDates, travelMonths } from './travel-month.js';
import { israelNow } from './iltime.js';
import { fetchAllPages, buildDepartures, heldSeats } from '../departures.js';   // the one seat count the site shows

/* ── Only a trip that has a departure ahead (owner, 15 Nov 2026) ─────────────
   The message says the groups are filling and the departure is guaranteed, so
   it goes only to a lead whose trip has a future, public row in Groups. The
   lead's trip is matched to the Groups EVENTS the way the webapp does it
   (src/data/leads.js eventBelongsToDest, api/_lib/followup-run.js tripMatcher):
   starts-with after folding, EBC by its alias, the kosher departures for the
   kosher trip only. A hidden row is a private group: not this lead's. */
const fold = s => String(s || '').replace(/[_-]+/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
const KOSHER = /kosher|religious|שומרי\s*מסורת/i;
const EVENT_ALIAS = { 'everest base camp': ['ebc'] };

/** The events that leave after `todayYMD`, from raw Groups rows. */
export function futureDepartureEvents(groupRows, todayYMD) {
  return [...new Set((groupRows || [])
    .map(r => r?.fields || {})
    .filter(f => !f.Hidden && String(f.Departure || '').slice(0, 10) > todayYMD && f.Event)
    .map(f => String(f.Event)))];
}

/** Does this lead's trip have one of those departures? */
export function tripHasDeparture(expedition, events) {
  const raw = String(expedition || '').trim();
  const d = fold((destKey(raw) || raw).replace(/\s*kosher$/i, ''));
  if (!d) return false;
  const kosher = KOSHER.test(raw);
  return (events || []).some(ev => {
    const e = fold(ev);
    return (e.startsWith(d) || (EVENT_ALIAS[d] || []).some(a => e.startsWith(a))) && KOSHER.test(ev) === kosher;
  });
}

export function msgFollowUp(name, expedition) {
  const { he, slug } = destInfo(expedition);
  /* "ל" + the unknown-destination fallback read "להמשלחות שלנו"; and a trip
     with no flight (Sinai) was told the flights are being ticketed
     (22 Oct 2026). */
  const groups = slug !== 'call' ? `הקבוצות שלנו ל${he}` : 'הקבוצות שלנו';
  const noFlight = slug === 'sinai';
  return `${hiHe(name)}, מה שלומך? 🙂\n\n`
    + `רק רצינו לעדכן ש${groups} מתמלאות בקצב מהיר והיציאה כבר מובטחת! 🏔️\n\n`
    + (noFlight ? '' : `אנחנו מתחילים בימים הקרובים בכרטוס הטיסות ✈️\n\n`)
    + `נשמח לעדכון ממך כדי שנוכל להתקדם ולשריין את המקום שלך באחת מהקבוצות שלנו 💪🏻`;
}

/** Every public departure with its seat count, as the trip pages show it. null when it cannot be read. */
export async function readSeats(base, token) {
  try {
    const [groups, customers, holds] = await Promise.all([
      fetchAllPages(base, token, 'Groups', ['Event', 'Group Name', 'Departure', 'Capacity', 'Hidden']),
      fetchAllPages(base, token, 'Customers', ['Group Name', 'Status']),
      fetchAllPages(base, token, 'Website Leads', ['Stage', 'Hold'], '{Hold}!=""'),
    ]);
    return buildDepartures(groups, customers, heldSeats(holds));
  } catch (e) { console.error('[followup] seats:', e.message); return null; }
}

/* ── What the message says is held against the real departures (owner, 28 Dec 2026) ──────────────────────
   A lead of Elbrus in July was asked "the beginning of the month or the end of it?", and July has ONE group,
   on the 13th: "אתה צריך להסתכל על התאריכים כדי להבין אם ההודעה מתאימה בכלל, ואם לא אז לשנות בהתאם". So the
   departures come first and the words follow them. */

/** The departures of this trip that can still be booked: ahead, public, with a place left. One entry a group
    (it has a row per package, each with the count of the whole group), by day. */
export function openDepartures(expedition, seats, todayYMD) {
  const byGroup = new Map();
  for (const r of seats || []) {
    const f = r.fields || {}, day = String(f.Departure || '').slice(0, 10);
    if (day > todayYMD && (r.count || 0) < (Number(f.Capacity) || 15) && tripHasDeparture(expedition, [f.Event])) byGroup.set(f['Group Name'] || day, { day, count: r.count || 0 });
  }
  return [...byGroup.values()].sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Which message fits this lead: null = none (no open departure, or the departures could not be read: the
 * caller tries again later), { near: true }, or a far trip as { days, months, talked, filling }.
 *
 * The lead's departures are the ones that stood in the programme they got, else the open ones in the months
 * that were talked about. When none of those is open any more, the nearest open ones to what was asked, and
 * then the message does not repeat the month (`talked` false).
 */
export function followUpPlan(f, todayYMD, seats) {
  if (!seats) return null;
  const open = openDepartures(f?.Expedition, seats, todayYMD);
  const far = d => monthsApart(todayYMD, d.day) >= FAR_MONTHS;
  const sent = programmeDates(f), months = travelMonths(f).filter(m => m >= todayYMD.slice(0, 7));
  let mine = open.filter(d => sent.includes(d.day));
  if (!mine.length) mine = open.filter(d => months.includes(d.day.slice(0, 7)));
  const talked = mine.length > 0;
  if (!talked) {
    const wantsFar = months.length > 0 && months.every(m => far({ day: m }));
    mine = wantsFar ? open.filter(far) : open;
    if (months.length && mine.every(far)) {
      const away = d => Math.min(...months.map(m => Math.abs(monthsApart(m, d.day))));
      mine = [...mine].sort((a, b) => away(a) - away(b) || a.day.localeCompare(b.day)).slice(0, 3).sort((a, b) => a.day.localeCompare(b.day));
    }
  }
  if (!mine.length) return null;
  if (!mine.every(far)) return { near: true };   // somebody who can also leave soon is a near lead
  return {
    days: [...new Set(mine.map(d => d.day))],
    months: [...new Set(mine.map(d => d.day.slice(0, 7)))],
    talked,
    filling: mine.reduce((n, d) => n + d.count, 0) >= 2,   // are places really going? Two people registered at least
  };
}

/** Up to this many dates are named, and the question is about them; above it, about the month. */
export const DATES_NAMED = 4;
/** And up to this many months: a customer who got every date from June to January is not read the calendar. */
export const MONTHS_NAMED = 4;
export const dmy = ymd => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;

/* Somebody who travels in four months or more (owner, 28 Dec 2026): what we talked about, why to move now,
   and one question that is easy to answer. It said "choose a date at your leisure" for one morning, and the
   owner wants it to press. "The places are starting to fill" is said only when people are registered in
   those departures; otherwise the reason is the one that is always true, small groups. Never "is it still
   relevant?", which was sent 118 times and brought two payments. */
export function msgFollowUpFar(name, expedition, { days, months, talked = true, filling = false }) {
  const { he, slug } = destInfo(expedition);
  /* "הטיפוס לאלברוס", but "טרק סובב אנאפורנה" and "קורס טיפוס…" take no ה. */
  const about = slug === 'call' ? 'הטיול' : /^(טרק (?!ל)|קורס )/.test(he) ? he : `ה${he}`;
  const dates = days.map(dmy), last = dates.pop();
  const ask = !dates.length ? `הקבוצה שלנו יוצאת ב-${last}. התאריך הזה מתאים לך?`
    : days.length <= DATES_NAMED ? `התאריכים שלנו הם ${dates.join(', ')} ו-${last}. איזה תאריך הכי נוח לך?`
      : 'איזה חודש הכי נוח לך?';
  return `${hiHe(name)}, מה שלומך? 🙂\n\n`
    + `דיברנו על ${about}${talked && months.length <= MONTHS_NAMED ? ` ${monthsHe(months)}` : ''}. ההרשמה כבר פתוחה ${filling ? 'והמקומות מתחילים להתמלא' : `ומספר המקומות ב${dates.length ? 'כל ' : ''}קבוצה מוגבל`}, אז כדאי לשריין מקום כבר עכשיו 🏔️\n\n`
    + ask;
}

/** The four-day message for this lead, in Hebrew. '' = nothing that fits can be said now, so nothing is sent.
    `seats` is readSeats(). */
export function followUpText(f, todayYMD = israelNow().ymd, seats = null) {
  const plan = followUpPlan(f, todayYMD, seats);
  return !plan ? '' : plan.near ? msgFollowUp(f.Name, f.Expedition) : msgFollowUpFar(f.Name, f.Expedition, plan);
}

/* Phone → Green chatId digits. Local Israeli forms (05…, 972 0…, 5XXXXXXXX) are
   normalised to 972…; anything else is already international and passes through
   UNTOUCHED — customers abroad (+1, +44 …) are real and must not be rejected.
   Identical to the long-standing helper in lead-messaging.js; only '' (no digits
   at all) counts as unusable. */
export function toIntlIL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972') && d[3] === '0') d = '972' + d.slice(4);
  else if (d.startsWith('0')) d = '972' + d.slice(1);
  else if (d.length === 9 && d[0] === '5') d = '972' + d;
  return d;
}

/* Send one WhatsApp and report HONESTLY whether it left the building.
   Green answers 200 + {idMessage} on a real send; a spam block, a rate limit or a
   number that isn't on WhatsApp all come back differently and must NOT be
   recorded as sent. Returns { ok, id? , error? }. */
/* `meta` is optional { kind, leadId } and only labels the Outbox row. */
export async function sendWhatsAppVerified(phone, message, meta = null) {
  const GA_INSTANCE = process.env.GREENAPI_INSTANCE;
  const GA_TOKEN    = process.env.GREENAPI_TOKEN;
  if (!GA_INSTANCE || !GA_TOKEN) return { ok: false, error: 'green not configured' };
  const chatId = toIntlIL(phone);
  if (!chatId) return { ok: false, error: `unusable phone "${phone}"` };
  try {
    const r = await greenFetch('sendMessage', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: `${chatId}@c.us`, message }),
    }, '', meta);
    const d = await r.json().catch(() => ({}));
    if (r.ok && d?.idMessage) return { ok: true, id: d.idMessage };
    return { ok: false, error: `green ${r.status} ${JSON.stringify(d).slice(0, 140)}` };
  } catch (e) {
    return { ok: false, error: 'green request failed: ' + e.message };
  }
}
