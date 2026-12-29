/**
 * generate-html-shells.mjs
 * Post-build script: generates static HTML files for every expedition, blog post,
 * and Israel trip page so Googlebot sees correct <title> / <meta> on the first
 * crawl - without needing SSR or Puppeteer.
 *
 * Run: node scripts/generate-html-shells.mjs
 * Triggered automatically by the "postbuild" npm script.
 *
 * How it works:
 *   1. Reads dist/index.html (the Vite SPA shell)
 *   2. For each route, replaces the generic title/description/og tags
 *      with route-specific values
 *   3. Writes to dist/{route}/index.html
 *   Vercel serves static files BEFORE the catch-all rewrite,
 *   so these files are served directly to crawlers & link-preview scrapers.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { wrapText, expeditionText, expeditionTextEn, blogText, listingText, blogListText, aboutText, homeText, appText, plainText } from './lib/text-layer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const DIST      = path.join(ROOT, 'dist');
const BASE_URL  = 'https://www.highair-expeditions.com';
/* The English site (en. host) is the same deployment. Its pages are written to
   dist/en/<path>/index.html and served on the en. host by middleware.js, each
   with its own English title, text and canonical. Both versions point at each
   other with hreflang, so Google lists each language for its own searchers
   instead of treating them as duplicates (5 Nov 2026: going international). */
const EN_BASE_URL = 'https://en.highair-expeditions.com';
const EN_DIST     = path.join(DIST, 'en');
/* German and Spanish (de. / es., 5 Nov 2026) work the same way, from
   dist/de and dist/es, for the core pages only (src/website/sites.js). */
const SITES = await import(path.join(ROOT, 'src/website/sites.js'));
const CORE = new Set(SITES.CORE_PATHS);
const LANG_BASE = SITES.BASE_URLS;
const LOCALE = { he: 'he_IL', en: 'en_US', de: 'de_DE', es: 'es_ES' };
const UI = {
  de: JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/ui-de.json'), 'utf8')),
  es: JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/ui-es.json'), 'utf8')),
};
const uiTx = (lng, english) => (UI[lng] && UI[lng][english]) || english;
function hreflangTags(p, only) {
  /* The magazine index exists on every site */
  const langs = only || ['he', 'en', ...(CORE.has(p) || p === '/blog' ? SITES.PARTIAL_LANGS : [])];
  return [
    ...langs.map(l => `<link rel="alternate" hreflang="${l}" href="${LANG_BASE[l]}${p}" />`),
    `<link rel="alternate" hreflang="x-default" href="${BASE_URL}${p}" />`,
  ].join('\n  ');
}
const TODAY_ISO = new Date().toISOString().slice(0, 10);

/* Add n days to a YYYY-MM-DD string, returning YYYY-MM-DD (for Event endDate).
   Done entirely in UTC so a non-UTC build machine can't shift the date by a day. */
function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ── Read the built SPA shell ─────────────────────────────────────────────────

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

/* The template is the homepage, and its <head> preloads the HOME hero poster at
   high priority. Every shell used to inherit it, so a phone opening Kilimanjaro
   or a blog post first fetched 131KB of an image that page never shows
   (measured 24 Oct 2026), ahead of its own. Each shell swaps it for the image
   its own hero paints first, or for nothing. */
const HOME_HERO_PRELOAD = /<link rel="preload" href="\/videos\/hero-home-poster\.jpg"[^>]*>/;
if (!HOME_HERO_PRELOAD.test(template)) {
  throw new Error('generate-html-shells: the home hero preload in index.html changed; update HOME_HERO_PRELOAD');
}
const localImg = src => (src && !/^https?:/.test(src) ? src : '');
/* A phone gets the slice of its hero it can show, a third to a half of the bytes
   (scripts/gen-phone-heroes.mjs, 28 Oct 2026). The shell preloads and paints
   that copy under the same media query usePhoneHero() follows
   (src/website/phoneHero.js), so a phone downloads its hero once, and every
   other screen the original. */
const PHONE_HEROES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/website/phoneHeroes.json'), 'utf8'));
const PHONE_MEDIA = '(max-width: 440px)';
const phoneCopyOf = (src, kind) => PHONE_HEROES[kind]?.[src] || '';
const preloadLink = (src, media) => `<link rel="preload" href="${esc(src)}" as="image" fetchpriority="high"${media ? ` media="${media}"` : ''}>`;
function heroPreload(src, kind) {
  if (!src) return '';
  const phone = phoneCopyOf(src, kind);
  return phone ? preloadLink(phone, PHONE_MEDIA) + preloadLink(src, `not all and ${PHONE_MEDIA}`) : preloadLink(src);
}
/* What ExpeditionDetail paints first in its hero: YouTube has no image of ours,
   a hero video shows its poster, otherwise the hero image. */
const expHeroImage = exp => (exp.videoUrl ? ''
  : exp.heroVideo ? exp.heroVideo.replace('.mp4', '-poster.jpg')
  : localImg(exp.heroImg || exp.img));

/* ── Pre-hero: the first screen before any JavaScript ────────────────────────
   The site renders in the browser: until ~1.2MB of code has downloaded and run,
   the page is blank, and on PageSpeed's mobile profile that put the main image
   at 12-15s (24 Oct 2026). Each shell now carries a static copy of its own
   header bar and hero image, with the same dark overlay, sized like the live
   layout (measured at 360, 412, 800 and 1350px wide), so the browser paints it
   straight from the HTML. React replaces it on its first render; the first
   Suspense fallback repeats it (src/main.jsx, BootFallback) so it never blinks
   out while the page's own chunk loads. Text and buttons stay React's.
   Sizes mirror: HomeV2 + HeroSection (home), ExpeditionDetail (trip),
   WorldExpeditionsPage (list), BlogPost (blog), and the one post with a page of
   its own: the diaries' .bd-hero (diary, diary/diary.css; diary-ev, the Everest diary's own
   gradient, diary/everest.css); the header is 80px everywhere. */
const PRE_HERO_CSS = [
  '.ha-nopre #ha-pre{display:none}',
  '#ha-pre .b{position:fixed;top:0;left:0;right:0;height:80px;background:#fff;z-index:10}',
  '#ha-pre .h{width:100%}',
  /* Home's gap is a SPACER, not a margin: HomeV2 pads <main>, so #root starts at 0;
     a margin would collapse through #root, start it at 80px and make the whole
     page jump on React's first render (CLS 0.008 -> 0.105, measured 24 Oct 2026).
     The blog keeps its margin because BlogPost's own margin collapses the same way. */
  '#ha-pre .sp{height:124px}',
  '#ha-pre .home{height:90vh}',
  '#ha-pre .trip{height:100dvh;min-height:600px}',
  '#ha-pre .list{height:440px}',
  '#ha-pre .blog{margin-top:80px;height:440px}',
  '#ha-pre .diary{margin-top:80px;height:min(78vh,640px);min-height:440px}',
  '#ha-pre .diary-ev{margin-top:80px;height:min(78vh,640px);min-height:440px}',
  '@media (max-width:767.98px){#ha-pre .sp{height:80px}#ha-pre .trip{height:65dvh;min-height:520px}#ha-pre .list{height:340px}#ha-pre .blog{height:300px}}',
].join('');
const PRE_HERO_BG = {
  home: img => `linear-gradient(rgba(10,8,24,.72),rgba(10,8,24,.72)),url(${img}) center/cover no-repeat`,
  trip: img => `linear-gradient(to bottom,rgba(0,0,0,.35),rgba(0,0,0,.65)),url(${img}) center/cover no-repeat,#0A0818`,
  list: img => `linear-gradient(to bottom,rgba(10,8,24,.55),rgba(10,8,24,.78)),url(${img}) center/cover no-repeat`,
  blog: (img, pos) => `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url(${img}) ${pos || 'center'}/cover no-repeat`,
  diary: (img, pos) => `linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.55) 42%,rgba(10,8,24,.08) 78%),url(${img}) ${pos || 'center'}/cover no-repeat`,
  'diary-ev': (img, pos) => `linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.5) 45%,rgba(10,8,24,.05) 80%),url(${img}) ${pos || 'center'}/cover no-repeat`,
};
/* The hero's background sits in the pre-hero's own <style>, so a phone can get
   its copy by media query (main.jsx reads whichever one is on screen). */
const cssSafe = s => String(s).replace(/[<>"{}]/g, '');
function preHeroHtml(kind, img, pos) {
  if (!img || !PRE_HERO_BG[kind]) return '';
  const phone = phoneCopyOf(img, kind);
  const bg = `#ha-pre .h{background:${cssSafe(PRE_HERO_BG[kind](img, pos))}}`
    + (phone ? `@media ${PHONE_MEDIA}{#ha-pre .h{background:${cssSafe(PRE_HERO_BG[kind](phone, pos))}}}` : '');
  return `<div id="ha-pre" aria-hidden="true"><style>${PRE_HERO_CSS}${bg}</style>`
    + `<div class="b"></div>${kind === 'home' ? '<div class="sp"></div>' : ''}`
    + `<div class="h ${kind}"></div></div>`;
}
const EMPTY_ROOT = '<div id="root"></div>';
/* A page with no pre-hero (about, the blog, contact, the legal pages, the booking page, every
   spa.html route) was a blank white screen until the code ran. It now paints the page's shape
   in shimmer at once: the header bar, a title, a line and cards, in the colours of the site's
   skeletons (src/components/web_v2/Skeleton.jsx). React's first render replaces it with the
   same shapes (main.jsx BootFallback), then the page (owner, 21 Dec 2026: a skeleton wherever
   something loads). Plain blocks, no image, so it never becomes the measured largest paint. */
const SKELETON_SHELL = '<div id="ha-sk" aria-hidden="true"><style>'
  + '#ha-sk .b{position:fixed;top:0;left:0;right:0;height:80px;background:#fff;border-bottom:1px solid #ECEAF8;z-index:10}'
  + '#ha-sk i{display:block;border-radius:10px;background:linear-gradient(90deg,#ECEAF8 25%,#F5F3FF 50%,#ECEAF8 75%);background-size:400% 100%;animation:ha-sk 1.6s ease-in-out infinite}'
  + '#ha-sk .lg{position:absolute;top:23px;inset-inline-start:5%;width:130px;height:34px}'
  + '#ha-sk .w{box-sizing:border-box;max-width:1280px;margin:0 auto;padding:140px 5% 0}'
  + '#ha-sk .t{width:40%;height:36px;margin:0 auto 14px}#ha-sk .s{width:58%;height:14px;margin:0 auto 36px}'
  + '#ha-sk .g{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}#ha-sk .c{height:340px;border-radius:16px}'
  + '@media (max-width:767.98px){#ha-sk .w{padding-top:112px}#ha-sk .t{width:70%;height:28px}#ha-sk .s{width:86%}#ha-sk .g{grid-template-columns:1fr}#ha-sk .c:nth-child(n+2){display:none}}'
  + '@keyframes ha-sk{0%{background-position:200% 0}100%{background-position:-200% 0}}'
  + '</style><div class="b"><i class="lg"></i></div><div class="w"><i class="t"></i><i class="s"></i>'
  + '<div class="g"><i class="c"></i><i class="c"></i><i class="c"></i></div></div></div>';
if (!template.includes('<html lang="he" dir="rtl">')) throw new Error('generate-html-shells: <html lang="he" dir="rtl"> not found in index.html (the English shells swap it)');
if (!template.includes(EMPTY_ROOT)) throw new Error('generate-html-shells: <div id="root"></div> not found in index.html');

// ── Helpers ──────────────────────────────────────────────────────────────────

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function truncate(str, max = 155) {
  if (!str) return '';
  str = str.trim().replace(/\s+/g, ' ');
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

function injectMeta(html, { title, description, canonicalPath, image, ogImage, ogType, articleMeta, noIndex, en, alternatesPath, alternateLangs }) {
  /* en: true for English, or a language code ('de', 'es') */
  const lng   = en === true ? 'en' : (en || 'he');
  const url   = `${LANG_BASE[lng] || BASE_URL}${canonicalPath}`;
  const img   = image
    ? (image.startsWith('http') ? image : `${BASE_URL}${image}`)
    : `${BASE_URL}/og-image.jpg`;
  // Dedicated landscape share image (1200x630) for social/AI cards when provided
  const social = ogImage
    ? (ogImage.startsWith('http') ? ogImage : `${BASE_URL}${ogImage}`)
    : img;
  const t = esc(title);
  const d = esc(truncate(description));

  /* Replacements are functions, never strings: a string replacement reads "$2"
     in "$2,900" as a capture group, which cut the Kilimanjaro description off at
     "From " (found 6 Nov 2026). */
  let out = html
    // <title>
    .replace(/<title>[^<]*<\/title>/, () => `<title>${t}</title>`)
    // meta description
    .replace(/(<meta name="description"\s+content=")[^"]*(")/,     (_, a, b) => `${a}${d}${b}`)
    // og tags
    .replace(/(<meta property="og:title"\s+content=")[^"]*(")/,       (_, a, b) => `${a}${t}${b}`)
    .replace(/(<meta property="og:description"\s+content=")[^"]*(")/,  (_, a, b) => `${a}${d}${b}`)
    .replace(/(<meta property="og:url"\s+content=")[^"]*(")/,          (_, a, b) => `${a}${esc(url)}${b}`)
    .replace(/(<meta property="og:image"\s+content=")[^"]*(")/,        (_, a, b) => `${a}${esc(social)}${b}`)
    // twitter tags
    .replace(/(<meta name="twitter:title"\s+content=")[^"]*(")/,       (_, a, b) => `${a}${t}${b}`)
    .replace(/(<meta name="twitter:description"\s+content=")[^"]*(")/,  (_, a, b) => `${a}${d}${b}`)
    .replace(/(<meta name="twitter:image"\s+content=")[^"]*(")/,        (_, a, b) => `${a}${esc(social)}${b}`)
    // canonical
    .replace(/(<link rel="canonical"\s+href=")[^"]*(")/,               (_, a, b) => `${a}${esc(url)}${b}`);

  /* A hidden page (a trip with live:false) stays reachable by its link but out of
     search: the same rule the React page applies once it loads. */
  if (noIndex) {
    out = out.replace(/(<meta name="robots"\s+content=")[^"]*(")/, '$1noindex, follow$2');
  }

  /* English shell: the document's language, direction and locale */
  if (en) {
    out = out
      .replace('<html lang="he" dir="rtl">', `<html lang="${lng}" dir="ltr">`)
      .replace(/(<meta property="og:locale"\s+content=")[^"]*(")/, (_, a, b) => `${a}${LOCALE[lng]}${b}`);
  }

  /* A page that exists in both languages names both (hreflang) */
  if (alternatesPath && !noIndex) {
    out = out.replace('</head>', `  ${hreflangTags(alternatesPath, alternateLangs)}\n</head>`);
  }

  // og:type override (blog posts = "article" for news/social/AI)
  if (ogType) {
    out = out.replace(/(<meta property="og:type"\s+content=")[^"]*(")/, (_, a, b) => `${a}${esc(ogType)}${b}`);
  }

  // Correct the OG image dimensions to landscape when a dedicated share image is used
  if (ogImage) {
    out = out
      .replace(/(<meta property="og:image:width"\s+content=")[^"]*(")/,  `$11200$2`)
      .replace(/(<meta property="og:image:height"\s+content=")[^"]*(")/, `$1630$2`);
  }

  // article: meta tags — injected before </head> so scrapers that skip JS still see them
  if (articleMeta) {
    const tags = [];
    if (articleMeta.publishedTime) tags.push(`<meta property="article:published_time" content="${esc(articleMeta.publishedTime)}" />`);
    if (articleMeta.modifiedTime)  tags.push(`<meta property="article:modified_time" content="${esc(articleMeta.modifiedTime)}" />`);
    tags.push(`<meta property="article:author" content="${esc(articleMeta.author || 'HighAir Expeditions')}" />`);
    if (articleMeta.section)       tags.push(`<meta property="article:section" content="${esc(articleMeta.section)}" />`);
    (articleMeta.tags || []).forEach(tag => tags.push(`<meta property="article:tag" content="${esc(tag)}" />`));
    out = out.replace('</head>', `  ${tags.join('\n  ')}\n</head>`);
  }

  return out;
}

function buildJsonLd(meta) {
  if (!meta.jsonLd) return '';
  return `\n  <script type="application/ld+json">${JSON.stringify(meta.jsonLd, null, 0)}</script>`;
}

/* Extract Q&A pairs that follow a "שאלות נפוצות" / FAQ section, for FAQPage schema.
   Mirrors the runtime logic in BlogPost.jsx so the static shell matches. */
function faqFromContent(content) {
  if (!Array.isArray(content)) return [];
  const kw = ['שאלות נפוצות', 'faq', 'frequently asked'];
  const idx = content.findIndex(b => b.type === 'section' && kw.some(k => (b.value || '').toLowerCase().includes(k)));
  if (idx === -1) return [];
  const pairs = [];
  let q = null;
  for (const b of content.slice(idx + 1)) {
    if (b.type === 'section') break;
    if (b.type === 'heading') q = b.value;
    else if (b.type === 'text' && q) {
      pairs.push({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: b.value } });
      q = null;
    }
  }
  return pairs;
}

function writeShell(routePath, meta, outRoot = DIST) {
  const dir = path.join(outRoot, routePath);
  fs.mkdirSync(dir, { recursive: true });
  let html = injectMeta(template, meta).replace(HOME_HERO_PRELOAD, heroPreload(meta.heroImage, meta.heroKind));
  /* #root starts with the pre-hero (what the eye sees first) and the page's text
     (what a reader without JavaScript gets, see scripts/lib/text-layer.mjs). */
  const rootInner = (meta.preHero || SKELETON_SHELL) + (meta.text || '');
  html = html.replace(EMPTY_ROOT, `<div id="root">${rootInner}</div>`);
  // Inject JSON-LD before </head>
  if (meta.jsonLd) {
    html = html.replace('</head>', `${buildJsonLd(meta)}\n</head>`);
  }
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

// ── Expedition pages ─────────────────────────────────────────────────────────

const { EXPS } = await import(path.join(ROOT, 'src/data/mockData.js'));
const { homeStatsHe } = await import(path.join(ROOT, 'src/data/siteStats.js'));
/* The Organization's Google rating: live at build time when the key is there
   (Vercel builds), else the last known figures (src/data/googleRating.js). */
const { GOOGLE_RATING_FALLBACK, ratingText } = await import(path.join(ROOT, 'src/data/googleRating.js'));
let GOOGLE_RATING = GOOGLE_RATING_FALLBACK;
if (process.env.GOOGLE_PLACES_KEY) {
  try {
    const { fetchGoogleRating } = await import(path.join(ROOT, 'api/google-rating.js'));
    GOOGLE_RATING = await Promise.race([
      fetchGoogleRating(process.env.GOOGLE_PLACES_KEY),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
    ]);
    console.log(`  Google rating: ${GOOGLE_RATING.rating} / ${GOOGLE_RATING.count} (live)`);
  } catch (e) { console.warn(`  Google rating: kept ${GOOGLE_RATING.count} (${e.message})`); }
}
/* The FAQ the trip page shows: its own list, else the default (ExpeditionDetail.jsx). */
const { FAQ_BY_SLUG, makeDefaultFaq, makeDefaultFaqEn, notesWithExperience } = await import(path.join(ROOT, 'src/data/faqData.js'));
const faqFor = exp => (FAQ_BY_SLUG[exp.slug]?.he?.length ? FAQ_BY_SLUG[exp.slug].he : makeDefaultFaq(exp.groupCapacity || 15, exp.experienceHe, exp));
const faqForEn = exp => (FAQ_BY_SLUG[exp.slug]?.en?.length ? FAQ_BY_SLUG[exp.slug].en : makeDefaultFaqEn(exp.groupCapacity || 15, exp.experienceEn, exp));
/* A trip has an English page when it is live and its English copy exists */
const EN_HIDDEN = new Set(['sinai', 'elbrus', 'rwenzori', 'safari-5-days', 'safari-6-days', 'safari-7-days-calving', 'safari-7-days']);   /* = HIDDEN_ON_EN in src/data/expeditionGroups.js */
const hasEnglish = exp => exp.live !== false && !EN_HIDDEN.has(exp.slug) && Boolean(exp.seoTitleEn && exp.descEn);
let expCount = 0;
let enCount = 0;
let foreignCount = 0;
for (const exp of EXPS) {
  if (!exp.slug || exp.teaser) continue;   // teaser cards have no detail page

  const expUrl   = `${BASE_URL}/expedition/${exp.slug}`;
  const expImage = exp.img ? (exp.img.startsWith('http') ? exp.img : `${BASE_URL}${exp.img}`) : `${BASE_URL}/og-image.jpg`;

  // aggregateRating must reflect REAL reviews shown on the page (Google policy) -
  // compute honestly from exp.reviews, emit nothing when there are none.
  const expReviews = exp.reviews || [];
  const expAvgRating = expReviews.length
    ? Number((expReviews.reduce((s, r) => s + (r.rating || 0), 0) / expReviews.length).toFixed(1))
    : null;

  // Build rich JSON-LD for GEO / AI discoverability
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type':       ['TouristTrip', 'Product'],
        '@id':         expUrl,
        name:          exp.nameEn  || exp.name || exp.nameHe,
        description:   exp.descEn  || exp.seoDescription || '',
        url:           expUrl,
        image:         expImage,
        duration:      exp.days    ? `${exp.days}` : undefined,
        touristType:   exp.country || undefined,
        itinerary:     exp.country ? { '@type': 'Place', name: exp.country } : undefined,
        provider: {
          '@type':     'TravelAgency',
          name:        'HighAir Expeditions',
          url:         BASE_URL,
          telephone:   '+972555636975',
          image:       `${BASE_URL}/Logo.png`,
          address: { '@type': 'PostalAddress', addressLocality: 'Tel Aviv', addressCountry: 'IL' },
        },
        ...(exp.price > 0 ? {
          offers: {
            '@type':        'Offer',
            price:          exp.price,
            /* the trip's own currency, as the page's JSON-LD reads it (€ = EUR, else USD) */
            priceCurrency:  String(exp.priceStr || '').startsWith('€') ? 'EUR' : 'USD',
            availability:   'https://schema.org/InStock',
            url:            expUrl,
          },
        } : {}),
        ...(expAvgRating ? {
          aggregateRating: {
            '@type':      'AggregateRating',
            ratingValue:  String(expAvgRating),
            reviewCount:  String(expReviews.length),
            bestRating:   '5',
            worstRating:  '1',
          },
          review: expReviews.slice(0, 10).map(r => ({
            '@type':      'Review',
            author:       { '@type': 'Person', name: r.name },
            reviewRating: { '@type': 'Rating', ratingValue: r.rating || 5, bestRating: '5', worstRating: '1' },
            reviewBody:   r.text,
          })),
        } : {}),
        ...(exp.highlights || exp.highlightsEn ? {
          amenityFeature: (exp.highlightsEn || exp.highlights || []).map(h => ({
            '@type': 'LocationFeatureSpecification',
            name: h,
            value: true,
          })),
        } : {}),
      },
      {
        '@type':           'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home',        item: BASE_URL },
          exp.type === 'Safari'
            ? { '@type': 'ListItem', position: 2, name: 'ספארי בטנזניה', item: `${BASE_URL}/safari` }
            : { '@type': 'ListItem', position: 2, name: 'Expeditions', item: `${BASE_URL}/expeditions` },
          { '@type': 'ListItem', position: 3, name: exp.nameEn || exp.name || exp.nameHe, item: expUrl },
        ],
      },
    ],
  };

  writeShell(`expedition/${exp.slug}`, {
    title:         exp.seoTitle        || `${exp.nameHe} | HighAir Expeditions`,
    description:   exp.seoDescription  || exp.descEn || '',
    canonicalPath: `/expedition/${exp.slug}`,
    image:         exp.ogImage         || exp.img || '',
    heroImage:     expHeroImage(exp),
    heroKind:      'trip',
    preHero:       preHeroHtml('trip', expHeroImage(exp)),
    text:          wrapText(expeditionText({ ...exp, importantToNote: notesWithExperience(exp.importantToNote, exp.experienceHe) }, faqFor(exp))),
    noIndex:       exp.live === false,
    alternatesPath: hasEnglish(exp) ? `/expedition/${exp.slug}` : undefined,
    jsonLd,
  });
  expCount++;

  /* Every trip gets an en. shell, since middleware.js sends en. visitors to it.
     One without English copy (or hidden) is kept out of search. */
  {
    const enUrl = `${EN_BASE_URL}/expedition/${exp.slug}`;
    writeShell(`expedition/${exp.slug}`, {
      en:            true,
      noIndex:       !hasEnglish(exp),
      title:         exp.seoTitleEn || `${exp.nameEn || exp.name} | HighAir Expeditions`,
      description:   exp.seoDescriptionEn || exp.descEn || '',
      canonicalPath: `/expedition/${exp.slug}`,
      alternatesPath: `/expedition/${exp.slug}`,
      image:         exp.ogImage || exp.img || '',
      heroImage:     expHeroImage(exp),
      heroKind:      'trip',
      preHero:       preHeroHtml('trip', expHeroImage(exp)),
      text:          wrapText(expeditionTextEn(exp, faqForEn(exp))),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [{
          '@type': 'TouristTrip',
          '@id': `${enUrl}#trip`,
          name: exp.nameEn || exp.name,
          description: exp.seoDescriptionEn || exp.descEn,
          url: enUrl,
          image: expImage,
          inLanguage: 'en',
          provider: { '@type': 'Organization', name: 'HighAir Expeditions', url: EN_BASE_URL },
        }],
      },
    }, EN_DIST);
    if (hasEnglish(exp)) enCount++;
  }

  /* German and Spanish shells for the trips those sites offer */
  if (SITES.CORE_TRIPS.includes(exp.slug) && exp.live !== false) {
    const { FAQ_I18N, defaultFaqI18n } = await import(path.join(ROOT, 'src/data/tripI18n.js'));
    for (const lng of SITES.PARTIAL_LANGS) {
      const S = lng === 'de' ? 'De' : 'Es';
      const url = `${LANG_BASE[lng]}/expedition/${exp.slug}`;
      writeShell(`expedition/${exp.slug}`, {
        en:            lng,
        title:         exp['seoTitle' + S] || exp.seoTitleEn,
        description:   exp['seoDescription' + S] || exp.seoDescriptionEn || '',
        canonicalPath: `/expedition/${exp.slug}`,
        alternatesPath: `/expedition/${exp.slug}`,
        image:         exp.ogImage || exp.img || '',
        heroImage:     expHeroImage(exp),
        heroKind:      'trip',
        preHero:       preHeroHtml('trip', expHeroImage(exp)),
        text:          wrapText(expeditionTextEn(exp, FAQ_I18N[exp.slug]?.[lng] || (exp['faq' + (lng === 'de' ? 'De' : 'Es')] || defaultFaqI18n(lng, exp.groupCapacity || 15, exp)), lng)),
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [{
            '@type': 'TouristTrip',
            '@id': `${url}#trip`,
            name: exp['name' + S] || exp.nameEn,
            description: exp['seoDescription' + S] || exp.seoDescriptionEn,
            url,
            image: expImage,
            inLanguage: lng,
            provider: { '@type': 'Organization', name: 'HighAir Expeditions', url: LANG_BASE[lng] },
          }],
        },
      }, path.join(DIST, lng));
      foreignCount++;
    }
  }
}

// ── Blog posts ───────────────────────────────────────────────────────────────

const { POSTS, isNewsPost } = await import(path.join(ROOT, 'src/data/blogData.js'));
const { BLOG_LANGS: POST_LANGS } = await import(path.join(ROOT, 'src/website/blogLangs.js'));
const { authorOf } = await import(path.join(ROOT, 'src/data/authors.js'));
/* A guide signed by a person names them as a Person (their bio is on the About
   page); news and unsigned posts stay the company's, except a post that is a
   reader's own story (guestAuthor, the Balkan diary): its writer is its author. */
const personNode = a => ({
  '@type': 'Person', '@id': `${BASE_URL}/about#${a.id}`, name: a.nameHe, alternateName: a.nameEn,
  url: `${BASE_URL}/about`, image: `${BASE_URL}${a.photo}`, jobTitle: a.roleHe,
  worksFor: { '@id': `${BASE_URL}/#organization` },
});
const guestNode = (g, lng) => g && { '@type': 'Person', name: lng === 'he' ? g.nameHe : g.nameEn, ...(lng === 'he' ? { alternateName: g.nameEn } : {}) };
/* A post with a page of its own (customPage): the shell paints that page's hero, not BlogPost's */
const ownHero = post => !post.customPage ? {}
  : post.ownText ? { heroKind: post.heroKind || 'diary', preHero: preHeroHtml(post.heroKind || 'diary', localImg(post.img), post.imgPosition) }
  : { preHero: '', heroKind: '' };
let blogCount = 0;
for (const post of POSTS) {
  if (!post.slug) continue;
  const postUrl = `${BASE_URL}/blog/${post.slug}`;
  const postImg = post.img ? (post.img.startsWith('http') ? post.img : `${BASE_URL}${post.img}`) : `${BASE_URL}/og-image.jpg`;
  const isNews  = isNewsPost(post);
  const author  = authorOf(post);

  const articleNode = {
    '@type':      isNews ? 'NewsArticle' : 'BlogPosting',
    headline:     post.title || post.titleEn || '',
    description:  post.excerpt || post.excerptEn || '',
    image:        postImg,
    datePublished: post.dateIso || '',
    dateModified:  post.dateModified || post.dateIso || '',
    author:       author ? personNode(author) : guestNode(post.guestAuthor, 'he') || { '@type': 'Organization', name: 'HighAir Expeditions', url: BASE_URL },
    publisher:    { '@type': 'Organization', name: 'HighAir Expeditions', logo: { '@type': 'ImageObject', url: `${BASE_URL}/Logo.png` } },
    mainEntityOfPage: postUrl,
    inLanguage:   'he',
    articleSection: post.category || undefined,
  };

  const graph = [articleNode, {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: 'מגזין', item: `${BASE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title || post.titleEn || '', item: postUrl },
    ],
  }];

  // FAQPage schema (extracted from the post's FAQ section) — big for featured snippets + AI answers
  const faq = faqFromContent(post.content || post.contentEn);
  if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq });

  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };

  const postTitle = post.title || post.titleEn || '';
  /* The same <title> the page sets when it loads (BlogPost.jsx: the post's seoTitle, else its title,
     then the brand). The shell put the brand first and the short card title after it, so Google,
     link previews and the AI crawlers read "HighAir Expeditions | ויזה לטנזניה: המדריך המלא" where
     the page says "ויזה לטנזניה ולזנזיבר לישראלים: מחיר, אתר רשמי ושלבים" (30 Nov 2026). */
  const shellTitle = post.seoTitle || postTitle;
  writeShell(`blog/${post.slug}`, {
    title:         shellTitle ? `${shellTitle} | HighAir Expeditions` : 'HighAir Expeditions | מגזין',
    description:   post.seoDescription || post.excerpt || post.excerptEn || '',
    canonicalPath: `/blog/${post.slug}`,
    /* hreflang back to its translations: Google trusts the pair only when both
       pages name each other (owner approved, 6 Nov 2026) */
    ...((POST_LANGS[post.slug] || []).length > 1 ? { alternatesPath: `/blog/${post.slug}`, alternateLangs: POST_LANGS[post.slug] } : {}),
    image:         post.img      || '',
    ogImage:       post.ogImg    || '',
    heroImage:     localImg(post.img),   // BlogPost.jsx paints post.img as the hero
    heroKind:      'blog',
    preHero:       preHeroHtml('blog', localImg(post.img), post.imgPosition),
    /* A post with a page of its own (customPage) has no BlogPost hero: the Balkan diary's shell paints
       its own hero; any other own page (TrekTrainingGuide.jsx) paints none and keeps its photo whole. */
    ...ownHero(post),
    text:          wrapText(blogText(post)),
    ogType:        'article',
    articleMeta: {
      publishedTime: post.dateIso ? `${post.dateIso}T12:00:00+03:00` : undefined,
      modifiedTime:  (post.dateModified || post.dateIso) ? `${post.dateModified || post.dateIso}T12:00:00+03:00` : undefined,
      section:       post.category || undefined,
      author:        author?.nameHe || post.guestAuthor?.nameHe,
      tags:          post.tags || [],
    },
    jsonLd,
  });
  blogCount++;
}

// ── Blog posts on en. / de. / es. (dist/<lng>/blog/<slug>/index.html) ──────────
/* Each translated post gets its own static page on its site: its own title,
   description, canonical, hreflang to every language it exists in, article
   meta and BlogPosting data, and the post's text for readers without
   JavaScript. Before 6 Nov 2026 all 78 were served the one generic app shell.
   middleware.js routes /blog/<slug> here when BLOG_LANGS lists the language. */
let intlBlogCount = 0;
{
  const { readIntl, postTexts } = await import(path.join(ROOT, 'scripts/lib/vite-blog-split.mjs'));
  const { BLOG_LANGS } = await import(path.join(ROOT, 'src/website/blogLangs.js'));
  const INTL = readIntl(ROOT);
  const CRUMB = { en: 'Magazine', de: 'Magazin', es: 'Revista' };
  for (const post of POSTS) {
    const langs = BLOG_LANGS[post.slug] || ['he'];
    for (const lng of ['en', 'de', 'es']) {
      /* Every language the post is listed in gets its page (postTexts): the
         English of a post with no international file is its own. */
      const tr = postTexts(post, lng, INTL);
      if (!tr || !langs.includes(lng)) continue;
      const base = LANG_BASE[lng];
      const url = `${base}/blog/${post.slug}`;
      const img = post.img ? (post.img.startsWith('http') ? post.img : `${BASE_URL}${post.img}`) : `${BASE_URL}/og-image.jpg`;
      const author = authorOf(post);
      const headline = tr.title || '';
      const graph = [{
        '@type': isNewsPost(post) ? 'NewsArticle' : 'BlogPosting',
        headline,
        description: tr.excerpt || '',
        image: img,
        datePublished: post.dateIso || '',
        dateModified: post.dateModified || post.dateIso || '',
        author: author
          ? { '@type': 'Person', name: author.nameEn || author.nameHe, url: `${base}/about` }
          : guestNode(post.guestAuthor, lng) || { '@type': 'Organization', name: 'HighAir Expeditions', url: base },
        publisher: { '@type': 'Organization', name: 'HighAir Expeditions', logo: { '@type': 'ImageObject', url: `${BASE_URL}/Logo.png` } },
        mainEntityOfPage: url,
        inLanguage: lng,
        articleSection: tr.category || undefined,
      }, {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: base },
          { '@type': 'ListItem', position: 2, name: CRUMB[lng], item: `${base}/blog` },
          { '@type': 'ListItem', position: 3, name: headline, item: url },
        ],
      }];
      const faq = faqFromContent(tr.content);
      if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq });
      writeShell(`blog/${post.slug}`, {
        en:             lng,
        title:          tr.seoTitle || (headline ? `${headline} | HighAir Expeditions` : 'HighAir Expeditions'),
        description:    tr.seoDescription || tr.excerpt || '',
        canonicalPath:  `/blog/${post.slug}`,
        alternatesPath: `/blog/${post.slug}`,
        alternateLangs: langs,
        image:          post.img || '',
        ogImage:        post.ogImg || '',
        heroImage:      localImg(post.img),
        heroKind:       'blog',
        preHero:        preHeroHtml('blog', localImg(post.img), post.imgPosition),
        ...ownHero(post),
        text:           wrapText(blogText({ ...post, ...tr, content: tr.content })),
        ogType:         'article',
        articleMeta: {
          publishedTime: post.dateIso ? `${post.dateIso}T12:00:00+03:00` : undefined,
          modifiedTime:  (post.dateModified || post.dateIso) ? `${post.dateModified || post.dateIso}T12:00:00+03:00` : undefined,
          section:       tr.category || undefined,
          author:        author?.nameEn || post.guestAuthor?.nameEn,
          tags:          [],
        },
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
      }, path.join(DIST, lng));
      intlBlogCount++;
    }
  }
  /* The magazine index on de. and es., in their language (en. has its own below) */
  for (const lng of SITES.PARTIAL_LANGS) {
    writeShell('blog', {
      en: lng,
      title: uiTx(lng, 'Trekking & Climbing Magazine | HighAir Expeditions'),
      description: {
        de: 'Ratgeber, Tipps und Geschichten aus der Welt des Trekkings und Bergsteigens, vom Team von HighAir Expeditions.',
        es: 'Guías, consejos e historias del mundo del trekking y el montañismo, del equipo de HighAir Expeditions.',
      }[lng],
      canonicalPath: '/blog', alternatesPath: '/blog', alternateLangs: ['he', 'en', ...SITES.PARTIAL_LANGS],
    }, path.join(DIST, lng));
  }
}

// ── Israel trip pages ────────────────────────────────────────────────────────

const { ISRAEL_TRIPS } = await import(path.join(ROOT, 'src/data/israelData.js'));
const { ISRAEL_TREKS_LIVE, ISRAEL_DIRECT_LINK_SLUGS } = await import(path.join(ROOT, 'src/data/israelFlag.js'));
let israelCount = 0;
/* Israel treks hidden by the owner (23 Oct 2026): when off, only the community
   treks shared by direct link get a shell (their WhatsApp link preview reads it) */
for (const trip of (ISRAEL_TREKS_LIVE ? ISRAEL_TRIPS : ISRAEL_TRIPS.filter(t => ISRAEL_DIRECT_LINK_SLUGS.includes(t.slug)))) {
  if (!trip.slug || !trip.live) continue;

  const tripUrl   = `${BASE_URL}/israel/${trip.slug}`;
  const tripImg   = trip.img ? (trip.img.startsWith('http') ? trip.img : `${BASE_URL}${trip.img}`) : `${BASE_URL}/og-image.jpg`;
  const tripPrice = parseInt(String(trip.priceHe || trip.price || '').replace(/[^\d]/g, ''), 10) || 0;
  const tripDays  = /יומיים/.test(String(trip.days || '')) ? 2 : 1;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type':      ['TouristTrip', 'Product'],
        '@id':        tripUrl,
        name:         `${trip.name} · ישראל`,
        description:  trip.seoDescription || trip.excerpt || '',
        url:          tripUrl,
        image:        tripImg,
        duration:     `P${tripDays}D`,
        touristType:  'ישראל',
        itinerary:    { '@type': 'Place', name: 'ישראל' },
        provider: {
          '@type':    'TravelAgency',
          name:       'HighAir Expeditions',
          url:        BASE_URL,
          telephone:  '+972555636975',
          image:      `${BASE_URL}/Logo.png`,
          address: { '@type': 'PostalAddress', addressLocality: 'Tel Aviv', addressCountry: 'IL' },
        },
        ...(tripPrice > 0 ? {
          offers: { '@type': 'Offer', price: tripPrice, priceCurrency: 'ILS', availability: 'https://schema.org/InStock', url: tripUrl },
        } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'בית',        item: BASE_URL },
          { '@type': 'ListItem', position: 2, name: 'טרקים בארץ', item: `${BASE_URL}/israel` },
          { '@type': 'ListItem', position: 3, name: trip.name,  item: tripUrl },
        ],
      },
      // The scheduled departure as an Event (only when it is still upcoming).
      ...(trip.departure && trip.departure >= TODAY_ISO ? [{
        '@type':               'Event',
        name:                  trip.name,
        description:           trip.seoDescription || trip.excerpt || `יציאה מתוזמנת לטרק ${trip.name} עם HighAir Expeditions.`,
        startDate:             trip.departure,
        endDate:               addDays(trip.departure, tripDays - 1),
        eventStatus:           'https://schema.org/EventScheduled',
        eventAttendanceMode:   'https://schema.org/OfflineEventAttendanceMode',
        image:                 tripImg,
        url:                   tripUrl,
        location:              { '@type': 'Place', name: 'ישראל', address: { '@type': 'PostalAddress', addressCountry: 'IL' } },
        organizer:             { '@type': 'TravelAgency', name: 'HighAir Expeditions', url: BASE_URL },
        performer:             { '@type': 'Organization', name: 'HighAir Expeditions' },
        ...(tripPrice > 0 ? { offers: { '@type': 'Offer', price: tripPrice, priceCurrency: 'ILS', availability: 'https://schema.org/InStock', url: tripUrl, validFrom: TODAY_ISO } } : {}),
      }] : []),
    ],
  };

  writeShell(`israel/${trip.slug}`, {
    title:         trip.seoTitle       || trip.name  || '',
    description:   trip.seoDescription || trip.excerpt || '',
    canonicalPath: `/israel/${trip.slug}`,
    image:         trip.img            || '',
    jsonLd,
  });
  israelCount++;
}

// ── Shared entity nodes (Organization + WebSite) for the homepage / about ────

const ORG_NODE = {
  '@type':    ['Organization', 'TravelAgency'],
  '@id':      `${BASE_URL}/#organization`,
  name:       'HighAir Expeditions',
  url:        BASE_URL,
  logo:       { '@type': 'ImageObject', url: `${BASE_URL}/Logo.png`, width: 2000, height: 2000 },
  image:      `${BASE_URL}/og-image.jpg`,
  description: 'HighAir Expeditions מארגנת טרקים ומשלחות טיפוס הרים בארץ ובעולם, עם תרומה למאבק במחלת הסרטן בכל מסע.',
  telephone:  '+972-55-563-6975',
  priceRange: '$$$',
  address:    { '@type': 'PostalAddress', addressLocality: 'Tel Aviv', addressCountry: 'IL' },
  areaServed: 'IL',
  // Real Google Business Profile rating, live at build time (src/data/googleRating.js).
  aggregateRating: { '@type': 'AggregateRating', ratingValue: ratingText(GOOGLE_RATING.rating), reviewCount: String(GOOGLE_RATING.count), bestRating: '5', worstRating: '1' },
  contactPoint: { '@type': 'ContactPoint', telephone: '+972-55-563-6975', contactType: 'customer service', availableLanguage: ['Hebrew', 'English'] },
  sameAs: [
    'https://www.facebook.com/highair.expeditions',
    'https://www.instagram.com/highair_expeditions/',
    'https://www.youtube.com/@HighAirExpeditions',
    'https://www.tiktok.com/@highair_expeditions',
  ],
};

const WEBSITE_NODE = {
  '@type':     'WebSite',
  '@id':       `${BASE_URL}/#website`,
  name:        'HighAir Expeditions',
  url:         BASE_URL,
  inLanguage:  'he',
  publisher:   { '@id': `${BASE_URL}/#organization` },
};

// Listing-page ItemList graphs (derived from live data)
const liveExps  = EXPS.filter(e => e.live !== false && e.slug && !e.teaser);
const trekExps  = liveExps.filter(e => /trek/i.test(e.type  || ''));
const climbExps = liveExps.filter(e => /climb/i.test(e.type || ''));
/* The mountaineering course (type Course, owner 15 Dec 2026): its own page, /courses */
const courseExps = liveExps.filter(e => /course/i.test(e.type || ''));
const safariExps = liveExps.filter(e => /safari/i.test(e.type || ''));   // the private safaris, /safari
const liveIsrael = ISRAEL_TRIPS.filter(t => t.live && t.slug);

function listingGraph({ name, path, crumb, items }) {
  const url = `${BASE_URL}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': url, name, url, isPartOf: { '@id': `${BASE_URL}/#website` }, about: { '@id': `${BASE_URL}/#organization` } },
      { '@type': 'ItemList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: it.url })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'בית', item: BASE_URL },
        { '@type': 'ListItem', position: 2, name: crumb, item: url },
      ] },
    ],
  };
}

const ISRAEL_LISTING_JSONLD = listingGraph({ name: 'הטרקים שלנו בארץ', path: '/israel', crumb: 'טרקים בארץ',
  items: liveIsrael.map(t => ({ name: t.name, url: `${BASE_URL}/israel/${t.slug}` })) });
const TREKS_JSONLD = listingGraph({ name: 'טרקים בעולם', path: '/treks', crumb: 'טרקים בעולם',
  items: trekExps.map(e => ({ name: e.nameHe, url: `${BASE_URL}/expedition/${e.slug}` })) });
const CLIMBS_JSONLD = listingGraph({ name: 'משלחות טיפוס הרים', path: '/climbs', crumb: 'טיפוס הרים בעולם',
  items: climbExps.map(e => ({ name: e.nameHe, url: `${BASE_URL}/expedition/${e.slug}` })) });
const COURSES_JSONLD = listingGraph({ name: 'קורסים והכשרות', path: '/courses', crumb: 'קורסים והכשרות',
  items: courseExps.map(e => ({ name: e.nameHe, url: `${BASE_URL}/expedition/${e.slug}` })) });
const SAFARI_JSONLD = listingGraph({ name: 'ספארי בטנזניה', path: '/safari', crumb: 'ספארי בטנזניה',
  items: safariExps.map(e => ({ name: e.nameHe, url: `${BASE_URL}/expedition/${e.slug}` })) });
/* The Nepal landing page (/nepal, NepalPage.jsx): the same trips in the same three groups the page
   draws, read from the same rule (src/website/nepalTrips.js). */
const NEPAL = await import(path.join(ROOT, 'src/website/nepalTrips.js'));
const nepalGroups = NEPAL.nepalGroups(liveExps);
const nepalExps = NEPAL.NEPAL_COPY.groups.flatMap(g => nepalGroups[g.key]);
const NEPAL_JSONLD = listingGraph({ name: NEPAL.NEPAL_COPY.h1, path: NEPAL.NEPAL_COPY.path, crumb: NEPAL.NEPAL_COPY.h1,
  items: nepalExps.map(e => ({ name: e.nameHe, url: `${BASE_URL}/expedition/${e.slug}` })) });
const ABOUT_JSONLD = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'AboutPage', '@id': `${BASE_URL}/about`, name: 'הסיפור של HighAir Expeditions', url: `${BASE_URL}/about`, isPartOf: { '@id': `${BASE_URL}/#website` }, about: { '@id': `${BASE_URL}/#organization` } },
  ORG_NODE,
] };

// ── Static pages ─────────────────────────────────────────────────────────────

const ABOUT = await import(path.join(ROOT, 'src/data/aboutData.js'));
/* The app page's copy, store links and FAQ: the same file AppPage.jsx renders. */
const APP = await import(path.join(ROOT, 'src/data/appData.js'));
const APP_HE = APP.APP_PAGE.he;
const APP_JSONLD = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebPage', '@id': `${BASE_URL}/app`, name: APP_HE.h1, url: `${BASE_URL}/app`, description: APP_HE.metaDesc, inLanguage: 'he', isPartOf: { '@id': `${BASE_URL}/#website` }, about: { '@id': `${BASE_URL}/#organization` } },
  { '@type': 'FAQPage', mainEntity: APP_HE.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'בית', item: BASE_URL },
    { '@type': 'ListItem', position: 2, name: APP_HE.h1, item: `${BASE_URL}/app` },
  ] },
] };

const staticPages = [
  {
    path:  'about',
    /* The story and team come from src/data/aboutData.js, the same lists the
       page renders; the headings below are AboutUs.jsx's (a test checks them). */
    textHtml: () => aboutText({
      h1:          'הסיפור שלנו',
      sub:         'מי אנחנו ולמה אנחנו עושים את זה?',
      caption:     'חן שקד בפסגת הר מנסלו 8163 מ׳ - ההר השמיני בגובהו בעולם',
      story:       ABOUT.STORY_HE,
      sign:        ABOUT.STORY_SIGN_HE,
      teamTitle:   'הכירו את הצוות שלנו',
      team:        ABOUT.TEAM_HE,
      givingTitle: 'כי כל ילד ראוי לחגוג',
      givingText:  'ילד שנלחם בסרטן לא צריך לוותר על יום ההולדת שלו. כל חודש אנחנו מקבלים משאלות ישירות מהילדים ומוודאים שכל אחד מקבל בדיוק את מה שחלם עליו.',
    }),
    title: 'HighAir Expeditions | הסיפור שלנו',
    desc:  'HighAir Expeditions הוקמה מתוך אובדן, עם החלטה אחת: לקום ולהגיע לכל פסגה. הכירו את האנשים שמאחורי כל טרק - ותורמים מדי חודש לילדים חולי סרטן.',
    jsonLd: ABOUT_JSONLD,
  },
  {
    path:  'blog',
    textH1:  'המגזין של HighAir',                    // i18n.js blog.pageTitle
    textSub: 'מדריכים מלאים לכל היעדים שלנו, וחדשות מעולם טיפוס ההרים והטרקים',   // blog.subtitle
    textPosts: () => POSTS,
    title: 'HighAir Expeditions | מגזין טיפוס הרים וטרקים',
    desc:  'מדריכים מלאים לכל היעדים שלנו, וחדשות מעולם טיפוס ההרים והטרקים, מבית HighAir Expeditions. קילימנג׳רו, אוורסט בייס קמפ, אנאפורנה ועוד.',
  },
  {
    path:  'contact',
    textH1:  'דברו איתנו',                           // ContactPage.jsx T.heroTitle
    textSub: 'בין אם אתם מתכננים את הפסגה הראשונה שלכם ובין אם העשירית, אנחנו כאן לכל שאלה, גדולה כקטנה.',
    title: 'HighAir Expeditions | צרו קשר',
    desc:  'צרו קשר עם צוות HighAir Expeditions לפרטים על משלחות, תאריכים, מחירים ורישום. אנחנו כאן לענות על כל שאלה.',
  },
  {
    path:  'app',
    textHtml: () => appText(APP_HE, { appStore: APP.APP_STORE_URL, googlePlay: APP.PLAY_STORE_URL }),
    title: APP_HE.metaTitle,
    desc:  APP_HE.metaDesc,
    jsonLd: APP_JSONLD,
  },
  {
    path:  'shop',
    textH1:  'החנות שלנו',                           // Shop.jsx hero
    textSub: 'ציוד מוכח בשטח. לכל טרק ולכל מסע.',
    title: 'HighAir Expeditions | חנות ציוד טרקים',
    desc:  'ציוד טיולים ומשלחות עם הלוגו של HighAir Expeditions - תיקים, ציוד הרים ועוד. כל רכישה תורמת לחולי סרטן.',
  },
  {
    path:  'annual-plan',
    textH1:  'התכנית השנתית',                        // i18n.js annualPlan.title
    textSub: 'כל הטיולים שלנו - מהתאריך הקרוב ועד סוף העונה',   // annualPlan.subtitle (the dates load live)
    title: 'HighAir Expeditions | תכנית שנתית',
    desc:  'כל תאריכי המשלחות של HighAir Expeditions - קילימנג׳רו, אוורסט בייס קמפ, אנאפורנה, אלברוס, אקונקגואה ועוד.',
  },
  /* Israel treks hidden by the owner (23 Oct 2026) via ISRAEL_TREKS_LIVE */
  ...(ISRAEL_TREKS_LIVE ? [{
    path:  'israel',
    title: 'HighAir Expeditions | הטרקים שלנו בארץ',
    desc:  'כל הטרקים של HighAir בארץ - מסלולים במדבר יהודה, ים המלח והנגב. יום אחד, מדריך מוסמך וארוחת צהריים כלולה, עם תרומה למאבק במחלת הסרטן. בחרו את הטרק הקרוב שלכם.',
    jsonLd: ISRAEL_LISTING_JSONLD,
  }] : []),
  {
    path:  'nepal',
    heroImage: NEPAL.NEPAL_COPY.heroImg,
    textH1:  NEPAL.NEPAL_COPY.h1,
    textSub: NEPAL.NEPAL_COPY.sub,
    textExps: () => nepalExps,
    title: NEPAL.NEPAL_COPY.seoTitle,
    desc:  NEPAL.NEPAL_COPY.seoDesc,
    /* A hidden page for the ads (owner, 2 Dec 2026), like /trek-match: its own title, text and
       photo for a link preview, but noindex, and no structured data while it is hidden. */
    noIndex: NEPAL.NEPAL_COPY.hidden,
    image:  NEPAL.NEPAL_COPY.heroImg,
    jsonLd: NEPAL.NEPAL_COPY.hidden ? undefined : NEPAL_JSONLD,
  },
  {
    path:  'treks',
    heroImage: '/images/cards/annapurna.webp',   // WorldExpeditionsPage.jsx CONFIG.treks.heroImg
    textH1:  'הטרקים שלנו בעולם',                // CONFIG.treks.h1He
    textSub: 'מהבלקן דרך אתיופיה ועד להימלאיה בנפאל - הטרקים שאסור לפספס.',   // CONFIG.treks.subHe
    textExps: () => trekExps,
    title: 'HighAir Expeditions | טרקים בעולם',
    desc:  'כל הטרקים של HighAir בעולם - מהבלקן ואתיופיה ועד ההימלאיה בנפאל. מדריכים מקצועיים, קבוצות קטנות ותרומה למאבק במחלת הסרטן. בחרו את הטרק הבא שלכם.',
    jsonLd: TREKS_JSONLD,
  },
  {
    path:  'climbs',
    heroImage: '/images/cards/kilimanjaro.webp', // WorldExpeditionsPage.jsx CONFIG.climbs.heroImg
    textH1:  'משלחות טיפוס הרים בעולם',          // CONFIG.climbs.h1He
    textSub: 'מקילימנג׳רו דרך אלברוס ועד לאקונקגואה - הטיפוסים שמשנים חיים.',   // CONFIG.climbs.subHe
    textExps: () => climbExps,
    title: 'HighAir Expeditions | משלחות טיפוס הרים',
    desc:  'כל משלחות טיפוס ההרים של HighAir - קילימנג׳רו, אלברוס, אקונקגואה, אמה דבלאם ועוד. מדריכים מוסמכים, ליווי מלא ותרומה למאבק במחלת הסרטן.',
    jsonLd: CLIMBS_JSONLD,
  },
  /* The mountaineering course (owner, 15 Dec 2026), while there is a course to list */
  ...(courseExps.length ? [{
    path:  'courses',
    heroImage: '/images/hero/swiss-alps-ice.webp',   // WorldExpeditionsPage.jsx CONFIG.courses.heroImg
    textH1:  'קורסים והכשרות',                   // CONFIG.courses.h1He
    textSub: 'לומדים לטפס על הרים מושלגים, בקבוצה קטנה ועם מדריכי הרים מוסמכים.',   // CONFIG.courses.subHe
    textExps: () => courseExps,
    title: 'HighAir Expeditions | קורסים והכשרות בטיפוס הרים',
    desc:  'קורס טיפוס הרים של HighAir: קורס טיפוס אלפיני בשוויץ, הליכה על קרחון, גרזן קרח וקרמפונים, חילוץ מקרוואסים ופסגה של 4,027 מ׳. קבוצה קטנה ומדריכי הרים מוסמכים.',
    jsonLd: COURSES_JSONLD,
  }] : []),
  /* The private Tanzania safaris (owner, 19 Dec 2026), while there is one to list */
  ...(safariExps.length ? [{
    path:  'safari',
    heroImage: '/images/cards/safari-5.webp',    // WorldExpeditionsPage.jsx CONFIG.safari.heroImg
    textH1:  'ספארי בטנזניה',                     // CONFIG.safari.h1He
    textSub: 'ספארי פרטי בסרנגטי, בנגורונגורו ובטרנגירי. אתם בוחרים כמה ימים ומתי יוצאים.',   // CONFIG.safari.subHe
    textExps: () => safariExps,
    title: 'HighAir Expeditions | ספארי בטנזניה',
    desc:  'ספארי פרטי בטנזניה עם HighAir: 5 או 7 ימים בסרנגטי, במכתש נגורונגורו ובטרנגירי, עם ג׳יפ ונהג-מדריך שלכם בלבד ובתאריך שאתם בוחרים. החל מ-$2800 לאדם.',
    jsonLd: SAFARI_JSONLD,
  }] : []),
  /* The legal pages. They had no shell, so the raw HTML carried the homepage's
     title and description and no heading: Bing listed them as duplicate titles
     and missing h1 (24 Oct 2026). Title and description are the ones
     LegalPageLayout.jsx sets once React loads, so both stay the same. */
  ...[
    ['cancellation',  'מדיניות ביטולים'],
    ['terms',         'תקנון ותנאי שימוש'],
    ['privacy',       'מדיניות פרטיות'],
    ['accessibility', 'הצהרת נגישות'],
  ].map(([p, h1]) => ({
    path:    p,
    textH1:  h1,
    textSub: `${h1} של HighAir Expeditions.`,
    title:   `${h1} | HighAir Expeditions`,
    desc:    `${h1} - HighAir Expeditions. משלחות טיפוס הרים וטרקים בעולם.`,
  })),
];

/* The Hebrew pages that exist on the other sites too name them (hreflang). The foreign pages
   already pointed here, and Google trusts the pair only when both sides say it; the Hebrew side
   was silent (review, 1 Dec 2026). */
const HE_HAS_TRANSLATIONS = new Set(['about', 'contact', 'annual-plan', 'treks', 'climbs', 'courses', 'app', 'blog']);
for (const page of staticPages) {
  writeShell(page.path, {
    title:         page.title,
    description:   page.desc,
    canonicalPath: `/${page.path}`,
    ...(HE_HAS_TRANSLATIONS.has(page.path) ? { alternatesPath: `/${page.path}` } : {}),
    noIndex:       !!page.noIndex,
    image:         page.image || '',
    heroImage:     page.heroImage || '',
    heroKind:      'list',
    preHero:       preHeroHtml('list', page.heroImage),
    text:          page.textHtml ? wrapText(page.textHtml()) : !page.textH1 ? '' : wrapText(page.textPosts
                     ? blogListText({ h1: page.textH1, sub: page.textSub, posts: page.textPosts() })
                     : listingText({ h1: page.textH1, sub: page.textSub, exps: page.textExps?.() || [] })),
    jsonLd:        page.jsonLd,
  });
}

// ── Homepage: inject Organization + WebSite JSON-LD into the root index.html ──
// The homepage (/) serves dist/index.html directly, so non-JS crawlers and AI
// engines get the entity graph without executing React.
{
  const homeGraph = { '@context': 'https://schema.org', '@graph': [ORG_NODE, WEBSITE_NODE] };
  const homePath  = path.join(DIST, 'index.html');
  let homeHtml    = fs.readFileSync(homePath, 'utf8');
  /* dist/index.html is also what every route WITHOUT a shell gets (/privacy,
     /terms, a 404), so the home hero must never paint there. A script at the
     end of <head> marks those visits before the body is parsed; the pre-hero's
     own CSS then hides it, so it cannot flash even for one frame (a guard after
     the markup could: measured on /privacy, 24 Oct 2026). */
  if (!homeHtml.includes('id="ha-pre"')) {
    const homeTextLayer = wrapText(homeText({ description: ORG_NODE.description, exps: liveExps, posts: POSTS, stats: homeStatsHe() }));
    homeHtml = homeHtml
      .replace(HOME_HERO_PRELOAD, heroPreload('/videos/hero-home-poster.jpg', 'home'))
      .replace('</head>', '  <script>if(location.pathname!=="/")document.documentElement.classList.add("ha-nopre")</script>\n</head>')
      .replace('</head>', `  ${hreflangTags('/')}\n</head>`)
      .replace(EMPTY_ROOT, `<div id="root">${preHeroHtml('home', '/videos/hero-home-poster.jpg')}${homeTextLayer}</div>`);
    fs.writeFileSync(homePath, homeHtml, 'utf8');
  }
  /* Every route WITHOUT a shell (/privacy, /terms, /book/..., a 404) is served
     dist/spa.html (vercel.json rewrite), the plain app shell: no home hero, no
     home text. Before this, those routes got index.html, and a reader without
     JavaScript would have read the homepage's text on the privacy page. */
  fs.writeFileSync(path.join(DIST, 'spa.html'), template.replace(HOME_HERO_PRELOAD, '').replace(EMPTY_ROOT, `<div id="root">${SKELETON_SHELL}</div>`), 'utf8');
  /* The trek matching tool (/trek-match, owner 10 Nov 2026) is a hidden page shared by its link,
     so a link preview (WhatsApp, Facebook) reads this shell: its own title, text and share image,
     noindex, no hreflang, never in the sitemap. Hebrew site only (main.jsx). */
  writeShell('trek-match', {
    title: 'מה הפסגה הבאה שלכם? | HighAir Expeditions',
    description: 'שאלון התאמה של שתי דקות: ספרו לנו על הכושר, הניסיון ומה שאתם מחפשים, ונמליץ לכם על המסעות שהכי מתאימים לכם.',
    canonicalPath: '/trek-match',
    image: '/images/trek-match/og.jpg',
    ogImage: '/images/trek-match/og.jpg',
    noIndex: true,
  });
  /* Any other path is a 404 with a real 404 status. Until 24 Oct 2026 every
     unknown path (old Wix URLs such as /langtang or /post/magnus) answered 200
     with the homepage's title and no content, and Bing flagged them as pages
     with no h1 and duplicate titles. Vercel serves dist/404.html when no file
     and no rewrite matches. It is the same app shell, so React still draws the
     right screen (the 404 page, or a hidden page opened by its link). */
  /* One file answers every host, so its title is in no language: the Hebrew
     one showed in the tab and to search engines on en., de. and es. too
     (11 Nov 2026). What the visitor then sees is the owner's rule of 5 Nov
     2026: the app takes an unknown address to the home page, same language. */
  fs.writeFileSync(path.join(DIST, '404.html'), injectMeta(template.replace(HOME_HERO_PRELOAD, ''), {
    title: '404 | HighAir Expeditions', description: 'Page not found · הדף לא נמצא', canonicalPath: '/', noIndex: true,
  }), 'utf8');
  if (!homeHtml.includes('id="home-jsonld"')) {
    const tag = `\n  <script id="home-jsonld" type="application/ld+json">${JSON.stringify(homeGraph)}</script>`;
    homeHtml = homeHtml.replace('</head>', `${tag}\n</head>`);
    fs.writeFileSync(homePath, homeHtml, 'utf8');
  }
}

// ── English static pages (dist/en/<path>/index.html, served on en. by middleware.js) ──
/* Same titles and descriptions the React pages set on en. (AboutUs, Blog,
   ContactPage, AppPage, AnnualPlan, WorldExpeditionsPage), so the tab and any
   crawler see English from the first byte, never the Hebrew shell. */
const EN_STATIC = [
  { path: 'about',       title: 'Our Story | HighAir Expeditions',
    description: 'Meet the team behind HighAir Expeditions - founded from personal loss, built on mountains. Every expedition includes a donation to cancer patients.' },
  { path: 'blog',        title: 'Trekking & Climbing Magazine | HighAir Expeditions',
    description: 'Guides, tips and stories from the world of trekking and mountaineering, from the HighAir Expeditions team.' },
  { path: 'contact',     title: 'Contact Us | HighAir Expeditions',
    description: 'Reach the HighAir Expeditions team by WhatsApp, email or phone. We respond within 24 hours.' },
  { path: 'app',         title: APP.APP_PAGE.en.metaTitle, description: APP.APP_PAGE.en.metaDesc },
  { path: 'annual-plan', title: 'International Expedition Schedule | HighAir Expeditions',
    description: 'Upcoming HighAir Expeditions departures, guided in English. Pick a date and join us.' },
  { path: 'treks',       title: 'World Treks | HighAir Expeditions',
    description: "All of HighAir's world treks - from the Balkans and Ethiopia to the Himalayas in Nepal. Professional guides, small groups, supporting the fight against cancer. Choose your next trek." },
  { path: 'climbs',      title: 'Mountain Climbing Expeditions | HighAir Expeditions',
    description: "All of HighAir's mountain climbing expeditions - Kilimanjaro, Elbrus, Aconcagua, Ama Dablam and more. Certified guides, full support, supporting the fight against cancer." },
  /* The mountaineering course (WorldExpeditionsPage CONFIG.courses), while the English site has one.
     Last in the list: the German and Spanish pages below read the others by their place. */
  ...(liveExps.some(e => hasEnglish(e) && /course/i.test(e.type || '')) ? [{ path: 'courses', title: 'Mountaineering Courses & Training | HighAir Expeditions',
    description: "HighAir's mountaineering course: an alpine climbing course in Switzerland, with glacier travel, ice axe and crampons, crevasse rescue and a 4,027m summit. Small groups and certified mountain guides." }] : []),
];
/* What a reader without JavaScript gets on a foreign page: its heading (the title without the
   company's name), what the page is, and on the two listing pages the trips that site offers by
   the names it shows. These pages had a title and a description and nothing in the body: no h1,
   no text (review, 1 Dec 2026). The Hebrew pages have had theirs since October. */
const headingOf = title => String(title).replace(/\s*\|\s*HighAir Expeditions\s*$/, '').replace(/^HighAir Expeditions\s*\|\s*/, '').trim() || 'HighAir Expeditions';
const tripName = (e, lng) => String((lng === 'de' ? e.nameDe : lng === 'es' ? e.nameEs : '') || e.nameEn || e.name || '');
const tripsFor = lng => (lng === 'en' ? liveExps.filter(hasEnglish) : liveExps.filter(e => SITES.CORE_TRIPS.includes(e.slug)));
const listOn = (lng, kind) => tripsFor(lng).filter(e => kind.test(e.type || '')).map(e => ({ href: `/expedition/${e.slug}`, name: tripName(e, lng) }));
const foreignText = (lng, pg) => wrapText(plainText({
  h1: headingOf(pg.title), sub: pg.description,
  items: pg.path === 'treks' ? listOn(lng, /trek/i) : pg.path === 'climbs' ? listOn(lng, /climb/i) : pg.path === 'courses' ? listOn(lng, /course/i) : [],
}));
for (const pg of EN_STATIC) {
  writeShell(pg.path, { en: true, title: pg.title, description: pg.description, canonicalPath: `/${pg.path}`, alternatesPath: `/${pg.path}`, text: foreignText('en', pg) }, EN_DIST);
}

/* The legal pages of the foreign sites. They were served as the bare app shell, whose canonical is
   the homepage, while each site's sitemap listed them: an address that says "I am really the
   homepage" (review, 1 Dec 2026). Each now has a page of its own, with its own address as the
   canonical, the title LegalPageLayout.jsx sets once React loads, and a heading. middleware.js
   serves it (LEGAL in englishShellPath). */
const LEGAL_EN = [['terms', 'Terms & Conditions'], ['privacy', 'Privacy Policy'], ['cancellation', 'Cancellation Policy'], ['accessibility', 'Accessibility Statement']];
for (const lng of ['en', ...SITES.PARTIAL_LANGS]) {
  for (const [slug, english] of LEGAL_EN) {
    const title = uiTx(lng, english);
    const description = uiTx(lng, '{0} - HighAir Expeditions. Trekking and climbing expeditions worldwide.').replace('{0}', title);
    writeShell(slug, {
      en: lng === 'en' ? true : lng, title: `${title} | HighAir Expeditions`, description, canonicalPath: `/${slug}`,
      text: wrapText(plainText({ h1: title, sub: description })),
    }, path.join(DIST, lng));
  }
}

// ── German and Spanish static pages and homepages (dist/de, dist/es) ──
{
  const pages = [
    { path: 'about',       title: 'Our Story | HighAir Expeditions', description: EN_STATIC[0].description },
    { path: 'contact',     title: 'Contact Us | HighAir Expeditions', description: EN_STATIC[2].description },
    { path: 'annual-plan', title: 'International Expedition Schedule | HighAir Expeditions', description: EN_STATIC[4].description },
    { path: 'treks',       title: EN_STATIC[5].title, description: EN_STATIC[5].description },
    { path: 'climbs',      title: EN_STATIC[6].title, description: EN_STATIC[6].description },
  ];
  for (const lng of SITES.PARTIAL_LANGS) {
    for (const pg of pages) {
      const local = { path: pg.path, title: uiTx(lng, pg.title), description: uiTx(lng, pg.description) };
      writeShell(pg.path, { en: lng, title: local.title, description: local.description, canonicalPath: `/${pg.path}`, alternatesPath: `/${pg.path}`, text: foreignText(lng, local) }, path.join(DIST, lng));
    }
    const appPage = { path: 'app', title: APP.APP_PAGE[lng].metaTitle, description: APP.APP_PAGE[lng].metaDesc };
    writeShell('app', { en: lng, title: appPage.title, description: appPage.description, canonicalPath: '/app', alternatesPath: '/app', text: foreignText(lng, appPage) }, path.join(DIST, lng));
    const S = lng === 'de' ? 'De' : 'Es';
    const trips = liveExps.filter(e => SITES.CORE_TRIPS.includes(e.slug));
    const homeText = `<article><h1>HighAir Expeditions</h1><p>${uiTx(lng, 'Guided trekking and climbing expeditions worldwide. Kilimanjaro, Everest, Elbrus, Aconcagua & more. Expert guides, 94% success rate. Every expedition supports cancer patients.').replace(/[<>&"]/g, '')}</p><ul>`
      + trips.map(e => `<li><a href="/expedition/${e.slug}">${String(e['name' + S] || e.nameEn).replace(/[<>&"]/g, '')}</a></li>`).join('')
      + '</ul></article>';
    const home = injectMeta(template, {
      en: lng,
      title: uiTx(lng, 'Trekking and Climbing Expeditions | HighAir Expeditions'),
      description: uiTx(lng, 'Guided trekking and climbing expeditions worldwide. Kilimanjaro, Everest, Elbrus, Aconcagua & more. Expert guides, 94% success rate. Every expedition supports cancer patients.'),
      canonicalPath: '/',
      alternatesPath: '/',
    })
      .replace(HOME_HERO_PRELOAD, heroPreload('/videos/hero-home-poster.jpg', 'home'))
      .replace(EMPTY_ROOT, `<div id="root">${preHeroHtml('home', '/videos/hero-home-poster.jpg')}${wrapText(homeText)}</div>`);
    fs.mkdirSync(path.join(DIST, lng), { recursive: true });
    fs.writeFileSync(path.join(DIST, lng, 'index.html'), home, 'utf8');
  }
}

// ── App shell per foreign language (dist/<lng>/spa.html) ──
/* Served by middleware.js for pages with no static page of their own on the
   en. / de. / es. hosts (magazine posts, legal pages, booking): the plain app
   shell, in the site's language and direction, so the first byte is not the
   Hebrew page. React then fills in the page and its title. */
for (const lng of ['en', ...SITES.PARTIAL_LANGS]) {
  const shell = injectMeta(template.replace(HOME_HERO_PRELOAD, ''), {
    en: lng,
    title: 'HighAir Expeditions',
    description: uiTx(lng, 'Guided trekking and climbing expeditions worldwide. Kilimanjaro, Everest, Elbrus, Aconcagua & more. Expert guides, 94% success rate. Every expedition supports cancer patients.'),
    canonicalPath: '/',
  });
  fs.mkdirSync(path.join(DIST, lng), { recursive: true });
  fs.writeFileSync(path.join(DIST, lng, 'spa.html'), shell.replace(EMPTY_ROOT, `<div id="root">${SKELETON_SHELL}</div>`), 'utf8');
  /* The same shell for an address that does not exist on this site, answered
     by middleware.js with a real 404: its own language and direction, a title
     that says so, and out of search. The magazine address of a post that was
     never published here used to get spa.html with 200 and "index, follow", a
     page of nothing that Google could keep (11 Nov 2026). */
  fs.writeFileSync(path.join(DIST, lng, '404.html'), injectMeta(template.replace(HOME_HERO_PRELOAD, ''), {
    en: lng,
    title: { en: 'Page not found | HighAir Expeditions', de: 'Seite nicht gefunden | HighAir Expeditions', es: 'Página no encontrada | HighAir Expeditions' }[lng],
    description: { en: 'This page does not exist.', de: 'Diese Seite existiert nicht.', es: 'Esta página no existe.' }[lng],
    canonicalPath: '/', noIndex: true,
  }), 'utf8');
}

// ── English homepage (dist/en/index.html, served on the en. host by middleware.js) ──
{
  const enHomeText = '<article><h1>HighAir Expeditions</h1>'
    + '<p>Trekking and climbing expeditions around the world. Every expedition supports cancer patients.</p>'
    + '<h2>Expeditions and treks</h2><ul>'
    + liveExps.filter(hasEnglish).map(e => `<li><a href="/expedition/${e.slug}">${String(e.nameEn || e.name).replace(/[<>&"]/g, '')}</a></li>`).join('')
    + '</ul></article>';
  const enHome = injectMeta(template, {
    en: true,
    title: 'Trekking and Climbing Expeditions | HighAir Expeditions',
    description: 'HighAir Expeditions runs guided trekking and mountaineering expeditions worldwide: Kilimanjaro (including fully kosher climbs), Everest Base Camp, Aconcagua, Elbrus and more. Every expedition supports cancer patients.',
    canonicalPath: '/',
    alternatesPath: '/',
  })
    .replace(HOME_HERO_PRELOAD, heroPreload('/videos/hero-home-poster.jpg', 'home'))
    .replace(EMPTY_ROOT, `<div id="root">${preHeroHtml('home', '/videos/hero-home-poster.jpg')}${wrapText(enHomeText)}</div>`);
  fs.mkdirSync(EN_DIST, { recursive: true });
  fs.writeFileSync(path.join(EN_DIST, 'index.html'), enHome, 'utf8');
}

// ── Summary ──────────────────────────────────────────────────────────────────

console.log('HTML shells generated!');
console.log(`  Expeditions : ${expCount}`);
console.log(`  Blog posts  : ${blogCount}`);
console.log(`  Blog abroad : ${intlBlogCount}`);
console.log(`  Israel      : ${israelCount}`);
console.log(`  Static      : ${staticPages.length}`);
console.log(`  English     : ${enCount} expeditions + home`);
console.log(`  German/Span.: ${foreignCount} expedition shells + home, treks, climbs, about, contact, annual plan, app`);
console.log(`  Total       : ${expCount + blogCount + israelCount + staticPages.length}`);
