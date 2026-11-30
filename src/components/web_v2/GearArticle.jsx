/**
 * GearArticle.jsx - /blog/kilimanjaro-gear-list, /blog/everest-base-camp-gear-list, /blog/aconcagua-gear-list
 *
 * The packing list and the gear & clothing guide our climbers get in the app, as an article
 * anyone can use (owner, 29 Nov 2026: "להעלות כמאמר את הרשימת ציוד אינטרקטיבי ומדריך ציוד
 * אינטרקטיבי לאתר", then "כן עם התמונות זה בסדר"). One page, two parts: the checklist on top
 * (ticks kept on this device, the PDF to download) and the guide under it (every item with its
 * photo, what to look for and the brands we recommend), then the layering system.
 *
 * The data is the app's own (src/data/gear/<dest>.js, written by the webapp's
 * scripts/gear/export-web.mjs from its gear lists, guides and product photos), so the article
 * and what our customers get never differ. It is also an ordinary post in blogData.js (the
 * magazine card, the sitemap and the static page with the full list as text). Hebrew; the English
 * site shows the post's English text through BlogPost.
 */
import { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { POSTS } from 'virtual:blog-index';
import { blogLang } from '../../data/blogLang.js';
import { usePageMeta } from '../../website/usePageMeta.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { GEAR_ARTICLES } from '../../data/gear/gearArticles.js';
import GearPdfDialog, { askedBefore } from './GearPdfDialog.jsx';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import './gearArticle.css';

const BlogPost = lazy(() => import('./BlogPost.jsx'));
const BASE = 'https://www.highair-expeditions.com';
/* The app says "rent it in the app" and "you get it as a gift"; a reader of the site is not a
   customer yet, so both are said for HighAir customers. */
export const rentNote = place => `ללקוחות HighAir: אפשר לשכור ולקבל בהגעה ל${place}`;
const RENT_BADGE = /אפשר לשכור דרך האפליקציה/;
const TAG_SITE = { 'מקבלים במתנה': 'מתנה ללקוחות HighAir' };
const tagOf = t => TAG_SITE[t] || t;
const badgeOf = (b, place) => (RENT_BADGE.test(b || '') ? rentNote(place) : tagOf(b || ''));

/* Cloudinary: ask for the size on screen, on white */
const cld = (url, t) => (url.includes('/upload/') ? url.replace('/upload/', `/upload/${t}/`) : url);
const thumb = url => cld(url, 'f_auto,q_auto,w_160,h_160,c_pad,b_white');
const large = url => cld(url, 'f_auto,q_auto,w_1000');
const itemKey = (sec, t) => `${sec}:${t}`;
const storeOf = dest => `ha_gear_article_${dest}`;

/* the site's phone width (useBreakpoint.js), read once when the page opens */
export const phoneWidth = () => { try { return window.matchMedia('(max-width: 767.98px)').matches; } catch { return false; } };

function readTicks(dest) {
  try { return new Set(JSON.parse(localStorage.getItem(storeOf(dest)) || '[]')); } catch { return new Set(); }
}

/* Every photo of the guide in its order, with what it is: the enlarged view moves between them */
export function galleryOf(data, place = '') {
  const out = [];
  for (const b of data.guide) {
    if (b.product && data.photos[b.product]) out.push({ key: `p:${b.product}:${b.name}`, url: data.photos[b.product], name: b.name, badge: badgeOf(b.badge, place), d: b.d, brands: b.brands });
    if (b.layers) for (const [name, t, key, role, own] of b.items) {
      const url = data.photos[own] || data.photos[key];
      if (url) out.push({ key: `l:${name}`, url, name, badge: role, d: t });
    }
  }
  return out;
}

function Viewer({ items, index, onIndex, onClose }) {
  const n = items.length;
  const it = items[index];
  const [dx, setDx] = useState(0);
  const touch = useRef(null);
  const go = useCallback(step => { const i = index + step; if (i >= 0 && i < n) onIndex(i); }, [index, n, onIndex]);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(1);    // in Hebrew the next one is to the left
      else if (e.key === 'ArrowRight') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [go, onClose]);

  useEffect(() => {
    for (const j of [index - 1, index + 1]) if (items[j]) { const im = new Image(); im.src = large(items[j].url); }
  }, [index, items]);

  if (!it) return null;
  const hasPrev = index > 0, hasNext = index < n - 1;
  const onStart = e => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, axis: '' }; };
  const onMove = e => {
    const s = touch.current; if (!s) return;
    const t = e.touches[0]; const mx = t.clientX - s.x, my = t.clientY - s.y;
    if (!s.axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) s.axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    if (s.axis === 'x') setDx((mx > 0 ? hasNext : hasPrev) ? mx : mx * 0.3);
  };
  const onEnd = () => {
    const s = touch.current; touch.current = null;
    if (s?.axis === 'x' && Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
    setDx(0);
  };

  return (
    <div className="gg-viewer" role="dialog" aria-modal="true" aria-label={it.name} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <button type="button" className="gg-x" onClick={onClose} aria-label="סגירה">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
      </button>
      <div className="gg-slide" onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}
        style={{ transform: `translateX(${dx}px)`, transition: dx ? 'none' : undefined }}>
        <div className="gg-big"><img key={index} src={large(it.url)} alt={it.name} draggable={false} /></div>
        <div className="gg-card">
          <div className="gg-name">{it.name}</div>
          {it.badge && <div className="gg-badge">{it.badge}</div>}
          {it.d && <p>{it.d}</p>}
          {it.brands && <div className="gg-brands"><b>חברות מומלצות: </b><bdi dir="auto">{it.brands}</bdi></div>}
        </div>
      </div>
      {n > 1 && (
        <div className="gg-nav">
          <button type="button" onClick={() => go(-1)} disabled={!hasPrev} aria-label="הקודם"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg></button>
          <span>{index + 1} מתוך {n}</span>
          <button type="button" onClick={() => go(1)} disabled={!hasNext} aria-label="הבא"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg></button>
        </div>
      )}
    </div>
  );
}

function Article({ a }) {
  const DATA = a.data;
  const post = POSTS.find(p => p.slug === a.slug);
  const { isMobile } = useBreakpoint();
  usePageMeta({
    title:         `${post.seoTitle || post.title} | HighAir Expeditions`,
    description:   post.excerpt,
    canonicalPath: `/blog/${a.slug}`,
    image:         `${BASE}${post.ogImg || post.img}`,
    ogType:        'article',
  });

  const [ticks, setTicks] = useState(() => readTicks(DATA.dest));
  /* On a phone only the first group opens, the rest one tap away, so the PDF card under the list
     is a short scroll away (owner, 29 Nov 2026: "כן תסגור"); on a computer every group is open. */
  const [open, setOpen] = useState(() => new Set(phoneWidth() ? [DATA.sections[0].key] : DATA.sections.map(s => s.key)));
  const [zoom, setZoom] = useState(null);
  const [pdfAsk, setPdfAsk] = useState(false);
  /* The PDF for a name and an email the first time; straight away after that (GearPdfDialog). */
  const getPdf = e => { if (askedBefore()) return; e.preventDefault(); setPdfAsk(true); };
  const gallery = useMemo(() => galleryOf(DATA, a.place), [DATA, a.place]);
  const hasRent = DATA.sections.some(s => s.items.some(i => i.rent));
  const total = DATA.sections.reduce((n, s) => n + s.items.length, 0);
  const done = DATA.sections.reduce((n, s) => n + s.items.filter(i => ticks.has(itemKey(s.key, i.t))).length, 0);
  const pct = Math.round((done / total) * 100);

  useEffect(() => { try { localStorage.setItem(storeOf(DATA.dest), JSON.stringify([...ticks])); } catch { /* private mode: ticks last this visit */ } }, [ticks, DATA.dest]);

  const toggle = k => setTicks(prev => { const next = new Set(prev); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  const flip = k => setOpen(prev => { const next = new Set(prev); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  const zoomTo = key => { const i = gallery.findIndex(g => g.key === key); if (i >= 0) setZoom(i); };
  /* the checklist's photo opens the guide's card for the same product */
  const zoomPhoto = photo => { const i = gallery.findIndex(g => g.key.startsWith(`p:${photo}:`)); if (i >= 0) setZoom(i); };

  const headIdx = [];
  DATA.guide.forEach((b, i) => { if (b.h) headIdx.push(i); });

  return (
    <div style={{ direction: 'rtl', background: '#FFFFFF', minHeight: '100vh' }}>
      <Header />
      <main id="main-content" style={{ paddingTop: isMobile ? '80px' : '124px' }}>
        <article className="gg" dir="rtl" lang="he">
          <section className="gg-band gg-hero">
            <div className="gg-wrap">
              <div className="gg-kick">מדריכים · ציוד</div>
              <h1>{post.headline}</h1>
              {/* The opening, as a guide opens (owner, 29 Nov 2026: "שיהיה תיאור כמו שצריך כמדריך"); the
                  short description stays for the magazine card and search results. */}
              {a.intro.map((t, i) => <p key={i} className={i === 0 ? 'gg-lede' : 'gg-read'}>{t}</p>)}
              <nav className="gg-jump" aria-label="תוכן העמוד">
                <a href="#list">רשימת הציוד</a>
                <a href="#guide">מדריך הציוד</a>
                <a href="#layers">שיטת השכבות</a>
              </nav>
              <figure className="gg-photo gg-heroimg">
                <img src={post.img} alt={a.heroAlt} style={{ objectPosition: post.imgPosition || 'center' }} />
              </figure>
            </div>
          </section>

          <section id="list" className="gg-band gg-soft">
            <div className="gg-wrap">
              <h2>{a.listTitle}</h2>
              <p className="gg-read">סמנו כל פריט שארזתם: הסימונים נשמרים במכשיר שלכם, ואפשר לחזור לרשימה בכל שלב של ההכנות.</p>
              <div className="gg-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
                <div className="gg-track"><i style={{ width: `${pct}%` }} /></div>
                <div className="gg-count"><b>{done}</b> מתוך {total} פריטים ארוזים{done === total ? ', אתם מוכנים לטיסה' : ''}</div>
                {done > 0 && <button type="button" className="gg-reset" onClick={() => setTicks(new Set())}>איפוס הסימונים</button>}
              </div>
              {hasRent && <p className="gg-rentnote"><span aria-hidden="true" />את הפריטים בסגול לקוחות HighAir יכולים לשכור אצלנו ולקבל בהגעה ל{a.place}.</p>}
              <div className="gg-cols">
                {DATA.sections.map(s => {
                  const got = s.items.filter(i => ticks.has(itemKey(s.key, i.t))).length;
                  const isOpen = open.has(s.key);
                  return (
                    <div key={s.key} className="gg-sec">
                      <button type="button" className="gg-sechead" onClick={() => flip(s.key)} aria-expanded={isOpen}>
                        <span>{s.title}</span>
                        <span className="gg-secn">{got}/{s.items.length}</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}><path d="M6 9l6 6 6-6" /></svg>
                      </button>
                      {isOpen && s.items.map(i => {
                        const k = itemKey(s.key, i.t);
                        const on = ticks.has(k);
                        const photo = DATA.photos[i.photo];
                        return (
                          <div key={k} className={`gg-item${on ? ' on' : ''}${i.rent ? ' rent' : ''}`}>
                            <label>
                              <input type="checkbox" checked={on} onChange={() => toggle(k)} />
                              <span className="gg-box" aria-hidden="true" />
                              <span className="gg-t">{i.t}</span>
                              {i.n && <span className="gg-qty" dir="ltr">×{i.n}</span>}
                              {i.tag && <span className="gg-tag">{tagOf(i.tag)}</span>}
                            </label>
                            {photo && <button type="button" className="gg-thumb" onClick={() => zoomPhoto(i.photo)} aria-label={`תמונה: ${i.t}`}><img loading="lazy" decoding="async" src={thumb(photo)} alt="" /></button>}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              {/* The PDF to take away (owner, 29 Nov 2026, after an example he liked: "אפשר לייצר משהו דומה
                  ויפה?"): the real first page of our own PDF, tilted beside the offer. */}
              <div id="pdf" className="gg-pdfcard">
                {/* Short and to the point (owner, 29 Nov 2026: "נוריד שם את כל המלל הזה"), and no item count,
                    which can put people off ("רשימת הציוד המושלמת לקילימנג׳רו") */}
                <div className="gg-pdftext">
                  <h3>{a.pdfTitle}</h3>
                  <a href={DATA.pdf} className="gg-pdfbtn" target="_blank" rel="noopener" onClick={getPdf}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
                    הורדת ה-PDF
                  </a>
                </div>
                <a href={DATA.pdf} className="gg-pdfimg" target="_blank" rel="noopener" aria-label={`${a.pdfTitle}, PDF`} onClick={getPdf}>
                  <img loading="lazy" decoding="async" src={`/images/gear/${DATA.dest}-pdf.webp`} alt="" width="480" height="679" />
                  <span className="gg-pdftag">PDF</span>
                </a>
              </div>
            </div>
          </section>

          <section id="guide" className="gg-band">
            <div className="gg-wrap">
              <h2>מדריך הציוד: מה לחפש בכל פריט</h2>
              <p className="gg-read">לכל פריט ברשימה: למה הוא חשוב {a.where}, על מה להקפיד כשקונים אותו, ואילו חברות אנחנו ממליצים. לחצו על תמונה כדי לראות אותה בגדול ולעבור בין הפריטים.</p>
              {DATA.guide.map((b, i) => {
                if (b.h) return b.newpage ? null : <h3 key={i} className="gg-h3">{b.h}</h3>;
                if (!b.product) return null;
                const photo = DATA.photos[b.product];
                const badge = badgeOf(b.badge, a.place);
                return (
                  <div key={i} className="gg-prod">
                    {photo
                      ? <button type="button" className="gg-pimg" onClick={() => zoomTo(`p:${b.product}:${b.name}`)} aria-label={`הגדלת התמונה: ${b.name}`}><img loading="lazy" decoding="async" src={thumb(photo)} alt={b.name} /></button>
                      : <span className="gg-pimg empty" aria-hidden="true" />}
                    <div>
                      <h4>{b.name}</h4>
                      {badge && <div className="gg-badge">{badge}</div>}
                      {b.d && <p>{b.d}</p>}
                      {b.brands && <div className="gg-brands"><b>חברות מומלצות: </b><bdi dir="auto">{b.brands}</bdi></div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="layers" className="gg-band gg-soft">
            <div className="gg-wrap">
              <h2>שיטת השכבות</h2>
              {DATA.guide.filter(b => b.p).map((b, i) => <p key={i} className="gg-read">{b.p}</p>)}
              <div className="gg-layers">
                {DATA.guide.filter(b => b.layers).map(b => (
                  <div key={b.layers} className="gg-layer">
                    <div className="gg-layerhead">{b.layers}<span>מבפנים החוצה</span></div>
                    {b.items.map(([name, t, key, role, own], j) => {
                      const photo = DATA.photos[own] || DATA.photos[key];
                      return (
                        <div key={name} className="gg-lrow">
                          {photo
                            ? <button type="button" className="gg-pimg sm" onClick={() => zoomTo(`l:${name}`)} aria-label={`הגדלת התמונה: ${name}`}><img loading="lazy" decoding="async" src={thumb(photo)} alt={name} /><i>{j + 1}</i></button>
                            : <span className="gg-pimg sm empty" aria-hidden="true"><i>{j + 1}</i></span>}
                          <div>
                            <div className="gg-badge">{role}</div>
                            <h4>{name}</h4>
                            <p>{t}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {a.faq && (
            <section id="faq" className="gg-band">
              <div className="gg-wrap">
                <h2>שאלות נפוצות</h2>
                {a.faq.map(([q, ans]) => (
                  <div key={q} className="gg-faq">
                    <h3>{q}</h3>
                    <p className="gg-read">{ans}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="gg-band gg-end">
            <div className="gg-wrap gg-endin">
              <h2>{a.endTitle}</h2>
              <p>{a.endText}</p>
              <Link to={a.trip} className="gg-btn">{a.tripLabel}</Link>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
      {zoom !== null && <Viewer items={gallery} index={zoom} onIndex={setZoom} onClose={() => setZoom(null)} />}
      {pdfAsk && <GearPdfDialog dest={DATA.dest} title={a.pdfTitle} pdf={DATA.pdf} cover={`/images/gear/${DATA.dest}-pdf.webp`} onClose={() => setPdfAsk(false)} />}
    </div>
  );
}

export default function GearArticle({ dest = 'kilimanjaro' }) {
  const { i18n } = useTranslation();
  const a = GEAR_ARTICLES[dest];
  return blogLang(i18n.language) === 'he' ? <Article a={a} /> : <BlogPost slug={a.slug} />;
}
