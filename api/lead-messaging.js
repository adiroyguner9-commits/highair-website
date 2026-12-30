/**
 * GET /api/lead-messaging
 * Called by Vercel Cron every 5 minutes. Replaces the GoHighLevel client
 * workflows with in-house WhatsApp (Green API). Three lifecycle messages:
 *
 *   #3  Nudge      — a form lead that hasn't booked a call, 10 min after submit
 *   #4  Follow-up  — 4 days after a lead is moved to Stage "Call Done"
 *   #5  Deposit A  — a lead moved to Stage "Deposit A Paid" (closing)
 *   #6  Register   — paid Deposit A a day ago and has not registered in the app
 *
 * Each send flips a per-lead flag so nobody is messaged twice:
 *   Nudge Sent / Follow-Up Sent / Deposit A Notified   (checkboxes)
 *   Call Done At                                         (dateTime, starts the 4-day timer)
 *
 * ANTI-SPAM: the nudge only queries leads created in the last ~65 min (old
 * backlog can never match) AND the Nudge Sent flag makes it once-only; follow-up
 * + deposit rely on the backfilled flags so existing records are never messaged
 * retroactively. Every message claims its "sent" flag BEFORE sending, so a
 * failed write can't cause a re-send on the next tick.
 *
 * SECURITY: requires CRON_SECRET (same pattern as send-reminders.js) and must
 * be registered under `crons` in vercel.json.
 */

export const config = { api: { bodyParser: false } };

import { setSecurityHeaders } from './_security.js';
import { sendDepositWelcome } from './_lib/deposit-welcome.js';
import { runRegisterReminder } from './_lib/register-reminder.js';   // paid, and a day later still not registered
import { sendBackupAlert } from './_lib/backup-alert.js';   // a safety-net send means the instant one failed
import { destInfo, tripIcon } from './_lib/dest.js';   // single source of truth for destination → Hebrew name + slug
import { tripKey } from './_lib/active-lead.js';   // same-trip test — a call booked for a DIFFERENT destination must not suppress this enquiry's link
import { isEmailOnlyLead, isEnglishLead, NOT_EMAIL_ONLY_FORMULA } from './_lib/lead-channel.js';   // German/Spanish site: email only; English site: WhatsApp in English
import { msgNudgeEn, msgNudge2En, followUpTextEn, inLeadWindow, minutesIn, onOwnClock, OWN_CLOCK_FORMULA } from './_lib/lead-en.js';
import { usZone } from './_lib/us-clock.js';
import { hiHe } from './_lib/name.js';  // friendly WhatsApp greeting — first name only
import { followUpText, futureDepartureEvents, readSeats, tripHasDeparture } from './_lib/followup.js';   // shared with the manual "send now" button
import { fetchAllPages } from './departures.js';   // every Groups page, or an error: never a short list
import { sendNoAnswerNotice } from './_lib/no-answer.js';   // shared with the instant trigger
import { israelClosedHold, israelNow, inSendWindow } from './_lib/iltime.js';   // Fri 15:00 → Sun 09:00, and festivals the same way: nobody is here to answer
import { greenFetch } from './_lib/green.js';

/* Normalise any stored phone to Israeli intl form ("972XXXXXXXXX") for Green API. */
function toIntlIL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972') && d[3] === '0') d = '972' + d.slice(4);
  else if (d.startsWith('0')) d = '972' + d.slice(1);
  else if (d.length === 9 && d[0] === '5') d = '972' + d;
  return d;
}

/* When this enquiry arrived: the card's creation, or the moment a Not Relevant
   card was brought back by a new enquiry from the same person (webapp
   lead-notify, {Reopened At}, owner 24 Nov 2026), whichever is later. */
export const enquiryMs = f => Math.max(Date.parse(f?.['Created Time']) || 0, Date.parse(f?.['Reopened At']) || 0);

const SITE          = 'https://highair-expeditions.com';

/* How many of ONE automated message may leave in a single cron run.
 *
 * The cron ticks every 5 minutes, so a leftover is not dropped, it just goes on
 * the next tick — 3 per run is roughly 36 an hour per message type.
 *
 * Measured on the live base (Aug 14 2026, at the owner's "תשלח אותם בנגלות"):
 * the weekend hold releases 14-17 follow-ups AND 9-17 nudge-2s at 09:00 on
 * Sunday, so about 30 near-identical texts would have left one WhatsApp number
 * inside one tick. The weekend is not even the worst case: 85 calls were marked
 * done on 10 Jul 2026, which four days later was 85 follow-ups in a single run.
 * That shape is what gets a sending number flagged, so the cap is always on, not
 * only after a weekend. 30 held messages now drain in about 50 minutes.
 */
const MAX_SENDS_PER_RUN = 3;

/* The two contact forms are questions, not leads (owner, 24 Oct 2026): they
   never get the automated "book a call" nudges. 'Contact Form' is the /contact
   page, 'Contact' the homepage contact section (CTASection.jsx). All 6 contact
   messages ever sent had received nudge 1, one of them also nudge 2. A message
   an agent triggers by moving the card (no answer, follow-up, deposit) is a
   deliberate choice and still goes. */
const NOT_A_LEAD = `{Source}!='Contact',{Source}!='Contact Form',`;

/* A waitlist lead asked for an email when dates open, not a call (owner, 15 Dec 2026: "לא לתת להם
   לקבוע פגישה אלא רק להיכנס לרשימת המתנה"). Neither booking nudge goes to it; the email comes from
   waitlist-notify the day a new group opens. */
const NOT_WAITLIST = `NOT(FIND('Waitlist',{Source}&'')),`;

/* Canonical lead Expedition (English) → Hebrew name + its own /book/<slug> link,
   so every destination gets its own booking widget + unique link. */
/* destInfo() now lives in ./_lib/dest.js — the single source of truth shared with
   book-slot.js so the destination wording can never drift between messages. */

/* Short, clean per-lead booking code (no ambiguous chars) so the nudge link
   reads like /book/kilimanjaro/k7m3qp instead of a raw record id. */
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
function genCode(n = 6) {
  let s = '';
  for (let i = 0; i < n; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return s;
}

/* ── Message templates ── */
export function msgNudge(name, expedition, code) {
  const { he, slug } = destInfo(expedition);
  // The code drops them straight onto the slot picker (we already have their
  // details) — no second form, and the link stays clean.
  const url = `${SITE}/book/${slug}/${code}`;
  /* An unknown destination falls back to "המשלחות שלנו", and "ב" + that read
     "בהמשלחות שלנו". */
  const about = slug !== 'call' ? he : 'המשלחות שלנו';
  return `${hiHe(name)} 🙂\n\nראינו שהתעניינת ${slug !== 'call' ? 'ב' + about : 'במשלחות שלנו'} עם HighAir ${tripIcon(expedition)}\n\n`
    + `כדי שנוכל לתת לך את כל הפרטים ולבדוק התאמה, נשמח לתאם שיחה קצרה (ללא התחייבות).\n\n`
    + `אפשר לבחור תאריך ושעה שנוחים לך בקישור כאן 👇\n${url}`;
}
/* ── Nudge 2 (owner, Jul 26 2026): still hasn't booked 24h after submitting ──
   A soft "when suits you?" that invites a reply instead of a link. Greeting
   adapts to the Israel clock (their own, for a number of the USA or Canada) so "צהריים טובים" can never land at 3am — and the
   send itself is held to 09:00-20:00 (inSendWindow; the 24-96h window lets it wait). */
function greetHe(phone, now) {
  const h = Math.floor(minutesIn(usZone(phone) || 'Asia/Jerusalem', now) / 60);
  return h < 12 ? 'בוקר טוב' : h < 18 ? 'צהריים טובים' : 'ערב טוב';
}
export function msgNudge2(name, expedition, phone = '', now = new Date()) {
  const info = destInfo(expedition);
  const about = info.slug !== 'call' ? `ה${info.he}` : 'המסע';
  return `${hiHe(name)}, ${greetHe(phone, now)} 🙂\n\nמתי יהיה לך נוח שניצור קשר לגבי ${about}?`;
}

/* The no-answer notice (owner, Jul 29 2026) lives in _lib/no-answer.js —
   shared with api/notify-no-answer.js (the Lead Center's instant trigger) so
   both paths send the identical message with identical guards. */

/* msgFollowUp lives in _lib/followup.js — shared with api/send-followup.js (the
   admin's manual "send now" button) so both send the identical message. */
/* The deposit-welcome message + FB Purchase now live in _lib/deposit-welcome.js
   (shared with api/notify-deposit.js, the instant admin trigger). */

function isAuthorizedCron(req) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.error('[lead-messaging] CRON_SECRET env var not set — refusing all invocations');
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

/* Is this appointment a call still ahead for the trip `want` (a tripKey)?
   Confirmed, and dated today (Israel) or later. Pure, for the rule test. */
export function upcomingCallFor(fields, want, todayYMD) {
  if (!fields || tripKey(fields.Expedition) !== want) return false;
  if (String(fields.Status || '').toLowerCase() !== 'confirmed') return false;
  const date = String(fields.Date || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= todayYMD;
}

/* ── The four-day follow-up, as rules that can be tested ────────────────────
   Two things went wrong with the clock (11 Nov 2026):
   - It was stamped once, the first time a card was seen in "Call Done", and
     never again. A card that went back to a new call and reached "Call Done" a
     second time still carried the first call's date, so "how was the call?"
     left the same minute the second call ended.
   - It only skipped the closed and paid stages. A card whose first call was
     four days ago and that now sat in "Call Scheduled" (a second call booked),
     "No Answer" or "New Lead" was sent the follow-up and pulled into
     "Follow-Up Sent", out of the stage its agent had put it in.
   Now the clock restarts whenever the card enters "Call Done" again, and the
   follow-up waits while the card is in a stage that comes BEFORE a call. */
export const FOLLOW_UP_SKIP_STAGES = [
  'Deposit A Paid', 'Cancelled', 'Not Relevant', 'לקוח קיים', 'לקוח רשום', 'Awaiting Deposit A',   // closed, lost, a customer, already asked to pay
  'New Lead', 'No Answer', 'Call Scheduled',                                                       // a call is still ahead: nothing to follow up yet
];
const FOLLOW_UP_AFTER_MS = 4 * 86400000;

/** Should the clock be (re)started now? A card in "Call Done" with no stamp, or
 *  one whose stamp is older than its last stage change (it came back here)
 *  while its follow-up has not gone yet. Once the follow-up went the clock has
 *  nothing left to time, so an old card's date is left as it is. */
export function callDoneNeedsStamp(f) {
  if (!f || f.Stage !== 'Call Done') return false;
  const stamped = Date.parse(f['Call Done At'] || '');
  if (!stamped) return true;
  if (f['Follow-Up Sent'] === true) return false;
  const moved = Date.parse(f['Stage Changed At'] || '');
  return !!moved && moved > stamped;
}

/** The moment the clock starts from: the card's own move into "Call Done" when
 *  it is restarting (the call ended then, not when this job noticed), else now. */
export function callDoneStamp(f, nowMs) {
  const stamped = Date.parse(f?.['Call Done At'] || '');
  const moved = Date.parse(f?.['Stage Changed At'] || '');
  return new Date(stamped && moved && moved > stamped && moved <= nowMs ? moved : nowMs).toISOString();
}

/** Has the agent set a day to talk to this lead that has not passed yet? Then a person is about to call, and
 *  the automatic message waits (owner, 28 Dec 2026: every call ends with the day of the next one). When the
 *  day has passed and nothing moved, the message goes out on the next run, so nobody is forgotten. */
export const talkAhead = (f, todayYMD) => !!String(f?.Task || '').trim() && String(f?.['Task Due'] || '').slice(0, 10) >= todayYMD;

/** Is the follow-up due for this card at `nowMs`? */
export function followUpDue(f, nowMs, todayYMD = israelNow().ymd) {
  if (!f || f['Follow-Up Sent'] === true) return false;
  if (FOLLOW_UP_SKIP_STAGES.includes(f.Stage || '')) return false;
  if (talkAhead(f, todayYMD)) return false;
  if (callDoneNeedsStamp(f)) return false;                 // the clock is about to restart
  const stamped = Date.parse(f['Call Done At'] || '');
  return !!stamped && nowMs - stamped >= FOLLOW_UP_AFTER_MS;
}

/* How many pages of 100 leads one query may read. */
export const QUERY_PAGES = 10;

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

  // Global PAUSE switch (AppContent key "lead_messaging_paused"). While set, this
  // cron sends NOTHING — used during a manual pipeline re-staging so no lead fires
  // an automation regardless of the stage it's moved to. Cleared when we go live.
  try {
    const pr = await fetch(`https://api.airtable.com/v0/${BASE}/AppContent?filterByFormula=${encodeURIComponent('{Key}="lead_messaging_paused"')}&fields[]=Value&maxRecords=1`,
      { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (pr.ok) {
      const v = String((await pr.json()).records?.[0]?.fields?.Value || '').trim().toLowerCase();
      if (v === '1' || v === 'true' || v === 'yes' || v === 'on') {
        return res.json({ ok: true, paused: true });
      }
    }
  } catch (e) { console.warn('[lead-messaging] pause check non-fatal:', e.message); }

  const LEADS = `https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Website Leads')}`;
  const authHeaders = { Authorization: `Bearer ${TOKEN}` };
  const nowMs = Date.now();
  /* The no-answer notice and the closing welcome are sent the moment the card
     moves (the Lead Center calls them), and those paths read the flag, then
     claim it. Airtable has no compare-and-set, so a tick of this net landing in
     that second sent the message twice. The net now only takes a move that is
     a few minutes old, by which time the instant call has claimed it. */
  const settledIso = new Date(nowMs - 3 * 60 * 1000).toISOString();
  /* Sends the instant trigger should have made (see _lib/backup-alert.js). */
  const backupSends = [];
  const backupItem = (kind, rec) => {
    const f = rec.fields || {};
    const at = Date.parse(f['Stage Changed At'] || '');
    return { kind, name: f.Name, expedition: f.Expedition, minutes: at ? Math.round((nowMs - at) / 60000) : undefined };
  };

  /* Send a WhatsApp and report HONESTLY whether it actually went out.
     This used to return null for an unusable phone and to hand back Green's body
     even on a 4xx/5xx — so a rate limit, a spam block or a number that isn't on
     WhatsApp all looked like success, and the caller happily ticked "Sent". Green
     answers 200 + {idMessage} on a real send; treat anything else as a failure. */
  const sendWA = async (phone, message, meta = null) => {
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
  };
  const patchLead = (id, fields) => fetch(`${LEADS}/${id}`, {
    method: 'PATCH', headers: { ...authHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  /* Every page, up to ten. This read the first 100 rows only. A lead the code skips for good (no
     reachable phone, from abroad, on the block list) is never stamped, so it stays in the answer
     for ever; once a hundred of those gather, a lead that is due sits on page two and is never
     written to (review, 1 Dec 2026). */
  const queryLeads = async (formula) => {
    const out = [];
    let offset = '';
    for (let page = 0; page < QUERY_PAGES; page += 1) {
      const r = await fetch(`${LEADS}?filterByFormula=${encodeURIComponent(formula)}&pageSize=100${offset ? `&offset=${encodeURIComponent(offset)}` : ''}`, { headers: authHeaders });
      const j = await r.json().catch(() => ({}));
      out.push(...(j.records || []));
      offset = j.offset || '';
      if (!offset) break;
    }
    return out;
  };
  // Has this phone already booked a call FOR THIS TRIP? (last-9-digit match on
  // Appointments, then a same-trip check on the Expedition). Destination-aware on
  // purpose: a returning customer who booked a call for a DIFFERENT destination
  // still needs their own fresh booking link for the new enquiry. Matching on
  // phone alone suppressed the link AND filed the new lead as 'Call Scheduled'
  // with no real call — a Kilimanjaro customer enquiring about EBC was left with
  // his old trip's booking and no way to book the new one.
  /* ...and only a call that is still AHEAD: confirmed, dated today or later.
     This counted any appointment the phone ever had for the trip, whatever its
     date or status. So a customer who had a call in the spring and enquires
     again in the autumn was stamped "Call Scheduled" with no call booked, and
     never got the message that offers one (11 Nov 2026). */
  const hasAppointment = async (phone, expedition) => {
    const last9 = String(phone || '').replace(/\D/g, '').slice(-9);
    if (last9.length !== 9) return false;
    const want = tripKey(expedition);
    if (!want) return false;   // an enquiry we cannot classify never suppresses its own link
    const f = encodeURIComponent(`RIGHT(REGEX_REPLACE({Phone},"[^0-9]",""),9)="${last9}"`);
    const fields = ['Expedition', 'Date', 'Status'].map(x => `fields[]=${encodeURIComponent(x)}`).join('&');
    const r = await fetch(`https://api.airtable.com/v0/${BASE}/${encodeURIComponent('Appointments')}?filterByFormula=${f}&pageSize=100&${fields}`, { headers: authHeaders });
    const j = await r.json().catch(() => ({}));
    return (j.records || []).some(a => upcomingCallFor(a.fields, want, israelNow().ymd));
  };

  const result = { nudge: 0, nudgeFailed: 0, nudge2: 0, nudge2Failed: 0, noAnswer: 0, noAnswerFailed: 0, followUp: 0, followUpFailed: 0, followUpNoPhone: 0, callDoneStamped: 0, depositA: 0, fbPurchase: 0, errors: [] };

  /* ── #3 NUDGE ── form lead, no call booked, submitted 10–65 min ago ──────── */
  try {
    const lowerIso = new Date(nowMs - 65 * 60 * 1000).toISOString(); // created no earlier than 65 min ago (10–65 min window — forgiving catch-up if a cron run was missed)
    /* A Not Relevant card brought back by a new enquiry (webapp lead-notify,
       owner 24 Nov 2026) counts from {Reopened At} as a new card counts from its
       creation. Its source was already judged there: the webapp leaves Nudge Sent
       open only for a form enquiry, so the source tests below are for new cards. */
    const formula = `AND(`
      + `{Nudge Sent}!=TRUE(),`
      + `{Stage}='New Lead',`                          // still New Lead = never booked/advanced
      + NOT_EMAIL_ONLY_FORMULA                         // the German and Spanish sites get email only
      + `{Phone}!='',`
      + `OR(AND(`
      +   `NOT(FIND('WhatsApp',{Source}&'')),`         // WhatsApp leads are handled by the AI
      +   `NOT(FIND('GHL import',{Source}&'')),`       // never the imported backlog
      +   NOT_A_LEAD                                   // contact forms are not leads
      +   NOT_WAITLIST                                 // a waitlist asked for an email, not a call
      +   `IS_AFTER({Created Time},DATETIME_PARSE('${lowerIso}'))`
      + `),IS_AFTER({Reopened At},DATETIME_PARSE('${lowerIso}')))`
      + `)`;
    const rows = await queryLeads(formula);
    for (const rec of rows) {
      const f = rec.fields || {};
      if (isEmailOnlyLead(f)) continue;                // email only (lead-channel.js)
      const ageMin = (nowMs - enquiryMs(f)) / 60000;
      if (!(ageMin >= 10)) continue;                   // wait the full 10 min before nudging
      // NEVER nudge someone who already booked a call. book-slot advances the
      // stage on booking, but a call booked seconds after the lead was created
      // can miss that record (Airtable read-lag) and leave it "New Lead" — so
      // check for a real appointment independently, then heal the stage + suppress.
      if (await hasAppointment(f.Phone, f.Expedition)) {
        await patchLead(rec.id, { 'Nudge Sent': true, 'Stage': 'Call Scheduled' });
        continue;
      }
      let code = String(f['Book Code'] || '').trim();
      if (!code) {                                     // mint a unique short code once
        for (let i = 0; i < 5 && !code; i++) {
          const c = genCode();
          const hit = await queryLeads(`{Book Code}="${c}"`);
          if (!hit.length) code = c;
        }
        if (!code) code = genCode(9);
        await patchLead(rec.id, { 'Book Code': code });
      }
      const claim = await patchLead(rec.id, { 'Nudge Sent': true });   // claim FIRST — and only send if the claim actually stuck
      if (!claim.ok) { result.errors.push('nudge claim failed ' + rec.id); continue; }   // failed claim + ok send would re-nudge next tick
      const text = isEnglishLead(f) ? msgNudgeEn(f.Name, f.Expedition, code) : msgNudge(f.Name, f.Expedition, code);   // the English site's link and words
      const sent = await sendWA(f.Phone, text, { kind: 'nudge', leadId: rec.id });
      if (sent.ok) { result.nudge++; continue; }
      await patchLead(rec.id, { 'Nudge Sent': false });   // release it — next run retries
      result.nudgeFailed++;
      result.errors.push(`nudge send failed ${f.Name || rec.id}: ${sent.error}`);
    }
  } catch (e) { result.errors.push('nudge: ' + e.message); }

  /* ── #3b NUDGE 2 ── still New Lead + no call booked, 24h after submitting ──
     Owner (Jul 26 2026): a soft "מתי יהיה לך נוח שניצור קשר?" that invites a
     reply. Same anti-spam shape as #3: a 24-48h window (the backlog can never
     match), once-only via {Nudge 2 Sent} claimed BEFORE sending, WhatsApp/GHL
     sources excluded, and the independent appointment check that heals the
     stage instead of nagging someone who already booked. Held to 09:00-20:00
     Israel (inSendWindow: 21:00 until 16 Nov 2026), and off for the weekend (Fri 15:00 → Sun 09:00) — the window is
     wide enough to just wait, once it was widened to 96h to survive the hold. */
  try {
    /* An English lead waits for 09:00-20:00 at ITS OWN hour, by the phone's country
       code (owner, 17 Nov 2026: "לפי השעה אצל הליד"), and so does every lead on a number of the
       USA or Canada (30 Dec 2026); everyone else for Israel's. While Israel is outside the
       window only those are read. */
    const ilNight2 = !inSendWindow();
    if (!israelClosedHold()) {
      /* The upper bound is 96h, not 48h, and the weekend hold is exactly why.
         The hold lasts up to 42 hours, so a lead whose 24h mark fell on Friday
         evening would be 60-odd hours old by Sunday morning and would have
         dropped out of a 48h window without ever being written to — held and
         then silently lost, which is worse than sending. 96h clears the widest
         possible weekend with room to spare, and the once-only {Nudge 2 Sent}
         claim plus the >=24h check below still decide who actually gets it. */
      const lower96 = new Date(nowMs - 96 * 60 * 60 * 1000).toISOString();
      const formula2 = `AND(`
        + `{Nudge Sent}=TRUE(),`                         // got nudge 1 → a real form lead
        + `{Nudge 2 Sent}!=TRUE(),`
        + `{Stage}='New Lead',`                          // still never booked/advanced
        + NOT_EMAIL_ONLY_FORMULA                       // the German and Spanish sites get email only
        + (ilNight2 ? `${OWN_CLOCK_FORMULA},` : '')    // Israel's night: only a lead whose own day it may be
        + `{Phone}!='',`
        + `OR(AND(`
        +   `NOT(FIND('WhatsApp',{Source}&'')),`
        +   `NOT(FIND('GHL import',{Source}&'')),`
        /* A lead typed in by hand in the Lead Center is someone we already
           spoke to: the form sets Nudge Sent only to stop nudge 1, which made
           it look like a form lead here (3 got "מתי יהיה לך נוח", 22 Oct 2026). */
        +   `{Source}!='Manual',`
        +   NOT_A_LEAD
        +   NOT_WAITLIST
        +   `IS_AFTER({Created Time},DATETIME_PARSE('${lower96}'))`
        /* A reopened Not Relevant card: counted from {Reopened At}; the webapp
           closed both nudges on it unless the new enquiry was a form's. */
        + `),IS_AFTER({Reopened At},DATETIME_PARSE('${lower96}')))`
        + `)`;
      const rows2 = await queryLeads(formula2);
      let n2ThisRun = 0;
      for (const rec of rows2) {
        const f = rec.fields || {};
        if (isEmailOnlyLead(f)) continue;              // email only (lead-channel.js)
        const english = isEnglishLead(f);
        const ageH = (nowMs - enquiryMs(f)) / 3600000;
        if (!(ageH >= 24)) continue;                     // wait the full day
        if (onOwnClock(f) ? !inLeadWindow(f.Phone) : ilNight2) { result.nudge2HeldForNight = (result.nudge2HeldForNight || 0) + 1; continue; }
        if (await hasAppointment(f.Phone, f.Expedition)) {
          await patchLead(rec.id, { 'Nudge 2 Sent': true, 'Stage': 'Call Scheduled' });
          continue;                                      // healing a stage costs nobody a message
        }
        /* Same drip as the follow-up: the Sunday release is 9-17 of these on
           top of the follow-ups, out of one WhatsApp number. */
        if (n2ThisRun >= MAX_SENDS_PER_RUN) { result.nudge2Queued = (result.nudge2Queued || 0) + 1; continue; }
        n2ThisRun++;
        const claim = await patchLead(rec.id, { 'Nudge 2 Sent': true });   // claim FIRST
        if (!claim.ok) { result.errors.push('nudge2 claim failed ' + rec.id); continue; }
        const sent = await sendWA(f.Phone, english ? msgNudge2En(f.Name, f.Expedition, f.Phone) : msgNudge2(f.Name, f.Expedition, f.Phone), { kind: 'nudge_2', leadId: rec.id });
        if (sent.ok) { result.nudge2++; continue; }
        await patchLead(rec.id, { 'Nudge 2 Sent': false });   // release — next run retries
        result.nudge2Failed++;
        result.errors.push(`nudge2 send failed ${f.Name || rec.id}: ${sent.error}`);
      }
    }
  } catch (e) { result.errors.push('nudge2: ' + e.message); }

  /* ── #3c NO-ANSWER NOTICE ── safety net for the instant trigger
     (api/notify-no-answer.js, fired by the Lead Center on a confirmed move).
     Catches instant calls that failed and manual Airtable stage edits. It no
     longer catches deferred sends, because this message has no quiet hours and
     no weekend hold any more (owner, Aug 15 2026) — it is a reply to a call the
     agent just made, so it goes out when the call happened. Bounded 48h window
     on {Stage Changed At} so the backlog can never match; the remaining guards
     (flag claim, agent lookup) live in sendNoAnswerNotice. */
  try {
    const lowerNA = new Date(nowMs - 48 * 60 * 60 * 1000).toISOString();
    const rowsNA = await queryLeads(`AND(`
      + `{Stage}='No Answer',`
      + `{No Answer Notified}!=TRUE(),`
      + NOT_EMAIL_ONLY_FORMULA                         // the German and Spanish sites get email only
      + `{Phone}!='',`
      + `{Assigned Agent}!='',`
      + `{Stage Changed At}!='',`
      + `IS_AFTER({Stage Changed At},DATETIME_PARSE('${lowerNA}')),`
      + `IS_BEFORE({Stage Changed At},DATETIME_PARSE('${settledIso}'))`
      + `)`);
    for (const rec of rowsNA) {
      const out = await sendNoAnswerNotice(rec);
      if (out.sent) { result.noAnswer++; backupSends.push(backupItem('noAnswer', rec)); }
      else if (out.error) { result.noAnswerFailed++; result.errors.push(`noAnswer ${rec.fields?.Name || rec.id}: ${out.error}`); }
    }
  } catch (e) { result.errors.push('noAnswer: ' + e.message); }

  /* ── #4 FOLLOW-UP ── 4 days after the call was marked done ────────────────── */
  try {
    // (a) stamp Call Done At the first time we see a Call Done lead (starts the timer)
    //     This runs through the weekend on purpose: it starts a clock, it does not
    //     message anyone, and skipping it would push every Friday call's follow-up
    //     two days late for good.
    //     ...and again each time a card comes BACK to Call Done after a later
    //     call (callDoneNeedsStamp): the four days run from the last call.
    //     Two queries on purpose: if the second formula were ever refused, the
    //     first stamps must still happen, or no follow-up would start at all.
    const firstTime = await queryLeads(`AND({Stage}='Call Done',{Call Done At}='')`);
    //     The restart is for the WhatsApp follow-up alone, so it leaves the
    //     email-only sites' leads out like every query that leads to a WhatsApp.
    const cameBack  = await queryLeads(`AND({Stage}='Call Done',{Call Done At}!='',{Follow-Up Sent}!=TRUE(),${NOT_EMAIL_ONLY_FORMULA}{Stage Changed At}!='',IS_BEFORE({Call Done At},{Stage Changed At}))`);
    const toStamp = [...firstTime, ...cameBack.filter(r => !firstTime.some(x => x.id === r.id))];
    for (const rec of toStamp) {
      if (!callDoneNeedsStamp(rec.fields)) continue;
      await patchLead(rec.id, { 'Call Done At': callDoneStamp(rec.fields, nowMs) });
      result.callDoneStamped++;
    }
    // (b) send the follow-up 4 days after the call. Moving the card on its own does
    // NOT cancel it (a lead in "Follow-Up Sent" still gets the automated nudge) —
    // we skip only leads where a "how are you?" would be wrong or embarrassing:
    // already closed (Deposit A Paid), lost (Not Relevant), an existing customer,
    // or already asked to pay (Awaiting Deposit A — owner's call, Jul 2026).
    // 'Cancelled' joins them (Aug 10 2026): someone who closed and then cancelled
    // is the last person who should be asked "how did the call go, still keen?".
    // A card back in a stage BEFORE a call (New Lead, No Answer, Call Scheduled)
    // waits too: see FOLLOW_UP_SKIP_STAGES above (11 Nov 2026).
    // Keep in step with FOLLOW_UP_SKIP_STAGES in the webapp's src/data/leads.js —
    // that tracker promises what this query actually sends.
    /* The weekend hold (owner, Aug 14 2026: "זה סופש ואנחנו לא עובדים").
       This is the message he named, and the safest one to hold: the query has NO
       upper bound on age, so a follow-up that falls due on Friday evening simply
       goes out at 09:00 on Sunday. Nothing is skipped, only delayed.
       It sits AFTER the Call Done At stamping above on purpose — that starts a
       clock rather than messaging anyone, and pausing it would push every Friday
       call's follow-up two days late permanently. */
    const weekend = israelClosedHold();   // Shabbat and festivals
    if (weekend) result.followUpHeldForWeekend = true;
    /* And the night (owner, 16 Nov 2026): from 20:00 it waits for 09:00, like the weekend,
       on the same no-upper-bound query, so nothing is skipped. An English lead's night is
       its own (owner, 17 Nov 2026, by the phone's country code), and so is that of a number of
       the USA or Canada (30 Dec 2026): while Israel sleeps only those are read, and each one
       goes only inside its own 09:00-20:00. */
    const night = !weekend && !inSendWindow();
    if (night) result.followUpHeldForNight = true;
    const dueBy = new Date(nowMs - 4 * 86400000).toISOString();
    const due = weekend ? [] : await queryLeads(`AND({Call Done At}!='',IS_BEFORE({Call Done At},DATETIME_PARSE('${dueBy}')),{Follow-Up Sent}!=TRUE(),${FOLLOW_UP_SKIP_STAGES.map(st => `{Stage}!='${st}'`).join(',')},${NOT_EMAIL_ONLY_FORMULA.slice(0, -1)}${night ? `,${OWN_CLOCK_FORMULA}` : ''})`);
    /* A failed send used to count against the cap of three, and the query came
       back in the same order every tick, so three leads whose sends always fail
       (a number not on WhatsApp) would hold every other follow-up back for good.
       Now only a real send counts, the tries per run are bounded, and the least
       recently touched card goes first: the release after a failure touches the
       card, which moves it to the back of the line. */
    due.sort((a, b) => String(a.fields?.['Last Modified'] || '').localeCompare(String(b.fields?.['Last Modified'] || '')));
    /* "The groups are filling and the departure is guaranteed" only where there
       IS a departure ahead (owner, 15 Nov 2026): a lead whose trip has no future,
       public Groups row is not sent it, and when Groups cannot be read nothing is
       sent this run. Nothing is written for a skipped lead: it is simply not sent. */
    let futureEvents, groupsRead = false;   // read once, and only when a follow-up is actually due
    const departuresAhead = async () => {
      if (groupsRead) return futureEvents;
      groupsRead = true;
      try { futureEvents = futureDepartureEvents(await fetchAllPages(BASE, TOKEN, 'Groups', ['Event', 'Departure', 'Hidden']), israelNow().ymd); }
      catch (e) { futureEvents = null; result.errors.push('followUp groups: ' + e.message); }
      return futureEvents;
    };
    /* What the message says is held against the real departures and their seats (followUpPlan, 28 Dec 2026):
       the counts of the trip pages, read once a run and only when a follow-up is due. Unread, nothing goes. */
    let seatRows, seatsRead = false;
    const seatsNow = async () => {
      if (!seatsRead) { seatsRead = true; seatRows = await readSeats(BASE, TOKEN); }
      return seatRows;
    };
    let fuNoDeparture = 0, fuNoGroups = 0;
    let fuThisRun = 0, fuTried = 0;
    for (const rec of due) {
      const f = rec.fields || {};
      if (isEmailOnlyLead(f)) continue;                // email only (lead-channel.js)
      const english = isEnglishLead(f);
      if (onOwnClock(f) ? !inLeadWindow(f.Phone) : night) continue;   // its own night, or Israel's
      if (!followUpDue(f, nowMs)) continue;            // four days after the LAST call, and not while a call is ahead
      if (!f.Phone) { result.followUpNoPhone++; continue; }   // nothing to send to — never tick "Sent"
      const ahead = await departuresAhead();
      if (!ahead) { fuNoGroups++; continue; }         // Groups unread: no follow-up this run
      if (!tripHasDeparture(f.Expedition, ahead)) { fuNoDeparture++; continue; }
      /* Drip, do not dump. The flag is unclaimed, so whoever is left here is
         simply first in line on the next tick five minutes from now. */
      if (fuThisRun >= MAX_SENDS_PER_RUN || fuTried >= MAX_SENDS_PER_RUN * 3) { result.followUpQueued = (result.followUpQueued || 0) + 1; continue; }
      const seats = await seatsNow();
      if (!seats) { fuNoGroups++; continue; }
      const text = (english ? followUpTextEn : followUpText)(f, israelNow().ymd, seats);
      if (!text) { fuNoDeparture++; continue; }       // no open departure to talk about
      fuTried++;
      // Claim FIRST so two overlapping cron runs can't double-send, then UNDO the
      // claim if the send didn't actually happen. Ticking "Sent" up front and
      // never checking the result is what marked leads as messaged when Green had
      // silently refused — the customer heard nothing and we thought we'd written.
      const claim = await patchLead(rec.id, { 'Follow-Up Sent': true });
      if (!claim.ok) { result.errors.push('followUp claim failed ' + rec.id); continue; }
      const sent = await sendWA(f.Phone, text, { kind: 'follow_up', leadId: rec.id });
      if (sent.ok) {
        // The message went out → the card belongs in "Follow-Up Sent".
        if (f.Stage !== 'Follow-Up Sent') await patchLead(rec.id, { 'Stage': 'Follow-Up Sent' });
        fuThisRun++;
        result.followUp++;
        continue;
      }
      await patchLead(rec.id, { 'Follow-Up Sent': false });   // release it — next run retries
      result.followUpFailed++;
      result.errors.push(`followUp send failed ${f.Name || rec.id}: ${sent.error}`);
    }
    if (fuNoDeparture || fuNoGroups) {
      result.followUpNoDeparture = fuNoDeparture;
      if (fuNoGroups) result.followUpNoGroups = fuNoGroups;
      console.log(`[lead-messaging] follow-up not sent: ${fuNoDeparture} with no future departure${fuNoGroups ? `, ${fuNoGroups} because Groups could not be read` : ''}`);
    }
  } catch (e) { result.errors.push('followUp: ' + e.message); }

  /* #4b COMMUNITY INVITE (10 days) and #4c SOFT CLOSE (21 days) were removed on
     8 Aug 2026 at the owner's instruction. The nurture now ends at #4, the
     4-day follow-up. Their Airtable flags — Follow-Up 2 Sent / Follow-Up 3
     Sent — and msgCommunity / msgSoftClose are gone with them; if either touch
     ever comes back it should be rebuilt against the stage model of that day,
     not resurrected from here. */

  /* ── #5 DEPOSIT A ── moved to "Deposit A Paid" (closing) ─────────────────── */
  try {
    // Safety-net for any closing the instant admin trigger (api/notify-deposit.js)
    // missed. sendDepositWelcome claims {Deposit A Notified} first, so this can
    // never double-send what the instant call already handled.
    const rows = await queryLeads(`AND({Stage}='Deposit A Paid',{Deposit A Notified}!=TRUE(),OR({Stage Changed At}='',IS_BEFORE({Stage Changed At},DATETIME_PARSE('${settledIso}'))))`);
    for (const rec of rows) {
      const out = await sendDepositWelcome(rec);
      if (out.fbFired) result.fbPurchase++;
      result.depositA++;
      if (out.waSent) backupSends.push(backupItem('deposit', rec));
    }
  } catch (e) { result.errors.push('depositA: ' + e.message); }

  /* ── #6 REGISTRATION REMINDER ── paid a day ago, no registration in the app ── */
  try {
    const reg = await runRegisterReminder({ queryLeads, patchLead, base: BASE, token: TOKEN, nowMs, max: MAX_SENDS_PER_RUN });
    const { errors, ...counts } = reg;
    if (Object.values(counts).some(Boolean)) result.registerReminder = counts;
    result.errors.push(...errors.map(e => 'registerReminder: ' + e));
  } catch (e) { result.errors.push('registerReminder: ' + e.message); }

  /* Every message above that only the safety net sent: the instant path failed. */
  if (backupSends.length) result.backupAlert = (await sendBackupAlert(backupSends)) ? backupSends.length : 'not sent';

  console.log('[lead-messaging]', JSON.stringify(result));
  return res.json({ ok: true, ...result });
}
