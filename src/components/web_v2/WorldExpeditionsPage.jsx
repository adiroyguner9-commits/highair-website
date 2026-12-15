/**
 * WorldExpeditionsPage.jsx - dedicated landing page for the world expeditions.
 * Mounted three times: /treks (type="treks"), /climbs (type="climbs") and
 * /courses (type="courses", the mountaineering course, owner 15 Dec 2026).
 *
 * Own <Header/> + <SiteFooter/> (no shared route shell, same as SafariPage and
 * IsraelTreksPage). A hero, then the full grid of that type's destinations -
 * reuses the homepage ExpeditionExplorer section in `fullPage` mode (same cards,
 * same altitude filter), so nothing is duplicated.
 */

import { tx, loc } from '../../website/lang.js';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePhoneHero } from '../../website/phoneHero.js';
import { usePageMeta, itemList, breadcrumbList } from '../../website/usePageMeta.js';
import { HOME_TREKS, HOME_CLIMBS, HOME_COURSES } from '../../data/expeditionGroups.js';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import ExpeditionExplorer from './ExpeditionExplorer.jsx';

/* Per-type copy, hero image and SEO. Kept here so the routes share one component. */
const CONFIG = {
  treks: {
    heroImg:   '/images/cards/annapurna.webp',
    heroPos:   'center',
    h1He:      'הטרקים שלנו בעולם',
    h1En:      'Our Treks Around the World',
    subHe:     'מהבלקן דרך אתיופיה ועד להימלאיה בנפאל - הטרקים שאסור לפספס.',
    subEn:     'From the Balkans through Ethiopia to the Himalayas in Nepal - the treks you cannot miss.',
    seoTitleHe: 'HighAir Expeditions | טרקים בעולם',
    seoTitleEn: 'World Treks | HighAir Expeditions',
    seoDescHe:  'כל הטרקים של HighAir בעולם - מהבלקן ואתיופיה ועד ההימלאיה בנפאל. מדריכים מקצועיים, קבוצות קטנות ותרומה למאבק במחלת הסרטן. בחרו את הטרק הבא שלכם.',
    seoDescEn:  "All of HighAir's world treks - from the Balkans and Ethiopia to the Himalayas in Nepal. Professional guides, small groups, supporting the fight against cancer. Choose your next trek.",
  },
  climbs: {
    heroImg:   '/images/cards/kilimanjaro.webp',
    heroPos:   'center',
    h1He:      'משלחות טיפוס הרים בעולם',
    h1En:      'Mountain Climbing Expeditions',
    subHe:     'מקילימנג׳רו דרך אלברוס ועד לאקונקגואה - הטיפוסים שמשנים חיים.',
    subEn:     'From Kilimanjaro through the Himalayas to Aconcagua - climbs that change lives.',
    seoTitleHe: 'HighAir Expeditions | משלחות טיפוס הרים',
    seoTitleEn: 'Mountain Climbing Expeditions | HighAir Expeditions',
    seoDescHe:  'כל משלחות טיפוס ההרים של HighAir - קילימנג׳רו, אלברוס, אקונקגואה, אמה דבלאם ועוד. מדריכים מוסמכים, ליווי מלא ותרומה למאבק במחלת הסרטן. מעפילים לכל פסגה.',
    seoDescEn:  "All of HighAir's mountain climbing expeditions - Kilimanjaro, Aconcagua, Ama Dablam, Island Peak and more. Experienced local guides, full support, supporting the fight against cancer.",
  },
  courses: {
    heroImg:   '/images/cards/swiss-alps.webp',
    heroPos:   'center',
    h1He:      'קורס טיפוס הרים',
    h1En:      'Mountaineering Course',
    subHe:     'לומדים לטפס על הרים מושלגים, בקבוצה קטנה ועם מדריכי הרים מוסמכים.',
    subEn:     'Learn to climb snow-covered mountains, in a small group with certified mountain guides.',
    seoTitleHe: 'HighAir Expeditions | קורס טיפוס הרים',
    seoTitleEn: 'Mountaineering Course | HighAir Expeditions',
    seoDescHe:  'קורס טיפוס הרים של HighAir: קורס טיפוס אלפיני בשוויץ, הליכה על קרחון, גרזן קרח וקרמפונים, חילוץ מקרוואסים ופסגה של 4,027 מ׳. קבוצה קטנה ומדריכי הרים מוסמכים.',
    seoDescEn:  "HighAir's mountaineering course: an alpine climbing course in Switzerland, with glacier travel, ice axe and crampons, crevasse rescue and a 4,027m summit. Small groups and certified mountain guides.",
  },
};
const LIST = { treks: HOME_TREKS, climbs: HOME_CLIMBS, courses: HOME_COURSES };

export default function WorldExpeditionsPage({ type = 'treks' }) {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'he';
  const { isMobile } = useBreakpoint();
  const cfg = CONFIG[type] || CONFIG.treks;
  const heroImg = usePhoneHero(cfg.heroImg, 'list');   // a phone gets the slice it shows

  /* SEO + Schema.org (canonical, OG, hreflang, JSON-LD) via the shared hook. */
  const list = (LIST[type] || HOME_TREKS).filter(e => e.slug && !e.teaser);
  usePageMeta({
    title:         isRtl ? cfg.seoTitleHe : tx(cfg.seoTitleEn),
    description:   isRtl ? cfg.seoDescHe  : tx(cfg.seoDescEn),
    canonicalPath: `/${type}`,
    image:         cfg.heroImg,
    jsonLd: [
      breadcrumbList([
        { name: isRtl ? 'בית' : tx("Home"), url: '/' },
        { name: isRtl ? cfg.h1He : tx(cfg.h1En), url: `/${type}` },
      ]),
      itemList(list.map(e => ({
        name: isRtl ? (e.nameHe || e.name) : (loc(e, "name") || e.name || e.nameHe),
        url:  `/expedition/${e.slug}`,
      }))),
    ],
  });

  /* A site with no course (German, Spanish) has no course page: home, same language,
     like any address that is not a page there (main.jsx) */
  if (type === 'courses' && !HOME_COURSES.length) return <Navigate to="/" replace />;

  return (
    <div style={{ direction: isRtl ? 'rtl' : 'ltr', background: '#FFFFFF' }}>
      <Header />

      {/* ── Hero ── */}
      <section style={{
        position: 'relative',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        textAlign: 'center',
        minHeight: isMobile ? '340px' : '440px',
        padding: isMobile ? '140px 6% 48px' : '184px 8% 72px',
        overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: `url(${heroImg}) ${cfg.heroPos}/cover no-repeat` }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(10,8,24,0.55), rgba(10,8,24,0.78))' }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '760px' }}>
          <h1 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(30px,6vw,56px)', fontWeight: 800,
            color: '#FFFFFF', margin: '0 0 18px', letterSpacing: '-0.02em', lineHeight: 1.08,
            textShadow: '0 2px 24px rgba(0,0,0,0.5)',
          }}>
            {isRtl ? cfg.h1He : tx(cfg.h1En)}
          </h1>
          <p style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(16px,2.5vw,20px)', fontWeight: 400,
            color: 'rgba(255,255,255,0.9)', margin: 0, lineHeight: 1.6,
            textShadow: '0 1px 10px rgba(0,0,0,0.5)',
          }}>
            {isRtl ? cfg.subHe : tx(cfg.subEn)}
          </p>
        </div>
      </section>

      {/* ── The full grid (reused homepage section, fullPage mode) ── */}
      <ExpeditionExplorer type={type} fullPage />

      <SiteFooter />
    </div>
  );
}
