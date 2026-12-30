/**
 * The ACTIVE lead for a phone number.
 *
 * A phone is not a lead. Returning climbers are ordinary here — Zohar Nevo
 * summited Kazbek in July and signed up for Aconcagua in August — so one number
 * carries several cards: the closed ones from trips already taken, and the open
 * one being worked right now.
 *
 * Every caller used to ask Airtable for `maxRecords=1` and take whatever came
 * back. That is a coin flip that usually lands on the OLDEST card, and it broke
 * quietly in ways nobody could see (Aug 13 2026):
 *
 *   • Booking a call found the closed Kazbek card, decided the lead was already
 *     past that stage, and left the new Aconcagua card sitting at "New Lead"
 *     while the call sat in the calendar.
 *   • An incoming WhatsApp found the closed card, saw it was not an open lead,
 *     and sent the agent no notification at all.
 *   • The deal-closed push told the owner a place had been reserved on Kazbek,
 *     the trip the customer had already finished.
 *
 * So: prefer a card that is actually open, and among equals prefer the newest.
 * A closed card is only returned when there is nothing else, because some
 * callers legitimately want "whoever this number is" rather than a live deal.
 */

import { destKey } from './dest.js';
import { fetchCallAgents, coversFor, agentKey } from './callAgents.js';   // the one table of trip names, shared with submit-lead and the messages
import { isEnglishLead, ENGLISH_LEAD_AGENT, CHANNEL_FIELDS } from './lead-channel.js';

/* Stages where a deal is still being worked. Anything else — won, lost,
   archived — is history as far as routing a call or a message goes. */
export const OPEN_STAGES = [
  'New Lead', 'No Answer', 'Call Scheduled', 'Call Done',
  'Follow-Up Sent', 'Awaiting Deposit A',
];

export const last9 = p => String(p || '').replace(/\D/g, '').slice(-9);

/** Newest-first, open cards ahead of closed ones. */
export function pickActive(records) {
  const list = (records || []).filter(Boolean);
  if (list.length <= 1) return list[0] || null;
  const openish = r => (OPEN_STAGES.includes(r.fields?.Stage || '') ? 1 : 0);
  const when = r => String(r.fields?.['Created Time'] || r.createdTime || '');
  return [...list].sort((a, b) => {
    const o = openish(b) - openish(a);
    if (o) return o;
    return when(b).localeCompare(when(a));
  })[0];
}

/**
 * Fetch the active lead for a phone.
 *
 * `fields` is the projection the caller needs; Stage and Created Time are always
 * added because the choice depends on them. Returns the raw Airtable record (so
 * callers keep using rec.id / rec.fields) or null.
 */
export async function fetchActiveLead({ base, token, phone, fields = [] }) {
  const key = last9(phone);
  if (!base || !token || key.length !== 9) return null;
  const want = [...new Set([...fields, 'Stage', 'Created Time'])];
  const proj = want.map(f => `fields[]=${encodeURIComponent(f)}`).join('&');
  const f = encodeURIComponent(`RIGHT(REGEX_REPLACE({Phone}&"","[^0-9]",""),9)="${key}"`);
  try {
    /* 10, not 1. Someone with more than ten cards on one number is not a case
       worth paging for, and the cap keeps this cheap enough to sit in a webhook. */
    const r = await fetch(
      `https://api.airtable.com/v0/${base}/${encodeURIComponent('Website Leads')}?filterByFormula=${f}&${proj}&maxRecords=10`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!r.ok) return null;
    return pickActive((await r.json()).records || []);
  } catch { return null; }
}

/* ── A returning customer ──────────────────────────────────────────────────
   The same person on one number = the same FIRST NAME on that number (owner,
   24 Nov 2026: "אבל הוא בודק לפי שם פרטי ונייד לא?"). The surname is not compared:
   people leave it out, add a word or write another one. A household on one
   number stays apart: a different first name is a different person. The same
   names typed in the other order are the same person too (owner, 5 Dec 2026: a
   customer came back with the first name and the surname swapped and got a new
   card with another agent): two names of two words or more that hold exactly
   the same words. A name in Hebrew letters and one in English letters are
   the same person when the email is the same too (owner, 9 Dec 2026: "\u05d3\u05d5\u05d3
   \u05d9\u05e2\u05e7\u05d5\u05d1\u05e1\u05d5\u05df" came back as "David Jakobson-Setton" on the same number and email
   and got a second card with another agent). Byte for byte the rule of the
   webapp's api/_lib/returning.js samePerson (its drift test compares the two). */
const nameKey = n => String(n || '').toLowerCase().replace(/["'`\u05f3\u05f4]/g, '').replace(/\s+/g, ' ').trim();
export function samePerson(a, b, mailA = '', mailB = '') {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return false;
  const xs = x.split(' '), ys = y.split(' ');
  if (xs[0] === ys[0]) return true;
  if (xs.length > 1 && xs.length === ys.length && [...xs].sort().join(' ') === [...ys].sort().join(' ')) return true;
  const he = s => /[\u0590-\u05ff]/.test(s) && !/[a-z]/.test(s), en = s => /[a-z]/.test(s) && !/[\u0590-\u05ff]/.test(s);
  const ma = String(mailA || '').trim().toLowerCase(), mb = String(mailB || '').trim().toLowerCase();
  return !!ma && ma === mb && ((he(x) && en(y)) || (en(x) && he(y)));
}

/**
 * The agent a returning customer goes back to (owner, 14 Nov 2026: "אם הליד חזר
 * הוא צריך לחזור לאותו סוכן"). `cards` are the records on this phone number;
 * `active` is the card being worked now, which has no agent yet. Among the
 * OTHER cards of the same person, the most recently touched one's agent, when
 * that agent covers the active card's destination (`covers(agentName)`).
 * '' when there is nobody to go back to. The webapp's lead-notify gives the
 * same answer a minute later (api/_lib/returning.js agentForReturning); this
 * is for a customer who books a call before that minute, when the Kilimanjaro
 * queue used to take the turn instead (one such card on 14 Nov 2026).
 */
export function returningAgentOf(cards, active, covers) {
  if (!active || String(active.fields?.['Assigned Agent'] || '').trim()) return '';
  const when = r => String(r.fields?.['Stage Changed At'] || r.fields?.['Created Time'] || r.createdTime || '');
  const prior = (cards || [])
    .filter(r => r && r.id !== active.id && samePerson(r.fields?.Name, active.fields?.Name, r.fields?.Email, active.fields?.Email))
    .sort((a, b) => when(b).localeCompare(when(a)))[0];
  const agent = String(prior?.fields?.['Assigned Agent'] || '').trim();
  return agent && covers(agent) ? agent : '';
}

/**
 * The card a new enquiry from the site is ADDED to, or null when it gets a card
 * of its own (./submit-lead.js). Three things must all hold:
 *   the same person: the same first name on the number (samePerson). A second
 *     person on a shared number is not a note on the first one's card;
 *   the same trip (tripKey), and a trip the key can name;
 *   a card still being worked (OPEN_STAGES; a blank stage is a new lead).
 * Among several, the newest. When in doubt it is null: a duplicate card is
 * visible and merged in a second, a swallowed enquiry is invisible for ever.
 */
export function cardToAppend(cards, { name, expedition, email = '' } = {}) {
  const key = tripKey(expedition);
  if (!key) return null;
  return pickActive((cards || []).filter(c => c
    && samePerson(c.fields?.Name, name, c.fields?.Email, email)
    && tripKey(c.fields?.Expedition) === key
    && OPEN_STAGES.includes(c.fields?.Stage || 'New Lead'))) || null;
}

/** Every card on a phone number (up to ten), with what the returning rule reads
    (and any more `fields` the caller needs). */
export async function cardsOnPhone({ base, token, phone, fields = [] }) {
  const key = last9(phone);
  if (!base || !token || key.length !== 9) return [];
  const want = [...new Set(['Name', 'Email', 'Assigned Agent', 'Stage', 'Stage Changed At', 'Created Time', 'Expedition', ...CHANNEL_FIELDS, ...fields])];
  const proj = want.map(f => `fields[]=${encodeURIComponent(f)}`).join('&');
  const f = encodeURIComponent(`RIGHT(REGEX_REPLACE({Phone}&"","[^0-9]",""),9)="${key}"`);
  try {
    const r = await fetch(`https://api.airtable.com/v0/${base}/${encodeURIComponent('Website Leads')}?filterByFormula=${f}&${proj}&maxRecords=10`,
      { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return [];
    return (await r.json()).records || [];
  } catch { return []; }
}

/** The phone and the clock ({Time Zone}) behind a personal booking link: a Book Code, or the older record id. {} when
    there is no such card. */
export async function leadOnLink({ base, token, lead }) {
  const tok = String(lead || '').trim(), H = { headers: { Authorization: `Bearer ${token}` } };
  const table = `https://api.airtable.com/v0/${base}/${encodeURIComponent('Website Leads')}`;
  if (/^rec[A-Za-z0-9]{14}$/.test(tok)) {
    const r = await fetch(`${table}/${tok}`, H);   // no fields[]: 422 on this endpoint
    return (r.ok && (await r.json()).fields) || {};
  }
  if (!/^[a-z0-9]{4,12}$/.test(tok)) return {};
  const r = await fetch(`${table}?filterByFormula=${encodeURIComponent(`{Book Code}="${tok}"`)}&maxRecords=1&fields[]=Phone&fields[]=${encodeURIComponent('Time Zone')}`, H);
  return (r.ok && (await r.json()).records?.[0]?.fields) || {};
}

/* ── The agent a booking customer already belongs to ───────────────────────
   Owner, 22 Sep 2026 (option 2 of two): a customer whose lead already has an
   agent is offered only that agent's free times, and the lead never moves to
   whoever happens to be free. Iris Montano's Kilimanjaro lead was Tomer Lan's;
   she picked 12:30, when both Tomers were on calls, and ONE AGENT, ONE CALL
   handed her call and her lead to Eldar.

   One lookup for both ends, so the list and the booking cannot disagree:
   /api/slots filters by this agent, and /api/book-slot refuses a time at which
   this agent is busy. It is the same card book-slot then stamps the call on: a
   lead-link token (Book Code or legacy record id) resolves to its phone, and
   the phone to its active card (fetchActiveLead). '' when there is no card or
   the card has no agent yet, and every free agent's time stays open. */
export async function bookingAgent({ base, token, lead = '', phone = '' }) {
  let ph = String(phone || '');
  if (!last9(ph) && lead) {
    try { ph = (await leadOnLink({ base, token, lead })).Phone || ''; } catch { return ''; }
  }
  const cards = await cardsOnPhone({ base, token, phone: ph });
  const rec = pickActive(cards);
  const own = String(rec?.fields?.['Assigned Agent'] || '').trim();
  if (own || !rec) return own;
  /* The English site's leads are Tomer Lan's, before any returning agent (owner,
     17 Nov 2026: "ושהלידים באתר באנגלית יגיעו רק לתומר לן"). */
  if (isEnglishLead(rec.fields)) return ENGLISH_LEAD_AGENT;
  /* No agent on the card yet: a returning customer is offered the free times of
     the agent they had before (owner, 14 Nov 2026), and book-slot gives them
     that agent; the same rule the webapp applies a minute later. */
  try {
    const agents = await fetchCallAgents(base, token);
    return returningAgentOf(cards, rec, name => coversFor(agents, rec.fields?.Expedition).some(n => agentKey(n) === agentKey(name)));
  } catch { return ''; }
}

/* Is this the same trip? Compares the Expedition as written on a lead card,
   ignoring case, spacing, punctuation and the Hebrew/English spelling of the
   same destination. "Kilimanjaro" and "Kilimanjaro (Religious)" are the SAME
   trip here (owner, 1 Dec 2026: one card for a person who asks about both);
   other religious departures (Ethiopia) keep their own key.

   Returns '' for a blank or unrecognised value, and callers must treat '' as
   "not the same trip" — an enquiry we cannot classify is one to keep, not one
   to fold into whatever card came back.

   ONE key for the site and the Lead Center (11 Nov 2026). This used to carry
   its own Hebrew table, and its keys were not the ones the stored English name
   gives: the form saves "Everest Base Camp" (./dest.js) while the Hebrew page
   name gave "ebc"; "Kilimanjaro Kosher" gave "kilimanjarokosher" and its Hebrew
   name "kilimanjaroreligious"; six trips (Scardus, Ama Dablam, Himlung, Mount
   Kenya, Rwenzori, Safari) had no Hebrew row and gave ''. So a second enquiry
   for the same trip opened a second card, and "טיפוס למנסלו" matched the
   Manaslu CIRCUIT row and was folded into the circuit's card. The key is now
   the canonical name from ./dest.js, the same table that names the trip when
   the lead is saved and the same names the Lead Center stores. */
export function tripKey(expedition) {
  const raw = String(expedition || '').trim();
  if (!raw) return '';
  const plain = v => v.toLowerCase().replace(/[^a-z0-9]/g, '');
  let key = destKey(raw);
  /* A religious departure is recognised whichever language named it and
     however it is spelled: "Kilimanjaro Kosher" (the site), "Kilimanjaro
     (Religious)" (the Lead Center), "קילימנג׳רו לשומרי מסורת" (the page).
     KILIMANJARO IS ONE TRIP for a card, the regular and the kosher climb alike
     (owner, 1 Dec 2026: "שיהיה אחד", after אושר דוד filled in both pages' forms
     and got two cards). This replaces the 12 Nov 2026 audit's separate kosher
     card. Ethiopia's religious departure keeps a key of its own. */
  const religious = key === 'Kilimanjaro Kosher' || /religious|kosher|דתי|שומרי מסורת|חרדי/i.test(raw);
  if (key === 'Kilimanjaro Kosher') key = 'Kilimanjaro';
  /* The climb and the circuit share a mountain and nothing else. A loose
     spelling of the climb ("טיפוס מנסלו", "Manaslu expedition") lands on the
     circuit's keyword in ./dest.js, so it is told apart here. */
  if (key === 'Manaslu' && /טיפוס|climb|expedition|8[.,]?163/i.test(raw) && !/סובב|circuit|טרק|trek/i.test(raw)) key = 'Manaslu Climb';
  if (key) return plain(key) + (religious && key !== 'Kilimanjaro' ? 'religious' : '');
  /* A name ./dest.js does not know: an English one is its own key, a Hebrew one is ''. */
  return plain(raw);
}
