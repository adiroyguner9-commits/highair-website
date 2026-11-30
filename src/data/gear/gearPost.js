/* The text of a gear article (owner, 29 Nov 2026) for everything that is not the interactive page:
   the static page search engines and AI read, the sitemap, and BlogPost on the English site.
   Built from the same data as the page (./gearArticles.js, the app's own lists and guides), so the
   two can never say different things. */
import { GEAR_ARTICLES } from './gearArticles.js';

const qty = i => (i.n ? ` (${i.n})` : '');
export const gearCount = d => d.sections.reduce((n, s) => n + s.items.length, 0);

/** Hebrew blocks: a short answer, the list section by section, the guide's advice, the layers. */
export function gearContent(dest = 'kilimanjaro') {
  const a = GEAR_ARTICLES[dest], d = a.data;
  const out = [
    ...a.intro.map(value => ({ type: 'text', value })),
    { type: 'section', value: `בקצרה: מה לארוז ל${a.tripName.replace(/^ה/, '')}?` },
    { type: 'list', items: a.summary },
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
  out.push({ type: 'cta', text: a.tripLabel, textEn: `${a.nameEn} with HighAir`, href: a.trip });
  if (a.faq) {
    out.push({ type: 'section', value: 'שאלות נפוצות' });
    for (const [q, ans] of a.faq) out.push({ type: 'heading', value: q }, { type: 'text', value: ans });
  }
  return out;
}

/** English blocks for BlogPost on the English site: the list as the app's English customers get it. */
export function gearContentEn(dest = 'kilimanjaro') {
  const a = GEAR_ARTICLES[dest], d = a.data;
  const out = [
    { type: 'text', value: `This is the packing list HighAir ${dest === 'ebc' ? 'trekkers' : 'climbers'} get before ${a.nameEn}: ${gearCount(d)} items in five groups, from boots to the first aid kit. The interactive version, with a checklist and a guide to every item, is on our Hebrew site.` },
  ];
  for (const s of d.sectionsEn || []) {
    out.push({ type: 'section', value: s.title });
    out.push({ type: 'list', items: s.items });
  }
  out.push({ type: 'cta', text: a.tripLabel, textEn: `${a.nameEn} with HighAir`, href: a.trip });
  return out;
}

export const GEAR_ITEMS = gearCount(GEAR_ARTICLES.kilimanjaro.data);
export const gearItems = dest => gearCount(GEAR_ARTICLES[dest].data);
