/**
 * Where every visitor came from — captured once per visit, kept for 90 days.
 *
 * The old version stored only utm_* and only in sessionStorage. Two holes came
 * out of that, both measured on the 1 Jul – 6 Aug 2026 leads:
 *
 *   1. sessionStorage dies with the tab. Somebody who clicks an ad on Monday,
 *      thinks it over, and enquires on Thursday arrived with no utm in that
 *      second session and was recorded as organic. For a $4,000 expedition that
 *      gap of days is the normal path, not the exception.
 *   2. A visitor arriving WITHOUT utm had nothing stored at all — no referrer,
 *      no landing page. So "no campaign" was one blind bucket holding Google,
 *      Instagram bio links, WhatsApp forwards and direct traffic together.
 *
 * So: localStorage, 90 days, and we record something for EVERY visit — utm when
 * present, and otherwise the click ids and the referrer, which still say where
 * the person came from. fbclid alone proves Meta even when the utm template
 * fails, and it does fail: two leads in that period arrived carrying the literal
 * text "{{campaign.name}}".
 *
 * First touch AND last touch are kept. First touch is what earned the lead;
 * last touch is what brought them back to convert. Reporting on only one of
 * them always flatters the wrong channel.
 *
 * One visitor, four hosts (22 Dec 2026). www, en, de and es each keep their own localStorage, so a person who
 * came in on one language and pressed the flag arrived on the other with nothing, and our own address was
 * written down as where they came from. Five leads lost their source that way, one of them a sale. So: our own
 * hosts are never a source, and the flag takes the record along (carryAttribution → takeCarried).
 */

import { postHogActive } from './posthog.js';
import { BASE_URLS } from '../website/sites.js';

const KEY = 'ha_attr_v1';
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const CLICK_IDS = ['fbclid', 'gclid', 'ttclid', 'msclkid'];

const bareHost = h => String(h || '').toLowerCase().replace(/^www\./, '');
const OWN_HOSTS = new Set(Object.values(BASE_URLS).map(u => bareHost(new URL(u).hostname)));

/** A stored or carried touch, down to the fields we write ourselves, or null when it names no origin. */
function cleanTouch(t) {
  if (!t || typeof t !== 'object' || !Number.isFinite(Date.parse(t.at))) return null;
  const out = {};
  for (const k of ['at', 'landing', ...UTM_KEYS, ...CLICK_IDS, 'referrer', 'referrerUrl']) {
    if (typeof t[k] === 'string' && t[k]) out[k] = t[k].slice(0, 300);
  }
  if (OWN_HOSTS.has(bareHost(out.referrer))) { delete out.referrer; delete out.referrerUrl; }
  return isMeaningful(out) ? out : null;
}

/** { first, last } from anything of that shape: fresh enough, and with an origin in it. Null when there is none. */
function cleanStore(raw) {
  const touches = [cleanTouch(raw?.first), cleanTouch(raw?.last)].filter(Boolean);
  if (!touches.length) return null;
  const store = { first: touches[0], last: touches[touches.length - 1] };
  return Date.now() - Date.parse(store.first.at) > MAX_AGE_MS ? null : store;
}

function read() {
  try { return cleanStore(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; }
}

/* The record travels in the part of the address after #, which no server receives, and captureAttribution
   takes it off the address before the page is drawn. */
const CARRY = '#ha-from=';

/** What the language switch adds to the other site's address, or '' when there is nothing to take along. */
export function carryAttribution() {
  try {
    const store = read();
    return store ? CARRY + encodeURIComponent(JSON.stringify(store)) : '';
  } catch { return ''; }
}

function takeCarried() {
  const hash = String(window.location.hash || '');
  if (!hash.startsWith(CARRY)) return null;
  try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch { /* the address stays as it is */ }
  try { return cleanStore(JSON.parse(decodeURIComponent(hash.slice(CARRY.length)))); } catch { return null; }
}

/** Two records of one person: the earliest first touch and the latest last touch. */
function merge(a, b) {
  if (!a || !b) return a || b;
  const at = t => Date.parse(t.at);
  return { first: at(b.first) < at(a.first) ? b.first : a.first, last: at(b.last) > at(a.last) ? b.last : a.last };
}

/** The visit happening right now, as far as the URL and the referrer reveal it. */
function currentTouch() {
  const p = new URLSearchParams(window.location.search);
  const t = { at: new Date().toISOString(), landing: window.location.pathname.slice(0, 200) };

  for (const k of UTM_KEYS) { const v = p.get(k); if (v) t[k] = v.slice(0, 200); }
  for (const k of CLICK_IDS) { const v = p.get(k); if (v) t[k] = v.slice(0, 300); }

  /* Referrer, but only when it is someone ELSE. An internal navigation would
     otherwise overwrite a real source with our own domain, and moving between
     our languages is internal too. */
  const ref = document.referrer || '';
  if (ref) {
    try {
      const h = bareHost(new URL(ref).hostname);
      if (h && h !== bareHost(window.location.hostname) && !OWN_HOSTS.has(h)) { t.referrer = h; t.referrerUrl = ref.slice(0, 300); }
    } catch { /* malformed referrer — ignore */ }
  }
  return t;
}

/** True when the touch says anything at all about origin. */
function isMeaningful(t) {
  return UTM_KEYS.some(k => t[k]) || CLICK_IDS.some(k => t[k]) || !!t.referrer;
}

/**
 * Call once, as early as possible on load. Records the first meaningful touch
 * forever (within the window) and refreshes the last one on every new visit.
 */
export function captureAttribution() {
  if (typeof window === 'undefined') return;
  try {
    const carried = takeCarried();
    const t = currentTouch();
    if (!isMeaningful(t) && !carried) return;   // a plain internal page view tells us nothing
    const store = merge(read(), carried) || {};
    if (!isMeaningful(t)) { localStorage.setItem(KEY, JSON.stringify(store)); return; }
    if (!store.first) store.first = t;        // first touch is written once and never overwritten
    store.last = t;
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch { /* private mode / storage full — attribution is not worth an exception */ }
}

/** The clock of this device ("America/New_York"): a lead in the USA or Canada is offered a call by it
    (api/_lib/us-clock.js). */
export function deviceTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; }
}

/**
 * What to send with a lead. `utmParams` keeps the exact shape the API already
 * expects, so nothing downstream has to change; `attribution` is the new detail.
 */
export function getAttribution() {
  const store = read() || {};
  const first = store.first || {};
  const last  = store.last  || {};
  /* Prefer the campaign that is live in the URL right now, then last touch,
     then first. A person mid-click on an ad is on that ad's campaign. */
  const live = typeof window !== 'undefined' ? currentTouch() : {};
  const pick = k => live[k] || last[k] || first[k] || '';

  const utmParams = {};
  for (const k of UTM_KEYS) { const v = pick(k); if (v) utmParams[k] = v; }

  return {
    utmParams,
    timeZone: deviceTimeZone(),
    attribution: {
      firstAt:       first.at || '',
      firstSource:   describe(first),
      firstLanding:  first.landing || '',
      lastAt:        last.at || '',
      lastSource:    describe(last),
      fbclid:        pick('fbclid'),
      gclid:         pick('gclid'),
      referrer:      live.referrer || last.referrer || first.referrer || '',
      posthog:       postHogActive(),   // the Lead Center sends this lead's closing to PostHog only when true
    },
  };
}

/** A one-line, human-readable origin for a touch — what a person would say. */
function describe(t) {
  if (!t || !Object.keys(t).length) return '';
  if (t.utm_campaign) return `${t.utm_source || 'campaign'} · ${t.utm_campaign}`;
  if (t.fbclid) return 'Meta (click id, no UTM)';
  if (t.gclid)  return 'Google Ads (click id, no UTM)';
  if (t.referrer) return t.referrer;
  return '';
}
