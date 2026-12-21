/**
 * HomeV2.jsx - Dream Site root (src/components/web_v2/)
 * Active route: /test
 */

import { tx, currentLang, PARTIAL_LANGS } from '../../website/lang.js';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { useTranslation }  from 'react-i18next';
import { useInView }      from '../../website/useInView.js';
import { usePageMeta }    from '../../website/usePageMeta.js';
import { useBreakpoint }  from '../../website/useBreakpoint.js';
import Header             from './Header.jsx';
import HeroSection        from './HeroSection.jsx';
import StatsSection       from './StatsSection.jsx';
import PartnersSection    from './PartnersSection.jsx';
import MountainBackdrop   from './MountainBackdrop.jsx';
import { ISRAEL_TREKS_LIVE } from '../../data/israelFlag.js';
import { HOME_COURSES } from '../../data/expeditionGroups.js';
import { SkCardsSection } from './Skeleton.jsx';

/* ── Lazy-loaded (below the fold) ── */
const ExpeditionExplorer  = lazy(() => import('./ExpeditionExplorer.jsx'));
const IsraelTrips         = lazy(() => import('./IsraelTrips.jsx'));
const CommunitySection  = lazy(() => import('./CommunitySection.jsx'));
const ImpactSection     = lazy(() => import('./ImpactSection.jsx'));
const FounderSection    = lazy(() => import('./FounderSection.jsx'));
const ReviewsSection = lazy(() => import('./ReviewsSection.jsx'));
const GallerySection = lazy(() => import('./GallerySection.jsx'));
const PressSection   = lazy(() => import('./PressSection.jsx'));
const BlogPreview    = lazy(() => import('./BlogPreview.jsx'));
const CTASection     = lazy(() => import('./CTASection.jsx'));
const SiteFooter     = lazy(() => import('./SiteFooter.jsx'));

/* ── Scroll progress bar ── */
function ScrollProgress() {
  const barRef = useRef(null);
  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct  = docH > 0 ? (window.scrollY / docH) * 100 : 0;
      if (barRef.current) barRef.current.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div ref={barRef} style={{
      position:   'fixed',
      top:        0,
      left:       0,
      zIndex:     9999,
      height:     '3px',
      width:      '0%',
      background: 'linear-gradient(90deg, #6D28D9, #A78BFA)',
      transition: 'width 0.08s linear',
      pointerEvents: 'none',
      willChange: 'transform',
      transform:  'translateZ(0)',
    }} />
  );
}

/* ── Divider between sections ── */
function Divider() {
  return (
    <div style={{
      height:     '1px',
      background: '#ECEAF8',
      margin:     '0 5%',
    }} />
  );
}

/* ── Fade-in wrapper (scroll-triggered) ── */
function FadeIn({ children, delay = 0 }) {
  const [ref, inView] = useInView(0.08);
  return (
    <div
      ref={ref}
      style={{
        opacity:    inView ? 1 : 0,
        transform:  inView ? 'translateY(0)' : 'translateY(36px)',
        transition: `opacity 0.65s ease ${delay}ms, transform 0.65s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
        willChange: inView ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
}

/* ── Organization JSON-LD schema ── */
/* Matches the static Organization node the shell generator writes into the
   homepage index.html (same @id so Google merges them - no duplicate entity).
   The static copy covers non-JS crawlers; this runtime copy covers a homepage
   reached by client-side navigation, where the static index.html is not re-read. */
const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type':    ['Organization', 'TravelAgency'],
  '@id':      'https://www.highair-expeditions.com/#organization',
  name:       'HighAir Expeditions',
  url:        'https://www.highair-expeditions.com',
  logo:       'https://www.highair-expeditions.com/Logo.png',
  /* aggregateRating is intentionally NOT here. The Organization's rating lives
     only in the static homepage shell (home-jsonld). This runtime copy shares the
     same @id, so if it ALSO carried a rating Google would merge the two nodes and
     report "multiple aggregate ratings". Keep the rating single-sourced. */
  contactPoint: {
    '@type':             'ContactPoint',
    telephone:           '+972-55-563-6975',
    contactType:         'customer service',
    availableLanguage:   ['Hebrew', 'English'],
  },
  sameAs: [
    'https://www.facebook.com/highair.expeditions',
    'https://www.instagram.com/highair_expeditions/',
    'https://www.youtube.com/@HighAirExpeditions',
    'https://www.tiktok.com/@highair_expeditions',
  ],
};

/* ── Page ── */
export default function HomeV2() {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'he';
  const { isMobile } = useBreakpoint();

  /* Inject Organization JSON-LD into <head> */
  useEffect(() => {
    const existing = document.getElementById('org-jsonld');
    if (existing) return; // already injected (StrictMode double-invoke guard)

    const script = document.createElement('script');
    script.id        = 'org-jsonld';
    script.type      = 'application/ld+json';
    script.textContent = JSON.stringify(ORG_SCHEMA);
    document.head.appendChild(script);

    return () => {
      const el = document.getElementById('org-jsonld');
      if (el) el.remove();
    };
  }, []);

  usePageMeta({
    title:         isRtl
      ? 'HighAir Expeditions | טרקים ומשלחות טיפוס הרים בארץ ובעולם'
      : tx("Trekking and Climbing Expeditions | HighAir Expeditions"),
    description:   isRtl
      ? 'HighAir Expeditions מארגנת טרקים ומשלחות טיפוס הרים בארץ ובעולם. קילימנג׳רו, אוורסט בייס קמפ, אלברוס, אנאפורנה ועוד, עם תרומה לחולי סרטן בכל מסע.'
      : tx(
      "Guided trekking and climbing expeditions worldwide. Kilimanjaro, Everest Base Camp, Aconcagua, Ama Dablam & more. Small groups, experienced local guides, 94% summit success on Kilimanjaro. Every expedition supports cancer patients."
    ),
    canonicalPath: '/',
  });

  const PARTIAL = PARTIAL_LANGS.includes(currentLang());
  return (
    <div style={{ position: 'relative', background: 'transparent' }}>

      {/* ── Subtle black-and-white mountain backdrop (fixed, behind everything) ── */}
      <MountainBackdrop />

      {/* ── Scroll progress bar ── */}
      <ScrollProgress />

      {/* ── Fixed navbar ── */}
      <Header />

      {/* ── Page sections ── */}
      <main id="main-content" style={{ paddingTop: isMobile ? '80px' : '124px' }}>

        {/* Hero + Stats: above the fold, no FadeIn needed */}
        <HeroSection />
        <StatsSection />
        <PartnersSection />

        {/* the sections below the fold on their way: their shape holds the page, so the footer
            does not show first and then get pushed away (owner, 21 Dec 2026) */}
        <Suspense fallback={<SkCardsSection isMobile={isMobile} />}>

          <FadeIn><FounderSection /></FadeIn>

          <Divider />
          <FadeIn><ExpeditionExplorer type="climbs" /></FadeIn>

          <Divider />
          <FadeIn><ExpeditionExplorer type="treks" /></FadeIn>

          {/* The mountaineering course, its own section after the treks (owner, 15 Dec 2026);
              only on a site that offers a course (expeditionGroups.js) */}
          {HOME_COURSES.length > 0 && (<>
          <Divider />
          <FadeIn><ExpeditionExplorer type="courses" /></FadeIn>
          </>)}

          {ISRAEL_TREKS_LIVE && (<>
          <Divider />
          <Divider />
          <FadeIn><IsraelTrips /></FadeIn>
          </>)}

          <Divider />
          <FadeIn><ImpactSection /></FadeIn>

          <Divider />
          <FadeIn><ReviewsSection /></FadeIn>

          <Divider />
          <GallerySection />

          <Divider />
          <FadeIn><PressSection home /></FadeIn>  {/* owner, 13 Dec 2026: back to the slider, he did not like the magazine look */}

          {/* German and Spanish: no magazine (core pages only, lang.js) */}
          {!PARTIAL && (<>
          <Divider />
          <FadeIn><BlogPreview /></FadeIn>
          </>)}

          <FadeIn><CommunitySection /></FadeIn>

          <FadeIn><CTASection /></FadeIn>
          <SiteFooter />

        </Suspense>
      </main>

    </div>
  );
}
