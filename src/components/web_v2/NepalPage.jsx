/**
 * NepalPage.jsx - /nepal, the landing page of the Nepal ads (owner, 2 Dec 2026:
 * "דף נחיתה למודעות שלנו בנפאל שישלב את כל הטרקים ואת כל הטיפוסים רק בנפאל בלבד").
 *
 * Built from what the site already has, so it looks like the rest of it and stays
 * up to date by itself: the hero of /treks and /climbs (WorldExpeditionsPage), the
 * trip cards of the homepage (ExpCard), the reviews section and the magazine's
 * cards. The trips come from the trip records (src/website/nepalTrips.js): three
 * groups by level, each from the lowest summit to the highest.
 *
 * Every card opens its trip page, where the form and the call calendar are. There
 * is no form of its own here: an enquiry about "Nepal" with no trip belongs to no
 * destination in the Lead Center. The ad's source travels with the visitor to the
 * trip page (utils/attribution.js keeps the first touch).
 *
 * Hebrew site only (the ads are in Hebrew): on the other sites the address opens
 * the treks page. Not in the menu; open to search (NEPAL_COPY.hidden in
 * src/website/nepalTrips.js turns it into a hidden page like /trek-match).
 * An ad can open the page at one group: /nepal?g=treks, ?g=peaks, ?g=expeditions.
 * A query and not only a #fragment, because an ad platform adds its own campaign
 * parameters to the address and may put them after a fragment, which breaks both.
 */

import { lazy, Suspense, useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { COLOR, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePhoneHero } from '../../website/phoneHero.js';
import { usePageMeta, itemList, breadcrumbList } from '../../website/usePageMeta.js';
import { HOME_TREKS, HOME_CLIMBS } from '../../data/expeditionGroups.js';
import { nepalGroups, groupAsked, NEPAL_COPY as C } from '../../website/nepalTrips.js';
import { POSTS } from 'virtual:blog-index';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import { ExpCard } from './ExpeditionExplorer.jsx';
import { BlogCard } from './BlogPreview.jsx';
import { SkReviews } from './Skeleton.jsx';

const ReviewsSection = lazy(() => import('./ReviewsSection.jsx'));

export default function NepalPage() {
  const { i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const { hash, search } = useLocation();
  const navigate = useNavigate();
  const heroImg = usePhoneHero(C.heroImg, 'list');   // a phone gets the slice it shows
  const hebrew = i18n.language === 'he';

  const groups = nepalGroups([...HOME_TREKS, ...HOME_CLIMBS]);
  const all = C.groups.flatMap(g => groups[g.key]);
  const guides = C.guides.map(slug => POSTS.find(p => p.slug === slug)).filter(Boolean);

  usePageMeta({
    title:         C.seoTitle,
    description:   C.seoDesc,
    canonicalPath: C.path,
    image:         C.heroImg,
    noIndex:       C.hidden,      // true = a hidden page: by its link only, out of search
    jsonLd: [
      breadcrumbList([{ name: 'בית', url: '/' }, { name: C.h1, url: C.path }]),
      itemList(all.map(e => ({ name: e.nameHe || e.name, url: `/expedition/${e.slug}` }))),
    ],
  });

  /* An ad may point at one group: /nepal?g=peaks (or /nepal#peaks). */
  useEffect(() => {
    const id = groupAsked(search, hash);
    if (!id) return undefined;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [hash, search]);

  if (!hebrew) return <Navigate to="/treks" replace />;

  return (
    <div style={{ direction: 'rtl', background: '#FFFFFF' }}>
      <Header />

      {/* ── Hero: the one of /treks and /climbs ── */}
      <section style={{
        position: 'relative',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        textAlign: 'center',
        minHeight: isMobile ? '340px' : '440px',
        padding: isMobile ? '140px 6% 48px' : '184px 8% 72px',
        overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: `url(${heroImg}) center/cover no-repeat` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,8,24,0.55), rgba(10,8,24,0.78))' }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '760px' }}>
          <h1 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(30px,6vw,56px)', fontWeight: 800,
            color: '#FFFFFF', margin: '0 0 18px', letterSpacing: '-0.02em', lineHeight: 1.08,
            textShadow: '0 2px 24px rgba(0,0,0,0.5)',
          }}>
            {C.h1}
          </h1>
          <p style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(16px,2.5vw,20px)', fontWeight: 400,
            color: 'rgba(255,255,255,0.9)', margin: 0, lineHeight: 1.6,
            textShadow: '0 1px 10px rgba(0,0,0,0.5)',
          }}>
            {C.sub}
          </p>
        </div>
      </section>

      {/* ── The three groups: the homepage's cards, in the grid of /treks and /climbs ── */}
      <div style={{ padding: isMobile ? '12px 5% 40px' : '28px 5% 64px', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
          {C.groups.filter(g => groups[g.key].length).map(g => (
            <section key={g.key} id={g.key} style={{ paddingTop: isMobile ? '28px' : '44px', scrollMarginTop: isMobile ? '84px' : '120px' }}>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif", fontSize: FS.h2, fontWeight: 700,
                color: '#0A0818', margin: '0 0 8px', letterSpacing: '-0.02em', lineHeight: 1.1, textAlign: 'start',
              }}>
                {g.title}
              </h2>
              <p style={{
                fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 400,
                color: '#6B6B8A', margin: isMobile ? '0 0 20px' : '0 0 28px', lineHeight: 1.6, textAlign: 'start',
              }}>
                {g.line}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
                {groups[g.key].map(exp => <ExpCard key={exp.id} exp={exp} />)}
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* ── What our travellers say: the homepage's section, with the live Google rating ── */}
      <Suspense fallback={<SkReviews isMobile={isMobile} />}><ReviewsSection /></Suspense>

      {/* ── For a visitor who is still choosing: three guides from the magazine ── */}
      {guides.length > 0 && (
        <section style={{ padding: isMobile ? '33px 5vw 60px' : '57px 5vw 80px', boxSizing: 'border-box' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <h2 style={{
              fontFamily: "'Ploni', 'Mazzard', sans-serif", fontSize: FS.h2, fontWeight: 900,
              color: COLOR.text, margin: '0 0 8px', letterSpacing: '-1.5px', lineHeight: 1.1, textAlign: 'right',
            }}>
              {C.guidesTitle}
            </h2>
            <p style={{
              fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 400,
              color: '#6B6B8A', margin: isMobile ? '0 0 24px' : '0 0 36px', lineHeight: 1.6, textAlign: 'right',
            }}>
              {C.guidesLine}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '24px', marginBottom: '36px' }}>
              {guides.map(post => <BlogCard key={post.id} post={post} isEn={false} dir="rtl" />)}
            </div>
            <div style={{ textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => navigate('/blog')}
                style={{
                  fontFamily: "'Ploni', sans-serif", fontSize: FS.btn, fontWeight: 700,
                  color: COLOR.primary, background: 'transparent', border: `1.5px solid ${COLOR.primary}`,
                  borderRadius: '999px', padding: '12px 28px', cursor: 'pointer',
                }}
              >
                {C.allGuides}
              </button>
            </div>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
