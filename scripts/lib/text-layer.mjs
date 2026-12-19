/* text-layer.mjs: each static shell's page TEXT, for readers that do not run
   JavaScript.

   The site renders in the browser. Measured 24 Oct 2026: GPTBot, ClaudeBot and
   PerplexityBot fetching /expedition/kilimanjaro got the title, one JSON-LD
   block and 6 visible words. AI answer engines had nothing to read or cite.
   Google renders the JavaScript and was fine; nobody else was.

   So every shell now carries the page's own text as plain semantic HTML
   (h1, h2, p, ul) inside #root, built from the SAME data files the React page
   renders: mockData, faqData, blogData. Nothing here is written for robots and
   nothing differs from what a visitor reads. It is visually hidden with the
   standard screen-reader-only pattern (not display:none, which many text
   extractors skip), takes no space, and React replaces it on its first render,
   so no visitor ever sees it and nothing on screen moves.

   Pure functions only: generate-html-shells.mjs does the file writing, and
   tests/text-layer.test.js checks the output. */

import { isNewsPost } from '../../src/data/blogData.js';

export const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const p  = s => (s ? `<p>${esc(s)}</p>` : '');
const h2 = s => (s ? `<h2>${esc(s)}</h2>` : '');
const ul = items => {
  const li = (items || []).filter(Boolean).map(x => `<li>${esc(typeof x === 'string' ? x : (x.text || x.value || ''))}</li>`).join('');
  return li ? `<ul>${li}</ul>` : '';
};

/* Off-screen but present: the sr-only pattern. Absolute, so it never takes
   space next to the pre-hero (#ha-pre) or shifts anything. */
export function wrapText(inner) {
  if (!inner) return '';
  return '<div id="ha-text" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;'
    + 'overflow:hidden;clip:rect(0,0,0,0);white-space:normal;border:0">' + inner + '</div>';
}

const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;

/* A trip page, in the order the page shows it. faq = the list the page uses
   (FAQ_BY_SLUG[slug].he, else makeDefaultFaq). */
export function expeditionText(exp, faq = []) {
  if (!exp) return '';
  const facts = [
    exp.countryHe && `מדינה: ${exp.countryHe}`,
    exp.elev && `גובה הפסגה: ${exp.elev}`,
    exp.days && `משך: ${exp.days}`,
    exp.diffHe && `רמת קושי: ${exp.diffHe}`,
    exp.priceStr && `מחיר: החל מ-${exp.priceStr}`,
    Number.isFinite(exp.successRate) && `אחוזי הצלחה: ${exp.successRate}%`,
    exp.seasons?.length && `עונות מומלצות: ${exp.seasons.join(', ')}`,
  ].filter(Boolean);
  const days = (exp.itinerary || []).map(d =>
    `<h3>${esc(`יום ${d.day}: ${d.title || ''}`)}</h3>${p(d.desc)}${d.accommodation ? p(`לינה: ${d.accommodation}`) : ''}`).join('');
  const safari = (exp.safariItinerary || []).map(d =>
    `<h3>${esc(`ספארי, יום ${d.day}: ${d.title || ''}`)}</h3>${p(d.desc)}`).join('');
  /* a private trip (the safaris): its season and the price by number of travellers */
  const prices = exp.prices?.length ? h2('תאריכים ומחירים') + p(exp.seasonNote) + ul(exp.prices.map(([n, usd]) => `${n} משתתפים: $${usd} לאדם`)) + p(exp.priceNote) : '';
  const qa = (faq || []).filter(f => f?.q && f?.a).map(f => `<h3>${esc(f.q)}</h3>${p(f.a)}`).join('');
  const reviews = (exp.reviews || []).map(r => `<blockquote>${p(r.text)}<p>${esc(r.name)}${r.date ? `, ${esc(r.date)}` : ''}</p></blockquote>`).join('');
  return '<article>'
    + `<h1>${esc(exp.nameHe || exp.name)}</h1>`
    + p(exp.tagline) + p(exp.desc)
    + (facts.length ? h2('פרטי המסע') + ul(facts) : '')
    + (exp.highlights?.length ? h2('נקודות שיא') + ul(exp.highlights) : '')
    + (days ? h2('תוכנית המסע יום אחר יום') + days : '')
    + (safari ? h2('תוכנית הספארי') + safari : '')
    + prices
    + (exp.included?.length ? h2('מה כלול') + ul(exp.included) : '')
    + (exp.notIncluded?.length ? h2('מה לא כלול') + ul(exp.notIncluded) : '')
    + (exp.safety?.length ? h2('בטיחות') + ul(exp.safety) : '')
    + (exp.importantToNote?.length ? h2('חשוב לדעת') + ul(exp.importantToNote) : '')
    + (qa ? h2('שאלות נפוצות') + qa : '')
    + (reviews ? h2('מה אומרים המטיילים') + reviews : '')
    + `<p>${link(`/book/${exp.slug}`, 'לתיאום שיחת ייעוץ על המסע')}</p>`
    + '</article>';
}

/* The same trip in English, for the en. host's shell: the fields the React page
   shows there (exp.*En, falling back as ExpeditionDetail.jsx does). */
const TRIP_LABELS = {
  en: { country: 'Country', elev: 'Summit elevation', dur: 'Duration', price: 'Price: from', rate: 'Success rate', seasons: 'Recommended seasons', day: 'Day', acc: 'Accommodation', safariDay: 'Safari, day', details: 'Trip details', hl: 'Highlights', itin: 'Day-by-day itinerary', safari: 'Safari itinerary', inc: "What's included", notInc: "What's not included", note: 'Good to know', faq: 'Frequently asked questions', call: 'Ask us about this trip' },
  de: { country: 'Land', elev: 'Gipfelhöhe', dur: 'Dauer', price: 'Preis: ab', rate: 'Erfolgsquote', seasons: 'Empfohlene Reisezeiten', day: 'Tag', acc: 'Unterkunft', safariDay: 'Safari, Tag', details: 'Reisedetails', hl: 'Highlights', itin: 'Reiseverlauf Tag für Tag', safari: 'Safari-Reiseverlauf', inc: 'Was ist inklusive', notInc: 'Was ist nicht inklusive', note: 'Gut zu wissen', faq: 'Häufige Fragen', call: 'Fragen Sie uns zu dieser Reise' },
  es: { country: 'País', elev: 'Altitud de la cumbre', dur: 'Duración', price: 'Precio: desde', rate: 'Tasa de éxito', seasons: 'Temporadas recomendadas', day: 'Día', acc: 'Alojamiento', safariDay: 'Safari, día', details: 'Datos del viaje', hl: 'Lo más destacado', itin: 'Itinerario día a día', safari: 'Itinerario del safari', inc: 'Qué incluye', notInc: 'Qué no incluye', note: 'Importante saber', faq: 'Preguntas frecuentes', call: 'Pregúntanos por este viaje' },
};

/* The foreign-language trip text: English fields (fooEn), or with lang 'de' /
   'es' the fooDe / fooEs fields (src/data/tripI18n.js), falling back to English. */
export function expeditionTextEn(exp, faq = [], lang = 'en') {
  if (!exp) return '';
  const L = TRIP_LABELS[lang] || TRIP_LABELS.en;
  const S = { de: 'De', es: 'Es' }[lang];
  const f = k => (S && exp[k + S]) || exp[k + 'En'];
  const facts = [
    exp.country && `${L.country}: ${exp.country}`,
    exp.elev && `${L.elev}: ${exp.elev}`,
    (f('days') || exp.days) && `${L.dur}: ${f('days') || exp.days}`,
    exp.priceStr && `${L.price} ${exp.priceStr}`,
    Number.isFinite(exp.successRate) && `${L.rate}: ${exp.successRate}%`,
    f('seasons')?.length && `${L.seasons}: ${f('seasons').join(', ')}`,
  ].filter(Boolean);
  const days = (f('itinerary') || []).map(d =>
    `<h3>${esc(`${L.day} ${d.day}: ${d.title || ''}`)}</h3>${p(d.desc)}${d.accommodation ? p(`${L.acc}: ${d.accommodation}`) : ''}`).join('');
  const safari = (f('safariItinerary') || []).map(d =>
    `<h3>${esc(`${L.safariDay} ${d.day}: ${d.title || ''}`)}</h3>${p(d.desc)}`).join('');
  const qa = (faq || []).filter(x => x?.q && x?.a).map(x => `<h3>${esc(x.q)}</h3>${p(x.a)}`).join('');
  return '<article>'
    + `<h1>${esc(f('name') || exp.name)}</h1>`
    + p(f('desc'))
    + (facts.length ? h2(L.details) + ul(facts) : '')
    + (f('highlights')?.length ? h2(L.hl) + ul(f('highlights')) : '')
    + (days ? h2(L.itin) + days : '')
    + (safari ? h2(L.safari) + safari : '')
    + (f('included')?.length ? h2(L.inc) + ul(f('included')) : '')
    + (f('notIncluded')?.length ? h2(L.notInc) + ul(f('notIncluded')) : '')
    + (f('importantToNote')?.length ? h2(L.note) + ul(f('importantToNote')) : '')
    + (qa ? h2(L.faq) + qa : '')
    /* Abroad there is no call booking (owner, 5 Nov 2026): the link leads to the contact form */
    + `<p>${link('/contact', L.call)}</p>`
    + '</article>';
}

/* A blog post, block by block, as BlogPost.jsx renders them. Only news shows
   its date (isNewsPost in blogData.js), so only news carries it here. */
export function blogText(post) {
  if (!post) return '';
  const blocks = (post.content || []).map(b => {
    switch (b.type) {
      case 'text':       return p(b.value);
      case 'section':    return h2(b.value);
      case 'heading':    return `<h3>${esc(b.value)}</h3>`;
      case 'subheading': return `<h3>${esc(b.value)}</h3>`;
      case 'list':       return ul(b.items);
      case 'callout':    return `<aside>${b.title ? `<p><strong>${esc(b.title)}</strong></p>` : ''}${p(b.value)}${ul(b.items)}</aside>`;
      case 'image':      return !b.pending && (b.caption || b.alt) ? `<figure><figcaption>${esc(b.caption || b.alt)}</figcaption></figure>` : '';
      case 'video':
      case 'collage':
      case 'diagram':    return b.caption ? `<figure><figcaption>${esc(b.caption)}</figcaption></figure>` : '';
      case 'stops':      return (b.items || []).map(x => `<h3>${esc(x.title)}${x.tag ? `, ${esc(x.tag)}` : ''}</h3>${p(x.text)}`).join('');
      case 'cta':        return b.href ? `<p>${link(b.href, b.text || b.href)}</p>` : '';
      case 'extlink':    return b.href ? `<p>${link(b.href, b.text || b.title || b.href)}</p>` : '';
      default:           return '';
    }
  }).join('');
  return '<article>'
    + `<h1>${esc(post.headline || post.title)}</h1>`
    + p([isNewsPost(post) && post.dateHe].filter(Boolean).join(', '))
    + p(post.excerpt)
    + blocks
    + '</article>';
}

/* A listing page (/treks, /climbs, /courses): what it is, then every trip with its facts. */
export function listingText({ h1, sub, exps = [] }) {
  const items = exps.map(e => `<li>${link(`/expedition/${e.slug}`, e.nameHe || e.name)}`
    + `${[e.countryHe, e.elev, e.days, e.priceStr && `החל מ-${e.priceStr}`].filter(Boolean).map(x => `, ${esc(x)}`).join('')}</li>`).join('');
  return `<article><h1>${esc(h1)}</h1>${p(sub)}${items ? `<ul>${items}</ul>` : ''}</article>`;
}

/* The same for a page of a foreign site: a heading, what the page is, and (on the listing pages) the
   trips by the names that site shows. The Hebrew listing above carries Hebrew words, so it is not
   reused. A page with no trips is the heading and the sentence alone. */
export function plainText({ h1, sub, items = [] }) {
  const list = items.map(x => `<li>${link(x.href, x.name)}</li>`).join('');
  return `<article><h1>${esc(h1)}</h1>${p(sub)}${list ? `<ul>${list}</ul>` : ''}</article>`;
}

/* The blog index: what it is, then every post with its excerpt. */
export function blogListText({ h1, sub, posts = [] }) {
  const items = posts.map(x => `<li>${link(`/blog/${x.slug}`, x.title)}${x.excerpt ? `: ${esc(x.excerpt)}` : ''}</li>`).join('');
  return `<article><h1>${esc(h1)}</h1>${p(sub)}${items ? `<ul>${items}</ul>` : ''}</article>`;
}

/* The About page, in the order it shows: the founder's story, the team, and
   the monthly birthday gifts for children with cancer. */
export function aboutText({ h1, sub, caption, story = [], sign, teamTitle, team = [], givingTitle, givingText }) {
  const members = team.map(m => `<h3>${esc(m.name)}${m.role ? `, ${esc(m.role)}` : ''}</h3>${p(m.bio)}`).join('');
  return '<article>'
    + `<h1>${esc(h1)}</h1>` + p(sub)
    + (caption ? `<figure><figcaption>${esc(caption)}</figcaption></figure>` : '')
    + story.map(x => p(x)).join('') + (sign ? p(sign.replace(/\n/g, ' ')) : '')
    + (members ? h2(teamTitle) + members : '')
    + (givingText ? h2(givingTitle) + p(givingText) : '')
    + '</article>';
}

/* The app page (/app), in the order it shows: what the app is, the stores,
   what it does, how to start, the FAQ. `t` is APP_PAGE.he (src/data/appData.js). */
export function appText(t, { appStore, googlePlay } = {}) {
  if (!t) return '';
  const stores = [appStore && link(appStore, 'App Store'), googlePlay && link(googlePlay, 'Google Play')].filter(Boolean);
  const features = (t.features || []).map(f => `<h3>${esc(f.title)}</h3>${p(f.text)}`).join('');
  const steps = (t.steps || []).map(s => `<li>${esc(s.title)}: ${esc(s.text)}</li>`).join('');
  const qa = (t.faq || []).filter(f => f?.q && f?.a).map(f => `<h3>${esc(f.q)}</h3>${p(f.a)}`).join('');
  return '<article>'
    + `<h1>${esc(t.h1)}</h1>` + p(t.sub) + p(t.note)
    + (stores.length ? `<p>${stores.join(' · ')}</p>` : '')
    + (features ? h2(t.featuresTitle) + features : '')
    + (steps ? h2(t.stepsTitle) + `<ol>${steps}</ol>` : '')
    + (qa ? h2('שאלות נפוצות') + qa : '')
    + '</article>';
}

/* The homepage: who we are, every trip, and the guides. */
export function homeText({ description, exps = [], posts = [], stats = [] }) {
  const group = (title, list) => list.length ? h2(title) + `<ul>${list.map(e =>
    `<li>${link(`/expedition/${e.slug}`, e.nameHe || e.name)}${[e.countryHe, e.elev, e.days].filter(Boolean).map(x => `, ${esc(x)}`).join('')}</li>`).join('')}</ul>` : '';
  const guides = posts.length ? h2('מדריכים וכתבות') + `<ul>${posts.map(x => `<li>${link(`/blog/${x.slug}`, x.title)}</li>`).join('')}</ul>` : '';
  /* the stats bar's figures, as the page shows them (src/data/siteStats.js) */
  const figures = stats.length ? `<ul>${stats.map(([n, label]) => `<li><strong>${esc(n)}</strong> ${esc(label)}</li>`).join('')}</ul>` : '';
  return '<article><h1>HighAir Expeditions</h1>' + p(description) + figures
    + group('טיפוסי הרים', exps.filter(e => /climb/i.test(e.type || '')))
    + group('טרקים', exps.filter(e => /trek/i.test(e.type || '')))
    + group('קורס טיפוס הרים', exps.filter(e => /course/i.test(e.type || '')))
    + group('ספארי', exps.filter(e => /safari/i.test(e.type || '')))
    + guides + '</article>';
}
