/**
 * Single source of truth for destination → Hebrew name + booking slug.
 *
 * Everything customer-facing (booking confirmation, nudge, follow-up, deposit)
 * MUST show the destination in Hebrew (e.g. "טיפוס לקילימנג׳רו", never
 * "Kilimanjaro"). Import destHe()/destInfo() from here so the wording can never
 * drift between messages again.
 */
export const DEST = {
  'Kilimanjaro':       { he: 'טיפוס לקילימנג׳רו',            en: 'Kilimanjaro', slug: 'kilimanjaro' },
  'Kilimanjaro Kosher':{ he: 'קילימנג׳רו לשומרי מסורת',      en: 'Kilimanjaro (Religious)', slug: 'kilimanjaro-kosher' },
  'Elbrus':            { he: 'טיפוס לאלברוס',                en: 'Elbrus', slug: 'elbrus' },
  'Aconcagua':         { he: 'טיפוס לאקונקגואה',             en: 'Aconcagua', slug: 'aconcagua' },
  'Kazbek':            { he: 'טיפוס לקזבק',                  en: 'Kazbek', slug: 'kazbek' },
  'Olympus':           { he: 'טיפוס לאולימפוס',              en: 'Mount Olympus', slug: 'olympus' },
  'Peaks of Balkan':   { he: 'טרק פסגות הבלקן',              en: 'Peaks of the Balkans trek', slug: 'peaks-of-balkan' },
  'Scardus':           { he: 'טרק רכס הסקארדוס',             en: 'Scardus Ridge trek', slug: 'scardus' },
  'Annapurna':         { he: 'טרק סובב אנאפורנה',            en: 'Annapurna Circuit trek', slug: 'annapurna' },
  'Manaslu':           { he: 'טרק סובב מנסלו',               en: 'Manaslu Circuit trek', slug: 'manaslu-circuit' },
  'Manaslu Climb':     { he: 'טיפוס למנסלו',                 en: 'Manaslu expedition', slug: 'manaslu' },
  'Everest Base Camp': { he: 'טרק אוורסט בייס קמפ וגוקיו',   en: 'Everest Base Camp & Gokyo trek', slug: 'everest-base-camp' },
  'Lobuche Peak':      { he: 'טיפוס ללובוצ׳ה פיק',           en: 'Lobuche Peak', slug: 'lobuche-peak' },
  'Island Peak':       { he: 'טיפוס לאיילנד פיק',            en: 'Island Peak', slug: 'island-peak' },
  'Mera Peak':         { he: 'טיפוס למרה פיק',               en: 'Mera Peak', slug: 'mera-peak' },
  'Lenin Peak':        { he: 'טיפוס ללנין פיק',              en: 'Lenin Peak', slug: 'lenin-peak' },
  'Ama Dablam':        { he: 'טיפוס לאמא דאבלם',             en: 'Ama Dablam', slug: 'ama-dablam' },
  'Himlung':           { he: 'טיפוס להימלונג הימאל',         en: 'Himlung Himal', slug: 'himlung-himal' },
  'Mount Kenya':       { he: 'טיפוס להר קניה',               en: 'Mount Kenya', slug: 'mount-kenya' },
  'Rwenzori':          { he: 'טיפוס להרי הרוונזורי',         en: 'Rwenzori', slug: 'rwenzori' },
  'Ethiopia':          { he: 'טרק הרי סימיאן ומדבר דנקיל',   en: 'Ethiopia (Simien & Danakil)', slug: 'ethiopia' },
  'Swiss Alps':        { he: 'קורס טיפוס אלפיני בשוויץ',     en: 'Swiss Alps alpine course', slug: 'swiss-alps' },
  /* The three "coming soon" pages (owner, 20 Dec 2026: every destination on the site, coming soon
     included, "כי נכנסים שם לידים"): a waitlist lead is stored by its key, like any other. */
  'Mont Blanc':        { he: 'טיפוס למון בלאן',              en: 'Mont Blanc', slug: 'mont-blanc' },
  'Mestia Ushguli':    { he: 'טרק מסטיה אושגולי',            en: 'Mestia to Ushguli trek', slug: 'mestia-ushguli' },
  'Toubkal':           { he: 'טיפוס לטובקאל',                en: 'Mount Toubkal', slug: 'toubkal' },
  // Canonical destinations without a classic expedition page — mapped so the
  // customer messages + staff pushes always show Hebrew, never "Sinai"/"Israel".
  // /book/sinai is a real pinned booking page (navData has the slug); the other
  // three slugs fall back to the generic /book behavior, same as before.
  'Sinai':             { he: 'טרק להר הגבוה בסיני',          en: 'Sinai', slug: 'sinai' },
  'Israel':            { he: 'טיולים בישראל',                en: 'Israel tours', slug: 'israel' },
  'Safari':            { he: 'ספארי בטנזניה',                en: 'Tanzania safari', slug: 'safari' },
  'Safari 3 Days':     { he: 'ספארי 3 ימים',                 en: 'Safari (3 days)', slug: 'safari-3-days' },
  'Safari 5 Days':     { he: 'ספארי 5 ימים',                 en: 'Safari (5 days)', slug: 'safari-5-days' },
  'Safari 6 Days':     { he: 'ספארי 6 ימים ונהר המארה',      en: 'Safari (6 days, Mara River)', slug: 'safari-6-days' },
  'Safari 6 Days Calving': { he: 'ספארי 6 ימים בעונת ההמלטות', en: 'Safari (6 days, calving season)', slug: 'safari-6-days-calving' },
  'Safari 7 Days':     { he: 'ספארי 7 ימים ונהר המארה',      en: 'Safari (7 days, Mara River)', slug: 'safari-7-days' },
  'Safari 7 Days Calving': { he: 'ספארי 7 ימים בעונת ההמלטות', en: 'Safari (7 days, calving season)', slug: 'safari-7-days-calving' },
};

// Keyword fallback shared by destKey/destInfo (e.g. "Climb to Kilimanjaro", "קילימנג׳רו קיץ").
const KW = [
  ['קילימנ', 'Kilimanjaro'], ['kilimanjaro', 'Kilimanjaro'], ['אלברו', 'Elbrus'], ['elbrus', 'Elbrus'],
  ['אקונקגוא', 'Aconcagua'], ['aconcagua', 'Aconcagua'], ['קזבק', 'Kazbek'], ['kazbek', 'Kazbek'],
  ['אולימפוס', 'Olympus'], ['olympus', 'Olympus'], ['בלקן', 'Peaks of Balkan'], ['balkan', 'Peaks of Balkan'],
  ['אנאפורנ', 'Annapurna'], ['annapurna', 'Annapurna'], ['מנסלו', 'Manaslu'], ['מנאסלו', 'Manaslu'], ['manaslu', 'Manaslu'],
  ['אוורסט', 'Everest Base Camp'], ['everest', 'Everest Base Camp'], ['לובוצ', 'Lobuche Peak'], ['lobuche', 'Lobuche Peak'],
  ['איילנד', 'Island Peak'], ['island', 'Island Peak'], ['מרה', 'Mera Peak'], ['mera', 'Mera Peak'],
  ['לנין', 'Lenin Peak'], ['lenin', 'Lenin Peak'], ['סימיאן', 'Ethiopia'], ['אתיופ', 'Ethiopia'], ['ethiopia', 'Ethiopia'],
  ['שוויץ', 'Swiss Alps'], ['שווייץ', 'Swiss Alps'], ['swiss', 'Swiss Alps'], ['switzerland', 'Swiss Alps'],
  ['מון בלאן', 'Mont Blanc'], ['mont blanc', 'Mont Blanc'], ['מסטיה', 'Mestia Ushguli'], ['אושגולי', 'Mestia Ushguli'], ['mestia', 'Mestia Ushguli'], ['ushguli', 'Mestia Ushguli'],
  ['טובקאל', 'Toubkal'], ['toubkal', 'Toubkal'],
  // AFTER the multi-word destinations above, so "קילימנג׳רו וספארי" stays Kilimanjaro.
  ['סיני', 'Sinai'], ['sinai', 'Sinai'], ['ישראל', 'Israel'], ['israel', 'Israel'], ['ספארי', 'Safari'], ['safari', 'Safari'],
];

/* Canonical ENGLISH key for any Expedition value — an English key, the Hebrew
   page name, or a fragment all resolve; '' when truly unknown. submit-lead.js
   normalises through this so the Airtable {Expedition} column holds ONE form
   (the web_v2 pages used to store the Hebrew page title, every other source
   wrote English keys, and the column ended up mixed). */
/* The kosher Kilimanjaro by any of its names. The site's new Hebrew name,
   "טיפוס לקילימנג׳רו לשומרי מסורת", holds the regular trip's whole name, and the
   Lead Center's "Kilimanjaro (Religious)" its English keyword, so both landed on
   regular Kilimanjaro: the form would have stored a kosher lead as a regular one
   (15 Nov 2026). The words are tripKey's (./active-lead.js). */
const RELIGIOUS = /religious|kosher|דתי|שומרי מסורת|חרדי/i;
const religiousOf = (key, exp) => (key === 'Kilimanjaro' && RELIGIOUS.test(exp) ? 'Kilimanjaro Kosher' : key);

export function destKey(expedition) {
  const exp = String(expedition || '').trim();
  if (!exp) return '';
  if (DEST[exp]) return exp;
  // Reverse-match against the Hebrew names (form leads store the Hebrew name).
  for (const [key, v] of Object.entries(DEST)) {
    if (v.he === exp || exp.includes(v.he) || v.he.includes(exp)) return religiousOf(key, exp);
  }
  const low = exp.toLowerCase();
  for (const [k, key] of KW) if (low.includes(k) || exp.includes(k)) return religiousOf(key, exp);
  return '';
}

// A few common Hebrew/keyword variants the Expedition field can arrive as, so an
// English key, the canonical Hebrew name, or a fragment all resolve.
export function destInfo(expedition) {
  const d = DEST[destKey(expedition)];
  if (d) return { he: d.he, slug: d.slug };
  return { he: 'המשלחות שלנו', slug: 'call' };   // truly unknown → generic
}

/* The Hebrew name for display in a message. Falls back to whatever was passed
   (so an unmapped value shows as-is rather than the generic "המשלחות שלנו"). */
export function destHe(expedition) {
  const info = destInfo(expedition);
  return info.slug === 'call' ? (String(expedition || '').trim() || 'HighAir Expeditions') : info.he;
}

/* A safari on its own (19 Dec 2026) is not an expedition and has no mountain: the customer messages
   took their words from the climbs. `expedition` in any form, our key or the Hebrew name. */
export const isSafari = expedition => /^Safari/.test(destKey(expedition));
export const tripIcon = expedition => (isSafari(expedition) ? '🦁' : '🏔️');
/* "שיחה לגבי משלחת: טיפוס לקזבק", "שיחה לגבי ספארי 5 ימים": the call in the customer's calendar */
export const callAbout = name => (isSafari(name) ? `שיחה לגבי ${name}` : `שיחה לגבי משלחת: ${name}`);

/* English name, for the staff email about a lead from abroad (owner, 6 Nov
   2026: "רק לידים מחו״ל באנגלית"). '' when nothing names a known destination
   and the value is Hebrew; an unmapped English value is shown as is. */
export function destEn(expedition) {
  const raw = String(expedition || '').trim();
  const d = DEST[destKey(raw)];
  if (d) return d.en;
  return /[\u0590-\u05FF]/.test(raw) ? '' : raw;
}
