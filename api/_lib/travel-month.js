/**
 * When does this lead want to travel? (owner, 28 Dec 2026, the sales plan)
 *
 * The four-day message said "the groups are filling fast, the departure is guaranteed, we start ticketing in
 * the coming days" to everyone. A customer who wants January 2028 answered "להזכירכם, היעד שלי הוא ינואר
 * 2028", another "עוד מוקדם לי מאוד להחליט", and nobody was registered yet for 2 and 20 June. So a trip four
 * months ahead and more has a message of its own (./followup.js).
 *
 * The months come from what was really discussed: the last programme the agent sent, as the card's Activity
 * Log has it ("Programme sent · … · 3 departures (06/2027, 07/2027)", or 2027-06 on the older lines), and
 * without one, the month the customer chose in the form. Which departures are really open in them is decided
 * in ./followup.js.
 */
import { destKey } from './dest.js';

export const FAR_MONTHS = 4;

const HE = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* The last programme that was sent about THIS trip: its months, and the very dates that stood in its text
   ("13-22/07/27: …", "25/06-06/07/27: …"). A card that moved to another mountain still carries the old
   programme, and its months are not this trip's. The newest line is first. */
function programmeOf(f) {
  const lines = String(f?.['Activity Log'] || '').split('\n');
  const trip = destKey(f?.Expedition || '');
  for (let i = 0; i < lines.length; i++) {
    const list = /Programme sent\b.*\bdepartures \(([^)]*)\)/.exec(lines[i])?.[1];
    if (!list) continue;
    const text = /^Sent text:/.test(lines[i + 1] || '') ? lines[i + 1] : '';
    const about = destKey(/תכנית מפורטת ל([^|]*)/.exec(text)?.[1] || '');
    if (trip && about && !sameTrip(about, trip)) continue;
    const dates = [...text.matchAll(/(?:^|[|\s])(\d{2})(?:\/(\d{2}))?(?:\/(\d{2}))?-\d{2}\/(\d{2})\/(\d{2})(?=:)/g)]
      .map(m => `20${m[3] || (m[2] && m[2] > m[4] ? String(Number(m[5]) - 1).padStart(2, '0') : m[5])}-${m[2] || m[4]}-${m[1]}`);
    const months = [
      ...[...list.matchAll(/(\d{4})-(\d{2})/g)].map(m => `${m[1]}-${m[2]}`),
      ...[...list.matchAll(/\b(\d{2})\/(\d{4})/g)].map(m => `${m[2]}-${m[1]}`),
    ];
    return { dates: [...new Set(dates)].sort(), months, noDates: !!text && !dates.length };
  }
  return { dates: [], months: [], noDates: false };
}
/* The programme of the Manaslu climb and of the circuit both say "מנסלו": not told apart, so not refused. */
const sameTrip = (a, b) => a === b || (/^Manaslu/.test(a) && /^Manaslu/.test(b));

/** The first day of every departure in the last programme, 'YYYY-MM-DD'. [] when the log has none. */
export const programmeDates = f => programmeOf(f).dates;

/** 'YYYY-MM' in order, each once. [] when nobody knows. */
export function travelMonths(f) {
  const sent = programmeOf(f);
  const found = sent.noDates ? [] : [...sent.months];   // the agent took the dates out of the text by hand: the month the customer asked for comes first
  if (!found.length) {
    const m = /^\s*(\S+)\s+(20\d{2})\b/.exec(String(f?.['Preferred Month'] || ''));
    const i = m ? Math.max(HE.indexOf(m[1]), EN.findIndex(e => e.toLowerCase() === m[1].toLowerCase())) : -1;
    if (i >= 0) found.push(`${m[2]}-${String(i + 1).padStart(2, '0')}`);
  }
  return [...new Set(found.length ? found : sent.months)].sort();
}

/** Months between two days or months, by the calendar. */
export const monthsApart = (from, to) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));

const join = (a, and) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}${and}${a[a.length - 1]}`);
/** "ביוני, ביולי ובאוגוסט 2027"; over two years, each with its own. */
export function monthsHe(months) {
  const years = [...new Set(months.map(m => m.slice(0, 4)))], he = m => `ב${HE[Number(m.slice(5, 7)) - 1]}`;
  return years.length === 1 ? `${join(months.map(he), ' ו')} ${years[0]}` : join(months.map(m => `${he(m)} ${m.slice(0, 4)}`), ' ו');
}
export function monthsEn(months) {
  const years = [...new Set(months.map(m => m.slice(0, 4)))], en = m => EN[Number(m.slice(5, 7)) - 1];
  return years.length === 1 ? `${join(months.map(en), ' and ')} ${years[0]}` : join(months.map(m => `${en(m)} ${m.slice(0, 4)}`), ' and ');
}
