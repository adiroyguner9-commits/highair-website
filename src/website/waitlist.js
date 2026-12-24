/* A trip that is announced but has no page yet ("בקרוב", a teaser) used to be a dead row:
   people tapped Mont Blanc and Toubkal in the menu, the footer and on the home cards and
   nothing happened (PostHog dead clicks, 11 Dec 2026). A tap now opens a short waitlist form
   (WaitlistDialog.jsx), mounted once for the whole site (main.jsx, WaitlistHost). */
export const WAITLIST_EVENT = 'ha:waitlist';

/** Open the waitlist form for a teaser trip ({ slug, nameHe, name, nameEn }). */
export function openWaitlist(trip) {
  if (typeof window === 'undefined' || !trip) return;
  const { slug = '', nameHe = '', name = '', nameEn = '' } = trip;
  window.dispatchEvent(new CustomEvent(WAITLIST_EVENT, { detail: { slug, nameHe, name, nameEn } }));
}

/** What the lead says in Airtable: the same "Waitlist - <Hebrew name>" a trip page's own waitlist sends. */
export function waitlistFields(trip) {
  const he = trip?.nameHe || trip?.name || '';
  return { Expedition: he, Source: `Waitlist - ${he}` };
}

/** A trip that is announced and not open yet (`teaser`: no page; `comingSoon`: Sinai, whose page stays up for whoever
    has its link). It stands among the others by its altitude, looks like them, and a tap opens only this form (owner,
    24 Dec 2026: "את כל הבקרוב תחזיר למקומות שלהם לפי הגובה ותסיר את התווית ... יפתח לו רק הטופס"). */
export const formOnly = exp => !!(exp?.teaser || exp?.comingSoon);
