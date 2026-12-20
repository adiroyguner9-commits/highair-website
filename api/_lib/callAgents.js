/**
 * Who could take a call, and who is already on one.
 *
 * A booked slot used to block that time for EVERY customer. But a 09:00
 * Aconcagua call belongs to Chen, and a 09:00 Kilimanjaro call belongs to one
 * of the Tomers — two different people, two different phones, no clash. The
 * owner asked for exactly that (Aug 20 2026: "אין לי בעיה שיהיו שיחות במקביל,
 * רק עם סוכנים אחרים").
 *
 * ── THE RULE, in full ──────────────────────────────────────────────────────
 * For a time t and a destination D:
 *   1. Nothing booked at t                    → open.
 *   2. Every booking at t has a known owner:
 *        the Agent stamped on it, or, for a row older than that field, every
 *        agent who covers ITS destination.
 *      If any booking's owner cannot be named  → CLOSED. Somebody is on that
 *      call and we cannot prove it is not the person D would go to.
 *   3. Nobody covers D                        → CLOSED, for the same reason
 *      from the other side.
 *   4. Otherwise open when at least one agent who covers D is not among the
 *      owners.
 *
 * The webapp's Lead Center runs this same rule in src/data/leads.js
 * (`bookedTimesForDest`), so the agent's picker and the customer's show the
 * same times. THEY MUST STAY IDENTICAL — a differential test over every real
 * appointment caught them disagreeing on 385 of 16,074 cases the first time,
 * all of them step 2: this file counted an unknown owner as blocking nobody.
 */
import { destKey } from './dest.js';

/* One spelling of an agent's name, so "Tomer Lan" and "tomer  lan" are the
   same person everywhere the owners of a slot are compared. Exported because
   book-slot has to ask "is THIS agent one of the owners" before it decides
   whether the call has to move to somebody free. */
export const agentKey = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const norm = agentKey;

/* Destinations with a single owner regardless of the Destinations column.
   Mirrors EXCLUSIVE_DEST_AGENT / EXCLUSIVE_DEST_PREFIX in the webapp's
   api/_lib/assign.js, which is the source of truth for who gets a lead. */
/* Every peak above 6,000m belongs to Chen Shaked and to nobody else (owner,
   1 Sep 2026: "כל ההרים מעל 6000 מ׳ משויכים רק לחן שקד"). The webapp's
   assign.js carries the identical list; the two must never disagree about who
   owns a destination, or a lead and its call land with different people. */
const EXCLUSIVE_DEST = {
  /* One name or a list. A list keeps the destination off the general rota but
     shares it between the people who actually sell it: Sinai is Adir and Chen
     (owner, 3 Sep 2026). The webapp's assign.js carries the identical entry. */
  sinai:           ['Adir Oyguner', 'Chen Shaked'],
  'manaslu climb': 'Chen Shaked',   // 8,163m
  'lenin peak':    'Chen Shaked',   // 7,134m
  himlung:         'Chen Shaked',   // 7,126m
  aconcagua:       'Chen Shaked',   // 6,961m
  'ama dablam':    'Chen Shaked',   // 6,812m
  'mera peak':     'Chen Shaked',   // 6,476m
  'island peak':   'Chen Shaked',   // 6,189m
  'lobuche peak':  'Chen Shaked',   // 6,119m
  /* Every destination added in Sep 2026 is Chen's as well (owner, 17 Sep 2026:
     "בכל היעדים החדשים מטפל חן שקד"). Same entries in the webapp's assign.js
     and in its Lead Center (src/data/leads.js). */
  /* Elbrus is Chen Shaked's (owner, 5 Dec 2026: "כל השיחות לקזבק ואלברוס שהיו
     לאלדר שיעברו לחן שקד"). Kazbek went back to Eldar Solomon on 7 Dec 2026
     (owner: "לגבי קזבק הלידים שישויכו כרגע רק לאלדר"); it was Chen's from 5 Dec,
     and Eldar's from 6 Oct 2026 before that. Naming the owner here keeps both off
     the general rota. */
  elbrus:          'Chen Shaked',   // 5,642m
  kazbek:          'Eldar Solomon', // 5,054m
  'mount kenya':   'Chen Shaked',   // 4,985m
  rwenzori:        'Chen Shaked',   // 5,109m
  scardus:         'Chen Shaked',   // trek
  /* The Swiss alpine course is Chen Shaked's (owner, 7 Dec 2026: "חן שקד"). */
  'swiss alps':    'Chen Shaked',   // course, 4,027m
  /* The three "coming soon" pages: their waitlists bring leads already (owner, 20 Dec 2026). */
  'mont blanc':    'Chen Shaked',
  'mestia ushguli': 'Chen Shaked',
  toubkal:         'Chen Shaked',
};
const EXCLUSIVE_PREFIX = [['safari', 'Adir Oyguner']];

/** Everyone who owns this destination — [] when the general rota decides. */
function exclusiveFor(dest) {
  const d = norm(dest);
  const hit = EXCLUSIVE_DEST[d] || (EXCLUSIVE_PREFIX.find(([p]) => d.startsWith(p)) || [])[1] || '';
  if (!hit) return [];
  return Array.isArray(hit) ? hit : [hit];
}

/** Sales agents with the destinations they cover. Backups are a fallback for
 *  destinations nobody active covers, not overflow capacity. */
export async function fetchCallAgents(base, token) {
  const url = `https://api.airtable.com/v0/${base}/${encodeURIComponent('Agents')}`
    + `?filterByFormula=${encodeURIComponent('{Type}="Sales"')}&pageSize=50`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`agents fetch failed: ${r.status}`);
  const d = await r.json();
  return (d.records || []).map(rec => {
    const f = rec.fields || {};
    const name = [f['Name'], f['Last Name']].filter(Boolean).join(' ').trim()
      || String(f['Booking Reference'] || '').trim();
    return {
      name,
      destinations: Array.isArray(f['Destinations']) ? f['Destinations'] : [],
      backup: !!f['Backup'],
    };
  }).filter(a => a.name);
}

/* Variants an agent is never listed against separately: whoever covers the base
   trip covers these too ("מי שמיועד לקילימנג׳רו רגיל מיועד גם לקילימנג׳רו שומרי
   מסורת", owner 1 Sep 2026).

   Today production's destKey already folds the kosher Kilimanjaro into
   Kilimanjaro through its keyword pass, so this changes nothing yet. It is here
   because the destination map is being extended with variants that DO carry
   their own key, and the moment one of those ships, coversFor would find no
   agent for it — and under THE RULE above, no agent means every call slot reads
   as closed. A destination owning its own page is a different question from a
   destination owning its own agent. */
const COVER_ALIAS = {
  'Kilimanjaro Kosher': 'Kilimanjaro',
};
const coverKey = expedition => {
  const k = destKey(expedition);
  return COVER_ALIAS[k] || k;
};

/** The agents who could take a call about this expedition, by name. */
export function coversFor(agents, expedition) {
  const dest = coverKey(expedition) || String(expedition || '').trim();
  if (!dest) return [];
  const owners = exclusiveFor(dest);
  if (owners.length) return owners;
  const hit = d => (agents || []).filter(a => !!a.backup === d
    && (a.destinations || []).some(x => norm(x) === norm(dest))).map(a => a.name);
  const active = hit(false);
  return active.length ? active : hit(true);
}

/* A call is half an hour, wherever it starts. The Lead Center may put one at
   any minute ("any hour"), and a call at 09:55 used to block nothing: every
   check here asked "is something booked at exactly 10:00?", so the 09:30 and
   the 10:00 slots stayed open over it and a customer could be booked onto an
   agent who was mid-call (11 Nov 2026). On the half-hour grid an on-grid call
   still overlaps its own slot and no other, so nothing changes for those. */
export const CALL_MIN = 30;
export const timeToMin = t => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
/** Do two calls starting at these times share any minute? */
export function callsOverlap(a, b, len = CALL_MIN) {
  const x = timeToMin(a), y = timeToMin(b);
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < len;
}

/** time → { owners:Set<string>, unknown:boolean } for the bookings at that time.
 *  With `slots` (the times being offered or asked for), a booking counts at
 *  every one of them it overlaps, not only at its own minute. */
export function busyByTime(appointments, agents, { slots = null } = {}) {
  const map = new Map();
  for (const rec of appointments) {
    const f = rec.fields || {};
    const time = f.Time;
    if (!time) continue;
    const named = String(f.Agent || '').trim();
    const who = named ? [named] : coversFor(agents, f.Expedition);
    const at = slots ? [...new Set([time, ...slots.filter(s => callsOverlap(s, time))])] : [time];
    for (const key of at) {
      if (!map.has(key)) map.set(key, { owners: new Set(), unknown: false });
      const slot = map.get(key);
      if (!who.length) { slot.unknown = true; continue; }
      for (const n of who) slot.owners.add(norm(n));
    }
  }
  return map;
}

/** Is anyone who covers `expedition` free at `time`? See THE RULE above. */
export function someoneFreeAt({ time, expedition, agents, busy }) {
  const slot = busy.get(time);
  if (!slot) return true;                                   // 1. nothing booked
  if (slot.unknown) return false;                           // 2. an owner we cannot name
  const candidates = coversFor(agents, expedition);
  if (!candidates.length) return false;                     // 3. nobody covers it
  return candidates.some(n => !slot.owners.has(norm(n)));   // 4.
}

/** Of the agents who could take this call, the ones actually free at `time`. */
export function freeCoversAt({ time, expedition, agents, busy }) {
  const slot = busy.get(time);
  const taken = slot ? slot.owners : new Set();
  if (slot?.unknown) return [];
  return coversFor(agents, expedition).filter(n => !taken.has(norm(n)));
}
