/**
 * ExpeditionDetail.jsx - Full expedition detail page (web_v2)
 * Route: /expedition/:id
 * RTL Hebrew · Ploni font · inline styles only · React 18
 */

import { scrollerProps } from '../../website/a11y.js';
import { tx, loc, currentLang, PARTIAL_LANGS, localMonths, BASE_URLS } from '../../website/lang.js';
import { groupSizeTyped, nameTyped, leadErrorKind, LEAD_ERROR_HE, LEAD_ERROR_EN, missingFields, revealField, FIELD_NEEDED_HE, FIELD_NEEDED_EN, MONTH_NEEDED_HE, MONTH_NEEDED_EN, CONSENT_NEEDED_HE, CONSENT_NEEDED_EN } from '../../website/formRules.js';
import { firstNoteIsGroupSize, GROUP_NOUN, activityEn } from '../../website/tripNotes.js';
import { metresText } from '../../website/units.js';
import { calendarDay } from '../../website/calendarDay.js';
import { tripEvents, groupIsFull, departureCount } from '../../website/tripSchema.js';
import AltitudeProfile from './AltitudeProfile.jsx';
import BookWithConfidence from './BookWithConfidence.jsx';
import { Fragment, useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { getAttribution } from '../../utils/attribution.js';
import { fetchDepartures } from '../../utils/departures.js';
import { useParams, useNavigate, useSearchParams, Navigate, Link } from 'react-router-dom';
import { GEAR_ARTICLE_FOR_TRIP, GEAR_LINE } from '../../data/gear/gearLinks.js';
import { useTranslation } from 'react-i18next';
import { EXPS } from '../../data/trips.js';
import { usePageMeta, tourSchema, breadcrumbList, faqPage } from '../../website/usePageMeta.js';
import FaqAccordion from './FaqAccordion.jsx';
import { FAQ_BY_SLUG, makeDefaultFaq, makeDefaultFaqEn, notesWithExperience } from '../../data/faqData.js';
import { COLOR, RADIUS, EASING, FS, SHADOW, BTN, glass } from '../../website/theme.js';
import { SkDepartures, Sk, ViewerImg } from './Skeleton.jsx';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePhoneHero } from '../../website/phoneHero.js';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import PhoneField, { defaultDial, formatFullPhone, validatePhone as checkPhone } from './PhoneField.jsx';
import StatsSection from './StatsSection.jsx';
import BookingWidget from './BookingWidget.jsx';
import { srcSetOf } from '../../website/imageVariants.js';
import { MountainIcon, StarIcon, MedalIcon, ClockIcon, TagIcon, CalendarIcon, ShareIcon, TreeIcon, LionIcon } from '../Icons.jsx';
import { Analytics, useScrollDepth, trackLead, priceToUsd } from '../../utils/analytics.js';
import { identifyFromResponse } from '../../utils/posthog.js';
import PhotoGallery from './PhotoGallery.jsx';
import useSwipe from './useSwipe.js';   // the gallery, shared with the homepage
import GALLERY from '../../website/galleryManifest.json';
import { galleryFor } from '../../website/galleryAbroad.js';
import VideoTestimonials from './VideoTestimonials.jsx';
/* Video testimonials section hidden on every trip page (owner, 12 Dec 2026: few visitors opened them).
   Set to true to bring the section back. */
const SHOW_VIDEO_TESTIMONIALS = false;
import ExpeditionReviews, { RatingPill } from './ExpeditionReviews.jsx';
import { GOOGLE_REVIEWS_BY_SLUG, GOOGLE_REVIEWS_SUBTITLE, GOOGLE_REVIEWS_URL } from '../../data/googleReviews.js';
import { HIDDEN_ON_EN } from '../../data/expeditionGroups.js';
import { groupEventsOf } from '../../website/sites.js';
/* Safari-only blocks. Every one is rendered behind an isSafariExp gate, so a
   climb page renders exactly what it rendered before. */
import {
  SafariSummaryCard, SafariSectionNav, SafariForMe, SafariRouteMap,
  SafariPacking, SafariPricing, SafariInclusions, SafariVisa, SafariSection,
  NAV_SENTINEL_ID,
} from './SafariDetailSections.jsx';
import EmailHint from './EmailHint.jsx';

/* The gear line in the included list stays plain text, no link to the article (owner, 13 Dec 2026). */
const SHOW_GEAR_LINK = false;

/* ─── Translation helpers ───────────────────────────────────────── */
const HE_TO_EN_MONTHS = {
  'ינואר':'January','פברואר':'February','מרץ':'March','אפריל':'April',
  'מאי':'May','יוני':'June','יולי':'July','אוגוסט':'August',
  'ספטמבר':'September','אוקטובר':'October','נובמבר':'November','דצמבר':'December'
};
function translateSeason(s, isRtl) {
  if (isRtl || !s) return s;
  let result = s;
  Object.entries(HE_TO_EN_MONTHS).forEach(([he, en]) => { result = result.replace(new RegExp(he, 'g'), en); });
  return result;
}
function translateDays(daysStr, isRtl) {
  if (isRtl || !daysStr) return daysStr;
  return daysStr
    .replace(/ימים/g, 'days')
    .replace(/יום/g, 'day')
    .replace(/ספארי/g, 'safari')
    .replace(/\+\s*/, '+ ');
}

/* ─── Default data ─────────────────────────────────────────────── */
const DEFAULT_REVIEWS = [
  { name: 'יוני לוי', date: 'ינואר 2025', rating: 5, text: 'חוויה של פעם בחיים. הצוות של HighAir היה מקצועי ברמה הגבוהה ביותר, תמיד שם לתמיכה. לא האמנתי שאצליח לעלות לפסגה אבל הם האמינו בי.', initial: 'י' },
  { name: 'מיכל שרון', date: 'מרץ 2025', rating: 5, text: 'הכל היה מושלם מהארגון ועד הרגע שעמדנו על הפסגה. המדריך שלנו היה מדהים - סבלני, מקצועי וגם כיף לבלות איתו.', initial: 'מ' },
  { name: 'רועי אברהם', date: 'פברואר 2025', rating: 5, text: 'הגעתי בלי ניסיון, חזרתי עם פסגה ועם חברים לחיים. HighAir הם לא רק חברת טיולים - הם משפחה.', initial: 'ר' },
];

const DEFAULT_REVIEWS_EN = [
  { name: 'Yoni Levi', date: 'January 2025', rating: 5, text: 'A once-in-a-lifetime experience. The HighAir team was professional at the highest level, always there for support. I didn\'t believe I could reach the summit, but they believed in me.', initial: 'Y' },
  { name: 'Michal Sharon', date: 'March 2025', rating: 5, text: 'Everything was perfect from the organization to the moment we stood on the summit. Our guide was incredible: patient, professional, and great company.', initial: 'M' },
  { name: 'Roi Abraham', date: 'February 2025', rating: 5, text: 'I arrived with no experience and came back with a summit and lifelong friends. HighAir is more than a travel company: they\'re family.', initial: 'R' },
];

const DEFAULT_NOT_INCLUDED = ['טיסות בינלאומיות', 'ביטוח נסיעות', 'הוצאות אישיות', 'ציוד אישי'];

const DEFAULT_NOT_INCLUDED_EN = [
  'International flights',
  'Travel insurance (mandatory)',
  'Personal climbing/trekking equipment',
  'Meals not specified in the itinerary',
  'Personal expenses and tips',
  'Visa fees (if applicable)',
];

/* A safari has nothing to do with summits, 20 km walking days or physical
   screening, so the climb list above reads as if it belongs to another product.
   This is the safari default (owner, Jul 30 2026: "draft it and I'll review").
   A trip can still override it with its own importantToNote array. */
const DEFAULT_IMPORTANT_SAFARI = [
  /* NOTE: index 0 is replaced at render time by the auto capacity sentence
     whenever groupCapacity is set, so keep a plain group-size line here. */
  'הספארי מתבצע בג׳יפ עד 6 מקומות בלבד!',
  'הנסיעה בשמורות מתבצעת בג׳יפי 4X4 פתוחי גג, המאפשרים צפייה וצילום ללא הפרעה!',
  'צוות מקומי ומנוסה עם נהגים-מדריכים דוברי אנגלית, שמכירים את השמורות ואת הרגלי בעלי החיים לעומק!',
  'צפייה בבעלי חיים היא חוויה בטבע פתוח - אין התחייבות לראות חיה מסוימת, אך המסלול נבנה כדי למקסם את הסיכוי!',
  'לאורך כל השהות בשמורה חובה להישמע להוראות הנהג-מדריך ולכללי הבטיחות, ובכלל זה איסור יציאה מהרכב!',
  'דרכון בתוקף לחצי שנה לפחות וויזה לטנזניה נדרשים לכניסה למדינה!',
  'מומלץ להתייעץ עם רופא לגבי חיסונים וטיפול מונע למלריה לפני היציאה!',
  'המסלול היומי עשוי להשתנות בהתאם למזג האוויר, לתנועת בעלי החיים ולשיקול דעת הצוות בשטח!',
  'הלינה בלודג׳ים ובקמפים בתוך השמורות או בסמוך אליהן, על בסיס פנסיון מלא!',
]; 

const DEFAULT_IMPORTANT_SAFARI_EN = [
  'The safari runs in a jeep with up to 6 seats only!',
  'Game drives are in open-roof 4X4 jeeps, allowing unobstructed viewing and photography!',
  'An experienced local team of English-speaking driver-guides who know the reserves and the animals\' habits deeply!',
  'Wildlife viewing happens in open nature - no specific animal can be guaranteed, but the route is built to maximize the chances!',
  'Throughout the reserve you must follow the driver-guide\'s instructions and the safety rules, including never leaving the vehicle!',
  'A passport valid for at least six months and a Tanzania visa are required for entry!',
  'Consult a doctor about vaccinations and malaria prophylaxis before departure!',
  'The daily route may change according to weather, animal movement and the team\'s judgement in the field!',
  'Accommodation is in lodges and camps inside or near the reserves, on full board!',
];

const DEFAULT_IMPORTANT = [
  'הטיפוס מתבצע בקבוצה עד 15 משתתפים בלבד!',
  'צוות מקומי ומנוסה עם מדריכים דוברי אנגלית, ניסיון רב בהובלת קבוצות בהרים, מעניקים ליווי מקצועי וחוויה אותנטית!',
  'על כל מטייל להישמע להוראות הצוות ולשמור על אחריותו וביטחונו האישי לאורך כל המסע!',
  'אישור רפואי והצהרת בריאות נדרשים כתנאי ליציאה למסע, על מנת לוודא התאמה ובריאות המטיילים!',
  'מטייל שלא יעמוד בדרישות הבריאותיות או הפיזיות, לא יורשה להצטרף למסע!',
  'אם אין לכם ניסיון קודם בטיפוסים, אם אתם מסוגלים ללכת כ-20 ק"מ ביום, אוהבים אתגרים ובעלי מוטיבציה גבוהה, הטיפוס בהחלט יכול להתאים לכם!',
  'המסלול עשוי להשתנות בהתאם למזג האוויר או לפי שיקול דעת המדריכים המוסמכים בשטח!',
  'בטיחות לפני פסגה - בהרים אין הבטחה להגעה לפסגה, אך תמיד יש התחייבות לבטיחות מעל לכל!',
  'במקרה של ירידה מוקדמת מההר, מכל סיבה שהיא, כל ההוצאות הנוספות הכרוכות בכך חלות על המטייל, כגון לינה נוספת בבית מלון, ארוחות, וכל שינוי הנדרש בטיסות.',
];

const DEFAULT_IMPORTANT_EN = [
  'The expedition runs in groups of up to 15 participants only!',
  'Experienced local team with English-speaking guides, extensive mountain leadership experience - delivering professional support and an authentic experience!',
  'Every participant must follow the team\'s instructions and take personal responsibility for their safety throughout the journey!',
  'Medical clearance and a health declaration are required before departure to ensure participant fitness and wellbeing!',
  'Any participant who does not meet the health or physical requirements will not be permitted to join the expedition!',
  'If you have no prior experience but can walk ~20 km a day, love challenges, and have high motivation - this expedition can absolutely be for you!',
  'The route may change according to weather conditions or at the discretion of the certified guides in the field!',
  'Safety before summit - in the mountains there is no guarantee of reaching the summit, but there is always a commitment to safety above all!',
  'In the event of an early descent from the mountain, for any reason, all additional costs involved are the traveler\'s responsibility, such as extra hotel nights, meals, and any required flight changes.',
];

const getWhyCards = (exp, isRtl) => {
  const activity = isRtl ? (exp?.typeHe || 'טיפוס') : (activityEn(exp) || 'Climbing');
  const country  = isRtl ? (exp?.countryHe || '') : (loc(exp, 'country') || exp?.country || '');

  /* A safari keeps the perks that genuinely apply and drops the ones that only
     make sense on a mountain (owner, Jul 30 2026): no training plan, no
     satellite device, no altitude-sickness guide. The gear list stays but points
     at SAFARI gear, and the store discounts stay because they apply to every
     HighAir traveler. */
  if (exp?.type === 'Safari') {
    return isRtl ? [
      { icon: '📱', title: 'אזור אישי לכל מטייל באפליקציה שלנו', desc: '' },
      { icon: '🎒', title: 'רשימת ציוד לספארי', desc: '' },
      { icon: '✈️', title: 'סגירת טיסה אטרקטיבית', desc: '' },
      { icon: '🛡️', title: 'סגירת ביטוח אטרקטיבי', desc: '' },
      { icon: '🏬', title: '10% הנחה על ציוד בחנות ״לפידות״', desc: '' },
      { icon: '🕶️', title: '15% הנחה על משקפי ספורט בחנות ״Swift Optics״', desc: '' },
      { icon: '🏪', title: '20% הנחה על ציוד בחנות ״גרביטי״', desc: '' },
      { icon: '🏪', title: '20% הנחה על ציוד ברשת ״אלפין סטייל״', desc: '' },
      { icon: '🏬', title: '25% הנחה על ציוד ברשת ״פקל חגור״', desc: '' },
      { icon: '🥤', title: '25% הנחה על תוספי מזון בחנות ״פרו ראנר״', desc: '' },
      { icon: '📋', title: `מדריך להוצאת ויזה ל${country}`, desc: '' },
      { icon: '🤝', title: 'השתתפות בטיולי הקהילה שלנו', desc: '' },
      { icon: '📞', title: 'ליווי 24/7 משלב ההכנה ולאורך כל הספארי', desc: '' },
    ] : [
      { icon: '📱', title: tx('A personal area for every traveler in our app - the whole journey in one place'), desc: '' },
      { icon: '🎒', title: tx('Safari gear list'), desc: '' },
      { icon: '✈️', title: tx('Guidance on the best flights and travel insurance from your city'), desc: '' },
      { icon: '📋', title: tx('Visa guide for {0}', [country]), desc: '' },
      { icon: '📞', title: tx('24/7 support from preparation through the whole safari'), desc: '' },
    ];
  }
  /* German and Spanish: the same list, in the reader's words (lang.js) */
  if (!isRtl && PARTIAL_LANGS.includes(currentLang())) {
    return [
      { icon: '📱', title: tx('A personal area for every climber in our app - the whole journey in one place'), desc: '' },
      { icon: '🏋️', title: tx(exp?.type === 'Trekking' ? 'A training plan for the trek' : 'A training plan for the climb'), desc: '' },
      { icon: '🎒', title: tx(exp?.type === 'Trekking' ? 'A gear list for the trek' : 'A gear list for the climb'), desc: '' },
      { icon: '✈️', title: tx('Guidance on the best flights and travel insurance from your city'), desc: '' },
      { icon: '🏔️', title: tx('Info guide on altitude sickness and coping'), desc: '' },
      ...(exp?.continent !== 'europe' ? [{ icon: '📋', title: tx('Visa guide for {0}', [country]), desc: '' }] : []),
      { icon: '📞', title: tx(exp?.type === 'Trekking' ? '24/7 support from preparation to the end of the trek' : '24/7 support from preparation to the summit'), desc: '' },
    ];
  }
  if (!isRtl) {
    return [
      { icon: '📱', title: 'A personal area for every climber in our app - the whole journey in one place', desc: '' },
      { icon: '🏋️', title: `Training Plan for ${activity}`, desc: '' },
      { icon: '🎒', title: `Gear List for ${activity}`, desc: '' },
      { icon: '✈️', title: 'Guidance on the best flights and travel insurance from your city', desc: '' },
      { icon: '🏔️', title: 'Info guide on altitude sickness and coping', desc: '' },
      ...(exp?.continent !== 'europe' ? [{ icon: '📋', title: `Visa guide for ${country}`, desc: '' }] : []),
      { icon: '📞', title: `24/7 support from prep to summit during the ${activity}`, desc: '' },
    ];
  }
  return [
    { icon: '📱', title: 'אזור אישי לכל מטפס באפליקציה שלנו', desc: '' },
    { icon: '🏋️', title: `תכנית אימונים כהכנה ל${activity}`, desc: '' },
    { icon: '🎒', title: `רשימת ציוד ל${activity}`, desc: '' },
    { icon: '✈️', title: 'סגירת טיסה אטרקטיבית', desc: '' },
    { icon: '🛡️', title: 'סגירת ביטוח אטרקטיבי', desc: '' },
    { icon: '📡', title: '10% הנחה על מכשיר לווייני - מגנוס', desc: '' },
    { icon: '🏬', title: '10% הנחה על ציוד בחנות ״לפידות״', desc: '' },
    { icon: '🕶️', title: '15% הנחה על משקפי ספורט בחנות ״Swift Optics״', desc: '' },
    { icon: '🏪', title: '20% הנחה על ציוד בחנות ״גרביטי״', desc: '' },
    { icon: '🏪', title: '20% הנחה על ציוד ברשת ״אלפין סטייל״', desc: '' },
    { icon: '🏬', title: '25% הנחה על ציוד ברשת ״פקל חגור״', desc: '' },
    { icon: '🥤', title: '25% הנחה על תוספי מזון בחנות ״פרו ראנר״', desc: '' },
    { icon: '🏔️', title: 'דף מידע לגבי מחלת גבהים והתמודדות איתה', desc: '' },
    ...(exp?.continent !== 'europe' ? [{ icon: '📋', title: `מדריך להוצאת ויזה ל${country}`, desc: '' }] : []),
    { icon: '🤝', title: 'השתתפות בטיולי הקהילה שלנו', desc: '' },
    { icon: '📞', title: `ליווי 24/7 משלב ההכנה ובמהלך ה${activity}`, desc: '' },
  ];
};

/* The lead form card is shown in one place at a time: on the page, or, on a phone whose
   lead bar was pressed, in the bottom sheet (a portal into it). Same element, same state,
   same submit, so a lead from the sheet reaches /api/submit-lead exactly as one from the
   page. Until the sheet's slot exists, the card stays on the page. */
function FormSlot({ inSheet, target, placeholder, children }) {
  if (inSheet && target) return <>{placeholder}{createPortal(children, target)}</>;
  return children;
}

/* ─── Scroll helper ─────────────────────────────────────────────── */
/* A draft record's unfilled fields hold "[למילוי]". Nothing that still holds
   that marker may render, so both price displays and the meta description read
   through here. */
const filled = v => (v && !/\[(למילוי|TO FILL)\]/.test(String(v)) ? v : null);

/* The safari page's in-page nav. Ids must match the SafariSection ids below. */
const SAFARI_NAV = [
  { id: 'sf-overview',   label: 'מבוא',        labelEn: 'Overview' },
  { id: 'sf-for-me',     label: 'בשבילי?',      labelEn: 'For me?' },
  { id: 'sf-itinerary',  label: 'המסלול',       labelEn: 'Itinerary' },
  { id: 'sf-price',      label: 'מחירים',       labelEn: 'Price' },
  { id: 'sf-inclusions', label: 'מה כלול',      labelEn: 'Inclusions' },
  { id: 'sf-packing',    label: 'מה לארוז',     labelEn: 'Packing' },
  { id: 'sf-visa',       label: 'ויזה ומסמכים', labelEn: 'Visa' },
];

function scrollToForm() {
  const el = document.getElementById('contact-form');
  if (!el) return;
  /* scrollIntoView re-calculates position in real-time during the scroll,
     so lazy-loaded images shifting the layout don't break the target.
     scroll-margin-top on the element handles the fixed header offset. */
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ─── Separator ─────────────────────────────────────────────────── */
/* The phone's "show all" control for the intro and the long lists (owner, 17 Nov 2026).
   The hidden part stays in the page (display: none), so Google still reads it. */
function MoreToggle({ open, onClick, moreLabel, lessLabel }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
      <button type="button" onClick={onClick} aria-expanded={open} style={{
        display: 'inline-flex', alignItems: 'center', gap: '8px',
        padding: '10px 22px', minHeight: '44px',
        border: `1.5px solid ${COLOR.primary}`, borderRadius: RADIUS.full, background: '#fff',
        color: COLOR.primary, fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700, cursor: 'pointer',
      }}>
        {open ? lessLabel : moreLabel}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>
  );
}

function Separator() {
  return <div className="ha-sep" style={{ borderTop: '1px solid #ECEAF8', margin: 0 }} />;
}

/* ─── DateChip ──────────────────────────────────────────────────── */
function DateChip({ date }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '10px 20px',
        borderRadius: RADIUS.full,
        border: '1.5px solid #ECEAF8',
        background: hovered ? COLOR.primary : '#FAFAFE',
        color: hovered ? 'white' : '#3D3B5A',
        fontFamily: "'Ploni', sans-serif",
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'default',
        transition: `background 200ms ${EASING.smooth}, color 200ms ${EASING.smooth}, border-color 200ms ${EASING.smooth}`,
        userSelect: 'none',
        borderColor: hovered ? COLOR.primary : '#ECEAF8',
      }}
    >
      {date}
    </div>
  );
}

/* ─── WhyCard ───────────────────────────────────────────────────── */
function WhyCard({ card }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        border: '1px solid #ECEAF8',
        borderRadius: RADIUS.lg,
        padding: '14px 18px',
        transition: `box-shadow 200ms ${EASING.smooth}, transform 200ms ${EASING.smooth}`,
        boxShadow: hovered ? '0 4px 20px rgba(0,0,0,0.08)' : 'none',
        transform: hovered ? 'translateY(-2px)' : 'none',
        direction: 'inherit',
        background: '#fff',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '22px', flexShrink: 0 }}>{card.icon}</span>
        <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', fontWeight: 600, color: '#0A0818', lineHeight: 1.4 }}>{card.title}</span>
      </div>
    </div>
  );
}

/* ─── ReviewCard ────────────────────────────────────────────────── */
function ReviewCard({ review }) {
  const { i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const initial = review.initial || (review.name ? review.name[0] : '?');
  return (
    <div style={{ border: '1px solid #ECEAF8', borderRadius: RADIUS.xl, padding: '24px', direction: dir, background: '#fff' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <div style={{
          width: '40px', height: '40px',
          background: COLOR.primary, borderRadius: RADIUS.full,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontWeight: 700, fontSize: '16px',
          fontFamily: "'Ploni', sans-serif", flexShrink: 0,
        }}>
          {initial}
        </div>
        <div>
          <div style={{ fontFamily: "'Ploni', sans-serif", fontWeight: 700, fontSize: '15px', color: '#0A0818' }}>{review.name}</div>
          <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#6B6B8A' }}>{review.date}</div>
        </div>
      </div>
      <div style={{ color: '#F59E0B', fontSize: '16px', marginBottom: '10px', letterSpacing: '1px' }}>
        {'★'.repeat(review.rating)}
      </div>
      <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#3D3B5A', lineHeight: 1.75, margin: 0 }}>
        {review.text}
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════ */
export default function ExpeditionDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isMobile, isTablet } = useBreakpoint();
  const isNarrow = isMobile || isTablet;
  const { t, i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl = dir === 'rtl';

  /* A teaser ("בקרוב") has no public page — its slug 404s, and it's kept out of the
     sitemap, the HTML shells and every on-site link. ?preview=1 renders the draft so
     we can build and review it privately; preview pages are noindex, so the public can
     neither reach nor discover it until the teaser flag is removed at launch. */
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const exp = EXPS.find(e => e.slug === slug && (isPreview || !e.teaser));
  /* A private trip (the Tanzania safaris): no group departures. The traveller picks the month, and
     the price goes by how many they are (mockData `prices`, `months`). */
  const programme = exp?.prices ? exp : null;
  /* What the hero paints first: a hero video's poster, else the hero image.
     A phone gets the slice it shows (scripts/gen-phone-heroes.mjs). */
  const heroImage = usePhoneHero(exp?.heroVideo ? exp.heroVideo.replace('.mp4', '-poster.jpg') : (exp?.heroImg || exp?.img), 'trip');
  const heroVideoSrc = usePhoneHero(exp?.heroVideo, 'video');

  /* The hero video starts only once the page has loaded. Its mp4 (1.8MB for
     Kilimanjaro, measured 24 Oct 2026) used to download beside the page's own
     code, which on a phone pushed the first screen back. Until then the poster
     shows, the video's own first frame, so the screen looks the same. Same rule
     as the homepage hero, except phones still get the video here. */
  const [heroVideoOn, setHeroVideoOn] = useState(false);
  const heroVideoRef = useRef(null);
  useEffect(() => {
    let id;
    const start = () => {
      id = ('requestIdleCallback' in window)
        ? requestIdleCallback(() => setHeroVideoOn(true), { timeout: 2000 })
        : setTimeout(() => setHeroVideoOn(true), 1200);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      if (id) (window.cancelIdleCallback || clearTimeout)(id);
      window.removeEventListener('load', start);
    };
  }, []);
  /* Explicit play() for iOS Safari, where the autoplay attribute alone does not
     start a video whose src arrives after mount. */
  useEffect(() => {
    if (heroVideoOn) heroVideoRef.current?.play().catch(() => {});
  }, [heroVideoOn, exp?.heroVideo]);

  /* Schema.org JSON-LD: Tour + Breadcrumbs + FAQ — built once per expedition.
     This is what unlocks rich-result eligibility on Google for tour queries
     ("טיפוס קילימנג'רו", "Mt Kilimanjaro tour from Israel", etc.). */
  /* Determine price currency from the priceStr field (€ = EUR, else USD) */
  const expPriceCurrency = exp?.priceStr?.startsWith('€') ? 'EUR' : 'USD';

  /* FAQ items - a single source shared by the FAQPage schema and the visible
     accordion below, so the structured data is always backed by on-page content. */
  const faqEntry = exp ? FAQ_BY_SLUG[exp.slug] : null;
  const expFaqItems = exp
    ? (isRtl
        ? (faqEntry?.he?.length ? faqEntry.he : makeDefaultFaq(exp?.groupCapacity || 15, exp?.experienceHe, exp))
        : (loc(exp, 'faq')   /* faqDe / faqEs, baked into the site's trip file (tripI18n.js) */
           || (faqEntry?.en?.length ? faqEntry.en : makeDefaultFaqEn(exp?.groupCapacity || 15, loc(exp, "experience"), exp))))
    : [];

  /* The trip's name and country as search engines get them: in the language of
     the site. The English, German and Spanish pages used to hand over the
     Hebrew ones (audit W21, 12 Nov 2026). The foreign name and description are
     the ones the static page of that site carries. */
  const schemaName    = !exp ? '' : isRtl ? `${exp.nameHe}${exp.countryHe ? ' · ' + exp.countryHe : ''}` : (loc(exp, 'name') || exp.name);
  const schemaCountry = !exp ? '' : isRtl ? (exp.countryHe || exp.country) : (loc(exp, 'country') || exp.country);

  const expJsonLd = exp ? [
    tourSchema({
      name:          schemaName,
      /* Every value guarded: an unfilled draft would otherwise publish
         "[למילוי]" into the search result itself. */
      description:   isRtl
        /* a name that already says the country ("קורס טיפוס אלפיני בשוויץ") is not followed by it again */
        ? `${exp.nameHe}${exp.countryHe && !exp.nameHe.includes(exp.countryHe) ? ' ב' + exp.countryHe : ''}${[filled(exp.elev), filled(exp.days)].filter(Boolean).length ? ' - ' + [filled(exp.elev) && metresText(exp.elev, 'he'), filled(exp.days)].filter(Boolean).join(', ') : ''}. ${programme ? 'ספארי פרטי הכולל ג׳יפ, נהג-מדריך, לינה וארוחות' : 'משלחת מלאה הכוללת מדריכים, לינה וציוד'}, מבית HighAir Expeditions.${filled(exp.priceStr) ? ` החל מ-${exp.priceStr}.` : ''}`
        : (filled(loc(exp, 'seoDescription')) || filled(loc(exp, 'desc')) || ''),
      image:         exp.img,
      url:           `/expedition/${exp.slug}`,
      country:       schemaCountry,
      durationDays:  typeof exp.days === 'number' ? exp.days : (parseInt(exp.days) || undefined),
      priceFrom:     exp.price || undefined,
      priceCurrency: expPriceCurrency,
      /* aggregateRating + review nodes are single-sourced in the static shell
         only. Emitting them here too (same TouristTrip url) would make Google
         see two ratings for one trip - "multiple aggregate ratings". */
    }),
    breadcrumbList([
      { name: isRtl ? 'בית'       : tx('Home'),        url: '/' },
      programme ? { name: 'ספארי בטנזניה', url: '/safari' }
        : { name: isRtl ? 'משלחות'   : tx('Expeditions'), url: '/#expeditions' },
      { name: isRtl ? exp.nameHe : (loc(exp, 'name') || exp.name), url: `/expedition/${exp.slug}` },
    ]),
    faqPage(expFaqItems.slice(0, 8)),
  ] : null;

  usePageMeta(exp ? {
    title:         isRtl
      ? (exp.seoTitle    || `${exp.nameHe} ${exp.countryHe ? '(' + exp.countryHe + ')' : ''} | HighAir Expeditions`)
      : (loc(exp, "seoTitle")  || `${loc(exp, "name") || exp.name} in ${exp.country} | HighAir Expeditions`),
    description:   isRtl
      ? (exp.seoDescription   || `${exp.nameHe} ב${exp.countryHe || exp.country} - ${exp.elev ? metresText(exp.elev, 'he') + ', ' : ''}${exp.days || ''}. הצטרפו למשלחת מאורגנת עם מדריכים מקצועיים, תרומה למלחמה בסרטן.`)
      : (loc(exp, "seoDescription") || `${loc(exp, "name") || exp.name} expedition in ${exp.country}. ${exp.elev ? exp.elev + ', ' : ''}${exp.days || ''}. Professional guides, 94% summit success rate. Every expedition supports cancer patients.`),
    canonicalPath: `/expedition/${exp.slug}`,
    image:         exp.ogImage ? `https://www.highair-expeditions.com${exp.ogImage}` : exp.img ? `https://www.highair-expeditions.com${exp.img}` : undefined,
    jsonLd:        expJsonLd,
    ogType:        'product',
    noIndex:       !!exp.teaser || exp.live === false || (!isRtl && HIDDEN_ON_EN.has(exp.slug)),   // a draft (?preview=1), a hidden trip, or a trip not offered in English must never be indexed
  } : {
    title:       'HighAir Expeditions | משלחות הרים',
    description: 'משלחות טיפוס הרים וטרקים בעולם.',
    canonicalPath: '/expedition/' + slug,
    noIndex:     true,
  });

  /* ── Floating bar state ── */
  const heroRef = useRef(null);
  const [barVisible, setBarVisible] = useState(false);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setBarVisible(!entry.isIntersecting),
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  /* ── Phone lead bar (owner, approved 11 Dec 2026, mockup "מוקאפ כפתור קבוע לנייד") ──
     PostHog: 88% of the traffic is on a phone, 58% of Kilimanjaro visitors never scroll
     down to the form, and 41 of 83 who left details booked a call. So on a phone a bar
     with the price and the button stays at the bottom of the screen once the hero's own
     button has left the view, and goes away while the form itself is on screen, so the
     page never shows two buttons for one thing. Its button opens the SAME form (the same
     state, the same handleSubmit, the same /api/submit-lead body) in a sheet from the
     bottom, and the sheet goes straight on to the call booking as step 2 of 2. The form
     is shown in one place at a time (FormSlot), so every field id stays unique.
     The computer and the tablet do not change. */
  const formSecRef = useRef(null);
  const [formInView, setFormInView] = useState(false);
  const [cookieOpen, setCookieOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);          // the sheet is up (drives the slide)
  const [sheetHoldsForm, setSheetHoldsForm] = useState(false); // the form lives in the sheet, kept through the slide down
  const sheetRef = useRef(null);
  const sheetTimer = useRef(null);
  const [sheetBody, setSheetBody] = useState(null);           // the sheet's slot for the form card

  /* The form's top has come into the view (on screen, or already scrolled past to the footer).
     Read on every scroll frame rather than by an IntersectionObserver: a jump straight from
     above the form to below it (the End key, a tap on the status bar) crosses no threshold
     and left the bar up over the footer. */
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = formSecRef.current;
      if (el) setFormInView(el.getBoundingClientRect().top < window.innerHeight);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [slug]);

  /* The cookie banner covers the same strip of the screen: the bar waits until it is answered. */
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    const read = () => setCookieOpen(document.body.classList.contains('ha-cookie-open'));
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);

  function openLeadSheet(label = 'mobile_lead_bar', where = 'expedition_sticky_bar') {
    clearTimeout(sheetTimer.current);
    Analytics.clickCTA(label, where);
    setSheetHoldsForm(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setSheetOpen(true)));
  }
  function closeLeadSheet() {
    setSheetOpen(false);
    clearTimeout(sheetTimer.current);
    sheetTimer.current = setTimeout(() => setSheetHoldsForm(false), 340);
  }
  useEffect(() => () => clearTimeout(sheetTimer.current), []);
  /* Things people tap expecting the form (the price, a departure's "לפרטים"): on a phone they
     open the same sheet as the bottom bar, on a computer they scroll to the form as before
     (PostHog dead clicks, 11 Dec 2026). */
  function goToForm(label) {
    if (isMobile) openLeadSheet(label, 'expedition_page');
    else { Analytics.clickCTA(label, 'expedition_page'); scrollToForm(); }
  }
  /* While the bar shows, the WhatsApp and accessibility buttons sit above it (index.html, body.ha-lead-bar-on). */
  const leadBarOn = isMobile && barVisible && !formInView && !cookieOpen && !sheetHoldsForm;
  useEffect(() => {
    document.body?.classList.toggle('ha-lead-bar-on', leadBarOn);
    return () => document.body?.classList.remove('ha-lead-bar-on');
  }, [leadBarOn]);
  /* Leaving the phone layout (a turned tablet, a dragged window) puts the form back on the page. */
  useEffect(() => { if (!isMobile && sheetHoldsForm) { setSheetOpen(false); setSheetHoldsForm(false); } }, [isMobile, sheetHoldsForm]);

  /* While the sheet is up the page behind it does not scroll, Escape closes it, and the
     WhatsApp and accessibility buttons step aside (index.html, body.ha-lead-sheet). */
  useEffect(() => {
    if (!sheetOpen) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    body.classList.add('ha-lead-sheet');
    const onKey = e => { if (e.key === 'Escape') closeLeadSheet(); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => { try { sheetRef.current?.focus({ preventScroll: true }); } catch { /* not focusable */ } }, 60);
    return () => {
      clearTimeout(t);
      body.style.overflow = prevOverflow;
      body.classList.remove('ha-lead-sheet');
      window.removeEventListener('keydown', onKey);
    };
  }, [sheetOpen]);

  /* ── Scroll depth tracking — 25/50/75/90% per expedition page ── */
  useScrollDepth({ page: 'expedition', label: exp?.slug || slug });

  /* ── Google Ads remarketing — tag expedition page visitors ── */
  useEffect(() => {
    if (!exp) return;
    // Fires on every expedition page view — used to build remarketing audiences
    // in Google Ads: "visited /expedition/ AND NOT converted"
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event:           'view_expedition',
      expedition_slug: exp.slug,
      expedition_name: exp.nameHe,
    });
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'view_expedition', {
        send_to:         'AW-16520015098',
        expedition_slug: exp.slug,
        expedition_name: exp.nameHe,
      });
    }
  }, [exp?.slug]);

  /* ── The gallery, from the list made at build time (scripts/gen-gallery.mjs).
     It used to be discovered by loading 1.webp to 50.webp in full on page load,
     every photo downloaded before anyone scrolled to it (Kilimanjaro: 3.3 MB,
     19 Oct 2026). The list already knows each photo's size, landscape first. */
  useEffect(() => {
    if (!exp) return;
    const list = galleryFor(GALLERY[exp.slug], currentLang());
    setResolvedGallery(list.map(x => x.src));
    setImgOrientations(Object.fromEntries(list.map((x, i) => [i, x.w >= x.h ? 'landscape' : 'portrait'])));
  }, [exp?.slug]);

  /* The grid and the phone carousel show a copy sized for them; the lightbox
     opens the original. Cloudinary galleries (Gallery_URLs) get the same from
     a resize in the URL. */
  const thumbOf = useMemo(() => {
    const local = Object.fromEntries((GALLERY[exp?.slug] || []).map(x => [x.src, x.thumb]));
    return src => local[src]
      || (/res\.cloudinary\.com\/.+\/upload\/(?!w_|c_|q_|f_)/.test(src) ? src.replace('/upload/', '/upload/w_1200,c_limit,q_auto,f_auto/') : src);
  }, [exp?.slug]);

/* ── Itinerary accordion: array of open indices, first open by default ── */
  const [openItinerary, setOpenItinerary] = useState([]);
  const [itineraryTab, setItineraryTab] = useState('safari'); // 'trek' | 'safari'
  const [hoveredItinerary, setHoveredItinerary] = useState(null);
  function toggleItinerary(idx) {
    setOpenItinerary(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  }

  /* ── FAQ accordion ── */

  /* ── Gallery lightbox ── */
  const [imgOrientations, setImgOrientations] = useState({});
  const [resolvedGallery, setResolvedGallery] = useState(null); // null = still probing

  /* ── Live groups from Airtable ── */
  /* Which Airtable groups this page lists (src/website/sites.js groupEventsOf): the Israeli
     groups on every site for now, since there are no international departures (owner,
     2 Dec 2026). The Hebrew site never lists the international ones. */
  const groupEvents = groupEventsOf(exp, i18n.language);
  const hasAirtable = groupEvents.length > 0;
  const [liveGroups, setLiveGroups]         = useState([]);
  const [groupsLoading, setGroupsLoading]   = useState(hasAirtable);
  const [groupsError, setGroupsError]       = useState(null);
  const [activeYear, setActiveYear]         = useState(null);
  const [activeMonth, setActiveMonth]       = useState(null);
  /* Kilimanjaro's two packages as a tab, one list at a time (owner, 17 Nov 2026). */
  const [kiliPkg, setKiliPkg]               = useState('climb');
  /* The phone's collapsed intro and lists: first paragraph, 6 + 4 included rows, 5 reasons, 3 notes */
  /* Intro, reasons and notes are always shown in full, no "read more" (owner, 12 Dec 2026) */
  const introOpen = true;
  const [includedOpen, setIncludedOpen] = useState(false);
  const whyOpen = true;
  const notesOpen = true;
  /* Summit updates: which card's photo is open full size (null = none) */
  const [summitZoom, setSummitZoom]     = useState(null);
  const summitCount = exp?.summitUpdates?.length || 0;
  const summitStep = d => setSummitZoom(i => (i === null ? i : Math.min(Math.max(i + d, 0), summitCount - 1)));
  const summitSwipe = useSwipe({ rtl: isRtl, onNext: () => summitStep(1), onPrev: () => summitStep(-1) });
  useEffect(() => {
    if (summitZoom === null) return;
    const onKey = e => {
      if (e.key === 'Escape') setSummitZoom(null);
      if (e.key === 'ArrowLeft')  summitStep(isRtl ? 1 : -1);
      if (e.key === 'ArrowRight') summitStep(isRtl ? -1 : 1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [summitZoom]);
  const [galleryUrls, setGalleryUrls]       = useState([]);

  useEffect(() => {
    if (!hasAirtable) return;
    setGroupsLoading(true);
    setGroupsError(null);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = new Date(today);
    /* Sinai is a short close-to-home trip (Egypt) - joinable right up to the
       departure day like an Israel trek, so it skips the 14-day advance cutoff
       that the international expeditions need for flights and visas. */
    if (exp?.slug !== 'sinai') cutoff.setDate(cutoff.getDate() + 14);

    /* All public departures with their seat counts, in one cached call
       (7 Nov 2026). This page used to page through Groups and then through
       every Customers row itself, eight calls a page, and the proxy's 30 a
       minute ran out by the fourth trip page: the dates vanished and, worse,
       a count cut short could show a full group as open. */
    fetchDepartures()
      .then(async allRecords => {
        const groupsData = { records: allRecords };

        /* Filter to groups matching this expedition's events.

           A group with Hidden checked in Airtable is a private departure: one
           family, or four friends who took the mountain for themselves. It may
           not appear here at all, and "here" is two things, not one - the dates
           list the visitor reads, and the Event JSON-LD built from liveGroups
           further down, which is what Google and the AI engines answer from.
           Onboarding and the destination picker have honoured the checkbox
           since the first private climb; this list never even asked Airtable
           for the field (owner, 12 Oct 2026: a private Kilimanjaro group
           "שלא יהיה חשוף לאנשים"). */
        const events = new Set(groupEvents.map(e => e.toLowerCase()));
        const relevant = (groupsData.records || []).filter(rec => {
          if (rec.fields['Hidden']) return false;
          const ev = (rec.fields['Event'] || '').toLowerCase();
          return events.has(ev);
        });

        /* Seats taken: counted on the server, per Group Name */
        const counts = {};
        relevant.forEach(rec => {
          const gn = rec.fields['Group Name'];
          if (gn) counts[gn] = rec.count || 0;
        });

        /* Build enriched group list */
        const enriched = relevant
          .map(rec => {
            const groupName = rec.fields['Group Name'] || rec.id;
            return {
              id:         rec.id,
              groupName,
              eventName:  rec.fields['Event'] || '',
              departure:  rec.fields['Departure'] || null,
              returnDate: rec.fields['Return']    || null,
              count:      counts[groupName] || 0,
              // Airtable {Capacity} wins per group — the owner opens/closes spots
              // from the base with no deploy (Jul 26 2026: Kili 23/09 showed
              // "full" from the hardcoded 15 while Airtable already allowed 16).
              // mockData's groupCapacity stays as the fallback for groups
              // without the field filled.
              capacity:   Number(rec.fields['Capacity']) || exp?.groupCapacity || 15,
            };
          })
          .filter(g => g.departure && new Date(g.departure) >= cutoff)
          .sort((a, b) => {
            const diff = new Date(a.departure) - new Date(b.departure);
            if (diff !== 0) return diff;
            const aSafari = a.eventName.toLowerCase().includes('safari') ? 1 : 0;
            const bSafari = b.eventName.toLowerCase().includes('safari') ? 1 : 0;
            return aSafari - bSafari;
          });

        setLiveGroups(enriched);
        if (enriched.length > 0) {
          const d = calendarDay(enriched[0].departure);
          setActiveYear(d.getFullYear());
          setActiveMonth(`${d.getFullYear()}-${d.getMonth()}`);
        }

        // Extract gallery URLs from first relevant group record, sorted landscape-first
        const galleryRec = relevant.find(rec => rec.fields['Gallery_URLs']);
        if (galleryRec) {
          const urls = galleryRec.fields['Gallery_URLs']
            .split('\n').map(u => u.trim()).filter(Boolean);
          if (urls.length) {
            Promise.all(urls.map(url => new Promise(resolve => {
              const probeUrl = url.includes('res.cloudinary.com') && url.includes('/upload/')
                ? url.replace('/upload/', '/upload/w_20,c_limit/')
                : url;
              const img = new Image();
              img.onload  = () => resolve({ url, w: img.naturalWidth, h: img.naturalHeight });
              img.onerror = () => resolve({ url, w: 1, h: 1 });
              img.src = probeUrl;
            }))).then(results => {
              results.sort((a, b) => (a.w >= a.h ? 0 : 1) - (b.w >= b.h ? 0 : 1));
              setGalleryUrls(results.map(r => r.url));
            });
          }
        }
      }).catch(err => {
        console.error('[dates]', err);
        setGroupsError(err.message);
      }).finally(() => setGroupsLoading(false));
  }, [groupEvents.join(',')]);

  /* Event JSON-LD for each upcoming departure (from the live Airtable groups),
     so Google and AI engines can answer "when is the next <expedition>". Kept in
     its own <script id="events-jsonld"> so it never collides with the page-jsonld
     that usePageMeta owns. Rebuilt whenever the live groups change. */
  useEffect(() => {
    const prev = document.getElementById('events-jsonld');
    if (prev) prev.remove();
    if (!exp || exp.teaser || !liveGroups.length) return;

    /* In the site's own language and on its own address, and a full group is
       sold out, not in stock (audit W21; the list itself: tripSchema.js). */
    const siteUrl = BASE_URLS[currentLang()] || BASE_URLS.he;
    const events = tripEvents({
      exp,
      groups:      liveGroups,
      name:        schemaName,
      description: isRtl
        ? (exp.seoDescription || `יציאה מתוזמנת ל${exp.nameHe} עם HighAir Expeditions.`)
        : (filled(loc(exp, 'seoDescription')) || filled(loc(exp, 'desc')) || ''),
      place:       schemaCountry,
      pageUrl:     `${siteUrl}/expedition/${exp.slug}`,
      siteUrl,
      today:       new Date().toISOString().slice(0, 10),
    });

    const script = document.createElement('script');
    script.id   = 'events-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': events });
    document.head.appendChild(script);

    return () => { const el = document.getElementById('events-jsonld'); if (el) el.remove(); };
  }, [exp?.slug, liveGroups, i18n.language]);

  /* helpers. Every date shown is read with calendarDay(): the day written in
     the string, whatever the visitor's time zone (W19). */
  function formatDateRange(dep, ret) {
    const d = calendarDay(dep);
    const r = calendarDay(ret || dep);
    const dd  = String(d.getDate()).padStart(2, '0');
    const rr  = String(r.getDate()).padStart(2, '0');
    const mm  = String(d.getMonth() + 1).padStart(2, '0');
    if (!ret || (d.getMonth() === r.getMonth() && d.getFullYear() === r.getFullYear())) {
      return `${dd}-${rr}/${mm}`;
    }
    const mm2 = String(r.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}-${rr}/${mm2}`;
  }

  function eventLabel(name) {
    const n = (name || '').toLowerCase();
    if (isRtl) {
      if (n.includes('safari')) return `${exp.typeHe} + ספארי`;
      return `${exp.typeHe} בלבד`;
    } else {
      if (n.includes('safari')) return `${activityEn(exp) || exp.typeHe} + Safari`;
      return `${activityEn(exp) || exp.typeHe} Only`;
    }
  }

  function monthKey(dep) {
    const d = calendarDay(dep);
    return `${d.getFullYear()}-${d.getMonth()}`;
  }

  function monthLabel(dep) {
    const d = calendarDay(dep);
    return d.toLocaleDateString(isRtl ? 'he-IL' : ({ de: 'de-DE', es: 'es-ES' }[currentLang()] || 'en-US'), { month: 'long', year: 'numeric' });
  }

  /* unique months from live groups */
  const years = [...new Set(liveGroups.map(g => calendarDay(g.departure).getFullYear()))].sort();
  /* On a phone there is no year picker above the months (owner, 17 Nov 2026: "אין צורך בשנה למעלה שיהיה
     רק החודשים", then "במחשב תשאיר כמו שזה היום ותשנה רק בנייד"): the months of every year sit in one
     row, and only when the list runs into a second year does a month carry its year. The computer
     keeps the year picker, as before. */
  const groupsForYear = (isMobile || !activeYear) ? liveGroups : liveGroups.filter(g => calendarDay(g.departure).getFullYear() === activeYear);
  const months = [...new Map(groupsForYear.map(g => [monthKey(g.departure), monthLabel(g.departure)])).entries()];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  /* A private programme has no group dates: its months are the next twelve, kept to its own season */
  const privateMonths = !programme ? [] : Array.from({ length: 13 }, (_, i) => new Date(today.getFullYear(), today.getMonth() + i, 1))
    .filter(d => programme.months.includes(d.getMonth() + 1) && (new Date(d.getFullYear(), d.getMonth() + 1, 0) - today) / 86400000 >= 30)
    .slice(0, 12)
    .map(d => [`${d.getFullYear()}-${d.getMonth()}`, monthLabel(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)]);
  const allMonths = programme ? privateMonths : [...new Map(liveGroups.filter(g => new Date(g.departure) >= today).map(g => [monthKey(g.departure), monthLabel(g.departure)])).entries()];
  const visibleGroups = groupsForYear.filter(g => monthKey(g.departure) === activeMonth);
  const monthRow = isMobile || groupsForYear.length > 2;
  /* Any month that has a women's-group departure gets its own "(נשים)" option
     in the form's month picker, so a lead can pick it without clicking the card.
     A month with ONLY a women's departure offers that option ALONE: December
     2026 is Kili_25_12_Women and nothing else, so a plain "דצמבר 2026" was a
     month we do not run (owner, Aug 14 2026). Both lists are by label, and the
     picker below emits an option only for the ones that actually exist. */
  const womenSuffix = isRtl ? ' (נשים)' : tx(" (Women)");
  const futureGroups = liveGroups.filter(g => new Date(g.departure) >= today);
  /* Deposit A checkout replaces the consultation call on a trip that has a
     payment link (exp.paymentUrl in mockData), but only while there is a
     departure to pay for. Sinai offered "register and pay the deposit" right
     under "the dates will be published soon" (11 Nov 2026). With no future
     departure the page is an ordinary enquiry form, and the checkout comes back
     by itself the day a date is added. */
  const isPayFlow = !!exp?.paymentUrl && futureGroups.length > 0;
  const isWomensGroup = g => (g.groupName || '').toLowerCase().includes('women');
  const womenMonths   = [...new Set(futureGroups.filter(isWomensGroup).map(g => monthLabel(g.departure)))];
  const regularMonths = programme ? allMonths.map(([, label]) => label) : [...new Set(futureGroups.filter(g => !isWomensGroup(g)).map(g => monthLabel(g.departure)))];
  const capacity = exp?.groupCapacity || 15;
  /* Nepal climbs above 6000m run at a 1:1 guiding ratio (a personal Sherpa per
     climber), NOT a group of up to N — so the "important to know" line about group
     size is the wrong unit for them (owner, Aug 30 2026). */
  const oneToOne = exp?.type === 'Climbing' && exp?.country === 'Nepal' && (exp?.elevNum || 0) > 6000;
  /* noDates = no live Airtable groups → show only "Flexible" in the form */
  const noDates = allMonths.length === 0;
  const [heroBtnHovered, setHeroBtnHovered] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  /* ── Form state ── */
  const [form, setForm] = useState({ name: '', month: '', age: '', groupSize: programme ? '2' : '1', dial: defaultDial(), phone: '', email: '', experience: '', privacy: false });

  /* Origin travels with the lead — see utils/attribution.js. */
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  /* "אולי מאוחר יותר" / "Maybe later" under the calendar: the thank-you takes its place. The
     Hebrew page kept a state of its own for it (showBooking) that nothing ever read, so the
     button did nothing there since the day the calendar was added (review, 1 Dec 2026). */
  const [callSkipped, setCallSkipped] = useState(false);
  useEffect(() => { setCallSkipped(false); }, [slug]);
  /* The phone sheet opens step 2 (the call booking) at its top, not where the send button was. */
  useEffect(() => { if (status === 'success') sheetRef.current?.scrollTo?.(0, 0); }, [status]);
  const [isWaitlist,  setIsWaitlist]  = useState(false);
  /* A trip with no departure takes a waitlist, not a call (owner, 15 Dec 2026: "יעדים שאין להם כרגע
     תאריך ... לא לתת להם לקבוע פגישה אלא רק להיכנס לרשימת המתנה והם יקבלו מייל ברגע שייפתחו
     תאריכים"). Only once the dates have loaded: a list that failed to load is not "no dates". The
     waitlist buttons (no dates, sold out) lead to the same: the lead is a Waitlist one, there is no
     calendar after it, and the email goes when a new group opens (waitlist-notify). */
  const datesKnown = !hasAirtable || (!groupsLoading && !groupsError);
  const waitlistMode = isWaitlist || (noDates && datesKnown);
  /* The dates are still on their way: what depends on them (the hero button's words, the
     form's line, the month list) is drawn as a shape, not as the "no dates" version that
     changed a second later (owner, 21 Dec 2026). */
  const datesPending = hasAirtable && groupsLoading;
  /* Tags a lead as coming from the women's-group card so the team can tell it
     apart from a regular October lead. Cleared if the month is changed by hand. */
  const [womenGroup,  setWomenGroup]  = useState(false);
  /* The departure whose "details" button was pressed. The month picker can only say the month, so the date and
     the route of that row travel to the lead beside it (owner, approved 12 Nov 2026). Cleared when the visitor
     then picks a month by hand: the row no longer speaks for them. */
  const [pickedDeparture, setPickedDeparture] = useState(null);
  const [ageError,   setAgeError]   = useState('');
  /* the required fields still empty at the last press of send, said under each one
     (website/formRules.js missingFields: the browser's bubble is not seen in the
     Facebook and Instagram in-app browsers) */
  const [missing, setMissing] = useState([]);
  const isMissing = id => missing.includes(id);
  const fieldDone = id => { if (missing.includes(id)) setMissing(m => m.filter(x => x !== id)); };
  const edge = (id, err) => (err || isMissing(id) ? '#DC2626' : '#E5E3F0');
  const neededMsg = id => (id === 'lead-month' ? (isRtl ? MONTH_NEEDED_HE : tx(MONTH_NEEDED_EN)) : (isRtl ? FIELD_NEEDED_HE : tx(FIELD_NEEDED_EN)));
  const NEEDED_STYLE = { margin: '4px 0 0', fontSize: '12px', color: '#DC2626', fontFamily: "'Ploni', sans-serif" };


  /* ── Phone validation ── */
  function validatePhone(val) {
    const ok = checkPhone(form.dial, val);
    setPhoneError(ok || !val ? '' : isRtl ? 'מספר טלפון לא תקין' : tx("Invalid phone number"));
    return ok;
  }

  /* ── Email validation ── */
  function validateEmail(val) {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());
    setEmailError(ok || !val ? '' : (isRtl ? 'כתובת המייל אינה תקינה' : tx("Please enter a valid email address.")));
    return ok;
  }

  /* ── Age validation ── */
  /* 16 on every trip, 10 on Kilimanjaro, where a child comes with a parent or an adult
     (owner, 12 Nov 2026: "מינימום זה 10 בליווי הורה או מבוגר"). The FAQ says the same. */
  const minAge = exp?.slug?.includes('kilimanjaro') ? 10 : 16;
  function validateAge(val) {
    const n = Number(val);
    if (val && n < minAge) {
      setAgeError(minAge === 10
        ? (isRtl ? 'גיל מינימלי להשתתפות הוא 10, בליווי הורה או מבוגר' : tx("Minimum age to participate is 10, with a parent or an adult"))
        : (isRtl ? 'גיל מינימלי להשתתפות הוא 16' : tx("Minimum age to participate is 16")));
      return false;
    }
    setAgeError('');
    return true;
  }

  /* ── Form submit ── */
  /* A safari enquiry asks fewer questions than a climb: no age gate and no
     trekking-experience essay (owner, Jul 30 2026). Name / month / people /
     phone / email / consent is the whole form. */
  const isSafari = exp?.type === 'Safari';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!exp) return;
    const empty = missingFields([
      ['lead-name', true, form.name],
      ['lead-month', true, form.month],
      ['lead-age', !isSafari, form.age],
      ['lead-group', true, form.groupSize],
      ['lead-phone', true, form.phone],
      ['lead-email', true, form.email],
      ['lead-experience', !isSafari, form.experience],
      ['lead-privacy', true, form.privacy ? 'yes' : ''],   // last on the page, so the fields above come first
    ]);
    setMissing(empty);
    if (empty.length) { revealField(empty[0]); return; }
    if (!validateEmail(form.email)) { revealField('lead-email'); return; }
    if (!validatePhone(form.phone)) { revealField('lead-phone'); return; }
    if (!isSafari && !validateAge(form.age)) { revealField('lead-age'); return; }
    setStatus('loading');
    try {
      const res = await fetch('/api/submit-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            Name: form.name,
            Phone: formatFullPhone(form.dial, form.phone),
            Email: form.email,
            'Expedition': exp.nameHe,
            'Preferred Month': form.month,
            'Age': form.age ? Number(form.age) : undefined,
            'Group Size': Number(form.groupSize) || 1,
            'Experience': form.experience || undefined,
            'Source': (waitlistMode ? 'Waitlist - ' : 'Expedition Page - ') + exp.nameHe + (womenGroup ? ' · קבוצת נשים (עדי טנא)' : ''),
          },
          calendarId: exp.ghlCalendarId || '',
          expeditionTag: exp.tagHe || exp.name || '',
          ...(pickedDeparture ? { departure: pickedDeparture } : {}),
          ...getAttribution(),
        }),
      });
      if (!res.ok) {
        /* Which field the server means decides the wording; its own English is
           never shown (formRules.js leadErrorKind). */
        let said = '';
        try { said = (await res.json())?.error || ''; } catch {}
        const kind = leadErrorKind(res.status, said);
        setErrorMsg(isRtl ? LEAD_ERROR_HE[kind] : tx(LEAD_ERROR_EN[kind]));
        setStatus('error');
        return;
      }
      identifyFromResponse(res);   // PostHog: this visitor = this lead, for its closing later (utils/posthog.js)
      /* ── Conversion tracking ── */
      Analytics.leadSubmit({ source: (waitlistMode ? 'waitlist' : 'expedition_page'), expedition: exp.nameHe });
      const leadTracked = trackLead({ source: waitlistMode ? 'waitlist' : 'expedition_page', slug: exp.slug, name: exp.nameHe, value: priceToUsd(exp) });

      /* Expeditions with a Deposit A link continue straight to checkout instead
         of the consultation calendar. The lead is already saved above, so an
         abandoned checkout still leaves us the record. Status stays 'loading'
         so the button keeps its sending state until the browser navigates. */
      if (isPayFlow && !waitlistMode) {
        await leadTracked; // let the Ads conversion fire before leaving the page
        window.location.href = exp.paymentUrl;
        return;
      }
      setStatus('success');
    } catch (err) {
      setErrorMsg(isRtl ? LEAD_ERROR_HE.general : tx(LEAD_ERROR_EN.general));   // no answer at all: never the browser's own English
      setStatus('error');
    }
  }

  /* ── Form abandonment tracking: fires form_start on first focus,
        then form_field_focus once per field, via GTM dataLayer ── */
  const trackedFields = useRef(new Set());
  function trackFieldFocus(field) {
    if (trackedFields.current.has(field)) return;
    trackedFields.current.add(field);
    window.dataLayer = window.dataLayer || [];
    if (trackedFields.current.size === 1) {
      window.dataLayer.push({ event: 'form_start', expedition: exp?.nameHe });
    }
    window.dataLayer.push({ event: 'form_field_focus', field, expedition: exp?.nameHe });
  }

  /* ── Input styles ── */
  const inputStyle = {
    width: '100%',
    border: '1.5px solid #E5E3F0',
    borderRadius: RADIUS.lg,
    padding: '12px 16px',
    fontSize: FS.body,
    fontFamily: "'Ploni', sans-serif",
    direction: dir,
    outline: 'none',
    boxSizing: 'border-box',
    background: '#fff',
    color: '#3D3B5A',
    transition: `border-color 200ms ${EASING.smooth}`,
  };
  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontWeight: 600,
    fontSize: '14px',
    color: '#3D3B5A',
    fontFamily: "'Ploni', sans-serif",
    direction: dir,
    textAlign: 'start',
  };

  /* ─────────────── unknown trip ─────────────────── */
  /* A trip this site does not have (an old link, a page not open yet) goes to
     the home page in the same language instead of a dead end (owner, 5 Nov
     2026: "תמיד שהברירת מחדל תעבור לדף בית באותה השפה... ולא 404"). It used to
     print "המשלחת לא נמצאה" in Hebrew on every site. */
  if (!exp) return <Navigate to="/" replace />;
  /* A trip not offered abroad (Sinai: starts at the Israeli border, prices in
     shekels) goes home on the foreign sites instead of showing its page
     (owner, 6 Nov 2026: Israel-related pages are not for the foreign sites). */
  if (!isRtl && !isPreview && HIDDEN_ON_EN.has(exp.slug)) return <Navigate to="/" replace />;


  /* ── Derived data ── */
  const reviews = exp.reviews?.length ? exp.reviews : (isRtl ? DEFAULT_REVIEWS : DEFAULT_REVIEWS_EN);
  /* Real Google reviews for this trip, Hebrew site only (owner, 12 Dec 2026) */
  const googleReviews = isRtl ? (GOOGLE_REVIEWS_BY_SLUG[exp.slug]?.filter(r => !(programme && r.kosher)) || null) : null;

  const notIncludedRaw = isRtl
    ? (exp.notIncluded?.length ? exp.notIncluded : DEFAULT_NOT_INCLUDED)
    : (loc(exp, "notIncluded")?.length ? loc(exp, "notIncluded") : DEFAULT_NOT_INCLUDED_EN);
  const extrasMarker = isRtl ? 'תוספות (לא חובה):' : tx("Optional extras:");
  const extrasIdx = notIncludedRaw.indexOf(extrasMarker);
  const notIncluded = extrasIdx === -1 ? notIncludedRaw : notIncludedRaw.slice(0, extrasIdx);
  const extrasItems = extrasIdx === -1 ? [] : notIncludedRaw.slice(extrasIdx + 1);
  /* The older safari drafts (3 / 5 / 7 days) keep their own blocks; the private safaris are
     shown in the template of every other trip (owner, 19 Dec 2026). */
  const isSafariExp = isSafari && !programme;
  const importantToNote = isRtl
    ? notesWithExperience(exp.importantToNote?.length ? exp.importantToNote : (isSafari ? DEFAULT_IMPORTANT_SAFARI : DEFAULT_IMPORTANT), exp.experienceHe)
    : notesWithExperience(loc(exp, "importantToNote")?.length ? loc(exp, "importantToNote") : (isSafari ? DEFAULT_IMPORTANT_SAFARI_EN : DEFAULT_IMPORTANT_EN).map(x => tx(x)), loc(exp, "experience"));
  /* The group-size line that opens the list. In the Hebrew records the first
     note IS that line, so it takes its place. In the English records (which the
     German and Spanish sites translate) the first note is real content on most
     trips: "Yellow Fever vaccination is mandatory" for Ethiopia, "the whole trip
     runs in English" for Kilimanjaro, "prior experience above 5500m" for Lenin.
     Replacing it there deleted the trip's most important warning (11 Nov 2026),
     so there the line goes IN FRONT and the note stays.
     A safari is sold by JEEP, not by group size (owner, Jul 30 2026), and a
     Nepal climb above 6000m by its personal guide (Aug 30 2026), in the words of
     the trip's own included list, with no "1:1" (owner, 15 Nov 2026): "a personal
     climbing guide for each climber on summit day" on Island, Lobuche and Mera,
     "a personal Sherpa guide all the way to the summit" on the expeditions. The
     German and Spanish lists follow the English one line for line. */
  const personalGuideAt = (exp.includedEn || []).findIndex(l => /^A personal (climbing|Sherpa) guide\b/.test(l));
  const personalGuideLine = isRtl
    ? (exp.included || []).find(l => /^מדריך (טיפוס|שרפה) אישי/.test(l))
    : personalGuideAt === -1 ? undefined : (loc(exp, "included") || exp.includedEn || [])[personalGuideAt];
  const groupLine = oneToOne
    ? (personalGuideLine || null)
    : !capacity ? null
    : isSafari
      ? (isRtl
          ? `הספארי מתבצע בג׳יפ עד ${capacity} מקומות בלבד!`
          : tx("The safari runs in a jeep with up to {0} seats only!", [capacity]))
      : (isRtl
          ? `ה${exp.typeHe || 'טיפוס'} מתבצע בקבוצה עד ${capacity} משתתפים בלבד!`
          : PARTIAL_LANGS.includes(currentLang())
          ? tx("The expedition runs in groups of up to {0} participants only!", [capacity])
          : tx("The {0} runs in groups of up to {1} participants only!", [GROUP_NOUN[exp.type] || 'expedition', capacity]));
  const notesShown = !groupLine ? importantToNote
    : firstNoteIsGroupSize(exp, isRtl) ? [groupLine, ...importantToNote.slice(1)]
    : [groupLine, ...importantToNote];
  const includedItems = isRtl ? (exp.included || []) : (loc(exp, "included") || exp.included || []);
  const seasons = isRtl ? (exp.seasons || []) : ((loc(exp, "seasons") || exp.seasons || []).map(s => translateSeason(s, false)));
  const displayDays = isRtl ? exp.days : (loc(exp, "days") || translateDays(exp.days, false));
  /* A draft record ships a day skeleton whose titles are still "[למילוי] יום N".
     Those must never render, so they are dropped here: if nothing survives, the
     whole itinerary section falls away on its own existing length gate. */
  const itinerary = (isRtl ? (exp.itinerary || []) : (loc(exp, "itinerary") || exp.itinerary || []))
    .filter(d => filled(d.title));
  /* The longer version of the same expedition. Kilimanjaro's is a safari,
     Ethiopia's is five days through the tribes of the south — same mechanism,
     different words, so the labels come from the expedition and fall back to
     the safari wording that was hardcoded here. */
  const safariItinerary = isRtl
    ? (exp.safariItinerary   || exp.extensionItinerary   || [])
    : (loc(exp, "safariItinerary") || loc(exp, "extensionItinerary") || exp.safariItinerary || exp.extensionItinerary || []);

  /* ── Active itinerary based on tab ── */
  const hasSafari = (exp?.safariItinerary?.length > 0) || (loc(exp, "safariItinerary")?.length > 0)
                 || (exp?.extensionItinerary?.length > 0) || (loc(exp, "extensionItinerary")?.length > 0);
  /* On a phone one package choice drives both the dates and the programme (owner, 17 Nov 2026) */
  const itTab = (isMobile && hasSafari) ? (kiliPkg === 'safari' ? 'safari' : 'trek') : itineraryTab;
  const activeItinerary = itTab === 'safari' && hasSafari
    ? [...itinerary.slice(0, -1), ...safariItinerary]
    : itinerary;

  // Use probed results if ready, otherwise fall back to Airtable URLs or empty
  const validGalleryImages = galleryUrls.length > 0
    ? galleryUrls
    : (resolvedGallery ?? []);

  /* The page's sections, each once. A trek page shows them in the order the owner chose on
     17 Nov 2026 ("נראלי טוב תפרוס"): the dates straight after the intro, then the day-by-day
     programme, what is included, the proof (videos, summit updates, photos), why HighAir and
     what to know, the FAQ, and the form. A safari page keeps its own order, which its section
     tabs (SAFARI_NAV) follow. Real DOM order, not a CSS reorder, so a screen reader and a
     search engine read the page in the order a visitor sees it. */
  /* Which list rows the phone hides until "show all" (a header follows its rows) */
  const introClip    = isMobile && !introOpen;
  /* What is and isn't included is always shown in full (owner, 12 Dec 2026) */
  const listsClipped = false;
  const isPlainRow   = item => !item.endsWith(':') && !item.trimStart().startsWith('*');
  const clipFlags = (list, max, on) => { let n = 0; return list.map(item => { const plain = isPlainRow(item); if (plain) n++; return on && (plain ? n > max : n >= max); }); };
  const hideInc = clipFlags(includedItems, 6, listsClipped);
  const hideNot = clipFlags(notIncluded, 4, listsClipped);
  /* the button only where the short view really hides something */
  const includedHasMore = false;
  const includedTotal = [...includedItems, ...notIncluded, ...extrasItems].filter(isPlainRow).length;

  const sections = {
    reviews: googleReviews ? (
      <ExpeditionReviews reviews={googleReviews} subtitle={GOOGLE_REVIEWS_SUBTITLE[exp.slug]} isMobile={isMobile} />
    ) : null,
    intro: (<>
        {/* ── A. מבוא ──────────────────────────── */}
        <section id={isSafariExp ? 'sf-overview' : undefined} style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: isNarrow ? '1fr' : '1fr 1fr',
            gap: '48px',
            alignItems: 'stretch',
          }}>
            {/* Left column */}
            <div>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif",
                fontSize: 'clamp(24px, 3.5vw, 36px)',
                fontWeight: 700, color: '#0A0818',
                letterSpacing: '-0.02em', margin: '0 0 10px',
              }}>
                {isRtl ? 'מבוא' : tx("Overview")}
              </h2>
              {seasons.length > 0 && (
                <p style={{ fontSize: '14px', color: '#6B6B8A', margin: '0 0 16px', fontFamily: "'Ploni', sans-serif" }}>
                  {isRtl
                    ? `${seasons.length === 1 ? 'עונה מומלצת' : 'עונות מומלצות'} ל${exp.typeHe}: ${seasons.join(' | ')}`
                    : PARTIAL_LANGS.includes(currentLang())
                    ? tx("Recommended seasons: {0}", [seasons.join(' | ')])
                    : tx("Recommended Season{0} for {1}: {2}", [
                    seasons.length === 1 ? '' : 's',
                    activityEn(exp) || exp.typeHe,
                    seasons.join(' | ')
                  ])}
                </p>
              )}
              {(() => {
                /* filled(): a draft's desc holds the [למילוי] marker, which must
                   never reach the page. Empty renders no intro at all. */
                const descText = isRtl ? (filled(exp.desc) || '') : (filled(loc(exp, "desc")) || filled(exp.desc) || '');
                const parts = descText.split('\n\n');
                const body = parts.slice(0, -1);
                const cta  = parts[parts.length - 1];
                return (
                  <>
                    {body.map((p, i) => (
                      <p key={i} style={{ display: introClip && i > 0 ? 'none' : undefined, fontSize: '16px', color: '#3D3B5A', lineHeight: 1.75, margin: '0 0 16px', fontFamily: "'Ploni', sans-serif" }}>
                        {p}
                      </p>
                    ))}
                    {cta && (
                      <p style={{ display: introClip ? 'none' : undefined, fontSize: '16px', color: COLOR.primary, fontWeight: 700, lineHeight: 1.75, margin: '0 0 0', fontFamily: "'Ploni', sans-serif" }}>
                        {cta}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Right column - absolutely positioned inside relative wrapper so it always fills text height */}
            <div style={{ position: 'relative', minHeight: isNarrow ? '260px' : '400px' }}>
              {(exp.introImg || exp.img) ? (
                <img
                  src={exp.introImg || exp.img}
                  /* Foreign sites: the phone takes the 760px copy, the page's
                     largest paint (PageSpeed, 6 Nov 2026: 180 KB where 60 KB
                     will do). The Hebrew site is left as it is. */
                  srcSet={!isRtl ? srcSetOf(exp.introImg || exp.img) : undefined}
                  sizes={!isRtl ? '(max-width: 900px) 100vw, 560px' : undefined}
                  alt={isRtl ? exp.nameHe : (loc(exp, "name") || exp.name || exp.nameHe)}
                  fetchpriority="high"
                  decoding="async"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', borderRadius: RADIUS.xl, display: 'block' }}
                />
              ) : (
                <div style={{ position: 'absolute', inset: 0, background: exp.grad, borderRadius: RADIUS.xl }} />
              )}
            </div>
          </div>
        </section>
    </>),
    included: (<>
        <Separator />

        {isSafariExp && (
          <SafariSection id="sf-for-me" isMobile={isMobile}
            title={isRtl ? 'האם המסע הזה בשבילי?' : tx("Is this trip for me?")}
            sub={isRtl
              ? 'הספארי שלנו הוא פרטי, ולכן כמעט כל דבר בו נקבע לפי מי שנוסע.'
              : tx(
              "Our safaris are private, so almost everything about them is set by who is traveling."
            )}>
            <SafariForMe exp={exp} isRtl={isRtl} isMobile={isMobile} />
          </SafariSection>
        )}

        {/* ── B. מה כלול ומה לא כלול ─────────────
             Safari gets its own version further down, built on real content
             rather than this record's empty included/notIncluded arrays. */}
        {!isSafariExp && (
        <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 36px)',
            fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px',
          }}>
            {isRtl ? 'מה כלול ומה לא כלול?' : tx("Included & Excluded")}
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: isNarrow ? '1fr' : '1fr 1fr',
            gap: '20px',
            alignItems: 'start',
          }}>
            {/* כלול - green card */}
            <div style={{
              background: '#fff',
              borderRadius: RADIUS.xl,
              padding: isMobile ? '20px 18px' : '28px',
              border: '1px solid #E9E7F3',
            }}>
              <div style={{
                fontFamily: "'Ploni', sans-serif", fontSize: '18px',
                fontWeight: 700, color: '#0A0818', marginBottom: '20px',   /* foreign: WCAG contrast (6 Nov 2026) */
              }}>
                {isRtl ? 'מה כלול בתכנית?' : tx("What's Included?")}
              </div>
              {includedItems.map((item, i) => <div key={i} style={{ display: hideInc[i] ? 'none' : 'contents' }}>{(() => {
                const isHeader = item.endsWith(':');
                return isHeader ? (
                  <div key={i} style={{ marginTop: i > 0 ? '24px' : 0, marginBottom: '14px' }}>
                    <span style={{
                      display: 'inline-block',
                      background: '#F3EFFE', color: '#5B21B6',
                      fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700,
                      padding: '4px 14px', borderRadius: '999px',
                    }}>
                      {item.slice(0, -1)}
                    </span>
                  </div>
                ) : (
                  <div key={i} style={{
                    display: 'flex', gap: isMobile ? '10px' : '12px', alignItems: 'flex-start',
                    marginBottom: i < includedItems.length - 1 ? '14px' : 0,
                  }}>
                    <div style={{
                      width: '22px', height: '22px', borderRadius: '50%',
                      background: '#F3EFFE', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginTop: '1px',
                    }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={COLOR.primary} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                    </div>
                    <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '14px' : '15px', color: '#3D3B5A', lineHeight: isMobile ? 1.5 : 1.6 }}>{
                      /* "רשימת ציוד מפורטת" opens the trip's gear article, where there is one (owner, 29 Nov 2026) */
                      SHOW_GEAR_LINK && isRtl && GEAR_ARTICLE_FOR_TRIP[exp.slug] && GEAR_LINE.test(item)
                        ? <><Link to={`/blog/${GEAR_ARTICLE_FOR_TRIP[exp.slug]}`} style={{ color: '#6D28D9', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: '3px' }}>{item.match(GEAR_LINE)[0]}</Link>{item.replace(GEAR_LINE, '')}</>
                        : item
                    }</span>
                  </div>
                );
              })()}</div>)}
            </div>

            {/* לא כלול + תוספות - right column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* לא כלול - light red card */}
              <div style={{
                background: '#fff',
                borderRadius: RADIUS.xl,
                padding: isMobile ? '20px 18px' : '28px',
                border: '1px solid #E9E7F3',
              }}>
                <div style={{
                  fontFamily: "'Ploni', sans-serif", fontSize: '18px',
                  fontWeight: 700, color: '#0A0818', marginBottom: '20px',
                }}>
                  {isRtl ? 'מה לא כלול בתכנית?' : tx("What's Not Included?")}
                </div>
                {notIncluded.map((item, i) => <div key={i} style={{ display: hideNot[i] ? 'none' : 'contents' }}>{(() => {
                  const isHeader = item.endsWith(':');
                  const isFootnote = item.trimStart().startsWith('*');
                  if (isFootnote) {
                    return (
                      <div key={i} style={{ marginTop: '14px', paddingInlineStart: '34px' }}>
                        <span style={{
                          fontFamily: "'Ploni', sans-serif", fontSize: '13px',
                          color: '#6B6B8A', lineHeight: 1.6, fontStyle: 'italic',
                        }}>
                          {item}
                        </span>
                      </div>
                    );
                  }
                  return isHeader ? (
                    <div key={i} style={{ marginTop: i > 0 ? '24px' : 0, marginBottom: '14px' }}>
                      <span style={{
                        display: 'inline-block',
                        background: '#F1F1F4', color: '#4B4869',
                        fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700,
                        padding: '4px 14px', borderRadius: '999px',
                      }}>
                        {item.slice(0, -1)}
                      </span>
                    </div>
                  ) : (
                    <div key={i} style={{
                      display: 'flex', gap: isMobile ? '10px' : '12px', alignItems: 'flex-start',
                      marginBottom: i < notIncluded.length - 1 ? '14px' : 0,
                    }}>
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%',
                        background: '#F1F1F4', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginTop: '1px',
                      }}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
                      </div>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '14px' : '15px', color: '#3D3B5A', lineHeight: isMobile ? 1.5 : 1.6 }}>{
                      /* "רשימת ציוד מפורטת" opens the trip's gear article, where there is one (owner, 29 Nov 2026) */
                      SHOW_GEAR_LINK && isRtl && GEAR_ARTICLE_FOR_TRIP[exp.slug] && GEAR_LINE.test(item)
                        ? <><Link to={`/blog/${GEAR_ARTICLE_FOR_TRIP[exp.slug]}`} style={{ color: '#6D28D9', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: '3px' }}>{item.match(GEAR_LINE)[0]}</Link>{item.replace(GEAR_LINE, '')}</>
                        : item
                    }</span>
                    </div>
                  );
                })()}</div>)}
              </div>

              {/* תוספות אופציונליות - purple card */}
              {extrasItems.length > 0 && (
                <div style={{
                  display: listsClipped ? 'none' : undefined,
                  background: '#fff',
                  borderRadius: RADIUS.xl,
                  padding: isMobile ? '20px 18px' : '28px',
                  border: '1px solid #E9E7F3',
                }}>
                  <div style={{
                    fontFamily: "'Ploni', sans-serif", fontSize: '18px',
                    fontWeight: 700, color: '#6D28D9', marginBottom: '20px',
                  }}>
                    {isRtl ? 'תוספות אופציונליות' : tx("Optional Extras")}
                  </div>
                  {extrasItems.map((item, i) => (
                    <div key={i} style={{
                      display: 'flex', gap: isMobile ? '10px' : '12px', alignItems: 'flex-start',
                      marginBottom: i < extrasItems.length - 1 ? '14px' : 0,
                    }}>
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%',
                        background: '#7C3AED', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginTop: '1px',
                      }}>
                        <span style={{ color: 'white', fontSize: '11px', fontWeight: 700, lineHeight: 1, display: 'flex' }}>+</span>
                      </div>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '14px' : '15px', color: '#3D3B5A', lineHeight: isMobile ? 1.5 : 1.6 }}>{
                      /* "רשימת ציוד מפורטת" opens the trip's gear article, where there is one (owner, 29 Nov 2026) */
                      SHOW_GEAR_LINK && isRtl && GEAR_ARTICLE_FOR_TRIP[exp.slug] && GEAR_LINE.test(item)
                        ? <><Link to={`/blog/${GEAR_ARTICLE_FOR_TRIP[exp.slug]}`} style={{ color: '#6D28D9', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: '3px' }}>{item.match(GEAR_LINE)[0]}</Link>{item.replace(GEAR_LINE, '')}</>
                        : item
                    }</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {isMobile && includedHasMore && (
            <MoreToggle open={includedOpen} onClick={() => setIncludedOpen(o => !o)}
              moreLabel={isRtl ? `הצגת כל ${includedTotal} הפריטים` : tx("Show all {0} items", [includedTotal])}
              lessLabel={isRtl ? 'הצגה מקוצרת' : tx("Show less")} />
          )}
        </section>
        )}
    </>),
    programme: (<>
        {/* Altitude profile, foreign sites only (owner, 6 Nov 2026) */}
        {!isRtl && !isSafariExp && itinerary && <AltitudeProfile itinerary={itinerary} isMobile={isMobile} />}

        {/* ── C. תכנית הטיפוס (Itinerary Accordion) ── */}
        {itinerary && itinerary.length > 0 && (
          <>
            <Separator />
            <section id={isSafariExp ? 'sf-itinerary' : undefined} style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '16px', marginBottom: '28px' }}>
                <h2 style={{
                  fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
                  fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: 0,
                }}>
                  {isRtl ? `תכנית ה${exp.typeHe}` : t('expedition.itinerary')}
                </h2>
                {/* Route spec stated once, rather than repeated per day. */}
                {(isRtl ? exp.itineraryNote : (loc(exp, "itineraryNote") || exp.itineraryNote)) && (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    padding: '7px 16px', borderRadius: RADIUS.full,
                    background: '#F5F2FF', border: '1px solid #DDD6FE',
                    direction: dir,
                  }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4C1D95" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
                    </svg>
                    <span style={{
                      fontFamily: "'Ploni', sans-serif", fontSize: '13.5px',
                      fontWeight: 600, color: '#4C1D95',
                    }}>
                      {isRtl ? exp.itineraryNote : (loc(exp, "itineraryNote") || exp.itineraryNote)}
                    </span>
                  </div>
                )}
                {hasSafari && isMobile && (
                  /* the same tab as the dates, and the same choice */
                  <div role="tablist" style={{
                    display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px', width: '100%',
                    background: '#ECEAF8', borderRadius: RADIUS.lg, padding: '4px', boxSizing: 'border-box',
                  }}>
                    {[
                      { id: 'climb',  label: isRtl ? `${exp.extensionBaseLabelHe || 'טיפוס בלבד'} · ${itinerary.length} ימים`
                                                   : `${loc(exp, "extensionBaseLabel") || tx("Climb Only")} · ${itinerary.length}` },
                      { id: 'safari', label: isRtl ? `${exp.extensionLabelHe || 'טיפוס + ספארי'} · ${(itinerary.length - 1) + (safariItinerary?.length || 0)} ימים`
                                                   : `${loc(exp, "extensionLabel") || tx("Climb + 3-Day Safari")} · ${(itinerary.length - 1) + (safariItinerary?.length || 0)}` },
                    ].map(t => {
                      const on = kiliPkg === t.id;
                      return (
                        <button key={t.id} type="button" role="tab" aria-selected={on}
                          onClick={() => { setKiliPkg(t.id); setOpenItinerary([]); }} style={{
                          border: 'none', borderRadius: RADIUS.md, padding: '11px 8px', minHeight: '44px',
                          background: on ? '#fff' : 'transparent',
                          boxShadow: on ? '0 1px 4px rgba(30,27,75,0.10)' : 'none',
                          color: on ? '#0A0818' : '#5B5880',
                          fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: on ? 700 : 500,
                          cursor: 'pointer', transition: `background 0.2s ${EASING.smooth}`,
                        }}>
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {hasSafari && !isMobile && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { key: 'safari', label: isRtl
                          ? `${exp.extensionLabelHe || 'טיפוס + ספארי'} (${(itinerary.length - 1) + (safariItinerary?.length || 0)} ימים)`
                          : tx("{0} ({1} days)", [
                        loc(exp, "extensionLabel") || tx('Climbing + Safari'),
                        (itinerary.length - 1) + (safariItinerary?.length || 0)
                      ]) },
                      { key: 'trek',   label: isRtl
                          ? `${exp.extensionBaseLabelHe || 'טיפוס בלבד'} (${itinerary.length} ימים)`
                          : tx(
                        "{0} ({1} days)",
                        [loc(exp, "extensionBaseLabel") || tx('Climbing only'), itinerary.length]
                      ) },
                    ].map(tab => (
                      <button
                        key={tab.key}
                        className="accordion-row"
                        onClick={() => { setItineraryTab(tab.key); setOpenItinerary([]); }}
                        style={{
                          padding: '9px 20px',
                          borderRadius: RADIUS.full,
                          border: `1.5px solid ${itineraryTab === tab.key ? COLOR.primary : '#ECEAF8'}`,
                          background: itineraryTab === tab.key ? COLOR.primary : '#fff',
                          color: itineraryTab === tab.key ? 'white' : '#3D3B5A',
                          fontFamily: "'Ploni', sans-serif",
                          fontSize: '14px', fontWeight: 600,
                          cursor: 'pointer',
                          transition: `all 0.2s ${EASING.smooth}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* The map first, then the days: readers want to see where they go
                  before they read what happens each day. */}
              {isSafariExp && (
                <div style={{ marginBottom: '24px' }}>
                  <SafariRouteMap exp={exp} isRtl={isRtl} isMobile={isMobile} />
                </div>
              )}
              <div style={{ border: '1px solid #ECEAF8', borderRadius: RADIUS.xl, overflow: 'hidden' }}>
                {activeItinerary.map((item, idx) => {
                  const isOpen = openItinerary.includes(idx);
                  const isLast = idx === activeItinerary.length - 1;
                  const isSafariDay = hasSafari && itTab === 'safari' && idx >= (exp.itinerary.length - 1);
                  const hasContent = !!(item.desc || item.distance || item.duration || item.elevationGain || item.elevationLoss || item.accommodation || item.travelTime || item.meals);
                  return (
                    <div key={idx} style={{ borderBottom: isLast ? 'none' : '1px solid #ECEAF8' }}>
                      <button
                        className="accordion-row"
                        onClick={() => hasContent && toggleItinerary(idx)}
                        aria-expanded={isOpen}
                        aria-controls={`itinerary-panel-${idx}`}
                        onMouseEnter={() => hasContent && setHoveredItinerary(idx)}
                        onMouseLeave={() => setHoveredItinerary(null)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '16px',
                          padding: '16px 20px', cursor: hasContent ? 'pointer' : 'default',
                          background: (isOpen || hoveredItinerary === idx) ? '#FAFAFE' : 'white',
                          transition: `background 150ms ${EASING.smooth}`, direction: dir,
                          width: '100%', border: 'none', textAlign: 'start',
                        }}
                      >
                        <span style={{
                          background: isSafariDay ? (isRtl ? '#F59E0B' : '#B45309') : COLOR.primary,
                          color: 'white',
                          borderRadius: RADIUS.full, padding: '4px 12px',
                          fontSize: '13px', fontWeight: 700,
                          fontFamily: "'Ploni', sans-serif",
                          whiteSpace: 'nowrap', flexShrink: 0,
                        }}>
                          {isRtl ? `יום ${item.day}` : tx("Day {0}", [item.day])}
                        </span>
                        <span style={{ flex: 1, fontFamily: "'Ploni', sans-serif", fontSize: '15px', fontWeight: 600, color: '#0A0818' }}>
                          {/* "(2835 מ׳)" never splits across two lines (owner, 12 Dec 2026: the page looked unfinished) */}
                          {String(item.title || '').replace(/(\d) (מ׳|מ'|m\b)/g, '$1\u00A0$2')}
                        </span>
                        {hasContent && (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><polyline points="6 9 12 15 18 9" /></svg>
                        )}
                      </button>
                      <div id={`itinerary-panel-${idx}`} style={{ maxHeight: isOpen ? '900px' : '0', overflow: 'hidden', transition: 'max-height 0.35s ease' }}>
                        <p style={{
                          padding: '0 20px 16px', margin: 0,
                          fontFamily: "'Ploni', sans-serif", fontSize: '15px',
                          color: '#6B6B8A', lineHeight: 1.8, direction: dir,
                        }}>
                          {item.desc}
                        </p>
                        {(item.travelTime || item.distance || item.duration || item.accommodation || item.meals || item.elevationGain || item.elevationLoss || item.elevationStart || item.elevationMax || item.elevationEnd) && (() => {
                          const bdg = (bg, color, iconPath, text, numericLtr) => (
                            <span key={text} style={{
                              display: 'inline-flex', alignItems: 'center', gap: '5px',
                              padding: '6px 14px', borderRadius: '24px', background: bg,
                              fontFamily: "'Ploni', sans-serif", fontSize: '13px',
                              fontWeight: 700, color,
                            }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{iconPath}</svg>
                              {numericLtr
                                ? <span style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{text}</span>
                                : text}
                            </span>
                          );
                          const ICONS = {
                            bus:      <><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></>,
                            ruler:    <><path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/></>,
                            clock:    <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
                            arrowUp:  <><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></>,
                            arrowDn:  <><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></>,
                            mountain: <><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></>,
                            home:     <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
                            dining:   <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2M7 2v20M21 15V2a5 5 0 00-5 5v6h3M19 22v-7"/></>,
                          };
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 20px 20px' }}>
                              {/* Row 1: travel time / distance / duration */}
                              {(item.travelTime || item.distance || item.duration) && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', direction: dir }}>
                                  {item.travelTime && bdg('#EDE9FE','#4C1D95', ICONS.bus,   item.travelTime)}
                                  {item.distance   && bdg('#EDE9FE','#4C1D95', ICONS.ruler, item.distance)}
                                  {item.duration   && bdg('#EDE9FE','#4C1D95', ICONS.clock, item.duration)}
                                </div>
                              )}
                              {/* Row 2: elevation gain / loss */}
                              {(item.elevationGain || item.elevationLoss) && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', direction: dir }}>
                                  {item.elevationGain && bdg('#F3F1FA','#3D3B5A', ICONS.arrowUp, item.elevationGain)}
                                  {item.elevationLoss && bdg('#F3F1FA','#3D3B5A', ICONS.arrowDn, item.elevationLoss)}
                                </div>
                              )}
                              {/* Row 3: where you sleep, and what you eat that day */}
                              {(item.accommodation || item.meals) && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', direction: dir }}>
                                  {item.accommodation && bdg('#FFF7ED','#C2410C', ICONS.home,   item.accommodation)}
                                  {item.meals         && bdg('#F0F7E4','#4D6B1F', ICONS.dining, item.meals)}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
    </>),
    why: (<>
        {isSafariExp && (
          <>
            <SafariSection id="sf-price" isMobile={isMobile}
              title={isRtl ? 'עונות ומחירים' : tx("Seasons and pricing")}
              sub={isRtl
                ? 'המחיר לאדם נקבע לפי מספר הנוסעים בג׳יפ ולפי העונה. כך זה נראה.'
                : tx(
                "The per-person price is set by how many share the jeep, and by the season."
              )}>
              <SafariPricing exp={exp} isRtl={isRtl} isMobile={isMobile} />
            </SafariSection>

            <SafariSection id="sf-inclusions" isMobile={isMobile}
              title={isRtl ? 'מה כלול במסע' : tx("What the trip includes")}>
              <SafariInclusions isRtl={isRtl} isMobile={isMobile} />
            </SafariSection>

            <SafariSection id="sf-packing" isMobile={isMobile}
              title={isRtl ? 'מה לארוז לספארי' : tx("What to pack for a safari")}
              sub={isRtl
                ? 'רשימה קצרה ומעשית. לספארי אורזים אחרת מטיפוס, ושני הדברים שמשנים הכי הרבה הם צבע הבגדים ומשקפת טובה.'
                : tx(
                "A short, practical list. Packing for a safari differs from packing for a climb, and the two things that matter most are the color of your clothes and a good pair of binoculars."
              )}>
              <SafariPacking isRtl={isRtl} isMobile={isMobile} />
            </SafariSection>

            <SafariSection id="sf-visa" isMobile={isMobile}
              title={isRtl ? 'ויזה ומסמכים' : tx("Visa and documents")}>
              <SafariVisa isRtl={isRtl} isMobile={isMobile} />
            </SafariSection>
          </>
        )}

        <Separator />

        {/* ── D+E. למה לטרק עם HighAir + חשוב לדעת - side by side ── */}
        <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: isNarrow ? '1fr' : '1fr 1fr',
            gap: '40px',
            alignItems: 'start',
          }}>

            {/* ── D. למה לטרק עם HighAir ── */}
            <div>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
                fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 24px', direction: dir,
              }}>
                {isRtl ? 'למה לטייל עם HighAir?' : tx("Why Trek with HighAir?")}
              </h2>
              <div style={{
                background: '#fff', border: '1px solid #E9E7F3',
                borderRadius: RADIUS.xl, padding: '24px 28px', direction: dir,
              }}>
                {getWhyCards(exp, isRtl).map((card, i) => (
                  <div key={i} style={{ display: isMobile && !whyOpen && i >= 5 ? 'none' : 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: i < getWhyCards(exp, isRtl).length - 1 ? '12px' : 0 }}>
                    <span style={{ color: COLOR.primary, fontWeight: 700, fontSize: '16px', marginTop: '2px', flexShrink: 0 }}>•</span>
                    <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#2B2840', lineHeight: 1.6 }}>{card.title}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── E. חשוב לדעת ── */}
            <div>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
                fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 24px', direction: dir,
              }}>
                {isRtl ? 'חשוב לדעת' : tx("Important to Know")}
              </h2>
              <div style={{
                background: '#fff', border: '1px solid #E9E7F3',
                borderRadius: RADIUS.xl, padding: '24px 28px', direction: dir,
              }}>
                {notesShown.map((text, i) => (
                    <div key={i} style={{ display: isMobile && !notesOpen && i >= 3 ? 'none' : 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: i < notesShown.length - 1 ? '12px' : 0 }}>
                      <span style={{ color: COLOR.primary, fontWeight: 700, fontSize: '16px', marginTop: '2px', flexShrink: 0 }}>•</span>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#2B2840', lineHeight: 1.6 }}>{text}</span>
                    </div>
                ))}
              </div>
            </div>

          </div>
        </section>
    </>),
    dates: (<>
        <Separator />

        {/* ── F. תאריכי יציאה (Airtable live) ───── */}
        {!isRtl && !isSafariExp && <BookWithConfidence exp={exp} isMobile={isMobile} />}
        <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
            fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 24px',
          }}>
            {programme
              ? (isRtl ? `תאריכים ומחירים ל${exp.typeHe}` : tx("Dates and prices"))
              : (isRtl ? `תאריכי יציאה ל${exp.typeHe}` : tx("Departure Dates"))}
          </h2>

          {programme ? (
            /* A private trip: the month that suits you, and the price per person by how many you are. The rows are the departure rows of the other trips. */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#6B6B8A', margin: '0 0 12px', lineHeight: 1.6 }}>
                  {`הספארי פרטי ויוצא בתאריך שתבחרו. ${programme.seasonNote}`}
                </p>
                <div {...scrollerProps('Months')} style={{
                  display: 'flex', gap: '8px', overflowX: 'auto', flexWrap: isMobile ? 'nowrap' : 'wrap', paddingBottom: '4px',
                  scrollbarWidth: 'none', msOverflowStyle: 'none',
                }}>
                  {allMonths.map(([key, label]) => {
                    const [y, m] = key.split('-').map(Number);
                    const isActive = form.month === label;
                    const note = exp.monthNotes?.[`${y}-${m + 1}`];
                    const manyYears = new Set(allMonths.map(([k]) => k.split('-')[0])).size > 1;
                    return (
                      <button key={key} type="button" aria-pressed={isActive}
                        onClick={() => setForm(f => ({ ...f, month: isActive ? '' : label }))}
                        style={{
                          flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '8px 20px', borderRadius: RADIUS.full,
                          border: `1.5px solid ${isActive ? COLOR.primary : '#ECEAF8'}`,
                          background: isActive ? COLOR.primary : '#fff',
                          color: isActive ? 'white' : '#3D3B5A',
                          fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 600,
                          cursor: 'pointer', whiteSpace: 'nowrap', transition: `all 0.2s ${EASING.smooth}`,
                        }}
                      >
                        {manyYears ? label : label.replace(/\s*\d{4}$/, '')}
                        {note && (
                          <span style={{
                            fontSize: '11px', fontWeight: 700, lineHeight: 1.6, borderRadius: '999px', padding: '1px 8px',
                            background: isActive ? 'rgba(255,255,255,0.25)' : '#ECEAF8', color: isActive ? 'white' : '#6B6B8A',
                          }}>{note}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
              {programme.prices.length === 0 && (
                /* The programme is on sale before its price is set (owner, 20 Dec 2026): the same row, with the way to ask */
                <div style={{
                  display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', justifyContent: 'space-between', gap: '14px',
                  border: '1px solid #E9E7F3', borderRadius: RADIUS.lg, padding: isMobile ? '16px' : '16px 20px', background: '#fff', direction: dir, boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                }}>
                  <div>
                    <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '15px' : '17px', fontWeight: 800, color: '#0A0818', lineHeight: 1.3 }}>המחיר לעונה הקרובה יתפרסם בקרוב</div>
                    <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', lineHeight: 1.6, marginTop: '4px' }}>השאירו פרטים ונחזור אליכם עם המחיר לפי מספר המשתתפים והתאריך שבחרתם.</div>
                  </div>
                  <button type="button" onClick={() => goToForm('departure_details')}
                    style={{
                      background: COLOR.primary, color: 'white', border: 'none', borderRadius: RADIUS.full, padding: '12px 22px', flexShrink: 0,
                      fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                    }}>לפרטים ←</button>
                </div>
              )}
              <div style={{ display: programme.prices.length ? 'grid' : 'none', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                {programme.prices.map(([n, usd]) => (
                  <div key={n} style={{
                    display: isMobile ? 'flex' : 'grid', justifyContent: isMobile ? 'space-between' : undefined,
                    gap: isMobile ? '10px' : undefined, gridTemplateColumns: '1fr 1fr 1fr', alignItems: 'center',
                    border: '1px solid #E9E7F3', borderRadius: RADIUS.lg, padding: isMobile ? '14px 16px' : '12px 20px',
                    background: '#fff', direction: dir, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', transition: 'box-shadow 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(109,40,217,0.10)'; }}
                  onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'; }}
                  >
                    <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '15px' : '17px', fontWeight: 800, color: '#0A0818', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                      {isRtl ? `${n} משתתפים` : tx("{0} travelers", [n])}
                    </span>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <span style={{
                        background: '#F3EFFE', color: '#5B21B6', fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700,
                        padding: '3px 12px', borderRadius: '999px', whiteSpace: 'nowrap', minWidth: '96px', textAlign: 'center',
                      }}>
                        {isRtl ? <><bdi>{`$${usd}`}</bdi> לאדם</> : tx("{0} per person", [`$${usd}`])}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="button"
                        onClick={() => { setIsWaitlist(false); setForm(f => ({ ...f, groupSize: String(n) })); goToForm('departure_details'); }}
                        style={{
                          background: COLOR.primary, color: 'white', border: 'none', borderRadius: RADIUS.full,
                          padding: isMobile ? '10px 14px' : '12px 22px', minWidth: isMobile ? '92px' : undefined,
                          fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                          whiteSpace: 'nowrap', transition: 'background 0.2s',
                        }}
                      >
                        {isRtl ? 'לפרטים ←' : tx("Details →")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', margin: 0, lineHeight: 1.7 }}>
                {programme.priceNote}
              </p>
            </div>
          ) : exp.soldOut ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: '12px', padding: '40px 24px', borderRadius: RADIUS.xl,
              border: '1.5px dashed #FECACA', background: '#FFF5F5',
              textAlign: 'center', direction: dir,
            }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%',
                background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                </svg>
              </div>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '17px', fontWeight: 700, color: '#991B1B', margin: 0 }}>
                {isRtl ? `ה${exp.typeHe} מלא - אין מקומות פנויים` : tx("{0} is Full - no available spots", [activityEn(exp) || exp.typeHe])}
              </p>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', margin: 0, lineHeight: 1.6 }}>
                {isRtl ? 'רוצים להירשם לרשימת ההמתנה ולקבל עדיפות ליציאה הבאה?' : tx("Want to join the waitlist and get priority for the next departure?")}
              </p>
              <button onClick={() => { setIsWaitlist(true); scrollToForm(); }} style={{
                marginTop: '4px', padding: '10px 28px', borderRadius: RADIUS.full,
                border: 'none', background: COLOR.primary, color: '#fff',
                fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700,
                cursor: 'pointer',
              }}>
                {t('expedition.waitlistBtn')}
              </button>
            </div>
          ) : groupsLoading ? (
            /* the departures on their way: the rows they are about to become (owner, 21 Dec 2026) */
            <SkDepartures isMobile={isMobile} />
          ) : liveGroups.length > 0 ? (
            <>
              {/* Year filter — segmented control, only when the dates run into a second year (owner,
                  30 Nov 2026: "כרגע לדעתי אפשר להסיר את השנה כי יש רק שנה אחת"). One year alone, even a
                  coming one, showed a lone "2027" above the months; the phone has had no picker since
                  17 Nov. When a second year opens, the picker comes back by itself. */}
              {!isMobile && years.length > 1 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{
                    display: 'inline-flex',
                    background: '#ECEAF8',
                    borderRadius: RADIUS.full,
                    padding: '4px',
                    gap: '2px',
                  }}>
                    {years.map(yr => (
                      <button
                        key={yr}
                        onClick={() => {
                          setActiveYear(yr);
                          const firstOfYear = liveGroups.find(g => calendarDay(g.departure).getFullYear() === yr);
                          if (firstOfYear) {
                            const d = calendarDay(firstOfYear.departure);
                            setActiveMonth(`${d.getFullYear()}-${d.getMonth()}`);
                          }
                        }}
                        style={{
                          padding: '8px 28px',
                          borderRadius: RADIUS.full,
                          border: 'none',
                          background: activeYear === yr ? '#1E1B3A' : 'transparent',
                          color: activeYear === yr ? 'white' : '#5B5880',
                          fontFamily: "'Ploni', sans-serif",
                          fontSize: '15px', fontWeight: 700,
                          cursor: 'pointer',
                          transition: `background 0.2s ${EASING.smooth}, color 0.2s ${EASING.smooth}`,
                          letterSpacing: '0.02em',
                        }}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Month tabs — horizontal scroll, no wrapping. On a phone the month row shows on every
                  destination, even with one or two dates, so all the trip pages look the same
                  (owner, 17 Nov 2026: "בכל היעדים צריך להיות אחיד ואותו דבר"). The computer keeps
                  its rule: the row from three departures up. */}
              {monthRow && (
                <div style={{
                  display: 'flex', gap: '8px',
                  overflowX: 'auto', flexWrap: 'nowrap',
                  marginBottom: '24px', paddingBottom: '4px',
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}>
                  {months.map(([key, label]) => {
                    const shortLabel = new Date(key.split('-')[0], key.split('-')[1]).toLocaleDateString(isRtl ? 'he-IL' : ({ de: 'de-DE', es: 'es-ES' }[currentLang()] || 'en-US'), isMobile && years.length > 1 ? { month: 'long', year: 'numeric' } : { month: 'long' });
                    /* departures, not rows: a date sold with and without its safari is one */
                    const count = departureCount(groupsForYear.filter(g => monthKey(g.departure) === key));
                    const isActive = activeMonth === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setActiveMonth(key)}
                        style={{
                          flexShrink: 0,
                          display: 'flex', alignItems: 'center', gap: '6px',
                          padding: '8px 20px',
                          borderRadius: RADIUS.full,
                          border: `1.5px solid ${isActive ? COLOR.primary : '#ECEAF8'}`,
                          background: isActive ? COLOR.primary : '#fff',
                          color: isActive ? 'white' : '#3D3B5A',
                          fontFamily: "'Ploni', sans-serif",
                          fontSize: '14px', fontWeight: 600,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: `all 0.2s ${EASING.smooth}`,
                        }}
                      >
                        {shortLabel}
                        <span style={{
                          fontSize: '11px', fontWeight: 700,
                          background: isActive ? 'rgba(255,255,255,0.25)' : '#ECEAF8',
                          color: isActive ? 'white' : '#6B6B8A',
                          borderRadius: '999px',
                          padding: '1px 6px',
                          lineHeight: 1.6,
                        }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Group cards */}
              {(() => {
                const displayGroups = monthRow ? visibleGroups : groupsForYear;
                const isKili = exp.slug?.includes('kilimanjaro');

                /* The longer of the two lengths, however the Airtable event spells
                   it: "…_with_Safari" for Kilimanjaro, "…_with_Tribes" here. */
                const isExtensionGroup = (g) =>
                  /safari|tribes/i.test(String(g.eventName || ''));

                const renderCard = (g) => {
                  // Per-group Airtable {Capacity} first (owner opens spots with no
                  // deploy); mockData's per-expedition number is the fallback.
                  const groupCap        = g.capacity || exp?.groupCapacity || 15;
                  const spotsLeft       = groupCap - g.count;
                  /* No seat left, or closed by hand for its month: the same
                     rule the Event schema reads (tripSchema.js). */
                  const isFull = groupIsFull(g, exp);
                  const isLow  = !isFull && spotsLeft <= 6;
                  /* Women's expedition — flagged by a "Women" marker in the Airtable
                     Group Name; gets a distinct pink border. */
                  const isWomen = (g.groupName || '').toLowerCase().includes('women');
                  const spotsBadge = (isWomen && !isFull)
                    ? { bg: '#FBCFE8', color: '#9D174D', text: isRtl ? 'קבוצת נשים · עדי טנא' : tx("Women's group · Adi Tana"), women: true }
                    : isFull
                    ? { bg: '#F1F1F4', color: '#6B7280', text: isRtl ? 'קבוצה מלאה' : tx("Group Full") }
                    : isLow
                    ? { bg: '#FEF3C7', color: '#92400E', text: isRtl ? (spotsLeft === 1 ? 'נשאר מקום אחרון!' : `נשארו ${spotsLeft} מקומות`) : (spotsLeft === 1 ? tx("Last spot left!") : tx("{0} spots left", [spotsLeft])) }
                    : { bg: '#F3EFFE', color: '#5B21B6', text: isRtl ? 'הרשמה פתוחה' : tx("Open") };
                  return (
                    <div key={g.id} style={{
                      /* On a phone the date, the label and the button sit an even distance apart
                         (owner, 17 Nov 2026: "שהגאפ יהיה אחיד בין האלמנטים", inside the card); the
                         computer keeps its three equal columns. */
                      display: isMobile ? 'flex' : 'grid',
                      justifyContent: isMobile ? 'space-between' : undefined,
                      gap: isMobile ? '10px' : undefined,
                      gridTemplateColumns: '1fr 1fr 1fr',
                      alignItems: 'center',
                      border: isWomen
                        ? '1.5px solid #F472B6'
                        : '1px solid #E9E7F3',
                      borderRadius: RADIUS.lg,
                      padding: isMobile ? '14px 16px' : '12px 20px',
                      background: isWomen ? '#FCE7F3' : (isFull ? '#FAFAFA' : '#fff'),
                      direction: dir,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)', transition: `box-shadow 0.2s, border-color 0.2s`,
                    }}
                    onMouseEnter={e => { if (!isFull) e.currentTarget.style.boxShadow = '0 4px 20px rgba(109,40,217,0.10)'; }}
                    onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'}
                    >
                      {/* Date, and under it WHICH LENGTH this date is */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {/* No calendar icon beside the date on a phone (owner, 17 Nov 2026); the computer keeps it */}
                        {!isMobile && <CalendarIcon size={18} color={isFull ? '#9CA3AF' : COLOR.primary} />}
                        <span style={{
                          fontFamily: "'Ploni', sans-serif",
                          fontSize: isMobile ? '15px' : '17px',
                          fontWeight: 800, color: isFull ? '#9CA3AF' : '#0A0818',
                          lineHeight: 1.1, direction: 'ltr', whiteSpace: 'nowrap',
                        }}>
                          {formatDateRange(g.departure, g.returnDate)}
                        </span>
                      </div>
                      {/* An expedition sold in two lengths listed both dates here
                          with nothing but an end date to tell them apart, so two
                          rows read as one departure printed twice (owner, Aug 23
                          2026: "הם צריכים לדעת שהראשון זה טרק בלבד והשני זה טרק
                          ושבטים"). Kili groups its dates under section headers
                          instead (owner prefers that), so the chip is only for the
                          other two-length trips (Ethiopia trek/tribes). */}
                      {hasSafari && !isKili && !isMobile && (   /* the phone shows the length as a tab instead */
                        <span style={{
                          fontFamily: "'Ploni', sans-serif", fontSize: '11px', fontWeight: 700,
                          padding: '2px 9px', borderRadius: '999px', whiteSpace: 'nowrap',
                          marginInlineStart: isMobile ? 0 : '26px',   /* under the date: the phone has no icon before it */
                          background: isFull ? '#F3F4F6' : '#EDE9FE',
                          color: isFull ? '#9CA3AF' : '#5B21B6',
                        }}>
                          {isExtensionGroup(g)
                            ? (isRtl ? (exp.extensionLabelHe     || 'טיפוס + ספארי') : (loc(exp, "extensionLabel")     || tx('Climbing + Safari')))
                            : (isRtl ? (exp.extensionBaseLabelHe || 'טיפוס בלבד')    : (loc(exp, "extensionBaseLabel") || tx('Climbing only')))}
                        </span>
                      )}
                      </div>
                      {/* Badge — fixed center cell */}
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <span style={{
                          background: spotsBadge.bg, color: spotsBadge.color,
                          fontFamily: "'Ploni', sans-serif",
                          fontSize: '11px', fontWeight: 700,
                          padding: spotsBadge.women ? '4px 12px' : '3px 10px',
                          borderRadius: spotsBadge.women ? '12px' : '999px',
                          letterSpacing: '0.01em',
                          whiteSpace: spotsBadge.women ? 'normal' : 'nowrap',
                          lineHeight: spotsBadge.women ? 1.25 : 'normal',
                          minWidth: '110px', textAlign: 'center',
                        }}>
                          {spotsBadge.text}
                        </span>
                      </div>
                      {/* Button — open groups get a live CTA; a full group keeps a
                          disabled "מלא" button so the row isn't left half-empty.
                          No waitlist is offered. */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        {isFull ? (
                          <button
                            disabled
                            style={{
                              background: '#F3F4F6',
                              color: '#9CA3AF',
                              border: '1.5px solid #E5E7EB',
                              borderRadius: RADIUS.full,
                              padding: isMobile ? '10px 14px' : '12px 22px',
                              minWidth: isMobile ? '92px' : undefined,   /* the same width as "לפרטים" on a phone, so every row lines up */
                              fontFamily: "'Ploni', sans-serif",
                              fontSize: '14px', fontWeight: 700,
                              cursor: 'default',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isRtl ? 'מלא' : tx("Full")}
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setIsWaitlist(false);
                              setWomenGroup(isWomen);
                              setForm(f => ({ ...f, month: monthLabel(g.departure) + (isWomen ? womenSuffix : '') }));
                              setPickedDeparture({ date: String(g.departure || '').slice(0, 10), returnDate: String(g.returnDate || '').slice(0, 10), event: g.eventName || '' });
                              goToForm('departure_details');
                            }}
                            style={{
                              background: COLOR.primary,
                              color: 'white',
                              border: 'none',
                              borderRadius: RADIUS.full,
                              padding: isMobile ? '10px 14px' : '12px 22px',
                              minWidth: isMobile ? '92px' : undefined,
                              fontFamily: "'Ploni', sans-serif",
                              fontSize: '14px', fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap', transition: 'background 0.2s',
                            }}
                          >
                            {isRtl ? 'לפרטים ←' : tx("Details →")}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                };

                /* On a phone every trip sold in two lengths gets the tab (owner, 17 Nov 2026: "שיהיה ככה בכל
                   מקום באתר בתאריכי יציאה"): Kilimanjaro and Ethiopia alike. */
                const twoLengthTab = isMobile && hasSafari;
                if (!isKili && !twoLengthTab) {
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                      {displayGroups.map(renderCard)}
                    </div>
                  );
                }

                const climbGroups  = displayGroups.filter(g => !isExtensionGroup(g));
                const safariGroups = displayGroups.filter(g =>  isExtensionGroup(g));

                /* The two packages as a tab, like the owner's example (17 Nov 2026: "שהטיפוס לבד יהיה
                   בטאב לבחירה"): one list at a time instead of every date twice. Each tab says how many
                   days its package lasts, read off its own departures (the kosher one is longer). */
                const daysOf = list => {
                  const g = list.find(x => x.returnDate);
                  if (!g) return 0;
                  return Math.round((calendarDay(g.returnDate) - calendarDay(g.departure)) / 86400000) + 1;
                };
                const pkgTabs = [
                  { id: 'climb',  list: climbGroups,  label: isRtl ? (exp.extensionBaseLabelHe || 'טיפוס בלבד')    : (loc(exp, "extensionBaseLabel") || tx("Climb Only")) },
                  { id: 'safari', list: safariGroups, label: isRtl ? (exp.extensionLabelHe     || 'טיפוס + ספארי') : (loc(exp, "extensionLabel")     || tx("Climb + 3-Day Safari")) },
                ].map(t => ({ ...t, days: daysOf(t.list.length ? t.list : liveGroups.filter(g => (t.id === 'safari') === isExtensionGroup(g))) }));
                const shown = kiliPkg === 'safari' ? safariGroups : climbGroups;

                if (!isMobile) {
                  const sectionHeader = (label, accent) => (
                    <div style={{ marginBottom: '10px', direction: dir }}>
                      <span style={{
                        display: 'inline-block',
                        fontFamily: "'Ploni', sans-serif",
                        fontSize: '13px', fontWeight: 700,
                        color: accent.text,
                        background: accent.bg,
                        border: `1.5px solid ${accent.border}`,
                        borderRadius: RADIUS.lg,
                        padding: '10px 16px',
                      }}>
                        {label}
                      </span>
                    </div>
                  );

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                      {climbGroups.length > 0 && (
                        <div>
                          {sectionHeader(
                            isRtl ? 'טיפוס בלבד' : tx("Climb Only"),
                            { bg: '#EDE9FE', border: '#C4B5FD', text: '#5B21B6' }
                          )}
                          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                            {climbGroups.map(renderCard)}
                          </div>
                        </div>
                      )}
                      {safariGroups.length > 0 && (
                        <div>
                          {sectionHeader(
                            isRtl ? 'טיפוס + 3 ימי ספארי' : tx("Climb + 3-Day Safari"),
                            { bg: '#FEF3C7', border: '#FCD34D', text: '#78350F' }
                          )}
                          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                            {safariGroups.map(renderCard)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div role="tablist" style={{
                      display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px',
                      background: '#ECEAF8', borderRadius: RADIUS.lg, padding: '4px', maxWidth: '560px',
                    }}>
                      {pkgTabs.map(t => {
                        const on = kiliPkg === t.id;
                        return (
                          <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setKiliPkg(t.id)} style={{
                            border: 'none', borderRadius: RADIUS.md, padding: '11px 8px', minHeight: '44px',
                            background: on ? '#fff' : 'transparent',
                            boxShadow: on ? '0 1px 4px rgba(30,27,75,0.10)' : 'none',
                            color: on ? '#0A0818' : '#5B5880',
                            fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '14px' : '15px', fontWeight: on ? 700 : 500,
                            cursor: 'pointer', transition: `background 0.2s ${EASING.smooth}`,
                          }}>
                            {t.label}{isRtl && t.days ? ` · ${t.days} ימים` : ''}
                          </button>
                        );
                      })}
                    </div>
                    {shown.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                        {shown.map(renderCard)}
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#6B6B8A' }}>
                        {isRtl ? 'אין יציאות בחבילה הזו בחודש הזה' : tx("No departures for this package this month")}
                      </p>
                    )}
                  </div>
                );
              })()}
            </>
          ) : (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: '12px', padding: '40px 24px', borderRadius: RADIUS.xl,
              border: '1.5px dashed #DDD6FE', background: '#FAFAFF',
              textAlign: 'center', direction: dir,
            }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={COLOR.primary} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p style={{
                fontFamily: "'Ploni', sans-serif", fontSize: '17px', fontWeight: 700,
                color: '#0A0818', margin: 0,
              }}>
                {isRtl ? `תאריכי ה${exp.typeHe} יפורסמו בקרוב` : t('expedition.comingSoon')}
              </p>
              <p style={{
                fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 400,
                color: '#6B6B8A', margin: 0, lineHeight: 1.6,
              }}>
                {isRtl ? 'רוצים להירשם לרשימת ההמתנה או לשמוע על תאריכים חדשים ראשונים?' : t('expedition.waitlist')}
              </p>
              <button
                onClick={() => { setIsWaitlist(true); scrollToForm(); }}
                style={{
                  marginTop: '4px', padding: '10px 28px',
                  borderRadius: RADIUS.full, border: 'none',
                  background: COLOR.primary, color: '#fff',
                  fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700,
                  cursor: 'pointer', letterSpacing: '0.01em',
                }}
              >
                {t('expedition.waitlistBtn')}
              </button>
            </div>
          )}
        </section>
    </>),
    videos: (<>
        {SHOW_VIDEO_TESTIMONIALS && (exp?.slug?.includes('kilimanjaro') || isSafariExp) && (
          <>
            <Separator />
            {/* Safari: the note now sits under the heading, not glued to the divider (owner, 17 Nov 2026) */}
            <VideoTestimonials darkBg={false} note={isSafariExp ? (isRtl
              ? 'המשתתפים שמדברים כאן יצאו איתנו לקילימנג׳רו. הספארי בטנזניה מופעל על ידי אותו צוות ואותם שותפים בשטח.'
              : tx(
              "The travelers speaking here climbed Kilimanjaro with us. The Tanzania safari is run by the same team and the same partners on the ground."
            )) : undefined} />
          </>
        )}
    </>),
    faq: (<>
        {/* ── G. שאלות נפוצות (FAQ) ── */}
        {expFaqItems.length > 0 && (
          <>
            <Separator />
            <FaqAccordion items={expFaqItems} isRtl={isRtl} isMobile={isMobile} />
          </>
        )}
    </>),
    photos: (<>
        {/* A trek with no photos yet rendered the heading over 223px of nothing,
            which reads as a broken page rather than as a page still filling up.
            Every other optional section on this page is already gated the same
            way. Surfaced by the Scardus launch, but it would have hit any new
            expedition added before its gallery exists. */}
        {validGalleryImages.length > 0 && (
        <>
        <Separator />

        {/* ── H. תמונות מהטיפוס ──────────────────── */}
        <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
            fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px', direction: dir,
          }}>
            {isRtl ? `תמונות מה${exp.typeHe}` : t('expedition.gallery')}
          </h2>

          <PhotoGallery
            key={exp.slug}   /* a new trip starts a fresh gallery (lightbox, measured sizes) */
            images={validGalleryImages}
            orientations={imgOrientations}
            thumbOf={thumbOf}
            altPrefix={isRtl ? exp.nameHe : (loc(exp, "name") || exp.nameHe)}
            hint={isRtl ? 'לחץ להגדלה' : tx("Tap to zoom")}
            isRtl={isRtl}
            isMobile={isMobile}
            mobileCarousel
          />
        </section>
        </>
        )}
    </>),
    summit: (<>
        {/* ── J. עדכוני פסגה ──────────────────────── */}
        {exp.summitUpdates?.length > 0 && (
          <>
            <Separator />
            <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)',
                fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 8px', direction: dir,
              }}>
                {isRtl ? 'עדכוני פסגה' : tx("Summit Updates")}
              </h2>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#6B6B8A', margin: '0 0 28px', direction: dir }}>
                {isRtl ? 'המטפסים שלנו שהגיעו לפסגה' : tx("Our climbers who reached the summit")}
              </p>

              {/* Horizontal scroll slider - mobile & desktop */}
              <div {...scrollerProps('Our climbers who reached the summit')} style={{
                display: 'flex',
                gap: '16px',
                overflowX: 'auto',
                paddingBottom: '8px',
                marginBottom: '-8px',   /* shadow room, not extra space between sections */
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                scrollSnapType: isMobile ? 'x mandatory' : 'none',
                WebkitOverflowScrolling: 'touch',
              }}>
                {exp.summitUpdates.map((u, i) => (
                  <div key={i} style={{
                    position: 'relative',
                    borderRadius: RADIUS.xl,
                    overflow: 'hidden',
                    flexShrink: 0,
                    width: isMobile ? '200px' : '260px',
                    aspectRatio: '3/4',
                    background: '#1a1a2e',
                    scrollSnapAlign: isMobile ? 'start' : 'none',
                    transition: 'box-shadow 0.3s ease',
                    cursor: 'zoom-in',
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={isRtl ? `הגדלת התמונה של ${u.name}` : tx("Enlarge photo")}
                  onClick={() => setSummitZoom(i)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSummitZoom(i); } }}
                  onMouseEnter={e => {
                    e.currentTarget.style.boxShadow = '0 12px 32px rgba(109,40,217,0.18)';
                    const img = e.currentTarget.querySelector('img');
                    if (img) img.style.transform = 'scale(1.06)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.boxShadow = 'none';
                    const img = e.currentTarget.querySelector('img');
                    if (img) img.style.transform = 'scale(1)';
                  }}>
                    {/* Photo */}
                    <img
                      loading="lazy"
                      src={u.img}
                      alt={isRtl ? u.name : (loc(u, "name") || u.name)}
                      decoding="async"
                      style={{
                        position: 'absolute', inset: 0,
                        width: '100%', height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.4s ease',
                      }}
                      onError={e => { e.currentTarget.style.display = 'none'; }}
                    />

                    {/* Gradient overlay */}
                    <div style={{
                      position: 'absolute', inset: 0,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.1) 55%, transparent 100%)',
                    }} />

                    {/* Summit verified badge */}
                    <div style={{
                      position: 'absolute', top: '10px', right: '10px',
                      width: '20px', height: '20px',
                      filter: 'drop-shadow(0 2px 8px rgba(29,155,240,0.6))',
                    }}>
                      <svg viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg">
                        <path fill="#1D9BF0" d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.441c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.438 1.69-.882.445-.47.749-1.055.878-1.688.13-.633.08-1.29-.144-1.896.587-.274 1.087-.705 1.443-1.245.356-.54.555-1.17.574-1.817z"/>
                        <path fill="white" d="M9.662 14.338 6.29 10.966l.943-.944 2.43 2.43 4.58-4.58.943.944z"/>
                      </svg>
                    </div>

                    {/* Name + date */}
                    <div style={{
                      position: 'absolute', bottom: '14px', right: '14px', left: '14px',
                      direction: dir,
                    }}>
                      <div style={{
                        fontFamily: "'Ploni', sans-serif",
                        fontSize: '16px', fontWeight: 700,
                        color: 'white', lineHeight: 1.2,
                      }}>
                        {isRtl ? u.name : (loc(u, "name") || u.name)}
                      </div>
                      <div style={{
                        fontFamily: "'Ploni', sans-serif",
                        fontSize: '12px', color: 'rgba(255,255,255,0.7)',
                        marginTop: '3px',
                      }}>
                        {isRtl ? u.date : localMonths(loc(u, "date") || u.date)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Swipe hint, as under the reviews (owner, 12 Dec 2026) */}
              <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#6B6B8A', textAlign: 'center', marginTop: '16px', direction: dir }}>
                {isRtl ? '← החליקו לעוד פסגות' : tx("Swipe for more summits →")}
              </div>

              {/* Tap a card: its photo full size */}
              {summitZoom !== null && exp.summitUpdates[summitZoom] && (() => {
                const z = exp.summitUpdates[summitZoom];
                const zName = isRtl ? z.name : (loc(z, "name") || z.name);
                /* On document.body: a section's own styles can trap a fixed layer inside it */
                return createPortal(
                  <div
                    role="dialog" aria-modal="true" aria-label={zName}
                    onClick={() => setSummitZoom(null)}
                    {...summitSwipe}
                    style={{
                      position: 'fixed', inset: 0, zIndex: 6000, background: 'rgba(10,8,24,0.92)',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      padding: '56px 16px 24px', boxSizing: 'border-box', direction: dir,
                      touchAction: 'pan-y pinch-zoom',
                    }}
                  >
                    {/* Arrows: in Hebrew the next photo is on the left */}
                    {[['left', isRtl ? 1 : -1], ['right', isRtl ? -1 : 1]].map(([side, d]) => {
                      const on = d > 0 ? summitZoom < summitCount - 1 : summitZoom > 0;
                      return (
                        <button key={side} type="button" dir="ltr"
                          aria-label={d > 0 ? (isRtl ? 'התמונה הבאה' : tx("Next photo")) : (isRtl ? 'התמונה הקודמת' : tx("Previous photo"))}
                          aria-disabled={!on}
                          onClick={e => { e.stopPropagation(); if (on) summitStep(d); }}
                          style={{
                            position: 'absolute', top: '50%', [side]: isMobile ? '6px' : '24px', transform: 'translateY(-50%)',
                            width: '44px', height: '44px', borderRadius: '50%', border: 'none', zIndex: 1,
                            background: 'rgba(10,8,24,0.55)', color: '#fff', fontSize: '26px', lineHeight: 1,
                            cursor: on ? 'pointer' : 'default', opacity: on ? 1 : 0.3,
                          }}
                        >{side === 'left' ? '‹' : '›'}</button>
                      );
                    })}
                    <button
                      type="button" autoFocus
                      aria-label={isRtl ? 'סגירה' : tx("Close")}
                      onClick={e => { e.stopPropagation(); setSummitZoom(null); }}
                      style={{
                        position: 'absolute', top: '12px', insetInlineEnd: '12px', width: '40px', height: '40px',
                        borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.15)', color: '#fff',
                        fontSize: '24px', lineHeight: 1, cursor: 'pointer',
                      }}
                    >×</button>
                    <ViewerImg
                      src={z.img} alt={zName}
                      onClick={e => e.stopPropagation()}
                      style={{ maxWidth: '100%', maxHeight: 'calc(100% - 56px)', objectFit: 'contain', borderRadius: RADIUS.lg }}
                    />
                    <div style={{ marginTop: '12px', textAlign: 'center', fontFamily: "'Ploni', sans-serif", color: '#fff' }}>
                      <div style={{ fontSize: '16px', fontWeight: 700 }}>{zName}</div>
                      <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
                        {isRtl ? z.date : localMonths(loc(z, "date") || z.date)}
                      </div>
                      <div dir="ltr" style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginTop: '6px' }}>
                        {summitZoom + 1} / {summitCount}
                      </div>
                    </div>
                  </div>,
                  document.body
                );
              })()}
            </section>
          </>
        )}
    </>),
  };
  /* The wide photo between sections (trek and climbing pages): a dawn or mountain shot
     from that trip's own region where we have one, each with the part of the picture to
     keep in view; otherwise the trip's first landscape gallery photo. */
  const PHOTO_BAND_BY_SLUG = {
    kilimanjaro: ['/images/blog/kilimanjaro-machame.webp', '50% 70%'],
    'kilimanjaro-kosher': ['/images/blog/kilimanjaro-machame.webp', '50% 70%'],
    'everest-base-camp': ['/images/blog/everest-diary/050.webp', '50% 30%'],
    'peaks-of-balkan': ['/images/blog/balkan-diary/032.webp', '50% 35%'],
    annapurna: ['/images/blog/annapurna-himalaya.webp', '50% 50%'],
    aconcagua: ['/images/blog/aconcagua.jpg', '50% 40%'],
    'manaslu-circuit': ['/images/gallery/manaslu-circuit/12.webp', '50% 45%'],
    manaslu: ['/images/gallery/manaslu/13.webp', '50% 50%'],
    ethiopia: ['/images/gallery/ethiopia/2.webp', '50% 40%'],
    kazbek: ['/images/gallery/kazbek/3.webp', '50% 45%'],
    olympus: ['/images/gallery/olympus/6.webp', '50% 50%'],
    elbrus: ['/images/gallery/elbrus/8.webp', '50% 55%'],
    sinai: ['/images/gallery/sinai/4.webp', '50% 55%'],
    'island-peak': ['/images/gallery/island-peak/2.webp', '50% 35%'],
    'lobuche-peak': ['/images/blog/everest-diary/050.webp', '50% 30%'],
    'mera-peak': ['/images/gallery/mera-peak/3.webp', '50% 50%'],
    'ama-dablam': ['/images/gallery/ama-dablam/1.webp', '50% 50%'],
    scardus: ['/images/gallery/scardus/3.webp', '50% 50%'],
    'safari-5-days': ['/images/gallery/safari-5-days/3.webp', '50% 62%'],
    'safari-6-days': ['/images/gallery/safari-6-days/3.webp', '50% 50%'],
    'safari-7-days-calving': ['/images/gallery/safari-7-days-calving/2.webp', '50% 60%'],
    'safari-7-days': ['/images/gallery/safari-7-days/22.webp', '50% 50%'],
  };
  const photoBand = (() => {
    if (isSafariExp) return null;
    if (PHOTO_BAND_BY_SLUG[exp.slug]) return PHOTO_BAND_BY_SLUG[exp.slug];
    const wide = validGalleryImages.filter((_, i) => imgOrientations[i] === 'landscape');
    const pick = wide[0] || validGalleryImages[0];
    return pick ? [thumbOf(pick), '50% 50%'] : null;
  })();
  const SECTION_ORDER = isSafariExp
    ? ['intro', 'included', 'programme', 'why', 'dates', 'reviews', 'videos', 'faq', 'photos', 'summit']
    : ['intro', 'dates', 'reviews', 'programme', 'included', 'videos', 'summit', 'photos', 'why', 'faq'];

  /* ─────────────── RENDER ─────────────────────────────────────── */
  return (
    <div id="main-content" style={{ direction: dir, fontFamily: "'Ploni', sans-serif", background: '#FFFFFF', minHeight: '100vh', overflowX: 'hidden' }}>
      <Header />

      {/* ══════════════════════════════════
          SECTION 1: HERO
      ══════════════════════════════════ */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: isMobile ? '65dvh' : '100dvh',
        /* 520 on a phone (owner's screenshot, 12 Dec 2026): at 480 the title, rating pill,
           tagline and button did not fit between the paddings below, so the pill sat
           pressed against the title. 520 leaves room between them. */
        minHeight: isMobile ? '520px' : '600px',
        overflow: 'hidden',
        background: '#0A0818',
      }}>
        {/* Video background - YouTube if videoUrl, else expedition-specific or fallback */}
        {exp.videoUrl ? (
          <iframe
            src={`https://www.youtube.com/embed/${exp.videoUrl}?autoplay=1&mute=1&loop=1&playlist=${exp.videoUrl}&controls=0&rel=0&playsinline=1&modestbranding=1`}
            style={{
              position: 'absolute', top: '50%', left: '50%',
              transform: 'translate(-50%,-50%)',
              width: '177.78vh', minWidth: '100%',
              height: '56.25vw', minHeight: '100%',
              border: 'none', pointerEvents: 'none',
            }}
            allow="autoplay; encrypted-media"
            title={exp.nameHe}
          />
        ) : (exp.heroVideo || exp.heroImg || exp.img) ? (
          exp.heroVideo ? (
            <video
              key={exp.heroVideo}
              ref={heroVideoRef}
              src={heroVideoOn ? heroVideoSrc : undefined}
              autoPlay muted loop playsInline preload="none"
              poster={heroImage}
              style={{
                position: 'absolute', inset: 0,
                width: '100%', height: '100%',
                objectFit: 'cover', pointerEvents: 'none',
              }}
            />
          ) : (
            <div style={{
              position: 'absolute', inset: 0,
              backgroundImage: `url(${heroImage})`,
              backgroundSize: 'cover', backgroundPosition: 'center',
            }} />
          )
        ) : (
          <video
            key="hero-fallback"
            autoPlay muted loop playsInline preload="none"
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%',
              objectFit: 'cover', pointerEvents: 'none',
            }}
          >
            <source src="/videos/hero-home.mp4" type="video/mp4" />
          </video>
        )}

        {/* Dark overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.65) 100%)',
          zIndex: 1,
        }} />


        {/* Hero content - title top, subtitle+CTA bottom */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 2,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'center',
          /* Clearance under the header, measured rather than guessed: the two
             breakpoints do not carry the same chrome. Desktop also renders the
             Google-rating bar above the header, so the same 160px put the title
             only 36px below it while mobile, with no bar, had a comfortable 60.
             These values give 72px on both. Tuned as a pair — changing one
             without re-measuring the other brings the imbalance back. */
          /* Phone bottom 84 (was 120): the stats card overlaps the hero by 52, so 120 left a
             dead band under the button (owner's screenshot, 12 Dec 2026). */
          padding: isMobile ? '152px 6% 84px' : '196px 8% 130px',
        }}>
          {/* Title: name + elevation - pinned to top */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h1 style={{
              fontFamily: "'Ploni', sans-serif",
              fontSize: FS.h1,
              fontWeight: 800,
              color: 'white',
              letterSpacing: '-0.02em',
              margin: 0,
              lineHeight: 1.1,
              textShadow: '0 2px 20px rgba(0,0,0,0.5)',
            }}>
              {isRtl
                ? exp.nameHe
                : (currentLang() === 'en' && exp.elevNum
                    ? <>{`${loc(exp, "name") || exp.name || exp.nameHe} in ${loc(exp, "country") || exp.country} `}<span style={{ whiteSpace: 'nowrap' }}>{`(${exp.elevNum}m)`}{/* metres only in the heading too (owner, 6 Nov 2026) */}</span></>
                    : exp.elevNum
                      ? tx("{0} in {1} ({2}m)", [loc(exp, "name") || exp.name || exp.nameHe, loc(exp, "country") || exp.country, exp.elevNum])
                      : tx("{0} in {1}", [loc(exp, "name") || exp.name || exp.nameHe, loc(exp, "country") || exp.country]))
              }
            </h1>
          </div>

          {/* Tagline + CTA - pinned to bottom */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: isMobile ? '14px' : '18px' }}>
          {/* Google rating, Hebrew site (owner, 12 Dec 2026): seen even by those who leave early */}
          {isRtl && <RatingPill href={googleReviews ? '#reviews' : GOOGLE_REVIEWS_URL} isMobile={isMobile} />}
          {/* Tagline */}
          <p style={{
            fontFamily: "'Ploni', sans-serif",
            fontSize: FS.body,
            fontWeight: 400,
            color: 'rgba(255,255,255,0.80)',
            margin: 0,
            maxWidth: '620px',
            lineHeight: 1.6,
            textShadow: '0 1px 6px rgba(0,0,0,0.4)',
            whiteSpace: 'pre-line',
          }}>
            {isRtl
              ? (exp.tagline || `הצטרפו ל${exp.nameHe} ב${exp.countryHe}\nוקחו חלק משמעותי בתרומה למלחמה בסרטן!`)
              : tx("Join the {0} in {1}\nand take part in the fight against cancer!", [loc(exp, "name") || exp.name, loc(exp, "country") || exp.country])}
          </p>

          {/* Announced, but the supplier's material has not landed yet. Says so
              plainly instead of letting a visitor wonder why the page is thin —
              every unfilled section is hidden by filled(), so without this the
              page would simply look unfinished. The form below stays live and is
              the whole point of publishing early. */}
          {exp.comingSoon && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              margin: '0 0 18px', padding: '9px 16px', borderRadius: '999px',
              background: 'rgba(217,119,6,0.92)', color: '#fff',
              fontFamily: "'Ploni', sans-serif", fontSize: FS.sm, fontWeight: 700,
              direction: dir, textShadow: 'none',
            }}>
              {isRtl
                ? 'המסלול בהכנה · התוכנית המלאה תפורסם בקרוב'
                : tx("Itinerary in preparation · full program coming soon")}
            </div>
          )}

          {/* CTA */}
          <button
            onClick={scrollToForm}
            onMouseEnter={() => setHeroBtnHovered(true)}
            onMouseLeave={() => setHeroBtnHovered(false)}
            style={{
              display:       'inline-flex',
              alignItems:    'center',
              gap:           '8px',
              padding:       isMobile ? '13px 28px' : '15px 36px',
              borderRadius:  '999px',
              border:        'none',
              cursor:        'pointer',
              fontFamily:    "'Ploni', sans-serif",
              fontSize:      FS.btn,
              fontWeight:    700,
              letterSpacing: '0.01em',
              marginTop:     '8px',
              background:    heroBtnHovered ? '#7C3AED' : COLOR.primary,
              color:         '#FFFFFF',
              boxShadow:     heroBtnHovered
                               ? '0 10px 32px rgba(109,40,217,0.55)'
                               : '0 4px 18px rgba(109,40,217,0.35)',
              transform:     heroBtnHovered ? 'translateY(-2px)' : 'none',
              transition:    `all 0.22s ${EASING.out}`,
              whiteSpace:    'nowrap',
            }}
          >
            {datesPending
              ? <Sk inline dark w={isMobile ? 150 : 180} h={15} />
              : waitlistMode
              ? (isRtl ? 'להצטרפות לרשימת ההמתנה ←' : tx("Join the Waitlist →"))
              : isPayFlow
              ? (isRtl ? 'להרשמה ותשלום מקדמה ←' : tx("Register & Pay Deposit →"))
              : (isRtl ? 'לתיאום שיחה עם מומחה ←' : tx("Get Dates & Prices →"))}
          </button>
          </div>
        </div>


        {/* IntersectionObserver sentinel - bottom of hero */}
        <div ref={heroRef} style={{ position: 'absolute', bottom: 0, width: '100%', height: '1px', zIndex: 0 }} />
      </div>

      {/* ══════════════════════════════════
          STATS STRIP - expedition specific
      ══════════════════════════════════ */}
      <div style={{
        padding:   '0 5%',
        boxSizing: 'border-box',
        marginTop: '-52px',
        position:  'relative',
        zIndex:    10,
        direction: dir,
      }}>
        <div style={{
          maxWidth:            '1100px',
          margin:              '0 auto',
          background:          '#FFFFFF',
          borderRadius:        '20px',
          boxShadow:           '0 20px 60px rgba(0,0,0,0.15)',
          padding:             isMobile ? '16px 20px' : '22px 52px',
          display:             'grid',
          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
          gap:                 '0',
        }}>
          {(exp.type === 'Safari'
            /* A safari is not a climb: altitude, difficulty grade and summit
               success rate say nothing about it (owner, Jul 30 2026). This row
               answers what a safari buyer actually asks — how long, which
               reserves, what wildlife, how much. */
            ? [
              { IconComp: ClockIcon, label: isRtl ? 'משך התכנית' : tx("Duration"),  value: isRtl ? filled(exp.days) : (filled(loc(exp, "days")) || filled(exp.days)) },
              { IconComp: TreeIcon,  label: isRtl ? 'שמורות טבע' : tx("Reserves"),  value: filled(isRtl ? exp.reserves : (loc(exp, 'reserves') || exp.reserves)) },
              { IconComp: LionIcon,  label: isRtl ? 'חיות בר' : tx("Wildlife"),     value: filled(isRtl ? exp.wildlife : loc(exp, "wildlife")) },
              { IconComp: TagIcon,   label: isRtl ? 'עלות' : tx("Price"),           value: filled(exp.priceStr) ? (isRtl ? `החל מ-${exp.priceStr}` : tx("From {0}", [exp.priceStr])) : programme ? 'בקרוב' : null, go: !!filled(exp.priceStr) || !!programme },
            ].filter(x => x.value)
            : [
            /* A draft with no altitude yet has elevNum 0, and `${0}m` renders
               "0m" — a wrong fact, not a blank. null hides the row instead. */
            { IconComp: MountainIcon, label: t('expedition.elevation'), value: exp.elevNum ? metresText(exp.elevNum, isRtl ? 'he' : 'en') : null },   /* metres only up top; feet may appear in the text (owner, 6 Nov 2026) */
            { IconComp: StarIcon,     label: t('expedition.diff'),      value: isRtl ? exp.diffHe : (exp.diff ? tx(exp.diff) : exp.diffHe) },
            /* Every trip shows its duration, except Kilimanjaro — its 94% summit
               success rate is a signature selling point we keep front and center. */
            (exp.slug === 'kilimanjaro' || exp.slug === 'kilimanjaro-kosher')
              ? { IconComp: MedalIcon, label: isRtl ? 'אחוזי הצלחה' : tx("Success Rate"), value: exp.successRate ? `${exp.successRate}%` : '-' }
              : { IconComp: ClockIcon, label: isRtl ? 'משך התכנית' : tx("Duration"), value: isRtl ? filled(exp.days) : (filled(loc(exp, "days")) || filled(exp.days)) },
            { IconComp: TagIcon,      label: isRtl ? 'עלות' : tx("Price"),  value: filled(exp.priceStr) ? (isRtl ? `החל מ-${exp.priceStr}` : tx("From {0}", [exp.priceStr])) : '–', go: !!filled(exp.priceStr) },
          ]).map((s, i) => {
            /* The price is tapped by people who want the full price list: it opens the form
               (PostHog dead clicks on "החל מ-$2900", 11 Dec 2026). The other cells stay plain. */
            const Cell = s.go ? 'button' : 'div';
            return (
            <Cell key={i}
              {...(s.go ? { type: 'button', onClick: () => goToForm('price_cell'), 'aria-label': isRtl ? `${s.value}, לתאריכים ולמחירים` : tx("{0}, dates and prices", [s.value]) } : {})}
              style={{
              textAlign:    'center',
              padding:      isMobile ? '14px 8px' : '4px 24px',
              borderRight:  (!isMobile && i > 0) ? '1px solid #ECEAF8' : 'none',
              borderTop:    (isMobile && i >= 2) ? '1px solid #ECEAF8' : 'none',
              ...(s.go ? { background: 'none', border: 'none', borderRight: (!isMobile && i > 0) ? '1px solid #ECEAF8' : 'none', borderTop: (isMobile && i >= 2) ? '1px solid #ECEAF8' : 'none', cursor: 'pointer', font: 'inherit', color: 'inherit', width: '100%', display: 'block', touchAction: 'manipulation' } : {}),
            }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px', color: COLOR.primary }}>
                <s.IconComp size={isMobile ? 22 : 26} color={COLOR.primary} />
              </div>
              <div style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      isMobile ? '18px' : '22px',
                fontWeight:    900,
                color:         '#6D28D9',
                lineHeight:    1,
                letterSpacing: '-0.02em',
                direction:     dir,
              }}>
                {s.value}
              </div>
              <div style={{
                fontFamily: "'Ploni', sans-serif",
                fontSize:   FS.sm,
                fontWeight: 400,
                color:      '#6B6B8A',
                marginTop:  '6px',
                lineHeight: 1.4,
              }}>
                {s.label}
              </div>
            </Cell>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════
          SECTION 2: FLOATING STATS BAR
      ══════════════════════════════════ */}
      <div id="floating-bar" style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        background: 'white',
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        transform: barVisible ? 'translateY(0)' : 'translateY(-100%)',
        transition: `transform 0.3s ${EASING.out}`,
        direction: dir,
      }}>
        <div style={{
          maxWidth: '1100px', margin: '0 auto',
          padding: '0 5%', height: '60px',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', gap: '24px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '16px' : '48px', flex: 1 }}>
            {/* Sticky bar mirrors the hero stats: a safari shows duration and
                reserves where a climb shows altitude and grade. */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isSafari ? (isRtl ? 'משך התכנית' : tx("Duration")) : t('expedition.elevation')}</span>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif", display: 'flex', alignItems: 'center', gap: '4px' }}>
                {isSafari
                  ? <><ClockIcon size={14} color="#0A0818" /> {isRtl ? exp.days : (loc(exp, "days") || exp.days)}</>
                  : (exp.elevNum ? <><MountainIcon size={14} color="#0A0818" /> {metresText(exp.elevNum, isRtl ? 'he' : 'en')}</> : null)}
              </span>
            </div>
            {!isMobile && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isSafari ? (isRtl ? 'שמורות טבע' : tx("Reserves")) : (isRtl ? 'רמה' : tx("Level"))}</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif", display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {isSafari
                    ? <><TreeIcon size={14} color="#0A0818" /> {filled(isRtl ? exp.reserves : (loc(exp, 'reserves') || exp.reserves)) || '–'}</>
                    : <><StarIcon size={14} color="#0A0818" /> {isRtl ? exp.diffHe : (exp.diff ? tx(exp.diff) : exp.diffHe)}</>}
                </span>
              </div>
            )}
            {!isMobile && seasons.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'עונות' : tx("Seasons")}</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif", display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {seasons.join(', ')}
                </span>
              </div>
            )}
            {filled(exp.priceStr) && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'עלות' : tx("Price")}</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: COLOR.primary, fontFamily: "'Ploni', sans-serif" }}>
                  {isRtl ? `החל מ-${exp.priceStr}` : tx("From {0}", [exp.priceStr])}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={scrollToForm}
            style={{
              background: COLOR.primary, color: 'white', border: 'none',
              borderRadius: RADIUS.full, padding: '8px 20px', minHeight: '40px',
              fontSize: '13px', fontWeight: 700, cursor: 'pointer',
              fontFamily: "'Ploni', sans-serif", whiteSpace: 'nowrap',
            }}
          >
            {waitlistMode ? (isRtl ? 'לרשימת ההמתנה ←' : tx("Join the Waitlist →")) : t('expedition.registerBtn')}
          </button>
        </div>
      </div>

      {/* Section tabs sit under the floating bar. They only appear past the
          first section, by which point the bar is guaranteed to be up too. */}
      {isSafariExp && <SafariSectionNav sections={SAFARI_NAV} isRtl={isRtl} isMobile={isMobile} />}

      {/* ══════════════════════════════════
          CONTENT AREA
      ══════════════════════════════════ */}
      <main className={isSafariExp ? undefined : 'ha-polish'} style={{ maxWidth: '1100px', margin: '0 auto', padding: isMobile ? '0 5%' : '0' }}>

        {isSafariExp && (
          <SafariSummaryCard exp={exp} isRtl={isRtl} isMobile={isMobile} onEnquire={scrollToForm} />
        )}

        {/* The section tabs come up when this marker leaves the top of the view. */}
        {isSafariExp && <div id={NAV_SENTINEL_ID} style={{ height: '1px' }} />}

        {/* Rhythm (owner, 12 Dec 2026: "הדף שלנו לא יפה"): on climbing and trekking pages the
            sections alternate white and a pale lavender band instead of a hairline between them.
            Only sections that actually show count, so two bands never touch. Safari keeps its look. */}
        {isSafariExp
          ? SECTION_ORDER.map(key => <Fragment key={key}>{sections[key]}</Fragment>)
          : SECTION_ORDER.filter(key => ({
              reviews: !!googleReviews,
              programme: !!(itinerary && itinerary.length > 0),
              videos: SHOW_VIDEO_TESTIMONIALS && !!exp?.slug?.includes('kilimanjaro'),
              summit: exp.summitUpdates?.length > 0,
              photos: validGalleryImages.length > 0,
              faq: expFaqItems.length > 0,
            })[key] ?? true).map((key, i) => (
              <Fragment key={key}>
                {/* A wide photo of the trip itself just before the day-by-day programme
                    (owner, 12 Dec 2026: "תוסיף את התמונת שחר בין האזורים"). */}
                {key === 'programme' && photoBand && (
                  <div className="ha-photo-band" aria-hidden="true">
                    <img loading="lazy" decoding="async" src={photoBand[0]} alt="" style={{ objectPosition: photoBand[1] }} />
                  </div>
                )}
                <div className={i % 2 ? 'ha-band' : undefined}>{sections[key]}</div>
              </Fragment>
            ))}




      </main>

      {/* ══════════════════════════════════
          CONTACT FORM
      ══════════════════════════════════ */}
      <div
        id="contact-form"
        ref={formSecRef}
        style={{
          background:      'linear-gradient(135deg, #1e1b4b, #2d1b69)',
          padding:         isMobile ? '48px 5%' : '72px 5%',
          direction:       dir,
          scrollMarginTop: '96px',
        }}
      >
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif",
            fontSize: 'clamp(24px, 4vw, 40px)',
            fontWeight: 700, color: 'white',
            letterSpacing: '-0.02em', margin: '0 0 12px',
          }}>
            {isRtl ? 'עשו את הצעד הראשון' : tx("Take the First Step")}
          </h2>
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.7)', margin: isPayFlow ? '0 0 16px' : '0 0 40px' }}>
            {datesPending
              ? <Sk inline dark w={isMobile ? 240 : 360} h={15} />
              : waitlistMode
              ? (isRtl ? 'השאירו פרטים ונשלח לכם מייל ברגע שייפתחו תאריכים' : tx("Leave your details and we'll email you the moment dates open"))
              : isPayFlow
              ? (isRtl ? 'השאירו פרטים והמשיכו לתשלום מקדמה' : tx("Leave your details and continue to the deposit payment"))
              : (isRtl ? 'השאירו פרטים לשיחת בדיקת התאמה ללא התחייבות' : tx("Leave your details and we'll email you the dates, prices and the full trip guide"))}
          </p>

          {/* Payment policy — shown at the decision point so the split between
              the deposit now and the balance on arrival is clear before checkout. */}
          {isPayFlow && (isRtl ? exp.paymentNote : (loc(exp, "paymentNote") || exp.paymentNote)) && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              margin: '0 0 32px', padding: '8px 18px',
              borderRadius: RADIUS.full,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.18)',
              direction: dir,
            }}>
              <span style={{
                fontFamily: "'Ploni', sans-serif", fontSize: '14px',
                fontWeight: 600, color: 'rgba(255,255,255,0.92)',
              }}>
                {isRtl ? exp.paymentNote : (loc(exp, "paymentNote") || exp.paymentNote)}
              </span>
            </div>
          )}

          {/* Form card. On a phone whose lead sheet is up, the same card is shown in the
              sheet instead (FormSlot: one form at a time, so its field ids stay unique). */}
          <FormSlot inSheet={sheetHoldsForm} target={sheetBody}
            placeholder={<p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: 'rgba(255,255,255,0.7)', margin: 0 }}>
              {isRtl ? 'הטופס פתוח בחלון למטה' : tx("The form is open below")}
            </p>}>
          <div style={{
            background: 'white', borderRadius: RADIUS.xl,
            padding: isMobile ? '24px' : '40px',
            maxWidth: '600px', margin: '0 auto', textAlign: 'start',
          }}>
            {status === 'success' ? (
              <div style={{
                background: 'linear-gradient(160deg, #0A0818 0%, #1E1B4B 55%, #4C1D95 100%)',
                borderRadius: RADIUS.xl,
                padding: '28px 24px',
                border: '1px solid rgba(255,255,255,0.1)',
              }}>
                {/* Abroad there is no call booking: the sale runs by e-mail and
                    WhatsApp (owner, 5 Nov 2026). A thank-you instead of the calendar.
                    The English site books a call like the Hebrew one since 17 Nov 2026
                    ("אני רוצה שבאתר באנגלית יהיה אותו מודל כמו באתר בעברית"); German and
                    Spanish keep the thank-you, and so does a visitor of the Hebrew or the
                    English site who chose "Maybe later" (a WhatsApp with the booking link
                    follows). */}
                {waitlistMode ? (
                  <div style={{ textAlign: 'center', color: 'white', padding: '8px 4px' }}>
                    <div style={{ fontSize: '40px', marginBottom: '8px' }}>✓</div>
                    <h3 style={{ fontFamily: "'Ploni', sans-serif", fontSize: '24px', fontWeight: 700, margin: '0 0 10px' }}>
                      {isRtl ? 'נרשמתם לרשימת ההמתנה' : tx("You're on the waitlist")}
                    </h3>
                    <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '16px', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', margin: 0 }}>
                      {isRtl
                        ? `נשלח לכם מייל ברגע שייפתחו תאריכים ל${exp.nameHe}.`
                        : tx("We'll email you the moment dates for {0} open.", [loc(exp, "name") || exp.name])}
                    </p>
                  </div>
                ) : callSkipped || (!isRtl && currentLang() !== 'en') ? (
                  <div style={{ textAlign: 'center', color: 'white', padding: '8px 4px' }}>
                    <div style={{ fontSize: '40px', marginBottom: '8px' }}>✓</div>
                    <h3 style={{ fontFamily: "'Ploni', sans-serif", fontSize: '24px', fontWeight: 700, margin: '0 0 10px' }}>
                      {isRtl ? `תודה, ${String(form.name || '').split(' ')[0]}!` : tx("Thank you, {0}!", [String(form.name || '').split(' ')[0]])}
                    </h3>
                    <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '16px', lineHeight: 1.6, color: 'rgba(255,255,255,0.8)', margin: 0 }}>
                      {isRtl
                        ? 'קיבלנו את הפרטים שלכם ונחזור אליכם בקרוב בוואטסאפ.'
                        : currentLang() === 'en'
                          ? "We've received your details. Our team will be in touch with you soon on WhatsApp."
                          : tx("We've received your details. Our team will email you within a few hours with the dates, prices and everything you need to know.")}
                    </p>
                  </div>
                ) : (
                <BookingWidget
                  name={form.name}
                  /* With its country, as the form above saved it: the national
                     part alone was read as an Israeli number (11 Nov 2026). */
                  phone={formatFullPhone(form.dial, form.phone)}
                  email={form.email}
                  expedition={exp?.nameHe}
                  expeditionSlug={exp?.slug}
                  expeditionValue={exp?.price}
                  onSkip={() => setCallSkipped(true)}
                  skipAsLink={sheetHoldsForm}
                />
                )}
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} style={{ direction: dir }}>
                {/* An implicit grid column grows to its widest child, so on a 375px phone every
                    field ran 46px past the form: off the screen in LTR, into the card's margin
                    in Hebrew (6 Nov 2026). minmax(0, 1fr) holds the column to the form. */}
                <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'minmax(0, 1fr)' }}>

                  {/* שם מלא */}
                  <div>
                    <label htmlFor="lead-name" style={labelStyle}>{isRtl ? 'שם מלא *' : tx("Full Name *")}</label>
                    <input
                      id="lead-name" name="name" autoComplete="name"
                      type="text" required value={form.name}
                      placeholder={isRtl ? 'ישראל ישראלי' : tx("John Smith")}
                      onFocus={() => trackFieldFocus('name')}
                      onChange={e => {
                        // letters of any alphabet, spaces, a hyphen, an apostrophe (formRules.js)
                        const v = nameTyped(e.target.value);
                        setForm(f => ({ ...f, name: v }));
                        if (v.trim()) fieldDone('lead-name');
                      }}
                      style={{ ...inputStyle, borderColor: edge('lead-name') }}
                      onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                      onMouseLeave={e => { e.target.style.borderColor = edge('lead-name'); }}
                    />
                    {isMissing('lead-name') && <p style={NEEDED_STYLE}>{neededMsg('lead-name')}</p>}
                  </div>

                  {/* חודש */}
                  <div>
                    <label htmlFor="lead-month" style={labelStyle}>{isRtl ? 'באיזה חודש תרצו לטייל? *' : tx("Which month would you like to travel? *")}</label>
                    {datesPending ? (
                      /* the months come with the dates: the field's own box until then */
                      <Sk h={48} r={RADIUS.lg} style={{ border: '1.5px solid #E5E3F0', boxSizing: 'border-box' }} />
                    ) : noDates ? (
                      <select
                        id="lead-month" name="month"
                        required value={form.month}
                        aria-label={!isRtl ? tx("Which month would you like to travel? *").replace(' *', '') : undefined}
                        onFocus={() => trackFieldFocus('month')}
                        onChange={e => { setWomenGroup(false); setForm(f => ({ ...f, month: e.target.value })); if (e.target.value) fieldDone('lead-month'); }}
                        style={{ ...inputStyle, color: form.month ? '#3D3B5A' : '#6B6B8A', borderColor: edge('lead-month') }}
                        onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                        onMouseLeave={e => { e.target.style.borderColor = edge('lead-month'); }}
                      >
                        <option value="">{isRtl ? 'בחרו חודש' : tx("Select month")}</option>
                        <option value="גמיש / טרם החלטתי">{isRtl ? 'גמיש / טרם החלטתי' : tx("Flexible / Not decided yet")}</option>
                      </select>
                    ) : (
                      <select
                        id="lead-month" name="month"
                        required value={form.month}
                        aria-label={!isRtl ? tx("Which month would you like to travel? *").replace(' *', '') : undefined}
                        onFocus={() => trackFieldFocus('month')}
                        onChange={e => { setWomenGroup(e.target.value.includes(womenSuffix.trim())); setPickedDeparture(null); setForm(f => ({ ...f, month: e.target.value })); if (e.target.value) fieldDone('lead-month'); }}
                        style={{ ...inputStyle, color: form.month ? '#3D3B5A' : '#6B6B8A', borderColor: edge('lead-month') }}
                        onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                        onMouseLeave={e => { e.target.style.borderColor = edge('lead-month'); }}
                      >
                        <option value="">{isRtl ? 'בחרו חודש' : tx("Select month")}</option>
                        {allMonths.length > 0
                          ? allMonths.flatMap(([key, label]) => [
                              /* The plain option only when a NON-women's group
                                 departs that month, so a women-only month is
                                 offered as "(נשים)" and nothing else. */
                              ...(regularMonths.includes(label)
                                ? [<option key={key} value={label}>{label}</option>]
                                : []),
                              ...(womenMonths.includes(label)
                                ? [<option key={`w-${key}`} value={`${label}${womenSuffix}`}>{`${label}${womenSuffix}`}</option>]
                                : []),
                            ])
                          : (exp.dates || []).map((d, i) => (
                              <option key={i} value={d}>{d}</option>
                            ))
                        }
                        <option value="גמיש / טרם החלטתי">{isRtl ? 'גמיש / טרם החלטתי' : tx("Flexible / Not decided yet")}</option>
                      </select>
                    )}
                    {isMissing('lead-month') && <p style={NEEDED_STYLE}>{neededMsg('lead-month')}</p>}
                  </div>

                  {/* גיל + כמות אנשים — a safari asks only for the number of people */}
                  <div style={{ display: 'grid', gridTemplateColumns: (isNarrow || isSafari) ? '1fr' : '1fr 1fr', gap: '16px' }}>
                    <div style={{ display: isSafari ? 'none' : undefined }}>
                      <label htmlFor="lead-age" style={labelStyle}>{isRtl ? 'גיל *' : tx("Age *")}</label>
                      <input
                        id="lead-age" name="age" inputMode="numeric"
                        type="number" required={!isSafari} min={minAge} max="99"
                        placeholder="25"
                        value={form.age}
                        onFocus={() => trackFieldFocus('age')}
                        onChange={e => {
                          const v = e.target.value.replace(/\D/g, '').slice(0, 2);
                          setForm(f => ({ ...f, age: v }));
                          validateAge(v);
                          if (v) fieldDone('lead-age');
                        }}
                        style={{
                          ...inputStyle,
                          borderColor: edge('lead-age', ageError),
                        }}
                        onMouseEnter={e => { e.target.style.borderColor = ageError ? '#DC2626' : COLOR.primary; }}
                        onMouseLeave={e => { e.target.style.borderColor = edge('lead-age', ageError); }}
                      />
                      {(ageError || isMissing('lead-age')) && (
                        <p style={NEEDED_STYLE}>
                          {ageError || neededMsg('lead-age')}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="lead-group" style={labelStyle}>{isRtl ? 'כמות אנשים *' : tx("Number of People *")}</label>
                      <input
                        id="lead-group" name="group-size" inputMode="numeric"
                        type="number" required min="1" max="10"
                        placeholder="1"
                        value={form.groupSize}
                        /* The field opens holding "1". It used to clamp on every key:
                           the 1 could not be deleted, and typing 2 after it made 12,
                           which became 10. Of 640 leads since August, 82% said one
                           person and 3% said ten (11 Nov 2026). Now the 1 is selected
                           on focus, the field may be empty while typing, a second
                           digit past 10 replaces the first, and leaving it empty puts
                           the 1 back. */
                        onFocus={e => { trackFieldFocus('group_size'); try { e.target.select(); } catch { /* not selectable here */ } }}
                        onChange={e => { const v = groupSizeTyped(e.target.value); setForm(f => ({ ...f, groupSize: v })); if (v) fieldDone('lead-group'); }}
                        onBlur={() => { setForm(f => ({ ...f, groupSize: f.groupSize || (programme ? '2' : '1') })); fieldDone('lead-group'); }}
                        style={{ ...inputStyle, borderColor: edge('lead-group') }}
                        onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                        onMouseLeave={e => { e.target.style.borderColor = edge('lead-group'); }}
                      />
                      {isMissing('lead-group') && <p style={NEEDED_STYLE}>{neededMsg('lead-group')}</p>}
                    </div>
                  </div>

                  {/* טלפון */}
                  <div onFocusCapture={() => trackFieldFocus('phone')}>
                    <PhoneField
                      id="lead-phone"
                      label={isRtl ? 'מספר טלפון *' : tx("Phone Number *")}
                      dial={form.dial}
                      onDialChange={v => setForm(f => ({ ...f, dial: v }))}
                      local={form.phone}
                      onLocalChange={v => { setForm(f => ({ ...f, phone: v })); if (phoneError) validatePhone(v); if (v.trim()) fieldDone('lead-phone'); }}
                      error={!!phoneError || isMissing('lead-phone')}
                      errorMsg={phoneError || neededMsg('lead-phone')}
                    />
                  </div>

                  {/* מייל */}
                  <div>
                    <label htmlFor="lead-email" style={labelStyle}>{isRtl ? 'מייל *' : tx("Email *")}</label>
                    {/* Kept type="text" so the browser adds no validation bubble of its
                       own; inputMode brings the keyboard with @, autoComplete lets the
                       phone offer the visitor's address (owner, 8 Nov 2026) */}
                    <input
                      id="lead-email" name="email" autoComplete="email" inputMode="email"
                      autoCapitalize="off" autoCorrect="off" spellCheck={false}
                      type="text" required
                      placeholder={isRtl ? 'example@walla.com' : tx("you@example.com")}
                      value={form.email}
                      onFocus={() => trackFieldFocus('email')}
                      onChange={e => {
                        // רק תווים תקניים למייל
                        const v = e.target.value.replace(/[^a-zA-Z0-9._%+\-@]/g, '');
                        setForm(f => ({ ...f, email: v }));
                        if (emailError) validateEmail(v);
                        if (v.trim()) fieldDone('lead-email');
                      }}
                      onBlur={e => validateEmail(e.target.value)}
                      style={{
                        ...inputStyle,
                        direction: 'ltr',
                        textAlign: 'left',
                        borderColor: edge('lead-email', emailError),
                      }}
                      onMouseEnter={e => { e.target.style.borderColor = emailError ? '#DC2626' : COLOR.primary; }}
                      onMouseLeave={e => { e.target.style.borderColor = edge('lead-email', emailError); }}
                    />
                    <EmailHint inputId="lead-email" value={form.email}
                      onPick={v => { setForm(f => ({ ...f, email: v })); validateEmail(v); fieldDone('lead-email'); }} />
                    {(emailError || isMissing('lead-email')) && (
                      <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#DC2626', margin: '4px 0 0' }}>
                        {emailError || neededMsg('lead-email')}
                      </p>
                    )}
                  </div>

                  {/* ניסיון — not asked on a safari */}
                  <div style={{ display: isSafari ? 'none' : undefined }}>
                    <label htmlFor="lead-experience" style={labelStyle}>{isRtl ? 'מה הניסיון שלכם בטרקים? *' : tx("What is your trekking experience? *")}</label>
                    <textarea
                      id="lead-experience" name="experience"
                      rows={3} required={!isSafari} value={form.experience}
                      onFocus={() => trackFieldFocus('experience')}
                      onChange={e => { const v = e.target.value; setForm(f => ({ ...f, experience: v })); if (v.trim()) fieldDone('lead-experience'); }}
                      style={{ ...inputStyle, resize: 'vertical', borderColor: edge('lead-experience') }}
                      placeholder={isRtl ? 'ספרו לנו על הניסיון שלכם בטרקים' : tx("Tell us about your trekking experience")}
                      onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                      onMouseLeave={e => { e.target.style.borderColor = edge('lead-experience'); }}
                    />
                    {isMissing('lead-experience') && <p style={NEEDED_STYLE}>{neededMsg('lead-experience')}</p>}
                  </div>

                  {/* שגיאה */}
                  {status === 'error' && (
                    <div style={{
                      color: '#DC2626', fontSize: '14px',
                      fontFamily: "'Ploni', sans-serif", textAlign: 'center',
                      background: 'rgba(220,38,38,0.08)', borderRadius: RADIUS.md, padding: '10px 14px',
                    }}>
                      {errorMsg}
                    </div>
                  )}

                  {/* צ'קבוקס הסכמה */}
                  <label style={{
                    display: 'flex', alignItems: 'flex-start', gap: '10px',
                    cursor: 'pointer', direction: dir,
                    padding: '12px 14px',
                    borderRadius: RADIUS.lg,
                    border: `1.5px solid ${form.privacy ? COLOR.primary : isMissing('lead-privacy') ? '#DC2626' : '#E5E3F0'}`,
                    background: form.privacy ? '#F5F0FF' : '#FAFAFA',
                    transition: 'border-color 180ms, background 180ms',
                  }}>
                    <input
                      type="checkbox"
                      id="lead-privacy"
                      required
                      checked={form.privacy}
                      onChange={e => { const on = e.target.checked; setForm(f => ({ ...f, privacy: on })); if (on) fieldDone('lead-privacy'); }}
                      style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0, accentColor: COLOR.primary, cursor: 'pointer' }}
                    />
                    <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#3D3B5A', lineHeight: 1.7 }}>
                      {isRtl ? 'אני מסכימ/ה למדיניות הפרטיות ולקבלת דיוור שיווקי' : tx("I agree to the privacy policy and marketing communications")}&nbsp;·&nbsp;
                      <a href="/privacy" target="_blank" rel="noopener noreferrer"
                        style={{ color: COLOR.primary, textDecoration: 'underline', fontWeight: 600 }}
                        onClick={e => e.stopPropagation()}>
                        {isRtl ? 'לצפייה במדיניות פרטיות' : tx("View privacy policy")}
                      </a>
                    </span>
                  </label>
                  {isMissing('lead-privacy') && <p style={{ ...NEEDED_STYLE, marginTop: '-8px' }}>{isRtl ? CONSENT_NEEDED_HE : tx(CONSENT_NEEDED_EN)}</p>}

                  {/* כפתור שליחה */}
                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    style={{
                      width: '100%',
                      background: status === 'loading' ? '#9CA3AF' : COLOR.primary,
                      color: 'white', border: 'none',
                      borderRadius: RADIUS.full, padding: '15px',
                      fontSize: FS.body, fontWeight: 700,
                      cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                      fontFamily: "'Ploni', sans-serif",
                      transition: `background 200ms ${EASING.smooth}`,
                    }}
                  >
                    {status === 'loading'
                      ? (isPayFlow ? (isRtl ? 'מעביר לתשלום...' : tx("Continuing to payment...")) : (isRtl ? 'שולח...' : tx("Sending...")))
                      : waitlistMode
                        ? (isRtl ? 'להצטרפות לרשימת ההמתנה ←' : tx("Join the Waitlist →"))
                        : isPayFlow
                        ? (isRtl ? 'להרשמה ותשלום מקדמה ←' : tx("Register & Pay Deposit →"))
                        : (isRtl ? 'לתיאום שיחה עם מומחה ←' : tx("Send Me the Details →"))}
                  </button>
                </div>
              </form>
            )}
          </div>
          </FormSlot>
        </div>
      </div>

      {/* ══════════════════════════════════
          PHONE LEAD BAR + SHEET (phones only)
      ══════════════════════════════════ */}
      {isMobile && (() => {
        const barOn = leadBarOn;
        /* "Step 2 of 2" only where a call booking really follows the form: not on the
           deposit checkout, not on the German and Spanish sites (a thank-you there). */
        const callFollows = !waitlistMode && !isPayFlow && (isRtl || currentLang() === 'en');
        const atCall = status === 'success' && !callSkipped && callFollows;
        const ctaLabel = waitlistMode
          ? (isRtl ? 'להצטרפות לרשימת ההמתנה ←' : tx("Join the Waitlist →"))
          : isPayFlow
          ? (isRtl ? 'להרשמה ותשלום מקדמה ←' : tx("Register & Pay Deposit →"))
          : (isRtl ? 'לתיאום שיחה עם מומחה ←' : tx("Get Dates & Prices →"));
        const price = filled(exp.priceStr);
        /* Trip name only, no length (owner, 12 Dec 2026) */
        const tripLine = isRtl ? exp.nameHe : (loc(exp, "name") || exp.name);
        const stepLine = atCall
          ? (isRtl ? 'שלב 2 מתוך 2: מועד לשיחה' : tx("Step 2 of 2: Time for a call"))
          : (isRtl ? 'שלב 1 מתוך 2: הפרטים שלכם' : tx("Step 1 of 2: Your details"));
        return (<>
          <div
            className="ha-lead-bar"
            aria-hidden={!barOn}
            style={{
              position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 990,
              background: '#fff', borderTop: '1px solid #ECEAF8',
              boxShadow: '0 -8px 24px rgba(32,27,80,0.12)',
              padding: '10px 14px calc(10px + env(safe-area-inset-bottom, 0px))',
              display: 'flex', alignItems: 'center', gap: '12px',
              direction: dir, boxSizing: 'border-box',
              transform: barOn ? 'translateY(0)' : 'translateY(110%)',
              visibility: barOn ? 'visible' : 'hidden',
              transition: `transform 0.3s ${EASING.out}, visibility 0.3s`,
            }}
          >
            {price && (
              <div style={{ lineHeight: 1.15, flex: 'none', textAlign: 'start' }}>
                <small style={{ display: 'block', fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif", whiteSpace: 'nowrap', maxWidth: '40vw', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tripLine}</small>
                <b style={{ fontSize: '16px', fontWeight: 800, color: COLOR.primary, fontFamily: "'Ploni', sans-serif", whiteSpace: 'nowrap' }}>
                  {isRtl ? `החל מ-${price}` : tx("From {0}", [price])}
                </b>
              </div>
            )}
            <button
              type="button"
              tabIndex={barOn ? 0 : -1}
              onClick={() => openLeadSheet()}
              style={{
                flex: 1, minWidth: 0, minHeight: '46px', border: 'none', borderRadius: RADIUS.full,
                background: COLOR.primary, color: '#fff', cursor: 'pointer',
                fontFamily: "'Ploni', sans-serif", fontSize: '15px', fontWeight: 700,
                padding: '12px 10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                boxShadow: 'none',
              }}
            >
              {ctaLabel}
            </button>
          </div>

          {sheetHoldsForm && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 5000, direction: dir }}>
              <div
                onClick={closeLeadSheet}
                style={{
                  position: 'absolute', inset: 0, background: 'rgba(17,15,31,0.55)',
                  opacity: sheetOpen ? 1 : 0, transition: 'opacity 0.25s',
                }}
              />
              <div
                ref={sheetRef}
                role="dialog"
                aria-modal="true"
                aria-label={isRtl ? 'השארת פרטים' : tx("Leave your details")}
                tabIndex={-1}
                className="ha-lead-sheet-panel"
                style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0,
                  maxHeight: '92dvh', overflowY: 'auto', overscrollBehavior: 'contain',
                  WebkitOverflowScrolling: 'touch', outline: 'none',
                  background: 'linear-gradient(135deg, #1e1b4b, #2d1b69)', color: '#fff',
                  borderRadius: '24px 24px 0 0',
                  padding: '8px 16px calc(20px + env(safe-area-inset-bottom, 0px))',
                  transform: sheetOpen ? 'translateY(0)' : 'translateY(102%)',
                  transition: `transform 0.35s ${EASING.out}`,
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ width: '44px', height: '5px', borderRadius: '9px', background: 'rgba(255,255,255,0.3)', margin: '4px auto 10px' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  {callFollows ? (
                    <div style={{ display: 'flex', gap: '6px', flex: 1 }} aria-hidden="true">
                      <i style={{ flex: 1, height: '4px', borderRadius: '9px', background: '#A78BFA' }} />
                      <i style={{ flex: 1, height: '4px', borderRadius: '9px', background: atCall ? '#A78BFA' : 'rgba(255,255,255,0.18)' }} />
                    </div>
                  ) : <span />}
                  <button
                    type="button"
                    onClick={closeLeadSheet}
                    aria-label={isRtl ? 'סגירה' : tx("Close")}
                    style={{ flex: 'none', width: '36px', height: '36px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: '20px', lineHeight: 1, cursor: 'pointer' }}
                  >×</button>
                </div>
                {callFollows && (
                  <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#C4B5FD', margin: '0 0 12px', textAlign: 'start' }}>{stepLine}</p>
                )}
                {status !== 'success' && (<>
                  <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: '22px', fontWeight: 800, textAlign: 'center', margin: '0 0 4px', color: '#fff' }}>
                    {isRtl ? 'עשו את הצעד הראשון' : tx("Take the First Step")}
                  </h2>
                  <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: 'rgba(255,255,255,0.7)', textAlign: 'center', margin: '0 0 14px' }}>
                    {waitlistMode
                      ? (isRtl ? 'השאירו פרטים ונשלח לכם מייל ברגע שייפתחו תאריכים' : tx("Leave your details and we'll email you the moment dates open"))
                      : isPayFlow
                      ? (isRtl ? 'השאירו פרטים והמשיכו לתשלום מקדמה' : tx("Leave your details and continue to the deposit payment"))
                      : (isRtl ? 'השאירו פרטים לשיחת בדיקת התאמה ללא התחייבות' : tx("Leave your details and we'll email you the dates, prices and the full trip guide"))}
                  </p>
                </>)}
                {/* FormSlot above puts the form card here */}
                <div ref={setSheetBody} />
              </div>
            </div>
          )}
        </>);
      })()}

      <SiteFooter />
    </div>
  );
}
