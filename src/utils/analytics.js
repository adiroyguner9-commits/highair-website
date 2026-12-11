/**
 * analytics.js — GA4 event tracking
 *
 * Wraps gtag() calls safely; no-ops if GA isn't loaded yet (e.g. before
 * cookie consent is granted). This keeps callers simple — they just
 * fire trackEvent() at every interesting moment, and the wrapper handles
 * the "consent not granted" case automatically.
 */
import { capturePostHog } from './posthog.js';

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  // Push to dataLayer so GTM triggers can also fire
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...params });
  // Also send directly to GA4
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
  /* generate_lead stays in GA4 and GTM, but not in PostHog: every form also calls trackLead(),
     which sends PostHog its one `lead` event, so each lead was counted twice there
     (PostHog report, 11 Dec 2026). */
  if (eventName !== 'generate_lead') capturePostHog(eventName, params);   // after consent only (utils/posthog.js)
}

/* ── Lead conversion — ONE event for every lead form on the site ──
   GTM's "Lead trigger" (event = lead) fires the dynamic Google Ads lead tag,
   which reads expedition_slug, value and currency from this push. Every form
   calls this after the lead is saved, so all pages report the same way.
   value = the trip's list price in USD (0 when the form isn't for one trip).
   The Meta tag in GTM is limited to the sources it fired on before
   (expedition_page, waitlist, cta_section), so Meta counting is unchanged. */
const EUR_TO_USD = 1.08;
const ILS_TO_USD = 0.27;

export function priceToUsd(trip) {
  const n = Number(trip?.price);
  if (!n) return 0;
  const s = String(trip?.priceStr || '');
  if (s.includes('€')) return Math.round(n * EUR_TO_USD);
  if (s.includes('₪')) return Math.round(n * ILS_TO_USD);
  return n;
}

/* Which site a lead came from: 'de' on de.highair-expeditions.com, and so on.
   Added to the lead events on the foreign sites only (6 Nov 2026), so GA4 and
   GTM can tell a German lead from an Israeli one; the Hebrew site sends what it
   always sent. */
export function siteLanguage() {
  if (typeof window === 'undefined') return '';
  const sub = window.location.hostname.split('.')[0];
  return ['en', 'de', 'es'].includes(sub) ? sub : '';
}

export function trackLead({ source, slug = '', name = '', value = 0 } = {}) {
  /* Returns a promise that resolves once GTM has run the tags for this event
     (or after 1.5s), so pages that redirect straight to checkout can wait for
     the Google Ads conversion to leave the browser first. */
  if (typeof window === 'undefined') return Promise.resolve();
  window.dataLayer = window.dataLayer || [];
  /* PostHog's funnel ends here: one event for every lead form, the trip and never the person */
  capturePostHog('lead', { source, expedition_slug: slug || source, expedition: name, value: Number(value) || 0, ...(siteLanguage() ? { site_language: siteLanguage() } : {}) });
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    setTimeout(finish, 1500);
    window.dataLayer.push({
      event:           'lead',
      source,
      expedition_slug: slug || source,
      expedition:      name,
      value:           Number(value) || 0,
      currency:        'USD',
      ...(siteLanguage() ? { site_language: siteLanguage() } : {}),
      eventCallback:   finish,
      eventTimeout:    1500,
    });
  });
}

/* ── Predefined events ── */
export const Analytics = {
  // Navigation / clicks
  clickWhatsApp:    (source) => trackEvent('click_whatsapp',    { source }),
  clickExpedition:  (name)   => trackEvent('click_expedition',  { expedition_name: name }),
  clickBlogPost:    (title)  => trackEvent('click_blog_post',   { post_title: title }),
  clickCTA:         (label, location) => trackEvent('cta_click', { cta_label: label, cta_location: location }),

  // Sharing
  shareWhatsApp:    (title)  => trackEvent('share',  { method: 'whatsapp', content_type: 'article', item_id: title }),
  shareFacebook:    (title)  => trackEvent('share',  { method: 'facebook', content_type: 'article', item_id: title }),
  shareCopyLink:    (title)  => trackEvent('share',  { method: 'copy_link', content_type: 'article', item_id: title }),

  // Lead capture funnel — wired into CTASection.jsx
  leadFormStart:    (source) => trackEvent('lead_form_start',  { source }),
  /* GA4 only. The Meta side is deliberately NOT touched from here.
     Events Manager for 9 Jul – 5 Aug 2026 shows Lead already arriving at 182
     events across 26 ad sets, against roughly 209 website-form leads in
     Airtable for the same window — so Meta's own automatic form detection is
     already catching these submits. Pushing an explicit `lead` event as well
     would fire the GTM Meta tag on top of that and report leads twice, which
     is worse than the gap it would close. The one real weakness there is that
     the event carries no parameters ("No event parameters were detected"), and
     that is fixed by turning automatic detection OFF and firing explicitly —
     one deliberate change, not a second event layered on the first. */
  leadSubmit:       (params = {}) => trackEvent('generate_lead', { currency: 'ILS', ...params, ...(siteLanguage() ? { site_language: siteLanguage() } : {}) }),
  leadSubmitError:  (reason) => trackEvent('lead_submit_error', { error: reason }),

  // Booking funnel — wired into BookingWidget.jsx
  bookingOpen:      (source) => trackEvent('booking_open',     { source }),
  bookingDateSelect:(date)   => trackEvent('booking_date_select', { date }),
  bookingSlotSelect:(time)   => trackEvent('booking_slot_select', { time }),
  bookingSubmit:    (params = {}) => trackEvent('booking_submit',  params),
  bookingSlotTaken: ()       => trackEvent('booking_slot_taken'),
  bookingError:     (reason) => trackEvent('booking_error',    { error: reason }),

  // Engagement
  videoPlay:        (label)  => trackEvent('video_play',       { video_label: label }),
  scrollDepth:      (pct)    => trackEvent('scroll',           { percent_scrolled: pct }),

  // Shop
  clickBuyProduct:  (name, price) => trackEvent('begin_checkout', { currency: 'ILS', value: price, items: [{ item_name: name }] }),

  // Hero CTAs (kept for backward compat)
  clickHeroCTA:        ()    => trackEvent('cta_click', { cta_location: 'hero' }),
  clickExpeditionsCTA: ()    => trackEvent('cta_click', { cta_location: 'expeditions' }),
};

/* ── useScrollDepth hook — resets per page, includes page context ──────────
   Usage: useScrollDepth({ page: 'expedition', label: exp.slug })
   Fires dataLayer + gtag events at 25 / 50 / 75 / 90 % scroll depth.
   Safe to call in any React component; cleans up on unmount.
   ─────────────────────────────────────────────────────────────────────── */
import { useEffect } from 'react';

export function useScrollDepth({ page = '', label = '' } = {}) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fired  = new Set();
    const THRESHOLDS = [25, 50, 75, 90];

    function onScroll() {
      const doc     = document.documentElement;
      const scrolled = (window.scrollY + window.innerHeight) / doc.scrollHeight * 100;
      for (const t of THRESHOLDS) {
        if (scrolled >= t && !fired.has(t)) {
          fired.add(t);
          trackEvent('scroll_depth', {
            percent_scrolled: t,
            page_section:     page,
            page_label:       label,
          });
        }
      }
      if (fired.size === THRESHOLDS.length) {
        window.removeEventListener('scroll', onScroll);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  // Re-register whenever the page/label changes (SPA navigation)
  }, [page, label]);
}
