/* The waitlist: who is told, and what they read, when dates open.
 *
 * Owner, 15 Dec 2026: "יעדים שאין להם כרגע תאריך ומגישים בהם ליד/טופס צריך לא לתת להם לקבוע
 * פגישה אלא רק להיכנס לרשימת המתנה והם יקבלו מייל ברגע שייפתחו תאריכים". A waitlist lead is a
 * Website Leads row whose Source is "Waitlist - <the trip's Hebrew name>" (the trip page and the
 * waitlist dialog both write it). The day a new group of that trip shows on the site, the lead
 * gets one email, once (api/waitlist-notify.js). Pure functions, tested in tests/waitlist-notify.test.js.
 */
import { EXPS } from '../../src/data/mockData.js';
import { destKey } from './dest.js';
import { dmy } from './iltime.js';
import { withFlag } from './dest-flag.js';
import { emailShell, p, details, button, signoff, greeting, HELP, SITE, strong, link, WA_URL } from './email-shell.js';

/* A card that is a customer, cancelled or judged not relevant is not written to: the same stages
   the follow-up skips (webapp src/data/leads.js FOLLOW_UP_SKIP_STAGES). */
export const WAITLIST_SKIP_STAGES = new Set(['Deposit A Paid', 'Cancelled', 'Not Relevant', 'לקוח קיים', 'לקוח רשום', 'Awaiting Deposit A']);

/* At most this many dates in the email; the trip page has the rest. */
export const MAX_DATES = 6;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** The trip a waitlist Source names: "Waitlist - טיפוס למנסלו · ..." -> "טיפוס למנסלו". */
export function waitlistTrip(source) {
  const m = /^Waitlist - (.+)$/.exec(String(source || '').trim());
  return m ? m[1].split(' · ')[0].trim() : '';
}

/** The trip page of a waitlist lead: by the Hebrew name in its Source, else by the destination key
    (an older name of the same trip, or the canonical {Expedition}). A page that is hidden or only a
    teaser has no dates to show, so it is no match. */
export function tripOfLead(fields = {}, exps = EXPS) {
  const pages = exps.filter(e => e.live !== false && !e.teaser);
  const he = waitlistTrip(fields.Source);
  const exact = he && pages.find(e => e.nameHe === he);
  if (exact) return exact;
  const key = destKey(he) || destKey(fields.Expedition);
  return (key && pages.find(e => destKey(e.nameHe) === key)) || null;
}

const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The groups of the lead's trip that opened after the lead joined and that the trip page shows:
    not hidden, leaving at least 14 days ahead (Sinai: from today), as ExpeditionDetail.jsx counts
    them. A new group is one created after the lead: a lead from a full trip waits for the next one,
    a lead from a trip with no dates for the first one. One row per departure day (Kilimanjaro's
    climb and climb-and-safari leave together). */
export function openedGroups(exp, groupRows, since, todayYMD) {
  const events = new Set((exp?.airtableEvents || []).map(e => String(e).toLowerCase()));
  if (!events.size) return [];
  const cutoff = exp.slug === 'sinai' ? todayYMD : addDays(todayYMD, 14);
  const byDay = new Map();
  for (const r of groupRows || []) {
    const f = r?.fields || {};
    const day = String(f.Departure || '').slice(0, 10);
    if (!events.has(String(f.Event || '').toLowerCase()) || f.Hidden || !day || day < cutoff) continue;
    if (!(String(r.createdTime || '') > String(since || ''))) continue;
    if (!byDay.has(day)) byDay.set(day, { departure: day, returnDate: String(f.Return || '').slice(0, 10) });
  }
  return [...byDay.values()].sort((a, b) => a.departure.localeCompare(b.departure));
}

const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (ymd, names) => `${names[Number(ymd.slice(5, 7)) - 1]} ${ymd.slice(0, 4)}`;

/* The site the lead came from: the English, German and Spanish sites carry the same trip pages. */
const SITE_OF = { English: 'https://en.highair-expeditions.com', German: 'https://de.highair-expeditions.com', Spanish: 'https://es.highair-expeditions.com' };
export const isHebrewLead = fields => !fields?.Language || fields.Language === 'Hebrew';

/** The trip page, marked so the visit and a new form are counted as the waitlist's. */
export function tripUrl(exp, fields = {}) {
  const base = isHebrewLead(fields) ? SITE : (SITE_OF[fields.Language] || SITE_OF.English);
  return `${base}/expedition/${exp.slug}?utm_source=waitlist&utm_medium=email&utm_campaign=dates_opened`;
}

/** The one email: { subject, html }. Hebrew for a lead of the Hebrew site, English for the others. */
export function waitlistEmail({ fields = {}, exp, groups }) {
  const shown = groups.slice(0, MAX_DATES);
  const more = groups.length - shown.length;
  const url = tripUrl(exp, fields);
  if (isHebrewLead(fields)) {
    const trip = exp.nameHe;
    return {
      subject: `נפתחו תאריכים ל${trip} 🗓️`,
      html: emailShell({
        title: 'נפתחו תאריכים חדשים',
        subtitle: withFlag(esc(trip), trip),
        preheader: groups.length === 1 ? `תאריך חדש ל${trip}` : `${groups.length} תאריכים חדשים ל${trip}`,
        body: [
          p(greeting(esc(fields.Name)), 4),
          p(`ביקשת שנעדכן אותך ברגע שייפתחו תאריכים ל${strong(esc(trip))}. התאריכים נפתחו:`),
          details(shown.map(g => [monthOf(g.departure, HE_MONTHS), `יציאה ב-${dmy(g.departure)}`])),
          more > 0 ? p(`ועוד ${more === 1 ? 'תאריך אחד' : `${more} תאריכים`} בעמוד המסע.`) : '',
          p('בעמוד המסע יש את כל הפרטים: המסלול, מה כלול והמחיר. משם אפשר להשאיר פרטים ולקבוע שיחה עם הצוות שלנו.'),
          button(url, 'לתאריכים ולפרטים'),
          signoff('נשמח לראות אותך איתנו,', HELP),
        ].join(''),
        footer: `קיבלת את המייל כי נרשמת באתר לרשימת ההמתנה ל${esc(trip)}. זה המייל היחיד שיישלח על כך.`,
      }),
    };
  }
  const trip = exp.nameEn || exp.name || exp.nameHe;
  const first = String(fields.Name || '').trim().split(/\s+/)[0];
  return {
    subject: `Dates Are Open for ${trip} 🗓️`,
    html: emailShell({
      lang: 'en',
      title: 'New dates are open',
      subtitle: withFlag(esc(trip), exp.nameHe),
      preheader: groups.length === 1 ? `A new date for ${trip}` : `${groups.length} new dates for ${trip}`,
      body: [
        p(first && !/[֐-׿]/.test(first) ? `Hi ${esc(first)},` : 'Hi,', 4),
        p(`You asked us to let you know the moment dates open for ${strong(esc(trip))}. They are open:`),
        details(shown.map(g => [monthOf(g.departure, EN_MONTHS), `Departs ${dmy(g.departure)}`])),
        more > 0 ? p(`And ${more === 1 ? 'one more date' : `${more} more dates`} on the trip page.`) : '',
        p('The trip page has everything: the route, what is included and the price. You can leave your details there and book a call with our team.'),
        button(url, 'See the dates'),
        p(`Any questions? Write to us on ${link(WA_URL, 'WhatsApp')}.`, 0),
        p(`<br>${strong('The HighAir Expeditions team')}`, 0),
      ].join(''),
      footer: `You are getting this email because you joined the waitlist for ${esc(trip)} on our website. It is the only email we send about it.`,
    }),
  };
}

/** The line on the lead's card, newest first like the rest of its Activity Log. */
export function waitlistLogLine(groups, when = new Date()) {
  const stamp = when.toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  return `[${stamp}] Waitlist email sent: dates opened (${groups.map(g => dmy(g.departure)).join(', ')})`;
}
