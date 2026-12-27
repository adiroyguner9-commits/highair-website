/**
 * IsraelDetail.jsx - Detail page for Israel trips
 * Route: /israel/:slug
 * Same visual language as ExpeditionDetail - without "חשוב לדעת" and "למה לטייל איתנו"
 */
import { useState, useRef, useEffect } from 'react';
import useSwipe from './useSwipe.js';
import { useParams, useNavigate }      from 'react-router-dom';
import { useTranslation }              from 'react-i18next';
import { usePageMeta, tourSchema, breadcrumbList, faqPage } from '../../website/usePageMeta.js';
import FaqAccordion from './FaqAccordion.jsx';
import { COLOR, RADIUS, EASING, FS, BTN } from '../../website/theme.js';
import { useBreakpoint }               from '../../website/useBreakpoint.js';
import { nameTyped, leadErrorKind, LEAD_ERROR_HE, LEAD_ERROR_EN, emailLooksRight, missingFields, revealField, FIELD_NEEDED_HE, FIELD_NEEDED_EN } from '../../website/formRules.js';
import { calendarDay }                 from '../../website/calendarDay.js';
import Header                          from './Header.jsx';
import SiteFooter                      from './SiteFooter.jsx';
import PhoneField, { formatFullPhone, validatePhone as checkPhone } from './PhoneField.jsx';
import { CalendarIcon }                from '../Icons.jsx';
import { ISRAEL_TRIPS }                from '../../data/israelData.js';
import { Analytics, trackLead }         from '../../utils/analytics.js';
import MobilePhotoCarousel            from './MobilePhotoCarousel.jsx';
import FlagImg                        from './FlagImg.jsx';
import { Sk, SkDepartures, ViewerImg } from './Skeleton.jsx';
import EmailHint from './EmailHint.jsx';

/* ─── helpers ─── */
function scrollToForm() {
  const el = document.getElementById('israel-form');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function Separator() {
  return <div style={{ borderTop: '1px solid #ECEAF8', margin: 0 }} />;
}

/* "Why HighAir" member perks for Israel day treks - the value beyond the trek
   itself: the store discounts (kept in ascending %) plus community treks. NO app
   personal area here - that belongs to the multi-day expeditions, not local day
   treks - and none of the mountain-only items (climb training, satellite device,
   flights, insurance, altitude guide, visa). */
function getIsraelPerks(isRtl) {
  return isRtl ? [
    '10% הנחה על ציוד בחנות ״לפידות״',
    '15% הנחה על משקפי ספורט בחנות ״Swift Optics״',
    '20% הנחה על ציוד בחנות ״גרביטי״',
    '20% הנחה על ציוד ברשת ״אלפין סטייל״',
    '25% הנחה על ציוד ברשת ״פקל חגור״',
    '25% הנחה על תוספי מזון בחנות ״פרו ראנר״',
    'השתתפות בטיולי הקהילה שלנו',
  ] : [
    '10% discount on gear at Lapidot store',
    '15% discount on sport glasses at Swift Optics store',
    '20% discount on gear at Gravity store',
    '20% discount on gear at Alpine Style chain',
    '25% discount on gear at Pakal Hagur chain',
    '25% discount on nutrition supplements at Pro Runner store',
    'Participate in our community treks',
  ];
}

/* ─── Stat chip ─── */
function StatBox({ label, value, isMobile, first, last }) {
  return (
    <div style={{
      textAlign:   'center',
      padding:     isMobile ? '14px 8px' : '4px 24px',
      borderRight: (!isMobile && !first) ? '1px solid #ECEAF8' : 'none',
      borderTop:   (isMobile && last)    ? '1px solid #ECEAF8' : 'none',
    }}>
      <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '18px' : '22px', fontWeight: 900, color: '#6D28D9', lineHeight: 1, letterSpacing: '-0.02em' }}>
        {value}
      </div>
      <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: FS.sm, fontWeight: 400, color: '#6B6B8A', marginTop: '6px', lineHeight: 1.4 }}>
        {label}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════ */
export default function IsraelDetail() {
  const { slug }   = useParams();
  const navigate   = useNavigate();
  const { isMobile, isTablet } = useBreakpoint();
  const isNarrow   = isMobile || isTablet;
  const [trip, setTrip] = useState(() => ISRAEL_TRIPS.find(t => t.slug === slug) ?? null);

  /* Sync trip when navigating between Israel trip pages (same route, different slug) */
  useEffect(() => {
    setTrip(ISRAEL_TRIPS.find(t => t.slug === slug) ?? null);
  }, [slug]);

  /* ── חבילות לפי סוג הטיול ── */
  /* Day-trek price comes from the trek's own price (₪299 desert/Dead Sea,
     ₪249 Galilee), never a hardcoded number. */
  const dayPrice = `₪${String(trip?.priceHe || trip?.price || '').replace(/[^\d]/g, '') || '249'}`;
  const PACKAGES = {
    day: [
      { id: 'day', labelHe: `טרק ${trip?.name || 'יומי בארץ'}`, labelEn: `${trip?.nameEn || trip?.name || 'Day Trek'}`, price: dayPrice },
    ],
    overnight: [
      { id: 'no-stay',   labelHe: 'טיפוס בלבד ללא לינה',        labelEn: 'Trek only, no accommodation',  price: '₪349' },
      { id: 'with-stay', labelHe: 'טיפוס כולל לינה ו-3 ארוחות', labelEn: 'Trek + accommodation & 3 meals', price: '₪549' },
    ],
  };
  const tripPackages = trip?.free ? [] : (trip?.packages || PACKAGES[trip?.packageType] || []);
  const { i18n }   = useTranslation();
  const dir        = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl      = dir === 'rtl';
  const isEn       = !isRtl;

  /* ── Language-aware content ── */
  const displayName    = isEn ? (trip?.nameEn    || trip?.name)    : trip?.name;
  const displayTagline = isEn ? (trip?.taglineEn || trip?.tagline) : trip?.tagline;
  const itinerary      = isEn ? (trip?.itineraryEn   || trip?.itinerary   || []) : (trip?.itinerary   || []);
  const included       = isEn ? (trip?.includedEn    || trip?.included    || []) : (trip?.included    || []);
  const notIncluded    = isEn ? (trip?.notIncludedEn || trip?.notIncluded || []) : (trip?.notIncluded || []);
  const gear           = isEn ? (trip?.gearEn        || trip?.gear        || []) : (trip?.gear        || []);
  const desc           = isEn ? (trip?.descEn  || trip?.desc)  : trip?.desc;
  const seasons        = isEn ? (trip?.seasonsEn || trip?.seasons || []) : (trip?.seasons || []);
  const diffLabel      = isEn ? (trip?.diffEn  || trip?.diffHe) : trip?.diffHe;
  const daysLabel      = isEn ? (trip?.daysEn  || trip?.days)   : trip?.days;
  const priceLabel     = trip?.packageType === 'day'
    ? dayPrice
    : isEn ? (trip?.price || '') : (trip?.priceHe || trip?.price || '');

  /* ── Airtable distance / elevation (fetched in useEffect below) ── */
  const [airtableDistance, setAirtableDistance] = useState('');
  const [airtableElevGain, setAirtableElevGain] = useState('');

  /* ── Free training trek: load dynamic content from Airtable ── */
  useEffect(() => {
    if (!trip?.free) return;
    fetch('/api/airtable/IsraelGroups')
      .then(r => r.json())
      .then(data => {
        const rec = (data.records || [])
          .map(r => ({ ...r.fields }))
          .find(f => f.Slug === slug);
        if (!rec) return;
        setTrip(prev => ({
          ...prev,
          name:        rec.Name         || prev.name,
          nameEn:      rec.Name_En      || prev.nameEn,
          desc:        rec.Desc         || prev.desc,
          descEn:      rec.Desc_En      || prev.descEn,
          img:         rec.Image_URL    ? rec.Image_URL.replace(/^https?:\/\/[^/]+/, '') : prev.img,
          grad:        rec.Gradient     || prev.grad,
          whatsappUrl: rec.WhatsApp_URL || prev.whatsappUrl,
          diffHe:      rec.Diff_He      || prev.diffHe,
          diffEn:      rec.Diff_En      || prev.diffEn,
          days:        rec.Days_He      || prev.days,
          daysEn:      rec.Days_En      || prev.daysEn,
          departure:   rec.Departure    || prev.departure,
        }));
      })
      .catch(() => {});
  }, [trip?.free, slug]);

  /* ── Day-trip stats (Airtable takes priority; itinerary is fallback) ── */
  const dayItin         = isEn ? (trip?.itineraryEn?.[0] || trip?.itinerary?.[0]) : trip?.itinerary?.[0];
  const itinDistance    = dayItin?.distance || '';
  const rawElevGain     = (isEn ? trip?.itineraryEn?.[0]?.elevationGain : trip?.itinerary?.[0]?.elevationGain) || '';
  /* The value carries only the number; the word next to it is the LABEL, which
     the caller already renders. 'טיפוס מצטבר' was missing from this list, so
     Arbel and the Keziv prep trek were the only two whose value did not match
     any pattern, passed through untouched, and printed "+400 מ׳ טיפוס מצטבר"
     directly under a label reading "טיפוס מצטבר". Every other trip says
     "עלייה" or "ירידה" and came out clean, which is why it went unnoticed.
     Longest phrase first: 'טיפוס מצטבר' has to be consumed before anything
     shorter can match inside it. */
  function stripElev(s) {
    return s
      .replace(' טיפוס מצטבר', '')
      .replace(' עלייה', '').replace(' ירידה', '')
      .replace(' gain', '').replace(' descent', '')
      .replace(/\s*מ׳$/, '').replace(/\s*m$/i, '')
      .trim();
  }
  const shortItinElev = stripElev(rawElevGain) || '';
  const tripDistance  = airtableDistance || trip?.distance || itinDistance  || '–';
  const shortElevGain = (airtableElevGain ? stripElev(airtableElevGain) : shortItinElev) || '–';
  /* For free trips: show raw value — static elevGain field used before Airtable loads */
  const freeElevDisplay = (airtableElevGain || trip?.elevGain || shortItinElev || '–');

  /* Schema.org: TouristTrip + Breadcrumbs so Israel treks are rich-result and
     AI-answer eligible, like the world expeditions. No aggregateRating - these
     day treks carry no reviews, so none is fabricated. */
  const israelPriceNum = parseInt(String(trip?.priceHe || trip?.price || '').replace(/[^\d]/g, ''), 10) || undefined;
  const israelDays     = /יומיים|two\s*day|2\s*day/i.test(String(trip?.days || trip?.daysEn || '')) ? 2 : 1;
  const israelTodayIso = new Date().toISOString().slice(0, 10);
  const israelEndIso   = trip?.departure
    ? (() => { const d = new Date(trip.departure + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + (israelDays - 1)); return d.toISOString().slice(0, 10); })()
    : null;
  const israelUrlAbs   = `https://www.highair-expeditions.com/israel/${trip?.slug}`;

  /* FAQ - a single source for the visible accordion and the FAQPage schema, so
     the structured data is backed by on-page content and AI engines can cite it. */
  const israelFaqItems = trip ? (isEn ? [
    { q: "What's included in the price?", a: 'Every trek includes a certified professional guide and lunch. Personal gear and insurance are not included.' },
    { q: 'Is prior experience required?', a: 'Our treks suit fit hikers in good physical condition. No technical experience is needed, though some routes are challenging.' },
    { q: 'Where and when do we meet?', a: 'The exact meeting point and time are sent to all registrants a few days before the trek.' },
    { q: 'What should I bring?', a: 'Hiking shoes, at least 2-3 liters of water, a hat, sunscreen, personal snacks and weather-appropriate clothing.' },
    { q: 'Is the trek suitable for families?', a: "It depends on the route's difficulty. We're happy to advise on suitability - contact us before registering." },
    { q: 'Where does part of the payment go?', a: 'Part of every trek is donated to the fight against cancer - the reason HighAir was founded.' },
  ] : [
    { q: 'מה כלול במחיר?', a: 'כל טרק כולל מדריך מקצועי מוסמך וארוחת צהריים. ציוד אישי וביטוח אינם כלולים.' },
    { q: 'האם נדרש ניסיון קודם?', a: 'הטרקים מתאימים למיטיבי לכת עם כושר גופני טוב. לא נדרש ניסיון טכני, אך חלק מהמסלולים מאתגרים.' },
    { q: 'מאיפה יוצאים ומתי?', a: 'נקודת המפגש והשעה המדויקת נמסרות לכל הנרשמים כמה ימים לפני מועד הטרק.' },
    { q: 'מה כדאי להביא?', a: 'נעלי הליכה, לפחות 2-3 ליטר מים, כובע, קרם הגנה, חטיפים אישיים ובגדים מתאימים למזג האוויר.' },
    { q: 'האם הטרק מתאים למשפחות?', a: 'ההתאמה תלויה ברמת הקושי של המסלול. נשמח לייעץ לגבי התאמה אישית - פנו אלינו לפני ההרשמה.' },
    { q: 'לאן הולך חלק מהתשלום?', a: 'חלק מכל טרק נתרם למאבק במחלת הסרטן - זו הסיבה שבגללה HighAir הוקמה.' },
  ]) : [];

  const israelJsonLd = trip ? [
    tourSchema({
      name:          isEn ? `${trip.nameEn || trip.name} · Israel` : `${trip.name} · ישראל`,
      description:   (isEn ? trip.seoDescriptionEn : trip.seoDescription)
                       || (isEn ? `A ${daysLabel} trek in Israel with HighAir Expeditions.` : `טרק ${daysLabel} בישראל עם HighAir Expeditions.`),
      image:         trip.img,
      url:           `/israel/${trip.slug}`,
      country:       isEn ? 'Israel' : 'ישראל',
      durationDays:  israelDays,
      priceFrom:     israelPriceNum,
      priceCurrency: 'ILS',
    }),
    breadcrumbList([
      { name: isEn ? 'Home' : 'בית',              url: '/' },
      { name: isEn ? 'Treks in Israel' : 'טרקים בארץ', url: '/israel' },
      { name: displayName,                         url: `/israel/${trip.slug}` },
    ]),
    ...(israelFaqItems.length ? [faqPage(israelFaqItems)] : []),
    // The scheduled departure as an Event (only while it is still upcoming).
    ...(trip.departure && trip.departure >= israelTodayIso ? [{
      '@type':             'Event',
      name:                displayName,
      description:         (isEn ? trip.seoDescriptionEn : trip.seoDescription) || (isEn ? `A scheduled departure of ${displayName} with HighAir Expeditions.` : `יציאה מתוזמנת לטרק ${displayName} עם HighAir Expeditions.`),
      startDate:           trip.departure,
      endDate:             israelEndIso,
      eventStatus:         'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      image:               trip.img ? `https://www.highair-expeditions.com${trip.img}` : undefined,
      url:                 israelUrlAbs,
      location:            { '@type': 'Place', name: isEn ? 'Israel' : 'ישראל', address: { '@type': 'PostalAddress', addressCountry: 'IL' } },
      organizer:           { '@type': 'TravelAgency', name: 'HighAir Expeditions', url: 'https://www.highair-expeditions.com' },
      performer:           { '@type': 'Organization', name: 'HighAir Expeditions' },
      ...(israelPriceNum ? { offers: { '@type': 'Offer', price: israelPriceNum, priceCurrency: 'ILS', availability: 'https://schema.org/InStock', url: israelUrlAbs, validFrom: israelTodayIso } } : {}),
    }] : []),
  ] : null;

  usePageMeta(trip ? {
    title:         isEn ? (trip.seoTitleEn || `${trip.nameEn || trip.name} Trek | HighAir Expeditions`) : (trip.seoTitle || `${displayName} | HighAir Expeditions`),
    description:   isEn
      ? (trip.seoDescriptionEn || `Join the ${displayName} trek with HighAir Expeditions. ${trip.elevStr ? trip.elevStr + ' - ' : ''}A ${daysLabel} trek with a donation to cancer patients.`)
      : (trip.seoDescription   || `הצטרפו לטרק ${trip.name} עם HighAir Expeditions. ${trip.elevStr ? trip.elevStr + ' - ' : ''}טרק ${trip.days} בשילוב תרומה למלחמה בסרטן.`),
    canonicalPath: `/israel/${trip.slug}`,
    image:         trip.img ? `https://www.highair-expeditions.com${trip.img}` : undefined,
    ogType:        'product',
    jsonLd:        israelJsonLd,
  } : {
    title:       isEn ? 'HighAir Expeditions | Treks in Israel' : 'HighAir Expeditions | טרקים בישראל',
    description: isEn ? 'Treks in Israel with HighAir Expeditions.' : 'טרקים בישראל עם HighAir Expeditions.',
    canonicalPath: '/israel/' + slug,
  });

  /* ── Floating stats bar ── */
  const heroRef    = useRef(null);
  const [barVisible, setBarVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setBarVisible(!e.isIntersecting), { threshold: 0 });
    if (heroRef.current) obs.observe(heroRef.current);
    return () => obs.disconnect();
  }, []);

  /* ── Hero button ── */
  const [heroBtnHovered, setHeroBtnHovered] = useState(false);

  /* ── Itinerary accordion ── */
  const [openItinerary, setOpenItinerary] = useState([]);
  function toggleItinerary(idx) {
    setOpenItinerary(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
  }

  /* ── Contact form ── */
  const [form, setForm]         = useState({ name: '', email: '', month: '', dial: '+972', phone: '', pricePackage: '', participants: '1', declaration: false });
  const [phoneError, setPhoneError] = useState('');
  const [packageError, setPackageError] = useState('');
  const [submitError, setSubmitError] = useState('');   // a refusal that is not about the phone
  const [submitting, setSubmitting] = useState(false);
  /* the required fields still empty at the last press of send, said under each one, and
     an address that is not one (website/formRules.js: the browser's bubble is not seen
     in the Facebook and Instagram in-app browsers) */
  const [missing, setMissing] = useState([]);
  const [emailError, setEmailError] = useState('');
  const isMissing = id => missing.includes(id);
  const fieldDone = id => { if (missing.includes(id)) setMissing(m => m.filter(x => x !== id)); };
  const edge = (id, err) => (err || isMissing(id) ? '#DC2626' : '#E5E3F0');
  const neededMsg = isRtl ? FIELD_NEEDED_HE : FIELD_NEEDED_EN;
  const NEEDED_STYLE = { margin: '4px 0 0', fontSize: '12px', color: '#DC2626', fontFamily: "'Ploni', sans-serif", direction: dir };

  function validatePhone(val) {
    const ok = checkPhone(form.dial, val);
    setPhoneError(ok || !val ? '' : isRtl ? 'מספר טלפון לא תקין' : 'Invalid phone number');
    return ok;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const hasDates = liveGroups.length > 0 || trip.dates?.length > 0;
    const empty = missingFields([
      ['israel-name', true, form.name],
      ['israel-email', true, form.email],
      ['israel-month', hasDates, form.month],
      ['israel-phone', true, form.phone],
    ]);
    setMissing(empty);
    if (empty.length) { revealField(empty[0]); return; }
    if (!emailLooksRight(form.email)) {
      setEmailError(isRtl ? 'כתובת המייל אינה תקינה' : 'Please enter a valid email address.');
      revealField('israel-email');
      return;
    }
    if (!validatePhone(form.phone)) { revealField('israel-phone'); return; }
    if (!form.declaration) return;
    if (tripPackages?.length && !form.pricePackage) {
      setPackageError(isRtl ? 'יש לבחור חבילה' : 'Please select a package');
      return;
    }
    setPackageError('');
    setSubmitError('');

    const pkg    = tripPackages?.find(p => p.id === form.pricePackage);
    const payUrl = pkg?.paymentUrl || trip.paymentUrl;

    setSubmitting(true);
    /* ── Save the lead, and WAIT for the verdict before navigating ──
       This used to be fire-and-forget: the POST was sent and the page moved
       on to payment immediately, so when the server rejected the details
       (400 on a filler phone like 0555555555) the customer still saw the
       success flow and nobody knew nothing was saved (Aug 2 2026). A 4xx now
       stops the form and shows why.
       Since 12 Nov 2026 (audit W30) a 5xx or no answer at all stops it too.
       They used to let the customer through to payment, which could leave a
       payment with no registration behind it: no IsraelCustomers row and no
       email to the office. The form now shows its error line and the customer
       sends again; nothing typed is lost. Only `saved` opens the way on. */
    const fullPhone = formatFullPhone(form.dial, form.phone);
    let saved = false;
    try {
      const res = await fetch('/api/israel-lead', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:         form.name,
          phone:        fullPhone,
          email:        form.email,
          tripName:     trip.name,
          tripDate:     form.month,
          packageId:    form.pricePackage,
          participants: parseInt(form.participants || '1', 10),
          free:         trip.free || false,
        }),
      });
      if (!res.ok) {
        /* Only a refusal about the phone is shown on the phone box. Every
           refusal used to be: a bad email or "too many requests" told the
           customer their phone number was not valid (11 Nov 2026). */
        const data = await res.json().catch(() => ({}));
        const kind = leadErrorKind(res.status, data.error);
        if (kind === 'phone') setPhoneError(isRtl ? LEAD_ERROR_HE.phone : (data.error || LEAD_ERROR_EN.phone));
        else setSubmitError(isRtl ? LEAD_ERROR_HE[kind] : LEAD_ERROR_EN[kind]);
        setSubmitting(false);
        return;
      }
      saved = true;
      Analytics.leadSubmit({ source: 'israel_page', expedition: trip.name });
      await trackLead({ source: 'israel_page', slug: `israel-${trip.slug}`, name: trip.name });
    } catch (err) {
      /* No answer from the server, or (with `saved` already true) only the
         tracking after a good save, which must not hold a customer back. */
      console.error('[israel-lead]', err);
    }
    if (!saved) {
      setSubmitError(isRtl ? LEAD_ERROR_HE.general : LEAD_ERROR_EN.general);
      setSubmitting(false);
      return;
    }

    /* Same-tab navigation — location.href, never window.open, so there is
       no popup-blocker concern in waiting for the server first. */
    if (trip?.free && trip?.whatsappUrl) {
      window.location.href = trip.whatsappUrl;
    } else if (payUrl) {
      window.location.href = payUrl;
    }
  }


  /* ── Live groups from Airtable ── */
  const hasAirtable = !!(trip?.airtableEvents?.length);
  const [liveGroups, setLiveGroups]       = useState([]);
  /* starts as loading when there are dates to fetch: the first paint said "dates soon" for a
     moment before the dates came (owner, 21 Dec 2026: a skeleton wherever something loads) */
  const [groupsLoading, setGroupsLoading] = useState(hasAirtable);
  const [groupsError, setGroupsError]     = useState(null);
  const [activeMonth, setActiveMonth]     = useState(null);
  const [galleryUrls, setGalleryUrls]           = useState([]);
  const [lightboxIdx, setLightboxIdx]       = useState(null);
  /* Swipe in the photo viewer; the list's length is read when the swipe ends */
  const galleryLenRef = useRef(0);
  const israelSwipe = useSwipe({
    rtl: isRtl,
    onNext: () => setLightboxIdx(i => (i === null ? i : Math.min(i + 1, galleryLenRef.current - 1))),
    onPrev: () => setLightboxIdx(i => (i === null ? i : Math.max(i - 1, 0))),
  });
  const [imgOrientations, setImgOrientations] = useState({});
  const [resolvedGallery, setResolvedGallery] = useState(null); // null = probing

  useEffect(() => {
    if (!hasAirtable) return;
    setGroupsLoading(true);
    setGroupsError(null);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() + 3); /* shorter cutoff for local trips */

    Promise.all([
      fetch('/api/airtable/IsraelGroups?fields[]=Event&fields[]=Group%20Name&fields[]=Departure&fields[]=Return&fields[]=Slug&fields[]=Gallery_URLs&fields[]=Distance&fields[]=ElevGain').then(r => r.json()),
      fetch('/api/airtable/Customers?fields[]=Group%20Name').then(r => r.json()),
    ]).then(([groupsData, custData]) => {
      if (groupsData.error) throw new Error(JSON.stringify(groupsData.error));

      const counts = {};
      (custData.records || []).forEach(rec => {
        const gn = rec.fields['Group Name'] || rec.fields['group name'];
        if (gn) counts[gn] = (counts[gn] || 0) + 1;
      });

      const events = new Set((trip.airtableEvents || []).map(e => e.toLowerCase()));
      const enriched = (groupsData.records || [])
        .filter(rec => events.has((rec.fields['Event'] || '').toLowerCase()))
        .map(rec => {
          const groupName = rec.fields['Group Name'] || rec.id;
          return {
            id:         rec.id,
            groupName,
            eventName:  rec.fields['Event'] || '',
            departure:  rec.fields['Departure'] || null,
            returnDate: rec.fields['Return'] || null,
            count:      counts[groupName] || 0,
            capacity:   trip?.groupCapacity || 12,
          };
        })
        .filter(g => g.departure && new Date(g.departure) >= cutoff)
        .sort((a, b) => new Date(a.departure) - new Date(b.departure));

      setLiveGroups(enriched);
      if (enriched.length > 0) {
        const d = calendarDay(enriched[0].departure);
        setActiveMonth(`${d.getFullYear()}-${d.getMonth()}`);
      }

      // Extract trip-level fields from the record matching this slug
      const slugRec = (groupsData.records || []).find(rec => rec.fields['Slug'] === slug);
      if (slugRec?.fields['Gallery_URLs']) {
        const urls = slugRec.fields['Gallery_URLs']
          .split('\n')
          .map(u => u.trim())
          .filter(Boolean);
        if (urls.length) setGalleryUrls(urls);
      }
      if (slugRec?.fields['Distance']) setAirtableDistance(String(slugRec.fields['Distance']).trim());
      if (slugRec?.fields['ElevGain'])  setAirtableElevGain(String(slugRec.fields['ElevGain']).trim());
    }).catch(err => {
      setGroupsError(err.message);
    }).finally(() => setGroupsLoading(false));
  }, [trip?.airtableEvents?.join(',')]);

  /* ── Probe local gallery images ── */
  useEffect(() => {
    if (!trip?.slug) return;
    setResolvedGallery(null);
    const potential = Array.from({ length: 10 }, (_, i) => [
      `/images/gallery/${trip.slug}/${i + 1}.webp`,
      `/images/gallery/${trip.slug}/${i + 1}.jpg`,
    ]).flat();
    Promise.all(
      potential.map(url =>
        fetch(url, { method: 'HEAD' })
          .then(r => {
            const ct = r.headers.get('content-type') || '';
            return (r.ok && ct.startsWith('image/')) ? url : null;
          })
          .catch(() => null)
      )
    ).then(results => {
      const found = new Set();
      setResolvedGallery(results.filter(url => {
        if (!url) return false;
        const base = url.replace(/\.(webp|jpg)$/, '');
        if (found.has(base)) return false;
        found.add(base);
        return true;
      }));
    });
  }, [trip?.slug]);

  /* ── Date helpers ── calendarDay(): the day written in the string, in every
     time zone (W19) */
  function formatDateRange(dep, ret) {
    const d = calendarDay(dep);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    // Single-day trip: no return date, or return is the same day
    if (!ret || ret === dep) return `${dd}/${mm}/${yy}`;
    const r   = calendarDay(ret);
    const rr  = String(r.getDate()).padStart(2, '0');
    if (d.getMonth() === r.getMonth() && d.getFullYear() === r.getFullYear()) {
      return `${dd}-${rr}/${mm}/${yy}`;
    }
    const mm2 = String(r.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm} - ${rr}/${mm2}/${yy}`;
  }
  function monthKey(dep)   { const d = calendarDay(dep); return `${d.getFullYear()}-${d.getMonth()}`; }
  function monthLabel(dep) { return calendarDay(dep).toLocaleDateString(isRtl ? 'he-IL' : 'en-US', { month: 'long', year: 'numeric' }); }

  /* Airtable owns departures, because it is also where the live headcount lives.
     But a one-off community day is set in code the moment the owner picks a
     date, usually before any group record exists, and until then this section
     said "dates coming soon" directly underneath a summary strip that was
     already printing that same date. Two answers to one question on one page.
     So: Airtable when it has something, the code-level departure otherwise.
     `count: null` deliberately, and the spots pill is skipped for it — with no
     group record there is no headcount, and inventing "open" or a number would
     be worse than showing nothing. Same 3-day cutoff as the Airtable path, so a
     date that has passed stops advertising itself. */
  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const localCutoff = new Date(today0); localCutoff.setDate(localCutoff.getDate() + 3);
  const dateGroups = liveGroups.length ? liveGroups
    : (!groupsLoading && trip?.departure && new Date(trip.departure) >= localCutoff
        ? [{ id: 'code-departure', departure: trip.departure, returnDate: null, count: null }]
        : []);

  const months       = [...new Map(dateGroups.map(g => [monthKey(g.departure), monthLabel(g.departure)])).entries()];
  /* The code-only departure has no Airtable load to pick a starting month, so fall back to the first. */
  const activeKey     = months.some(([k]) => k === activeMonth) ? activeMonth : (months[0]?.[0] ?? null);
  const visibleGroups = dateGroups.filter(g => monthKey(g.departure) === activeKey);
  const capacity     = trip?.groupCapacity || 12;

  const inputStyle = {
    width: '100%', border: '1.5px solid #E5E3F0', borderRadius: RADIUS.lg,
    padding: '12px 16px', fontSize: FS.body, fontFamily: "'Ploni', sans-serif",
    direction: dir, outline: 'none', boxSizing: 'border-box', background: '#fff',
    color: '#3D3B5A', transition: `border-color 200ms ${EASING.smooth}`,
  };
  const labelStyle = {
    display: 'block', marginBottom: '6px', fontWeight: 600,
    fontSize: '14px', color: '#3D3B5A', fontFamily: "'Ploni', sans-serif", direction: dir,
  };

  /* ── 404 ── */
  if (!trip) {
    return (
      <div style={{ direction: dir, fontFamily: "'Ploni', sans-serif" }}>
        <Header />
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '24px' }}>
          <FlagImg emoji="🇮🇱" size={64} />
          <h1 style={{ color: '#0A0818', fontWeight: 700, fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'הטרק לא נמצא' : 'Trek not found'}</h1>
          <button onClick={() => navigate('/')} style={{ ...BTN.primary, fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'חזרה לדף הבית ←' : '← Back to Home'}</button>
        </div>
      </div>
    );
  }

  const validGalleryImages = galleryUrls.length > 0 ? galleryUrls : (resolvedGallery ?? []);

  /* ─────────── RENDER ─────────── */
  return (
    <div id="main-content" style={{ direction: dir, fontFamily: "'Ploni', sans-serif", background: '#FFFFFF', minHeight: '100vh', overflowX: 'hidden' }}>
      <Header />

      {/* ══ HERO ══ */}
      <div style={{
        position: 'relative', width: '100%',
        height: isMobile ? '65dvh' : '100dvh',
        minHeight: isMobile ? '480px' : '600px',
        overflow: 'hidden',
        background: trip.grad,
      }}>
        {trip.img && (
          <img src={trip.img} alt={displayName} fetchpriority="high" decoding="sync" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
        )}
        {/* overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.65) 100%)', zIndex: 1 }} />

        <div style={{
          position: 'absolute', inset: 0, zIndex: 2,
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'space-between', textAlign: 'center',
          /* Kept identical to the expedition hero on purpose — the two pages are
             the same layout and drifting apart is exactly how they stopped
             matching before. See the note in ExpeditionDetail for why the two
             breakpoints need different numbers to land on the same 72px. */
          padding: isMobile ? '152px 6% 120px' : '196px 8% 130px',
        }}>
          {/* Title pinned to top */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h1 style={{
              fontFamily: "'Ploni', sans-serif", fontSize: FS.h1, fontWeight: 800,
              color: 'white', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.1,
              textShadow: '0 2px 20px rgba(0,0,0,0.5)',
            }}>
              {isRtl
                ? ((displayName.startsWith('טרק') || displayName.startsWith('טיול')) ? displayName : `טרק ${displayName}`)
                : (displayName.includes('Trip') ? displayName : `${displayName} Trek`)}
            </h1>
          </div>

          {/* Tagline + CTA pinned to bottom */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: isMobile ? '14px' : '18px' }}>
            <p style={{
              fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 400,
              color: 'rgba(255,255,255,0.80)', margin: 0, maxWidth: '620px',
              lineHeight: 1.6, textShadow: '0 1px 6px rgba(0,0,0,0.4)',
              whiteSpace: 'pre-line',
            }}>
              {isEn
                ? `Join us for the ${displayName}\nand take part in the fight against cancer!`
                : `הצטרפו אלינו ל${trip.name}\nוקחו חלק משמעותי בתרומה למלחמה בסרטן!`}
            </p>
            <button
              onClick={scrollToForm}
              onMouseEnter={() => setHeroBtnHovered(true)}
              onMouseLeave={() => setHeroBtnHovered(false)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                padding: isMobile ? '13px 28px' : '15px 36px',
                borderRadius: '999px', border: 'none', cursor: 'pointer',
                fontFamily: "'Ploni', sans-serif", fontSize: FS.btn, fontWeight: 700,
                letterSpacing: '0.01em', marginTop: '8px',
                background: heroBtnHovered ? '#7C3AED' : COLOR.primary, color: '#FFFFFF',
                boxShadow: heroBtnHovered ? '0 10px 32px rgba(109,40,217,0.55)' : '0 4px 18px rgba(109,40,217,0.35)',
                transform: heroBtnHovered ? 'translateY(-2px)' : 'none',
                transition: `all 0.22s ${EASING.out}`,
                whiteSpace: 'nowrap',
              }}
            >
              {isRtl ? 'להרשמה לטרק ←' : 'Register for Trek →'}
            </button>
          </div>
        </div>
        <div ref={heroRef} style={{ position: 'absolute', bottom: 0, width: '100%', height: '1px', zIndex: 0 }} />
      </div>

      {/* ══ STATS CARD ══ */}
      <div style={{ padding: '0 5%', boxSizing: 'border-box', marginTop: '-52px', position: 'relative', zIndex: 10, direction: dir }}>
        <div style={{
          maxWidth: '1100px', margin: '0 auto',
          background: '#FFFFFF', borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
          padding: isMobile ? '16px 20px' : '22px 52px',
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
        }}>
          {trip?.free ? (
            <>
              <StatBox label={isRtl ? 'דרגת קושי' : 'Level'}        value={diffLabel || '–'}  isMobile={isMobile} first />
              <StatBox label={isRtl ? 'מרחק' : 'Distance'}           value={tripDistance}       isMobile={isMobile} />
              <StatBox label={isRtl ? 'טיפוס מצטבר' : 'Elev. Gain'} value={freeElevDisplay}    isMobile={isMobile} />
              <StatBox label={isRtl ? 'תאריך' : 'Date'}              value={(trip.departure && new Date(trip.departure) >= today0) ? `${trip.departure.slice(8,10)}/${trip.departure.slice(5,7)}/${trip.departure.slice(2,4)}` : '–'} isMobile={isMobile} last />
            </>
          ) : trip.packageType === 'day' ? (
            <>
              <StatBox label={isRtl ? 'מרחק' : 'Distance'}         value={tripDistance}  isMobile={isMobile} first />
              <StatBox label={isRtl ? 'טיפוס מצטבר' : 'Elev. Gain'} value={shortElevGain} isMobile={isMobile} />
              <StatBox label={isRtl ? 'דרגת קושי' : 'Level'}        value={diffLabel}     isMobile={isMobile} />
              <StatBox label={isRtl ? 'עלות' : 'Price'}             value={priceLabel}    isMobile={isMobile} last />
            </>
          ) : (
            <>
              <StatBox label={isRtl ? 'גובה' : 'Elevation'} value={isRtl ? `${trip.elev} מ׳` : `${trip.elev}m`}  isMobile={isMobile} first />
              <StatBox label={isRtl ? 'דרגת קושי' : 'Level'}    value={diffLabel}    isMobile={isMobile} />
              <StatBox label={isRtl ? 'משך' : 'Duration'}        value={daysLabel}    isMobile={isMobile} />
              <StatBox label={isRtl ? 'עלות' : 'Price'}          value={priceLabel}   isMobile={isMobile} last />
            </>
          )}
        </div>
      </div>

      {/* ══ FLOATING BAR ══ */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        background: 'white', boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        transform: barVisible ? 'translateY(0)' : 'translateY(-100%)',
        transition: `transform 0.3s ${EASING.out}`, direction: dir,
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 5%', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '16px' : '48px', flex: 1 }}>
            {trip?.free ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                  <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'קושי' : 'Level'}</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{diffLabel || '–'}</span>
                </div>
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'מרחק' : 'Distance'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{tripDistance}</span>
                  </div>
                )}
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'טיפוס' : 'Gain'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{freeElevDisplay}</span>
                  </div>
                )}
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'תאריך' : 'Date'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>
                      {trip.departure ? `${trip.departure.slice(8,10)}/${trip.departure.slice(5,7)}/${trip.departure.slice(2,4)}` : '–'}
                    </span>
                  </div>
                )}
              </>
            ) : trip.packageType === 'day' ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                  <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'מרחק' : 'Distance'}</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{tripDistance}</span>
                </div>
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'טיפוס' : 'Gain'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{shortElevGain}</span>
                  </div>
                )}
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'קושי' : 'Level'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{diffLabel}</span>
                  </div>
                )}
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'מחיר' : 'Price'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: COLOR.primary, fontFamily: "'Ploni', sans-serif" }}>{priceLabel}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                  <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'גובה' : 'Elevation'}</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{trip.elev}{isRtl ? ' מ׳' : 'm'}</span>
                </div>
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'רמה' : 'Level'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0A0818', fontFamily: "'Ploni', sans-serif" }}>{diffLabel}</span>
                  </div>
                )}
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <span style={{ fontSize: '11px', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>{isRtl ? 'מחיר' : 'Price'}</span>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: COLOR.primary, fontFamily: "'Ploni', sans-serif" }}>{priceLabel}</span>
                  </div>
                )}
              </>
            )}
          </div>
          <button onClick={scrollToForm} style={{
            background: COLOR.primary, color: 'white', border: 'none',
            borderRadius: RADIUS.full, padding: '8px 20px',
            fontSize: '13px', fontWeight: 700, cursor: 'pointer',
            fontFamily: "'Ploni', sans-serif", whiteSpace: 'nowrap',
          }}>
            {isRtl ? 'הרשמה →' : 'Register →'}
          </button>
        </div>
      </div>

      {/* ══ CONTENT ══ */}
      <main style={{ maxWidth: isMobile ? '1100px' : 'min(1100px, 90%)', margin: '0 auto', padding: isMobile ? '0 5%' : '0' }}>

        {/* ── א. מבוא — opt-in per trip via trip.showIntro ── */}
        {trip.showIntro && desc && (
          <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
            <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,36px)', fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 24px' }}>
              {isRtl ? 'מבוא' : 'Introduction'}
            </h2>
            <p style={{
              fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '16px' : '17px',
              color: '#3D3B5A', lineHeight: 1.9,
              /* the tall line height leaves 6px under the last line: taken back so the intro
                 ends where every section does (owner, 17 Nov 2026) */
              margin: '0 0 -6px',
              whiteSpace: 'pre-line', maxWidth: '820px',
            }}>
              {desc}
            </p>
          </section>
        )}

        {included.length > 0 && (
          <>
            <Separator />
            {/* ── ב. מה כלול ── */}
            <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,36px)', fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px' }}>
                {isRtl ? 'מה כלול ומה לא כלול?' : 'Included & Excluded'}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: isNarrow ? '1fr' : '1fr 1fr', gap: '20px', alignItems: 'start' }}>
                {/* כלול */}
                <div style={{ background: '#ECFDF5', borderRadius: RADIUS.xl, padding: '28px', border: '1px solid #BBF7D0' }}>
                  <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '18px', fontWeight: 700, color: '#059669', marginBottom: '20px' }}>{isRtl ? 'מה כלול בתכנית?' : "What's Included?"}</div>
                  {included.map((item, i) => {
                    const isHeader = item.endsWith(':');
                    return isHeader ? (
                      <div key={i} style={{ marginTop: i > 0 ? '24px' : 0, marginBottom: '14px' }}>
                        <span style={{ display: 'inline-block', background: '#D1FAE5', color: '#065F46', fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700, padding: '4px 14px', borderRadius: '999px' }}>{item.slice(0,-1)}</span>
                      </div>
                    ) : (
                      <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: i < included.length - 1 ? '14px' : 0 }}>
                        <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#059669', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '1px' }}>
                          <span style={{ color: 'white', fontSize: '12px', fontWeight: 700 }}>✓</span>
                        </div>
                        <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#3D3B5A', lineHeight: 1.6 }}>{item}</span>
                      </div>
                    );
                  })}
                </div>
                {/* לא כלול */}
                {notIncluded.length > 0 && (
                  <div style={{ background: '#FEF2F2', borderRadius: RADIUS.xl, padding: '28px', border: '1px solid #FECACA' }}>
                    <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '18px', fontWeight: 700, color: '#DC2626', marginBottom: '20px' }}>{isRtl ? 'מה לא כלול בתכנית?' : "What's Not Included?"}</div>
                    {notIncluded.map((item, i) => (
                      <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: i < notIncluded.length - 1 ? '14px' : 0 }}>
                        <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#DC2626', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '1px' }}>
                          <span style={{ color: 'white', fontSize: '11px', fontWeight: 700 }}>✕</span>
                        </div>
                        <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#3D3B5A', lineHeight: 1.6 }}>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ── למה לטייל עם HighAir ── */}
        <Separator />
        <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,36px)',
            fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px', direction: dir,
          }}>
            {isRtl ? 'למה לטייל עם HighAir?' : 'Why Trek with HighAir?'}
          </h2>
          <div style={{
            background: '#F5F3FF', border: '1px solid #DDD6FE',
            borderRadius: RADIUS.xl, padding: isMobile ? '24px 20px' : '28px 32px', direction: dir,
          }}>
            {getIsraelPerks(isRtl).map((title, i, arr) => (
              <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: i < arr.length - 1 ? '14px' : 0 }}>
                <span style={{ color: COLOR.primary, fontWeight: 700, fontSize: '16px', marginTop: '2px', flexShrink: 0 }}>•</span>
                <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#4C1D95', lineHeight: 1.6 }}>{title}</span>
              </div>
            ))}
          </div>
        </section>

        {itinerary.length > 0 && (
          <>
            <Separator />
            {/* ── ג. תכנית הטיול ── */}
            <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,32px)', fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 28px' }}>
                {isRtl ? `תכנית ה${trip.typeHe}` : 'Itinerary'}
              </h2>
              <div style={{ border: '1px solid #ECEAF8', borderRadius: RADIUS.xl, overflow: 'hidden' }}>
                {itinerary.map((item, idx) => {
                  const isLast = idx === itinerary.length - 1;
                  const bdg = (bg, color, iconPath, text) => (
                    <span key={text} style={{
                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                      padding: '6px 14px', borderRadius: '24px', background: bg,
                      fontFamily: "'Ploni', sans-serif", fontSize: '13px',
                      fontWeight: 700, color,
                    }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{iconPath}</svg>
                      {text}
                    </span>
                  );
                  const ICONS = {
                    bus:     <><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></>,
                    ruler:   <><path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/></>,
                    clock:   <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
                    arrowUp: <><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></>,
                    arrowDn: <><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></>,
                    home:    <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
                  };
                  return (
                    <div key={idx} style={{ borderBottom: isLast ? 'none' : '1px solid #ECEAF8', padding: '20px' }}>
                      {/* Day label + title */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: item.desc ? '14px' : '0', direction: dir }}>
                        <span style={{ background: COLOR.primary, color: 'white', borderRadius: RADIUS.full, padding: '4px 12px', fontSize: '13px', fontWeight: 700, fontFamily: "'Ploni', sans-serif", whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {item.day}
                        </span>
                        <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', fontWeight: 600, color: '#0A0818' }}>{item.title}</span>
                      </div>
                      {/* Schedule text */}
                      {item.desc && (
                        <p style={{ margin: '0 0 14px', fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#6B6B8A', lineHeight: 1.8, direction: dir, whiteSpace: 'pre-line' }}>
                          {item.desc}
                        </p>
                      )}
                      {/* Badges */}
                      {(item.travelTime || item.distance || item.elevationGain || item.elevationLoss || item.accommodation) && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(item.travelTime || item.distance || item.elevationGain || item.elevationLoss) && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', direction: dir }}>
                              {item.travelTime    && bdg('#EDE9FE','#4C1D95', ICONS.bus,      item.travelTime)}
                              {item.distance      && bdg('#EDE9FE','#4C1D95', ICONS.ruler,    item.distance)}
                              {item.elevationGain && bdg('#DCFCE7','#166534', ICONS.arrowUp,  stripElev(item.elevationGain) || item.elevationGain)}
                              {item.elevationLoss && bdg('#FEE2E2','#991B1B', ICONS.arrowDn,  stripElev(item.elevationLoss) || item.elevationLoss)}
                            </div>
                          )}
                          {item.accommodation && (
                            <div style={{ display: 'flex', direction: dir }}>
                              {bdg('#FFF7ED','#C2410C', ICONS.home, item.accommodation)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ── ג2. רשימת ציוד ── */}
        {gear.length > 0 && (
          <>
            <Separator />
            <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,36px)', fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px' }}>
                {isRtl ? 'רשימת ציוד' : 'Gear List'}
              </h2>
              <div style={{ border: '1px solid #ECEAF8', borderRadius: RADIUS.xl, overflow: 'hidden' }}>
                {gear.map((item, i) => {
                  const isLast     = i === gear.length - 1;
                  const isHeader   = item.endsWith(':');
                  const isRequired = item.includes('(חובה!)') || item.includes('(required!)');
                  const cleanItem  = item.replace(' (חובה!)', '').replace(' (required!)', '');
                  if (isHeader) {
                    return (
                      <div key={i} style={{ padding: '10px 20px', background: '#FAFAFA', borderBottom: '1px solid #ECEAF8', direction: dir }}>
                        <span style={{ display: 'inline-block', background: COLOR.primary, color: '#fff', fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700, padding: '3px 14px', borderRadius: '999px' }}>
                          {item.slice(0, -1)}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '14px 20px', borderBottom: isLast ? 'none' : '1px solid #ECEAF8', direction: dir }}>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#3D3B5A', lineHeight: 1.5 }}>
                        {cleanItem}
                      </span>
                      {isRequired && (
                        <span style={{ background: '#FEF3C7', color: '#92400E', fontFamily: "'Ploni', sans-serif", fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', flexShrink: 0 }}>
                          {isRtl ? 'חובה' : 'Required'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ── ג3. גלריה ── */}
        {/* while the photos are being looked up: the gallery's own frame, so the page does
            not jump when they land (owner, 21 Dec 2026) */}
        {!validGalleryImages.length && resolvedGallery === null && (
          <>
            <Separator />
            <section role="status" aria-busy="true" aria-label="Loading" style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <Sk w={isMobile ? '58%' : '30%'} h={isMobile ? 26 : 32} r={10} style={{ marginBottom: '32px' }} />
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '12px' }}>
                {Array.from({ length: isMobile ? 1 : 6 }, (_, i) => <Sk key={i} h="auto" r={RADIUS.lg} delay={(i % 3) * 0.1} style={{ aspectRatio: '4 / 3' }} />)}
              </div>
            </section>
          </>
        )}
        {validGalleryImages.length > 0 && (
          <>
            <Separator />
            <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
              <h2 style={{
                fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,32px)',
                fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 32px',
              }}>
                {isRtl ? `תמונות מה${trip.typeHe}` : 'Gallery'}
              </h2>

              {/* Mobile: snap carousel / Desktop: masonry */}
              {isMobile ? (
                <div style={{ margin: '0 -5%' }}>
                  <MobilePhotoCarousel
                    images={validGalleryImages}
                    altPrefix={isRtl ? trip.nameHe || trip.name : trip.name}
                    onImageClick={i => setLightboxIdx(i)}
                    hint={isRtl ? 'לחץ להגדלה' : 'Tap to zoom'}
                    isRtl={isRtl}
                  />
                </div>
              ) : (
                <div style={{ columnCount: 3, columnGap: '10px' }}>
                  {validGalleryImages.map((src, i) => {
                    const orient = imgOrientations[i];
                    const ratio = orient === 'portrait' ? '3/4' : '4/3';
                    return (
                      <div
                        key={src}
                        onClick={() => setLightboxIdx(i)}
                        style={{
                          breakInside: 'avoid',
                          marginBottom: '10px',
                          borderRadius: RADIUS.lg,
                          overflow: 'hidden',
                          cursor: 'zoom-in',
                          position: 'relative',
                          aspectRatio: ratio,
                        }}
                        onMouseEnter={e => e.currentTarget.querySelector('div')?.style && (e.currentTarget.querySelector('div').style.opacity = '1')}
                        onMouseLeave={e => e.currentTarget.querySelector('div')?.style && (e.currentTarget.querySelector('div').style.opacity = '0')}
                      >
                        <img
                          loading="lazy"
                          src={src}
                          alt={`${trip.name} ${i + 1}`}
                          decoding="async"
                          style={{
                            width: '100%', height: '100%',
                            objectFit: 'cover', objectPosition: 'center',
                            display: 'block', transition: 'transform 0.3s ease',
                          }}
                          onLoad={e => {
                            const { naturalWidth: w, naturalHeight: h } = e.target;
                            setImgOrientations(prev => ({ ...prev, [i]: w >= h ? 'landscape' : 'portrait' }));
                          }}
                          onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
                          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.03)'; }}
                          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                        />
                        <div style={{
                          position: 'absolute', inset: 0,
                          background: 'rgba(0,0,0,0.15)',
                          opacity: 0, transition: 'opacity 0.2s ease',
                          pointerEvents: 'none',
                        }} />
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Lightbox */}
            {lightboxIdx !== null && (() => {
              const hasPrev = lightboxIdx > 0;
              const hasNext = lightboxIdx < validGalleryImages.length - 1;
              const btnStyle = {
                background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
                width: '48px', height: '48px', fontSize: '26px', color: '#fff', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'absolute',
              };
              const leftAction  = isRtl ? () => setLightboxIdx(i => i + 1) : () => setLightboxIdx(i => i - 1);
              const rightAction = isRtl ? () => setLightboxIdx(i => i - 1) : () => setLightboxIdx(i => i + 1);
              const leftArrow   = isRtl ? '›' : '‹';
              const rightArrow  = isRtl ? '‹' : '›';
              const showLeft    = isRtl ? hasNext : hasPrev;
              const showRight   = isRtl ? hasPrev : hasNext;
              galleryLenRef.current = validGalleryImages.length;
              return (
                <div
                  onClick={() => setLightboxIdx(null)}
                  {...israelSwipe}
                  style={{
                    position: 'fixed', inset: 0, zIndex: 9999,
                    background: 'rgba(0,0,0,0.92)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '20px', touchAction: 'pan-y pinch-zoom',
                  }}
                >
                  {showLeft && (
                    <button onClick={e => { e.stopPropagation(); leftAction(); }}
                      style={{ ...btnStyle, left: isMobile ? '8px' : '24px' }}>
                      {leftArrow}
                    </button>
                  )}
                  <ViewerImg
                    src={validGalleryImages[lightboxIdx]}
                    alt={`${displayName} - תמונה ${lightboxIdx + 1}`}
                    onClick={e => e.stopPropagation()}
                    style={{
                      maxWidth: '100%', maxHeight: '90vh',
                      borderRadius: RADIUS.xl,
                      boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
                      objectFit: 'contain',
                    }}
                  />
                  {showRight && (
                    <button onClick={e => { e.stopPropagation(); rightAction(); }}
                      style={{ ...btnStyle, right: isMobile ? '8px' : '24px' }}>
                      {rightArrow}
                    </button>
                  )}
                  <button onClick={() => setLightboxIdx(null)} style={{
                    ...btnStyle, width: '40px', height: '40px', fontSize: '18px',
                    position: 'absolute', top: '16px', right: '16px',
                  }}>✕</button>
                  {/* Counter — always LTR so numbers don't flip */}
                  <div style={{
                    position: 'absolute', bottom: '20px', direction: 'ltr',
                    background: 'rgba(255,255,255,0.15)', borderRadius: '20px',
                    padding: '6px 16px', color: '#fff', fontSize: '14px',
                    fontFamily: "'Ploni', sans-serif",
                  }}>
                    {lightboxIdx + 1} / {validGalleryImages.length}
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {!trip?.free && <Separator />}

        {/* ── ד. תאריכי יציאה ── */}
        {!trip?.free && <section style={{ padding: isMobile ? '48px 0' : '72px 0' }}>
          <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(22px,3.5vw,32px)', fontWeight: 700, color: '#0A0818', letterSpacing: '-0.02em', margin: '0 0 24px' }}>
            {isRtl ? 'תאריכי יציאה' : 'Departure Dates'}
          </h2>

          {groupsLoading ? (
            <SkDepartures isMobile={isMobile} />

          ) : dateGroups.length > 0 ? (
            <>
              {/* On a phone: the month row of the trip pages, on every Israel trek too, even with one
                  date, so every destination looks the same (owner, 17 Nov 2026: "בכל היעדים צריך
                  להיות אחיד ואותו דבר"). A month carries its year only when the dates run into a
                  second year. */}
              {isMobile && (
                <div style={{
                  display: 'flex', gap: '8px', overflowX: 'auto', flexWrap: 'nowrap',
                  marginBottom: '24px', paddingBottom: '4px', scrollbarWidth: 'none', msOverflowStyle: 'none',
                }}>
                  {months.map(([key]) => {
                    const twoYears = new Set(dateGroups.map(g => calendarDay(g.departure).getFullYear())).size > 1;
                    const shortLabel = new Date(key.split('-')[0], key.split('-')[1]).toLocaleDateString(isRtl ? 'he-IL' : 'en-US', twoYears ? { month: 'long', year: 'numeric' } : { month: 'long' });
                    const count = dateGroups.filter(g => monthKey(g.departure) === key).length;
                    const isActive = activeKey === key;
                    return (
                      <button key={key} onClick={() => setActiveMonth(key)} style={{
                        flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '8px 20px', borderRadius: RADIUS.full,
                        border: `1.5px solid ${isActive ? COLOR.primary : '#ECEAF8'}`,
                        background: isActive ? COLOR.primary : '#fff',
                        color: isActive ? 'white' : '#3D3B5A',
                        fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 600,
                        cursor: 'pointer', whiteSpace: 'nowrap', transition: `all 0.2s ${EASING.smooth}`,
                      }}>
                        {shortLabel}
                        <span style={{
                          fontSize: '11px', fontWeight: 700,
                          background: isActive ? 'rgba(255,255,255,0.25)' : '#ECEAF8',
                          color: isActive ? 'white' : '#6B6B8A',
                          borderRadius: '999px', padding: '1px 6px', lineHeight: 1.6,
                        }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Month tabs on the computer - only when more than 2 groups */}
              {!isMobile && dateGroups.length > 2 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px' }}>
                  {months.map(([key, label]) => (
                    <button key={key} onClick={() => setActiveMonth(key)} style={{
                      padding: '8px 18px', borderRadius: RADIUS.full, border: 'none', cursor: 'pointer',
                      fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 600,
                      background: activeMonth === key ? COLOR.primary : '#F3F0FF',
                      color:      activeMonth === key ? '#fff' : '#5B21B6',
                      transition: 'background 0.18s, color 0.18s',
                    }}>
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {/* Group cards */}
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: '12px' }}>
                {((isMobile || dateGroups.length > 2) ? visibleGroups : dateGroups).map(g => {
                  const groupCap  = trip?.groupCapacity || 12;
                  /* count === null is the code-level departure with no group
                     record behind it. Without it, groupCap - null is groupCap,
                     which would confidently advertise a full 20 free places
                     nobody counted. */
                  const hasCount  = g.count != null;
                  const spotsLeft = groupCap - g.count;
                  const isFull    = hasCount && spotsLeft <= 0;
                  const isLow     = hasCount && !isFull && spotsLeft <= 6;
                  const spotsColor = isFull ? '#DC2626' : isLow ? '#D97706' : '#059669';
                  return (
                    <div key={g.id}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 20px rgba(109,40,217,0.10)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'}
                      style={{
                        /* the phone: an even gap between date, label and button, as on the trip pages (owner, 17 Nov 2026) */
                        display: isMobile ? 'flex' : 'grid', gridTemplateColumns: '1fr auto 1fr',
                        justifyContent: isMobile ? 'space-between' : undefined, gap: isMobile ? '10px' : undefined,
                        alignItems: 'center',
                        border: '1px solid #ECEAF8', borderRadius: RADIUS.lg,
                        padding: isMobile ? '14px 16px' : '12px 20px',
                        background: '#fff', direction: dir,
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                        transition: 'box-shadow 0.2s',
                      }}>
                      {/* Right: date */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        {!isMobile && <CalendarIcon size={18} color={COLOR.primary} />}
                        <span style={{
                          fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '15px' : '17px',
                          fontWeight: 800, color: '#0A0818', lineHeight: 1.1,
                          direction: 'ltr', whiteSpace: 'nowrap',
                        }}>
                          {formatDateRange(g.departure, g.returnDate)}
                        </span>
                      </div>

                      {/* Center: spots. The empty span keeps the three-column
                          grid intact when there is no headcount to show. */}
                      <span style={{ display: 'flex', justifyContent: 'center' }}>
                        {hasCount && (
                        <span style={{
                          background: isFull ? '#FEE2E2' : isLow ? '#FEF3C7' : '#D1FAE5',
                          color: spotsColor,
                          fontFamily: "'Ploni', sans-serif", fontSize: '11px', fontWeight: 700,
                          padding: '3px 10px', borderRadius: '999px', whiteSpace: 'nowrap',
                        }}>
                          {isFull
                            ? (isRtl ? 'קבוצה מלאה' : 'Group Full')
                            : isLow
                              ? (isRtl ? `נשארו ${spotsLeft} מקומות` : `${spotsLeft} spots left`)
                              : (isRtl ? 'הרשמה פתוחה' : 'Open')}
                        </span>
                        )}
                      </span>

                      {/* Left: CTA */}
                      <button onClick={scrollToForm} disabled={isFull} style={{
                        background: isFull ? '#E5E7EB' : COLOR.primary,
                        color: isFull ? '#9CA3AF' : 'white',
                        border: 'none', borderRadius: RADIUS.full,
                        padding: isMobile ? '10px 16px' : '12px 28px',
                        minWidth: isMobile ? '92px' : undefined,
                        fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700,
                        cursor: isFull ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap', justifySelf: 'end', transition: 'background 0.2s',
                      }}>
                        {isFull ? (isRtl ? 'מלא' : 'Full') : (isRtl ? 'להרשמה ←' : 'Register →')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>

          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '40px 24px', borderRadius: RADIUS.xl, border: '1.5px dashed #DDD6FE', background: '#FAFAFF', textAlign: 'center', direction: dir }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={COLOR.primary} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '17px', fontWeight: 700, color: '#0A0818', margin: 0 }}>{isRtl ? `תאריכי ה${trip.typeHe} יפורסמו בקרוב` : 'Dates coming soon'}</p>
              <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', margin: 0, lineHeight: 1.6 }}>{isRtl ? 'רוצים להירשם לרשימת ההמתנה ולקבל עדיפות?' : 'Want to join the waitlist?'}</p>
              <button onClick={scrollToForm} style={{ marginTop: '4px', padding: '10px 28px', borderRadius: RADIUS.full, border: 'none', background: COLOR.primary, color: '#fff', fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>
                {isRtl ? 'השאירו פרטים' : 'Leave your details'}
              </button>
            </div>
          )}
        </section>}

        {/* ── ה. שאלות נפוצות (FAQ) ── */}
        <FaqAccordion items={israelFaqItems} isRtl={isRtl} isMobile={isMobile} />

      </main>

      {/* ══ CONTACT FORM ══ */}
      <div id="israel-form" style={{ background: 'linear-gradient(135deg, #1e1b4b, #2d1b69)', padding: isMobile ? '48px 5%' : '72px 5%', direction: dir, scrollMarginTop: '96px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          {trip?.free && (
            <div style={{ display: 'inline-block', marginBottom: '16px', padding: '5px 18px', borderRadius: '999px', background: 'rgba(16,185,129,0.18)', border: '1px solid rgba(16,185,129,0.4)' }}>
              <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700, color: '#6EE7B7', letterSpacing: '0.02em' }}>
                {isRtl ? '✓ טרק הכנה חינמי' : '✓ Free Preparation Trek'}
              </span>
            </div>
          )}
          <h2 style={{ fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(24px,4vw,40px)', fontWeight: 700, color: 'white', letterSpacing: '-0.02em', margin: '0 0 12px' }}>
            {isRtl ? 'הרשמה לטרק' : 'Register for Trek'}
          </h2>
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '16px', color: 'rgba(255,255,255,0.7)', margin: '0 0 40px' }}>
            {trip?.free
              ? (isRtl ? 'מלאו את הפרטים ותועברו ישירות לקבוצת הווצאפ שלנו' : "Fill in your details and you'll be redirected to our WhatsApp group")
              : (isRtl ? 'מלאו את הפרטים ונחזור אליכם לאישור ורישום סופי' : "Fill in your details and we'll confirm your registration")}
          </p>
          <div style={{ background: 'white', borderRadius: RADIUS.xl, padding: isMobile ? '24px' : '40px', maxWidth: '600px', margin: '0 auto', textAlign: 'start' }}>
            <form noValidate onSubmit={handleSubmit} style={{ direction: dir }}>
              <div style={{ display: 'grid', gap: '16px' }}>

                {/* שם מלא */}
                <div>
                  <label htmlFor="israel-name" style={labelStyle}>{isRtl ? 'שם מלא *' : 'Full Name *'}</label>
                  <input id="israel-name" type="text" required value={form.name}
                    placeholder={isRtl ? 'ישראל ישראלי' : 'John Smith'}
                    onChange={e => { const v = nameTyped(e.target.value); setForm(f => ({ ...f, name: v })); if (v.trim()) fieldDone('israel-name'); }}
                    style={{ ...inputStyle, borderColor: edge('israel-name') }}
                    onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                    onMouseLeave={e => { e.target.style.borderColor = edge('israel-name'); }} />
                  {isMissing('israel-name') && <p style={NEEDED_STYLE}>{neededMsg}</p>}
                </div>

                {/* אימייל */}
                <div>
                  <label htmlFor="israel-email" style={labelStyle}>{isRtl ? 'אימייל *' : 'Email *'}</label>
                  <input id="israel-email" type="email" required value={form.email}
                    inputMode="email" autoComplete="email" autoCapitalize="off"
                    placeholder={isRtl ? 'israel@example.com' : 'john@example.com'}
                    onChange={e => { const v = e.target.value; setForm(f => ({ ...f, email: v })); if (emailError && emailLooksRight(v)) setEmailError(''); if (v.trim()) fieldDone('israel-email'); }}
                    style={{ ...inputStyle, direction: 'ltr', borderColor: edge('israel-email', emailError) }}
                    onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                    onMouseLeave={e => { e.target.style.borderColor = edge('israel-email', emailError); }} />
                  <EmailHint inputId="israel-email" value={form.email}
                    onPick={v => { setForm(f => ({ ...f, email: v })); setEmailError(''); fieldDone('israel-email'); }} />
                  {(emailError || isMissing('israel-email')) && <p style={NEEDED_STYLE}>{emailError || neededMsg}</p>}
                </div>

                {/* תאריך */}
                {(liveGroups.length > 0 || trip.dates?.length > 0) && (
                  <div>
                    <label htmlFor="israel-month" style={labelStyle}>{isRtl ? 'באיזה תאריך תרצו לטייל? *' : 'Preferred Date *'}</label>
                    <select id="israel-month" required value={form.month} onChange={e => { const v = e.target.value; setForm(f => ({ ...f, month: v })); if (v) fieldDone('israel-month'); }} style={{ ...inputStyle, color: form.month ? '#3D3B5A' : '#6B6B8A', borderColor: edge('israel-month') }}
                      onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }} onMouseLeave={e => { e.target.style.borderColor = edge('israel-month'); }}>
                      <option value="">{isRtl ? 'בחרו תאריך' : 'Select a date'}</option>
                      {liveGroups.length > 0
                        ? liveGroups.map(g => {
                            const label = formatDateRange(g.departure, g.returnDate);
                            return <option key={g.id} value={g.departure}>{label}</option>;
                          })
                        : trip.dates.map((d, i) => <option key={i} value={d}>{d}</option>)
                      }
                    </select>
                    {isMissing('israel-month') && <p style={NEEDED_STYLE}>{isRtl ? 'נא לבחור תאריך' : 'Please choose a date'}</p>}
                  </div>
                )}

                {/* תאריך הטרק — static display for free trips (upcoming only; a passed date is auto-hidden) */}
                {trip?.free && trip?.departure && new Date(trip.departure) >= today0 && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '14px 16px', borderRadius: RADIUS.lg,
                    background: '#F0FDF4', border: '1.5px solid #BBF7D0',
                  }}>
                    <CalendarIcon size={18} color="#059669" />
                    <div>
                      <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '12px', color: '#059669', fontWeight: 600, marginBottom: '2px' }}>
                        {isRtl ? 'תאריך הטרק' : 'Trek Date'}
                      </div>
                      <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', fontWeight: 700, color: '#065F46', direction: 'ltr' }}>
                        {`${trip.departure.slice(8,10)}/${trip.departure.slice(5,7)}/${trip.departure.slice(2,4)}`}
                      </div>
                    </div>
                  </div>
                )}

                {/* טלפון */}
                <PhoneField
                  id="israel-phone"
                  label={isRtl ? 'מספר טלפון *' : 'Phone Number *'}
                  dial={form.dial}
                  onDialChange={v => setForm(f => ({ ...f, dial: v }))}
                  local={form.phone}
                  onLocalChange={v => { setForm(f => ({ ...f, phone: v })); if (phoneError) validatePhone(v); if (v.trim()) fieldDone('israel-phone'); }}
                  error={!!phoneError || isMissing('israel-phone')}
                  errorMsg={phoneError || neededMsg}
                />

                {/* בחירת חבילה */}
                {tripPackages?.length > 0 && (
                  <div>
                    <label style={labelStyle}>
                      {isRtl ? 'בחרו חבילה *' : 'Select a package *'}
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {tripPackages.map(pkg => {
                        const selected = form.pricePackage === pkg.id;
                        return (
                          <label key={pkg.id} style={{
                            display: 'flex', alignItems: 'center', gap: '12px',
                            cursor: 'pointer', direction: dir,
                            padding: '14px 16px', borderRadius: RADIUS.lg,
                            border: `1.5px solid ${selected ? COLOR.primary : packageError ? '#DC2626' : '#E5E3F0'}`,
                            background: selected ? '#F5F0FF' : '#FAFAFA',
                            transition: 'border-color 180ms, background 180ms',
                          }}>
                            <input
                              type="radio"
                              name="pricePackage"
                              value={pkg.id}
                              checked={selected}
                              onChange={() => { setForm(f => ({ ...f, pricePackage: pkg.id })); setPackageError(''); }}
                              style={{ width: '18px', height: '18px', flexShrink: 0, accentColor: COLOR.primary, cursor: 'pointer' }}
                            />
                            <span style={{ flex: 1, fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#3D3B5A', lineHeight: 1.5, fontWeight: 600 }}>
                              {isRtl ? pkg.labelHe : pkg.labelEn}
                            </span>
                            <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '16px', fontWeight: 800, color: selected ? COLOR.primary : '#6B6B8A', flexShrink: 0 }}>
                              {pkg.price}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {packageError && (
                      <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#DC2626', fontFamily: "'Ploni', sans-serif", direction: dir }}>
                        {packageError}
                      </p>
                    )}
                  </div>
                )}

                {/* כמות משתתפים — hidden for free treks (always 1) */}
                {!trip?.free && (
                  <div>
                    <label style={labelStyle}>{isRtl ? 'כמות משתתפים *' : 'Number of Participants *'}</label>
                    <select
                      required
                      value={form.participants}
                      onChange={e => setForm(f => ({ ...f, participants: e.target.value }))}
                      style={{ ...inputStyle, color: '#3D3B5A' }}
                      onMouseEnter={e => { e.target.style.borderColor = COLOR.primary; }}
                      onMouseLeave={e => { e.target.style.borderColor = '#E5E3F0'; }}
                    >
                      {[1,2,3,4,5,6,7,8,9,10].map(n => (
                        <option key={n} value={String(n)}>{n}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* סה"כ לתשלום */}
                {form.pricePackage && (() => {
                  const selectedPkg = tripPackages.find(p => p.id === form.pricePackage);
                  const basePrice   = selectedPkg
                    ? parseInt((selectedPkg.price || '').replace(/[^\d]/g, ''), 10)
                    : 0;
                  const count = parseInt(form.participants || '1', 10);
                  const total = basePrice * count;
                  if (!total) return null;
                  return (
                    <div style={{
                      display:        'flex',
                      justifyContent: 'space-between',
                      alignItems:     'center',
                      padding:        '14px 18px',
                      borderRadius:   RADIUS.lg,
                      background:     '#F5F0FF',
                      border:         `1.5px solid ${COLOR.primary}`,
                    }}>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 600, color: '#3D3B5A' }}>
                        {isRtl ? 'סה"כ לתשלום' : 'Total'}
                        {count > 1 && (
                          <span style={{ fontWeight: 400, color: '#6B6B8A', marginRight: '6px', marginLeft: '6px' }}>
                            ({isRtl ? `₪${basePrice} × ${count}` : `₪${basePrice} × ${count}`})
                          </span>
                        )}
                      </span>
                      <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '20px', fontWeight: 900, color: COLOR.primary, letterSpacing: '-0.02em' }}>
                        ₪{total}
                      </span>
                    </div>
                  );
                })()}

                {/* הצהרת בריאות */}
                <label style={{
                  display: 'flex', alignItems: 'flex-start', gap: '12px',
                  cursor: 'pointer', direction: dir,
                  padding: '14px 16px', borderRadius: RADIUS.lg,
                  border: `1.5px solid ${form.declaration ? COLOR.primary : '#E5E3F0'}`,
                  background: form.declaration ? '#F5F0FF' : '#FAFAFA',
                  transition: 'border-color 180ms, background 180ms',
                }}>
                  <input type="checkbox" required checked={form.declaration}
                    onChange={e => setForm(f => ({ ...f, declaration: e.target.checked }))}
                    style={{ marginTop: '3px', width: '18px', height: '18px', flexShrink: 0, accentColor: COLOR.primary, cursor: 'pointer' }} />
                  <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', color: '#3D3B5A', lineHeight: 1.7 }}>
                    {isRtl
                      ? 'אני מצהיר/ה כי מצבי הבריאותי מאפשר השתתפות בטיול הכולל הליכות של 8-5 שעות ביום וכי קראתי והבנתי שההשתתפות היא באחריותי האישית בלבד, ללא אחריות מצד המארגנים לנזק מכל סוג'
                      : 'I declare that my physical condition allows participation in a trip involving 5 to 8 hours of walking per day, and that I have read and understood that participation is at my own personal responsibility, with no liability on the part of the organizers for any damage of any kind.'}
                  </span>
                </label>

                {submitError && (
                  <p role="alert" style={{ margin: '0 0 10px', fontSize: '13px', color: '#DC2626', fontFamily: "'Ploni', sans-serif", direction: dir }}>
                    {submitError}
                  </p>
                )}

                {/* כפתור תשלום */}
                <button type="submit" disabled={!form.declaration || submitting} style={{
                  width: '100%', border: 'none', borderRadius: RADIUS.full, padding: '15px',
                  fontSize: FS.body, fontWeight: 700, fontFamily: "'Ploni', sans-serif",
                  background: (form.declaration && !submitting) ? COLOR.primary : '#9CA3AF',
                  color: 'white',
                  cursor: (form.declaration && !submitting) ? 'pointer' : 'not-allowed',
                  transition: `background 200ms ${EASING.smooth}`,
                }}>
                  {submitting
                    ? (isRtl ? 'שולח...' : 'Sending...')
                    : trip?.free
                      ? (isRtl ? 'הרשמה לטרק ←' : 'Register →')
                      : (isRtl ? 'לתשלום ←' : 'Proceed to Payment →')}
                </button>

              </div>
            </form>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
