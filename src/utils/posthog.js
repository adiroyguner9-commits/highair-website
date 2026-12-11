/* PostHog: how visitors move through the site, the funnel to the lead form, and session replays
   (owner, 16 Nov 2026: of the free tools, the one we chose; project 353463, EU Cloud).

   Rules, all of them on purpose:
   - Only after the visitor ACCEPTED cookies (CookieBanner, key 'highair_cookie_consent'). A visitor
     who declines, or never answers, sends nothing. Declining later stops it.
   - Only on the live website hosts. Never in tests, local runs, previews or the customers' app.
   - Never for bots and automated browsers (search engines, Lighthouse, our own checks).
   - Loaded when the browser is idle, as a separate chunk: nothing of it is in the first page load.
   - Every form field is masked in the recordings: a lead's name, phone or email never reaches PostHog.
   The key is the project's public write-only token, made to live in client code. */
const TOKEN    = 'phc_BkxHG8KSveYuagiuXTkVApGeFdTuAU3VGbfEU9g7vKmX';
const API_HOST = 'https://eu.i.posthog.com';
const CONSENT_KEY = 'highair_cookie_consent';

export const LIVE_HOST = /^(www\.|en\.|de\.|es\.)?highair-expeditions\.com$/i;
const BOT = /bot|crawl|spider|slurp|lighthouse|headless|pagespeed|prerender|preview/i;

let started = false;
let ph = null;

const consented = () => { try { return localStorage.getItem(CONSENT_KEY) === 'accepted'; } catch { return false; } };

/** Whether this visit may be measured at all. */
export function mayTrack(w = typeof window !== 'undefined' ? window : null) {
  if (!w) return false;
  if (!LIVE_HOST.test(w.location?.hostname || '')) return false;
  const nav = w.navigator || {};
  if (nav.webdriver || BOT.test(nav.userAgent || '')) return false;
  return true;
}

export const POSTHOG_CONFIG = {
  api_host: API_HOST,
  ui_host: 'https://eu.posthog.com',
  person_profiles: 'identified_only',   // anonymous visitors, no profiles
  capture_pageview: 'history_change',   // the site is one page app: count every route
  capture_pageleave: true,
  autocapture: true,
  disable_surveys: true,                // no extra scripts we do not use
  session_recording: { maskAllInputs: true },
};

/** Start PostHog when allowed: called once on load and again when the visitor accepts cookies. */
export function startPostHog() {
  if (started || !mayTrack() || !consented()) return;
  started = true;
  const go = () => import('posthog-js')
    .then(({ default: posthog }) => { ph = posthog; posthog.init(TOKEN, POSTHOG_CONFIG); })
    .catch(() => { started = false; });
  if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}

/** The visitor declined after accepting: stop at once. */
export function stopPostHog() {
  try { ph?.opt_out_capturing(); ph?.stopSessionRecording?.(); } catch { /* nothing to stop */ }
}

/* The site's own events (utils/analytics.js) reach PostHog too, so a funnel can end at the lead
   itself (owner, 16 Nov 2026: "תעשה את כל מה שצריך"). Only once PostHog runs, i.e. after consent;
   before that nothing is queued. None of these events carries a visitor's name, phone or email. */
export function capturePostHog(event, props = {}) {
  try { if (ph && started) ph.capture(event, props); } catch { /* never break the page */ }
}

/* Lead ↔ closing (owner, 11 Dec 2026: "כן" to ranking pages and campaigns by closings, not only leads).
   A closing happens in the Lead Center, days or weeks after the form. To tie it to the pages and the
   campaign that brought the person, the visitor is identified in PostHog by the Lead Center's own ID for
   that lead (the Airtable record id that /api/submit-lead returns), and the Lead Center later sends a
   `closed` event with the same ID. Never the name, phone or email: only that internal ID, and only when
   PostHog already runs (after consent). The form tells the server it does (`posthog: yes` in the
   lead's Attribution), so the Lead Center sends closings only for those leads. */
const LEAD_ID = /^rec[A-Za-z0-9]{14}$/;

/** Whether PostHog is running in this visit (consent given, live site, loaded). */
export function postHogActive() { return !!(ph && started); }

/** Identify this visitor by the lead's Lead Center ID. Anything that is not such an ID is ignored. */
export function identifyLead(id) {
  try { if (ph && started && LEAD_ID.test(String(id || ''))) ph.identify(String(id)); } catch { /* never break the page */ }
}

/** Read the lead's ID from /api/submit-lead's answer without using up the body the form still reads. */
export function identifyFromResponse(res) {
  try {
    if (!res?.ok || !postHogActive()) return;
    res.clone().json().then(d => identifyLead(d?.leadId)).catch(() => {});
  } catch { /* never break the page */ }
}
