/* The magazine by destination (owner, 30 Nov 2026: "במגזין לעשות קטגוריה של כל יעד וכל הדברים שלו
   בפנים שיהיה מרוכז כמו קילימנג׳רו למשל ואז כל הדברים שרלוונטים אליו", "במקום המדריכים", then
   "כן מעולה" to: Nepal as one section, every other destination its own, news and diaries also under
   their destination, and the two guides that belong to no destination under "הכנה למסע").

   blogData.js keeps each post's category as it was ("מדריכים", "חדשות", "יומן מסע"): the page
   shells, the structured data and the foreign sites read it. This file only says where a post sits
   in the magazine. A new guide needs a line in POST_DEST, or it shows under "All" alone
   (tests/blog-sections.test.js fails until it has one). */
import { postField, postInLang } from './blogLang.js';

/* In the order the chips show. Names as the site's menu writes them (navData). */
export const DESTINATIONS = [
  { key: 'kilimanjaro', he: 'קילימנג׳רו',  en: 'Kilimanjaro',         de: 'Kilimandscharo',      es: 'Kilimanjaro' },
  { key: 'nepal',       he: 'נפאל',         en: 'Nepal',               de: 'Nepal',               es: 'Nepal' },
  { key: 'aconcagua',   he: 'אקונקגואה',    en: 'Aconcagua',           de: 'Aconcagua',           es: 'Aconcagua' },
  { key: 'elbrus',      he: 'אלברוס',       en: 'Elbrus',              de: 'Elbrus',              es: 'Elbrus' },
  { key: 'kazbek',      he: 'קזבק',         en: 'Kazbek',              de: 'Kasbek',              es: 'Kazbek' },
  { key: 'ethiopia',    he: 'אתיופיה',      en: 'Ethiopia',            de: 'Äthiopien',           es: 'Etiopía' },
  { key: 'balkans',     he: 'פסגות הבלקן',  en: 'Peaks of the Balkans', de: 'Peaks of the Balkans', es: 'Peaks of the Balkans' },
  { key: 'olympus',     he: 'אולימפוס',     en: 'Olympus',             de: 'Olymp',               es: 'Olimpo' },
  { key: 'lenin',       he: 'לנין פיק',     en: 'Lenin Peak',          de: 'Pik Lenin',           es: 'Pico Lenin' },
  { key: 'sinai',       he: 'סיני',         en: 'Sinai',               de: 'Sinai',               es: 'Sinaí' },
];
export const PREP = { key: 'prep', he: 'הכנה למסע', en: 'Preparation', de: 'Vorbereitung', es: 'Preparación' };

/* Every guide, and the news and diaries that belong to a destination. A news post about nowhere we
   go (Nimsdai on Broad Peak, in Pakistan) has no line and stays under News. */
export const POST_DEST = {
  /* Kilimanjaro and Tanzania */
  'kilimanjaro-climbing-guide': 'kilimanjaro',
  'kilimanjaro-best-time-to-climb': 'kilimanjaro',
  'kilimanjaro-routes-compared': 'kilimanjaro',
  'kilimanjaro-climb-cost-guide': 'kilimanjaro',
  'kilimanjaro-gear-list': 'kilimanjaro',
  'kosher-kilimanjaro-shabbat-guide': 'kilimanjaro',
  'tanzania-visa-guide': 'kilimanjaro',
  'tanzania-vaccinations-guide': 'kilimanjaro',
  'tanzania-currency-money-guide': 'kilimanjaro',
  'tanzania-day-trips': 'kilimanjaro',
  /* Nepal: the treks, the peaks, the expeditions, the visa, Everest */
  'everest-base-camp-trek-guide': 'nepal',
  'everest-base-camp-or-annapurna': 'nepal',
  'everest-base-camp-trek-cost': 'nepal',
  'nepal-best-time-to-trek': 'nepal',
  'everest-base-camp-gear-list': 'nepal',
  'annapurna-circuit-trek-guide': 'nepal',
  'manaslu-circuit-trek-guide': 'nepal',
  'mera-peak-climbing-guide': 'nepal',
  'island-peak-climbing-guide': 'nepal',
  'lobuche-peak-climbing-guide': 'nepal',
  'ama-dablam-climbing-guide': 'nepal',
  'himlung-himal-climbing-guide': 'nepal',
  'manaslu-expedition-guide': 'nepal',
  'nepal-visa-guide': 'nepal',
  'everest-base-camp-gokyo-diary': 'nepal',
  'tali-varshavsky-ama-dablam-second-israeli-woman': 'nepal',
  'ama-dablam-camp-2-rescue-life-or-summit': 'nepal',
  'tomer-bassan-mera-peak': 'nepal',
  'nepal-flood-2026-trekking-season': 'nepal',
  'rustam-nabiev-everest-arms-only': 'nepal',
  'kristin-harila-everest-triple-crown': 'nepal',
  'kami-rita-32-everest-summit-2026': 'nepal',
  /* the others */
  'aconcagua-climbing-guide': 'aconcagua',
  'aconcagua-gear-list': 'aconcagua',
  'elbrus-climbing-guide': 'elbrus',
  'kazbek-climbing-guide': 'kazbek',
  'ethiopia-simien-trek-guide': 'ethiopia',
  'peaks-of-the-balkans-trek-guide': 'balkans',
  'peaks-of-the-balkans-diary': 'balkans',
  'olympus-climbing-guide': 'olympus',
  'lenin-peak-climbing-guide': 'lenin',
  'sinai-high-mountain-trek-guide': 'sinai',
  /* no one destination */
  'trek-training-guide': 'prep',
  'seven-summits-guide': 'prep',
  'elbrus-kazbek-or-kilimanjaro': 'prep',
};

const GUIDES = 'מדריכים';
const SECTION = Object.fromEntries([...DESTINATIONS, PREP].map(s => [s.key, s]));
const nameIn = (s, lang) => s?.[lang] || s?.en || s?.he || '';

/** The destination (or 'prep') a post sits under, '' when none. */
export const postSection = post => POST_DEST[post?.slug] || '';

/** Is the post under this chip? A destination or 'prep', else one of the other categories. */
export function inSection(post, key) {
  if (key === 'all') return true;
  if (SECTION[key]) return postSection(post) === key;
  return post?.category === key && post.category !== GUIDES;
}

/** The label on a post's card: a guide's destination, otherwise its own category. */
export function postBadge(post, lang) {
  if (post?.category === GUIDES && SECTION[postSection(post)]) return nameIn(SECTION[postSection(post)], lang);
  return postField(post, 'category', lang);
}

/** The chips: All, each destination that has a post on this site, Preparation, then News and the
    diaries (any category other than the guides), each only when it has a post. */
export function magazineSections(posts, lang, allLabel) {
  const has = key => posts.some(p => inSection(p, key));
  const others = [...new Set(posts.map(p => p.category).filter(c => c && c !== GUIDES))]
    .sort((a, b) => (b === 'חדשות') - (a === 'חדשות'));   // News before the diaries
  return [
    { key: 'all', label: allLabel },
    ...[...DESTINATIONS, PREP].filter(s => has(s.key)).map(s => ({ key: s.key, label: nameIn(s, lang) })),
    ...others.map(c => ({ key: c, label: postField(posts.find(p => p.category === c), 'category', lang) || c })),
  ];
}

/** Up to three posts to read next, of the same category as before (News shows News). A guide
    shows its own destination's guides first: a Kilimanjaro guide, the other Kilimanjaro guides. */
export function relatedPosts(post, posts, lang, n = 3) {
  const sameCat = posts.filter(p => p.slug !== post?.slug && postInLang(p, lang) && p.category === post?.category);
  if (post?.category !== GUIDES) return sameCat.slice(0, n);
  const sec = postSection(post);
  const own = sec ? sameCat.filter(p => postSection(p) === sec) : [];
  return [...own, ...sameCat.filter(p => !own.includes(p))].slice(0, n);
}
