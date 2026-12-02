/* The Nepal landing page (/nepal; owner, 2 Dec 2026: "דף נחיתה למודעות שלנו בנפאל שישלב את כל
   הטרקים ואת כל הטיפוסים רק בנפאל בלבד"). Which trips it lists and in which of its three groups.

   Read from the trips themselves, so a new trip in Nepal appears on the page by itself:
     treks        every trek in Nepal
     peaks        the climbs of about three weeks, to summits just over 6,000 m
     expeditions  the climbs of about a month (EXPEDITION_SLUGS)
   The card records carry no length, so the expeditions are named here; tests/nepal-page.test.js
   holds the list against the trips' own lengths, so a new month-long climb cannot be missed.
   Each group runs from the lowest summit to the highest, the order of every list on the site.
   Pure and free of the app's language code: the page (NepalPage.jsx) and the build script
   (scripts/generate-html-shells.mjs) both read it. */
export const EXPEDITION_SLUGS = ['ama-dablam', 'himlung-himal', 'manaslu'];

export const isNepalTrip = e => !!e && (e.country === 'Nepal' || e.countryHe === 'נפאל');

export function nepalGroups(trips = []) {
  const open = trips.filter(e => isNepalTrip(e) && e.slug && e.live !== false && !e.teaser && !e.comingSoon);
  const low = (a, b) => (a.elevNum || 0) - (b.elevNum || 0);
  const climbs = open.filter(e => /climb/i.test(e.type || '')).sort(low);
  return {
    treks: open.filter(e => /trek/i.test(e.type || '')).sort(low),
    peaks: climbs.filter(e => !EXPEDITION_SLUGS.includes(e.slug)),
    expeditions: climbs.filter(e => EXPEDITION_SLUGS.includes(e.slug)),
  };
}

/* The group an address asks for: ?g=peaks, or #peaks. '' when it names none of the three.
   The query comes first: it survives whatever an ad platform appends to the address. */
export function groupAsked(search = '', hash = '') {
  const keys = ['treks', 'peaks', 'expeditions'];
  const fromQuery = String(new URLSearchParams(search).get('g') || '').toLowerCase();
  if (keys.includes(fromQuery)) return fromQuery;
  const fromHash = String(hash || '').replace('#', '').toLowerCase();
  return keys.includes(fromHash) ? fromHash : '';
}

/* The page's words, in one place for the page and for the text a reader without JavaScript gets. */
export const NEPAL_COPY = {
  /* Open to search, not in the menu. It went live as a hidden page (owner, 2 Dec 2026: "תפרוס אבל
     שיהיה מוסתר באתר") and he opened it to Google the same night ("זה חשוב, בוא נעשה את זה", then
     "שניהם" on the question). While true this keeps the page out of search the way /trek-match is:
     noindex on the page (NepalPage.jsx) and on its static page, no sitemap line, no structured
     data (generate-html-shells.mjs, generate-sitemap.mjs), and it must then come WITH an
     X-Robots-Tag header on /nepal in vercel.json (tests/nepal-page.test.js holds the two together). */
  hidden: false,
  path: '/nepal',
  heroImg: '/images/cards/EBC.webp',
  h1: 'טרקים וטיפוסים בנפאל',
  sub: 'מאוורסט בייס קמפ ועד פסגת מנסלו: כל המסעות שלנו בהימלאיה, במקום אחד.',
  seoTitle: 'HighAir Expeditions | טרקים וטיפוסים בנפאל',
  seoDesc: 'כל הטרקים והטיפוסים של HighAir בנפאל: אוורסט בייס קמפ, סובב אנאפורנה, סובב מנסלו, איילנד פיק, מרה פיק, לובוצ׳ה פיק, אמא דאבלם, הימלונג הימאל ומנסלו. בחרו את המסע שמתאים לכם.',
  groups: [
    { key: 'treks',       title: 'טרקים',     line: 'מסלולי ההליכה הגדולים של ההימלאיה.' },
    { key: 'peaks',       title: 'פסגות 6,000', line: 'טיפוס לפסגה מעל 6,000 מטר, עם מדריך טיפוס אישי לכל מטפס ביום הפסגה.' },
    { key: 'expeditions', title: 'משלחות',    line: 'משלחות של כחודש להרים הגבוהים: אמא דאבלם, הימלונג הימאל ומנסלו.' },
  ],
  guidesTitle: 'עוד מתלבטים?',
  guidesLine: 'שלושה מדריכים שיעזרו לבחור.',
  guides: ['nepal-best-time-to-trek', 'everest-base-camp-or-annapurna', 'everest-base-camp-trek-cost'],
  allGuides: 'לכל המדריכים במגזין',
};
