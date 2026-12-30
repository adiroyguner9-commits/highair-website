/**
 * The registration reminder: paid Deposit A, and a day later still not registered
 * in the app (owner, 20 Dec 2026: "איך אפשר לעקוב אחרי זה ולשלוח לו אחרי יום תזכורת
 * להשלמת ההרשמה בלינק ... כמו שעשיתי ידנית היום"). The wording is the one he sent by
 * hand that day, with the link itself under it.
 *
 * The welcome (./deposit-welcome.js) carries the link the minute the deal closes.
 * Of 67 closings in 45 days, 21 took more than a day to register and 2 never did.
 *
 * A place held for 500 shekels is the same thing one stage earlier (owner, 29 Dec 2026: "שזה יתנהג בדיוק כמו שזה היה
 * עד היום במקדמה שלב א׳"): the day counts from the message with the link ({Hold}.told, the app's api/_lib/holds.js).
 *
 * Called by api/lead-messaging.js every 5 minutes. One reminder per person, ever:
 * {Register Reminder} on the lead is claimed BEFORE the send and released only when
 * Green did not take it. Anyone found registered is stamped "Registered", which is
 * also what keeps the Customers table from being read on every tick.
 */
import { isEmailOnlyLead, isEnglishLead } from './lead-channel.js';
import { mayWriteNow, msgRegisterReminderEn, minutesIn, clockOfLead } from './lead-en.js';
import { theirZone } from './us-clock.js';
import { hiHe } from './name.js';
import { tripKey } from './active-lead.js';
import { sendWhatsAppVerified } from './followup.js';
import { fetchAllPages } from '../departures.js';
import { israelClosedHold, israelNow, inSendWindow } from './iltime.js';

const REGISTER_URL = 'https://app.highair-expeditions.com/register';
const HOUR = 3_600_000;

/* Only deals closed from the day this was built. Everyone before it was checked by
   hand on 20 Dec 2026: two had not registered, and the owner wrote to both himself. */
export const SINCE = Date.parse('2026-12-20T16:00:00Z');
export const WAIT_MS = 24 * HOUR;
/* After a week it is a phone call, not a reminder. Long enough for a weekend and a
   festival in a row to pass inside it. */
export const GIVE_UP_MS = 7 * 24 * HOUR;

export function msgRegisterReminder(name, minutes = israelNow().minutes, url = REGISTER_URL) {
  const h = minutes / 60;
  const greet = h < 12 ? 'בוקר טוב' : h < 16 ? 'צהריים טובים' : h < 18 ? 'אחה״צ טובים' : 'ערב טוב';
  return `${hiHe(name)}, ${greet} 🙂\n\nתזכורת להשלמת ההרשמה בלינק כדי שנוכל להתקדם בתהליך 👇🏼\n${url}`;
}

const holdOf  = f => { if (f?.Stage !== 'Awaiting Deposit A') return null; try { return JSON.parse(f.Hold || 'null'); } catch { return null; } };
/* When the link was sent: the closing, or the message of a held place. */
const askedAt = f => { const h = holdOf(f); return Date.parse((h ? h.told : f['Stage Changed At']) || '') || 0; };
const last9   = v => { const d = String(v || '').replace(/\D/g, '').slice(-9); return d.length === 9 ? d : ''; };
const mail    = v => String(v || '').trim().toLowerCase();
const nameKey = v => String(v || '').replace(/[^\u05D0-\u05EAa-zA-Z]/g, '').toLowerCase();

/* The trip of a lead ("Kilimanjaro Kosher", "Safari") and of a customer's Event
   ("Kilimanjaro_Kosher_with_Safari", "Safari 7 Days", "EBC + Gokyo") in one word. */
export function tripOf(value) {
  const raw = String(value || '').replace(/_with_.*$/i, '').replace(/_/g, ' ').replace(/\bEBC\b/i, 'Everest Base Camp');
  const key = tripKey(raw).replace(/(religious|kosher)$/, '');
  return key.startsWith('safari') ? 'safari' : key;
}

/* Has this person registered? Asked so that a doubt means "yes": a reminder to someone
   who already registered is the mistake to avoid, and a missed one still shows on the
   Lead Center card ("טרם נרשם").
   A file counts when it was opened since the deal closed, whatever trip it names, or
   when it is for the same trip and has not left yet. An old file of a returning
   customer is neither.
   - the same Hebrew name, on any phone: registered (a spouse's phone or email was used)
   - the same phone or email: registered, unless more people on that phone paid than
     have files (a parent who closed for two and registered one) */
export function isRegistered(lead, customers, paidOnPhone = 1, today = israelNow().ymd) {
  const f = lead.fields || {};
  if (holdOf(f)?.files?.length) return true;
  const trip = tripOf(f.Expedition);
  const closed = askedAt(f);
  const counts = c => {
    if ((Date.parse(c.createdTime) || 0) >= closed - 24 * HOUR) return true;
    if (String(c.fields?.Departure || '').slice(0, 10) < today) return false;
    const t = tripOf(c.fields?.Event);
    return !trip || !t || t === trip;
  };
  const files = customers.filter(counts);
  const name = nameKey(f.Name);
  if (name && files.some(c => nameKey(c.fields?.['Full Name Hebrew']) === name || nameKey(c.fields?.['Full Name']) === name)) return true;
  const phone = last9(f.Phone), email = mail(f.Email);
  const mine = files.filter(c => (phone && last9(c.fields?.Phone) === phone) || (email && mail(c.fields?.Email) === email));
  return mine.length >= Math.max(1, paidOnPhone);
}

const stampNow = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());

/* → { sent, registered, failed, queued, held, errors } */
export async function runRegisterReminder({ queryLeads, patchLead, base, token, nowMs = Date.now(), max = 3 }) {
  const out = { sent: 0, registered: 0, failed: 0, queued: 0, errors: [] };
  if (israelClosedHold()) return { ...out, held: 'weekend' };
  const israelDay = inSendWindow();

  const from = new Date(Math.max(SINCE, nowMs - GIVE_UP_MS)).toISOString();
  const rows = await queryLeads(`OR(AND({Stage}='Deposit A Paid',IS_AFTER({Stage Changed At},DATETIME_PARSE('${from}'))),AND({Stage}='Awaiting Deposit A',{Hold}!=''))`);
  const due = rows.filter(r => {
    const f = r.fields || {};
    if (f['Register Reminder'] || !last9(f.Phone)) return false;
    const closed = askedAt(f);
    if (!closed || closed < SINCE || nowMs - closed < WAIT_MS || nowMs - closed > GIVE_UP_MS) return false;
    /* The same people the welcome skips: Israel and Sinai are the owner's own, and
       the German and Spanish sites are email only. */
    if (/sinai|israel|סיני|ישראל/i.test(String(f.Expedition || '')) || isEmailOnlyLead(f)) return false;
    /* A card touched in the last hour waits: someone is working on it, or a send has
       just failed and is not retried every five minutes. */
    if (nowMs - (Date.parse(f['Last Modified']) || 0) < HOUR) return false;
    return mayWriteNow(f, israelDay);
  });
  if (!due.length) return out;

  const read = async (path) => {
    const r = await fetch(`https://api.airtable.com/v0/${base}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`${path.split('?')[0]} ${r.status}`);
    return (await r.json()).records || [];
  };
  /* Its own switch, AppContent "register_reminder_paused" = 1, besides the one that
     stops every lead message. */
  const sw = await read(`AppContent?filterByFormula=${encodeURIComponent('{Key}="register_reminder_paused"')}&fields[]=Value&maxRecords=1`);
  if (/^(1|true|yes|on)$/i.test(String(sw[0]?.fields?.Value || '').trim())) return { ...out, held: 'paused' };

  /* It reminds of a message that was really sent: a deal added by hand with "send the
     welcome" unticked has none, and stays silent here too. */
  const welcomed = [];
  for (const rec of due) {
    const w = await read(`Outbox?filterByFormula=${encodeURIComponent(`AND(OR({Kind}='deposit_welcome',{Kind}='hold_paid'),{Record}='${rec.id}',{Status}!='Failed')`)}&fields[]=Kind&maxRecords=1`);
    if (w.length) welcomed.push(rec);
  }
  if (!welcomed.length) return out;

  /* A table that cannot be read in full throws, and nobody is written to this run. */
  const customers = await fetchAllPages(base, token, 'Customers', ['Phone', 'Email', 'Full Name', 'Full Name Hebrew', 'Event', 'Departure']);
  const today = israelNow().ymd;
  const onPhone = p => rows.filter(r => last9(r.fields?.Phone) === p);
  const told = new Set(rows.filter(r => r.fields?.['Register Reminder'] === 'Sent').map(r => last9(r.fields.Phone)));
  const mark = (rec, fields) => patchLead(rec.id, fields);

  for (const rec of welcomed) {
    const f = rec.fields;
    const phone = last9(f.Phone);
    if (isRegistered(rec, customers, onPhone(phone).length, today)) {
      const p = await mark(rec, { 'Register Reminder': 'Registered' });
      if (p.ok) out.registered++; else out.errors.push('stamp failed ' + rec.id);
      continue;
    }
    /* A family closed on one phone gets one message, not one per card. */
    if (told.has(phone)) { await mark(rec, { 'Register Reminder': 'Sent' }); continue; }
    if (out.sent + out.failed >= max) { out.queued++; continue; }

    const log = f['Activity Log'] || '';
    const line = `[${stampNow()}] Registration reminder WhatsApp sent (auto)`;
    const claim = await mark(rec, { 'Register Reminder': 'Sent' });
    if (!claim.ok) { out.errors.push('claim failed ' + rec.id); continue; }
    const url = holdOf(f) ? `${REGISTER_URL}?hold=${rec.id}` : REGISTER_URL;
    const text = isEnglishLead(f) ? msgRegisterReminderEn(f.Name, url) : msgRegisterReminder(f.Name, minutesIn(theirZone(clockOfLead(f)) || 'Asia/Jerusalem'), url);   // good morning by their day
    const sent = await sendWhatsAppVerified(f.Phone, text, { kind: 'register_reminder', leadId: rec.id });
    if (sent.ok) {
      out.sent++;
      told.add(phone);
      await mark(rec, { 'Activity Log': log ? `${line}\n${log}` : line });
      continue;
    }
    await mark(rec, { 'Register Reminder': null });   // released: tried again an hour from now
    out.failed++;
    out.errors.push(`send failed ${f.Name || rec.id}: ${sent.error}`);
  }
  return out;
}
