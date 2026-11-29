/* The text of the gear article (/blog/kilimanjaro-gear-list, owner, 29 Nov 2026) for everything
   that is not the interactive page: the static page search engines and AI read, the sitemap, and
   BlogPost on the English site. Built from the same data as the page (./kilimanjaro.js, the app's
   own list and guide), so the two can never say different things. */
import KILI from './kilimanjaro.js';

const qty = i => (i.n ? ` (${i.n})` : '');
const count = d => d.sections.reduce((n, s) => n + s.items.length, 0);

/** Hebrew blocks: the list section by section, then the guide's advice, then the layers. */
export function gearContent(d = KILI) {
  const out = [
    { type: 'text', value: `זו רשימת הציוד שהמטפסים של HighAir מקבלים לקראת הטיפוס לקילימנג׳רו: ${count(d)} פריטים בחמש קבוצות, מהנעליים ועד תיק העזרה הראשונה, ולצידה מדריך שמסביר למה כל פריט חשוב ועל מה להקפיד כשקונים אותו.` },
    { type: 'section', value: 'בקצרה: מה לארוז לקילימנג׳רו?' },
    { type: 'list', items: [
      'נעלי טרקים גבוהות עם ממברנת GoreTex, שכבר התאמנתם בהן.',
      'ביגוד בשיטת השכבות: סט תרמי מנדף, פליז וסופטשל, וג׳קט ומכנס אטומים למים.',
      'ללילה של הפסגה: מעיל פוך, כפפות עבות, כובע צמר עבה וגרביים עבות.',
      'שק שינה לטמפרטורת נוחות של מינוס 5 מעלות ותרמיל גב של 35 ליטר.',
      'דרכון בתוקף לחצי שנה, ויזה לטנזניה וביטוח נסיעות.',
    ] },
  ];
  for (const s of d.sections) {
    out.push({ type: 'section', value: s.title });
    out.push({ type: 'list', items: s.items.map(i => `${i.t}${qty(i)}`) });
  }
  out.push({ type: 'section', value: 'מדריך הציוד: מה לחפש בכל פריט' });
  let list = null;
  for (const b of d.guide) {
    if (b.h && !b.newpage) { list = null; out.push({ type: 'section', value: b.h }); }
    if (b.product) {
      if (!list) { list = { type: 'list', items: [] }; out.push(list); }
      list.items.push(`${b.name}: ${b.d}${b.brands ? ` חברות מומלצות: ${b.brands}.` : ''}`);
    }
  }
  out.push({ type: 'section', value: 'שיטת השכבות' });
  for (const b of d.guide.filter(x => x.p)) out.push({ type: 'text', value: b.p });
  for (const b of d.guide.filter(x => x.layers)) {
    out.push({ type: 'list', items: b.items.map(([name, t, , role]) => `${role}, ${name}: ${t}`) });
  }
  out.push({ type: 'cta', text: 'לטיפוס לקילימנג׳רו', textEn: 'Kilimanjaro Expedition', href: '/expedition/kilimanjaro' });
  return out;
}

/** English blocks for BlogPost on the English site: the list as the app's English customers get it. */
export function gearContentEn(d = KILI) {
  const out = [
    { type: 'text', value: `This is the packing list HighAir climbers get before Kilimanjaro: ${count(d)} items in five groups, from boots to the first aid kit. The interactive version, with a checklist and a guide to every item, is on our Hebrew site; the printable list is below.` },
  ];
  for (const s of d.sectionsEn || []) {
    out.push({ type: 'section', value: s.title });
    out.push({ type: 'list', items: s.items });
  }
  out.push({ type: 'cta', text: 'לטיפוס לקילימנג׳רו', textEn: 'Kilimanjaro Expedition', href: '/expedition/kilimanjaro' });
  return out;
}

export const GEAR_ITEMS = count(KILI);
