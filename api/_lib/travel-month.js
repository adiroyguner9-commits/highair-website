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
 * without one, the month the customer chose in the form.
 */
export const FAR_MONTHS = 4;

const HE = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 'YYYY-MM' in order, each once. [] when nobody knows. */
export function travelMonths(f) {
  const line = String(f?.['Activity Log'] || '').split('\n').find(l => /Programme sent\b.*\bdepartures \(/.test(l));   // the newest line is first
  const list = /departures \(([^)]*)\)/.exec(line || '')?.[1] || '';
  const found = [
    ...[...list.matchAll(/(\d{4})-(\d{2})/g)].map(m => `${m[1]}-${m[2]}`),
    ...[...list.matchAll(/\b(\d{2})\/(\d{4})/g)].map(m => `${m[2]}-${m[1]}`),
  ];
  if (!found.length) {
    const m = /^\s*(\S+)\s+(20\d{2})\b/.exec(String(f?.['Preferred Month'] || ''));
    const i = m ? Math.max(HE.indexOf(m[1]), EN.findIndex(e => e.toLowerCase() === m[1].toLowerCase())) : -1;
    if (i >= 0) found.push(`${m[2]}-${String(i + 1).padStart(2, '0')}`);
  }
  return [...new Set(found)].sort();
}

const n = ym => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7));
/** The months still ahead when ALL of them are four months ahead or more, else []. A lead who was also given
    a near date is a near lead. */
export function farMonths(f, todayYMD) {
  const ahead = travelMonths(f).filter(m => m >= todayYMD.slice(0, 7));
  return ahead.length && ahead.every(m => n(m) - n(todayYMD) >= FAR_MONTHS) ? ahead : [];
}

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
