/**
 * GET /api/slots?date=YYYY-MM-DD[&expedition=...]
 * POST /api/slots { date, expedition, lead, phone }
 * Returns available call slots for a given date.
 *
 * A customer whose lead already has an agent sees only THAT agent's free times
 * (owner, 22 Sep 2026; see bookingAgent in ./_lib/active-lead.js). The widget
 * says who is booking in a POST body, so a phone number never sits in a URL or
 * a request log. The GET form stays for an old tab and keeps the rule below.
 *
 * A slot is closed only when every agent who covers `expedition` is already on
 * a call then, so two customers can hold the same time for two destinations
 * that belong to two different people (owner, Aug 20 2026). Without an
 * expedition the old rule applies: any booking closes the slot for everyone.
 *
 * A lead abroad (by the device; with none, a number of the USA or Canada, or the one behind the link) is offered the hours of ours that are
 * a decent hour of their own day, and the answer says what each one is on their clock (./_lib/us-clock.js; owner,
 * 30 Dec 2026): { slots, clock: { he, en }, theirs: { '16:00': { date, time } } }. `slots` stay Israel's.
 *
 * Availability (open days, hours, slot length, lead time, blackout dates) is
 * read from the Airtable AppContent `booking_availability` key — admin-editable
 * in the webapp Settings → Booking. Falls back to the historical hardcoded
 * defaults (Sun–Thu 09:00–18:00 | Fri 09:00–13:00 | Sat closed | 30-min slots)
 * so behaviour is unchanged until an admin edits the config.
 */

import { checkRateLimit, setSecurityHeaders } from './_security.js';
import { israelNow, isYomTov, halfDayName, HALF_DAY_END } from './_lib/iltime.js';
import { fetchCallAgents, busyByTime, someoneFreeAt, agentKey, callsOverlap } from './_lib/callAgents.js';
import { bookingAgent, leadOnLink } from './_lib/active-lead.js';
import { theirZone, clockOf, deviceZone, clockName, goodHours, toTheirs } from './_lib/us-clock.js';
import { siteLanguageOf, ENGLISH_LEAD_AGENT } from './_lib/lead-channel.js';

const DEFAULT_AVAILABILITY = {
  days:     [0, 1, 2, 3, 4, 5], // Sun–Fri open, Sat closed
  start:    '09:00',
  end:      '18:00',
  friEnd:   '13:00',            // Friday closes earlier
  slotMin:  30,
  leadMin:  120,                // same-day: must book at least this many minutes ahead (2 hours)
  blackout: [],                 // fully-closed YYYY-MM-DD dates
};

function hhmmToMin(s, fallback) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
  if (!m) return fallback;
  return Number(m[1]) * 60 + Number(m[2]);
}

/* True when the hours in hand are the built-in defaults: the settings row is
   missing, or it could not be read just now. */
export const isDefaultAvailability = a => a === DEFAULT_AVAILABILITY;

/** The day's grid: every time it offers, before lead time and before anyone's
 *  calls are taken off. [] on a closed day. One generator for the list a
 *  customer sees (below) and the check at the moment of booking (book-slot). */
export function dayGrid(avail, date) {
  const dow = new Date(`${date}T00:00:00`).getDay(); // 0=Sun … 6=Sat
  if (!avail.days.includes(dow) || avail.blackout.includes(date) || isYomTov(date)) return [];
  const startMin = hhmmToMin(avail.start, 540);
  /* Erev Rosh Hashana and erev Yom Kippur close at 14:00 like a Friday — never
     LATER than the day would have closed anyway, so this can only shorten.
     Mirrored in the webapp's computeAvailableSlots. */
  const endMin   = Math.min(
    (dow === 5) ? hhmmToMin(avail.friEnd, 780) : hhmmToMin(avail.end, 1080),
    halfDayName(date) ? hhmmToMin(HALF_DAY_END, 840) : Infinity,
  );
  const step = Number(avail.slotMin) > 0 ? Number(avail.slotMin) : 30;
  const out = [];
  for (let m = startMin; m < endMin; m += step) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return out;
}

export async function loadAvailability(TOKEN, BASE) {
  try {
    const formula = encodeURIComponent(`{Key}="booking_availability"`);
    const r = await fetch(
      `https://api.airtable.com/v0/${BASE}/AppContent?filterByFormula=${formula}&fields[]=Value`,
      { headers: { Authorization: `Bearer ${TOKEN}` } }
    );
    if (!r.ok) return DEFAULT_AVAILABILITY;
    const d = await r.json();
    const raw = d.records?.[0]?.fields?.Value;
    if (!raw) return DEFAULT_AVAILABILITY;
    const cfg = JSON.parse(raw);
    return {
      ...DEFAULT_AVAILABILITY, ...cfg,
      days:     Array.isArray(cfg.days)     ? cfg.days.map(Number) : DEFAULT_AVAILABILITY.days,
      blackout: Array.isArray(cfg.blackout) ? cfg.blackout         : [],
    };
  } catch {
    return DEFAULT_AVAILABILITY;
  }
}

/** The answer for this customer. `who`: their number, or the place their device is in (clockOf). */
export function forTheirDay(who, date, slots) {
  const zone = theirZone(who);
  if (!zone) return { slots };
  const good = goodHours(zone, date, slots), same = t => { const x = toTheirs(zone, date, t); return x.date === date && x.time === t; };
  if (good.length && good.every(same)) return { slots };   // on that day their hour is ours
  return { slots: good, clock: Object.fromEntries(['he', 'en', 'de', 'es'].map(l => [l, clockName(zone, l)])), theirs: Object.fromEntries(good.map(t => [t, toTheirs(zone, date, t)])) };
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const q = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  if (!checkRateLimit(req, 'default')) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  /* ?month=YYYY-MM → the dates in that month on which we are shut, so the
     calendar can grey them out instead of letting someone pick a day and
     discover it is empty (owner, 10 Sep 2026: "שהחג יופיע מאופרר ולא לחיץ, גם
     ביום שישי ושבת"). Answered from the same three rules the per-date branch
     below uses, rather than a second copy in the widget: the closed weekdays
     from the admin's own config, the admin's manual blackout list, and the
     festivals. Change the open days in Settings and the customer's calendar
     follows on its own. */
  const month = String(q.month || '').trim();
  if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({ error: 'Invalid month. Use YYYY-MM' });
    }
    const TOKEN_M = process.env.AIRTABLE_TOKEN;
    const BASE_M  = process.env.AIRTABLE_BASE;
    if (!TOKEN_M || !BASE_M) return res.status(500).json({ error: 'Server config error' });
    const avail = await loadAvailability(TOKEN_M, BASE_M);
    const [y, m] = month.split('-').map(Number);
    const closed = [];
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= last; d++) {
      const ds = `${month}-${String(d).padStart(2, '0')}`;
      const dow = new Date(`${ds}T00:00:00`).getDay();
      if (!avail.days.includes(dow) || avail.blackout.includes(ds) || isYomTov(ds)) closed.push(ds);
    }
    return res.json({ closed });
  }

  const date = String(q.date || '');
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Invalid date. Use YYYY-MM-DD' });
  }

  // Reject past dates — by ISRAEL's calendar, not the server's. The server
  // runs in UTC, so around midnight the two disagree by 2-3 hours.
  const il = israelNow();
  if (date < il.ymd) return res.json({ slots: [] });
  const reqDate = new Date(date + 'T00:00:00');   // calendar day-of-week only

  const TOKEN = process.env.AIRTABLE_TOKEN;
  const BASE  = process.env.AIRTABLE_BASE;
  if (!TOKEN || !BASE) return res.status(500).json({ error: 'Server config error' });

  const avail = await loadAvailability(TOKEN, BASE);
  const dow = reqDate.getDay(); // 0=Sun … 6=Sat

  // Closed weekday, blackout date, or a Jewish festival → no slots. The
  // festival is derived from the date rather than typed into the blackout list
  // (see isYomTov), and the webapp's computeAvailableSlots runs the same rule,
  // so the team's picker and the customer's cannot disagree about a day.
  if (!avail.days.includes(dow) || avail.blackout.includes(date) || isYomTov(date)) {
    return res.json({ slots: [] });
  }

  // Generate slots for the day
  const allSlots = dayGrid(avail, date);
  const leadMin  = Number.isFinite(Number(avail.leadMin)) ? Number(avail.leadMin) : 120;

  // For today (Israel's today): remove slots within the lead-time buffer.
  // MUST use Israel wall-clock minutes — with UTC `new Date()` this cutoff sat
  // 3 summer hours early, so "2h ahead" actually offered slots 1h in the PAST
  // (a customer booked today's 10:30 at 10:35). See api/_lib/iltime.js.
  let futureSlots = allSlots;
  if (date === il.ymd) {
    const cutoff = il.minutes + leadMin;
    futureSlots = allSlots.filter(s => {
      const [h, m] = s.split(':').map(Number);
      return h * 60 + m > cutoff;
    });
  }

  // Subtract the slots this customer's agent is already busy on.
  const expedition = String(q.expedition || '').trim();
  const leadTok    = String(q.lead || '').trim().slice(0, 40);
  let custPhone    = String(q.phone || '').trim().slice(0, 30);
  /* Whose hours: the device asking now, else what the card holds, else the number (31 Dec 2026). */
  let device       = deviceZone(q.tz);
  if (!custPhone && leadTok) {
    const card = await leadOnLink({ base: BASE, token: TOKEN, lead: leadTok }).catch(() => ({}));
    custPhone = card.Phone || '';
    device = device || card['Time Zone'] || '';
  }
  const answer     = slots => res.json(forTheirDay(clockOf(custPhone, device), date, slots));
  try {
    /* DATESTR: {Date} is a real date column since 13 Dec 2026, and a date never equals a text; DATESTR reads the text column too. */
    const formula = encodeURIComponent(`AND(DATESTR({Date})="${date}",{Status}="confirmed")`);
    const [atRes, ownAgent] = await Promise.all([
      fetch(
        `https://api.airtable.com/v0/${BASE}/Appointments?filterByFormula=${formula}`
          + `&fields[]=Time&fields[]=Agent&fields[]=${encodeURIComponent('Expedition')}`,
        { headers: { Authorization: `Bearer ${TOKEN}` } }
      ),
      (leadTok || custPhone)
        ? bookingAgent({ base: BASE, token: TOKEN, lead: leadTok, phone: custPhone }).catch(() => '')
        : '',
    ]).then(([at, own]) => [at,
      /* The English site's visitors talk to Tomer Lan (owner, 17 Nov 2026), so one with
         no card yet (a bare /book) is offered his free times too. */
      own || (siteLanguageOf(req.headers) === 'English' ? ENGLISH_LEAD_AGENT : '')]);
    if (!atRes.ok) {
      // Table may not exist yet — return all future slots
      return answer(futureSlots);
    }
    const atData = await atRes.json();
    const records = atData.records || [];

    /* Their own agent's free times, whatever the destination. A booked call
       whose owner cannot be named closes the time, as it does below: offering
       it could put two customers on one person. */
    if (ownAgent) {
      let agents = [];
      try { agents = await fetchCallAgents(BASE, TOKEN); } catch { /* named calls still count */ }
      const busy = busyByTime(records, agents, { slots: futureSlots });   // a call counts at every time it overlaps
      const mine = agentKey(ownAgent);
      return answer(futureSlots.filter(time => { const s = busy.get(time); return !s || (!s.unknown && !s.owners.has(mine)); }));
    }

    /* No expedition on the request (an old client, or a generic booking page):
       keep the original rule rather than guessing whose call it is. */
    /* "Taken" is any call that overlaps the time, not only one at its exact
       minute: a call the team put at 09:55 closes 09:30 and 10:00 (see
       callsOverlap in ./_lib/callAgents.js). */
    const takenAt = s => records.some(r => callsOverlap(s, r.fields.Time));
    if (!expedition) {
      return answer(futureSlots.filter(s => !takenAt(s)));
    }

    let agents = [];
    try {
      agents = await fetchCallAgents(BASE, TOKEN);
    } catch (e) {
      /* Cannot tell the agents apart → fall back to blocking any taken slot.
         Erring towards a free-looking calendar would double-book a person. */
      console.warn('[slots] agent lookup failed, blocking globally:', e.message);
      return answer(futureSlots.filter(s => !takenAt(s)));
    }

    const busy = busyByTime(records, agents, { slots: futureSlots });
    return answer(futureSlots.filter(time => someoneFreeAt({ time, expedition, agents, busy })));
  } catch (err) {
    console.error('[slots] error:', err.message);
    return answer(futureSlots); // fallback
  }
}
