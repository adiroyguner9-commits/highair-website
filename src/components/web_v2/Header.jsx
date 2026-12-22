/**
 * Header.jsx - Dream Site navbar (src/components/web_v2/)
 *
 * Layout (LTR grid):
 * Left → "HighAir" logo
 * Center → Hebrew nav links
 * Right → WhatsApp CTA button
 *
 * · Solid white, sticky top, soft shadow
 * · Mobile: hamburger menu with dropdown
 * · Desktop: mega menu on "משלחות בעולם" hover
 */

import { openWaitlist } from '../../website/waitlist.js';
import { contactFor } from '../../website/contact.js';
import { tx, loc, PARTIAL_LANGS, hasPage } from '../../website/lang.js';
import { metresText } from '../../website/units.js';
import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SHADOW, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { useGoogleRating } from '../../website/useGoogleRating.js';
import { ratingText } from '../../data/googleRating.js';
import { carryAttribution } from '../../utils/attribution.js';
import { NAV_EXPS as EXPS, NAV_ISRAEL as ISRAEL_TRIPS } from '../../data/navData.js';
import { ISRAEL_TREKS_LIVE } from '../../data/israelFlag.js';
import { MENU_CLIMBS, MENU_TREKS, MENU_COURSES, MENU_SAFARIS, SITE_EXPS } from '../../data/expeditionGroups.js';
import FlagImg from './FlagImg.jsx';
import { LOGO_SRC } from '../../website/imageVariants.js';

/* Date-bound Israel trips (e.g. community trips) disappear from the nav
   the day after their departure date; evergreen trips have no departure. */
const isNavTripCurrent = t =>
  t.live !== false &&
  (!t.departure || new Date(t.departure) >= new Date(new Date().toDateString()));

/* Chronological order for the Israel menu/footer - soonest departure first,
   evergreen trips (no departure) keep their order at the end. Mirrors the
   homepage carousel and the annual plan. */
const byDeparture = (a, b) => {
  const ta = a.departure ? new Date(a.departure).getTime() : Infinity;
  const tb = b.departure ? new Date(b.departure).getTime() : Infinity;
  return ta - tb;
};


/* The site's own WhatsApp number (website/contact.js) */
const WA_HREF = `https://api.whatsapp.com/send?phone=${contactFor().wa}`;

function FlagIL({ size = 22 }) {
 return (
 <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style={{ display:'block', flexShrink:0 }}>
 <defs><clipPath id="cl-il"><circle cx="50" cy="50" r="50"/></clipPath></defs>
 <g clipPath="url(#cl-il)">
 <rect width="100" height="100" fill="#FFF"/>
 <rect width="100" height="14" y="19" fill="#0038B8"/>
 <rect width="100" height="14" y="67" fill="#0038B8"/>
 {/* Star of David - two outlined equilateral triangles */}
 <polygon points="50,36 64,59 36,59" fill="none" stroke="#0038B8" strokeWidth="4.5"/>
 <polygon points="50,64 64,41 36,41" fill="none" stroke="#0038B8" strokeWidth="4.5"/>
 </g>
 </svg>
 );
}

function FlagUS({ size = 22 }) {
 const sh = 100 / 13; /* stripe height */
 const stars = [];
 for (let row = 0; row < 9; row++) {
 const even = row % 2 === 0;
 const count = even ? 6 : 5;
 const startX = even ? 3.5 : 7;
 const y = 3.5 + row * 5.9;
 for (let col = 0; col < count; col++) {
 stars.push(<circle key={`${row}-${col}`} cx={startX + col * 7} cy={y} r="1.6" fill="#FFF"/>);
 }
 }
 return (
 <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style={{ display:'block', flexShrink:0 }}>
 <defs><clipPath id="cl-us"><circle cx="50" cy="50" r="50"/></clipPath></defs>
 <g clipPath="url(#cl-us)">
 {Array.from({ length: 13 }, (_, i) => (
 <rect key={i} x="0" y={i * sh} width="100" height={sh + 0.5} fill={i % 2 === 0 ? '#B22234' : '#FFF'}/>
 ))}
 <rect x="0" y="0" width="42" height={7 * sh} fill="#3C3B6E"/>
 {stars}
 </g>
 </svg>
 );
}

function FlagDE({ size = 22 }) {
 return (
 <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style={{ display:'block', flexShrink:0 }}>
 <defs><clipPath id="cl-de"><circle cx="50" cy="50" r="50"/></clipPath></defs>
 <g clipPath="url(#cl-de)">
 <rect width="100" height="34" y="0" fill="#000"/>
 <rect width="100" height="33" y="33" fill="#DD0000"/>
 <rect width="100" height="34" y="66" fill="#FFCE00"/>
 </g>
 </svg>
 );
}

function FlagES({ size = 22 }) {
 return (
 <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style={{ display:'block', flexShrink:0 }}>
 <defs><clipPath id="cl-es"><circle cx="50" cy="50" r="50"/></clipPath></defs>
 <g clipPath="url(#cl-es)">
 <rect width="100" height="25" y="0" fill="#AA151B"/>
 <rect width="100" height="50" y="25" fill="#F1BF00"/>
 <rect width="100" height="25" y="75" fill="#AA151B"/>
 </g>
 </svg>
 );
}

/* Four sites (5 Nov 2026): Hebrew on www, English / German / Spanish on their
   own subdomain. The switcher opens a small menu of the other languages. */
const LANGS = [
 { code: 'he', Flag: FlagIL, label: 'Hebrew',  /* "Hebrew" on every site, never עברית (owner, 5 Nov 2026) */ sub: 'www' },
 { code: 'en', Flag: FlagUS, label: 'English', sub: 'en' },
 { code: 'de', Flag: FlagDE, label: 'Deutsch', sub: 'de' },
 { code: 'es', Flag: FlagES, label: 'Español', sub: 'es' },
];

function LangSwitcher() {
 const { i18n } = useTranslation();
 const navigate = useNavigate();
 const [open, setOpen] = useState(false);
 const current = LANGS.find(l => l.code === i18n.language) || LANGS[0];

 function switchLang(next) {
 setOpen(false);
 if (next === i18n.language) return;
 /* The same page in the other language when it has one, otherwise that
    language's home page, never a missing page (owner, 5 Nov 2026: "תמיד
    שהברירת מחדל תעבור לדף בית באותה השפה שנבחרה ולא 404"). German and
    Spanish carry the core pages only (hasPage). */
 const { pathname, search } = window.location;
 const keep = hasPage(next, pathname);
 /* Each language has its own host on the production domain; the host alone
    decides the language there (i18n.js), so nothing is stored. */
 const host = window.location.hostname;
 if (host === 'highair-expeditions.com' || host.endsWith('.highair-expeditions.com')) {
 const target = LANGS.find(l => l.code === next).sub + '.highair-expeditions.com';
 window.location.href = `https://${target}${keep ? pathname + search : '/'}${carryAttribution()}`;   // where they came from goes along
 return;
 }
 try { localStorage.setItem('HA_lang', next); } catch {}
 i18n.changeLanguage(next);
 if (!keep) navigate('/');
 window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
 }

 const Flag = current.Flag;
 return (
 <div style={{ position: 'relative' }} onMouseLeave={() => setOpen(false)}>
 <button
 onClick={() => setOpen(o => !o)}
 aria-label="Language"
 aria-haspopup="true"
 aria-expanded={open}
 style={{
 display: 'flex',
 alignItems: 'center',
 justifyContent: 'center',
 background: 'transparent',
 border: 'none',
 padding: '8px',
 margin: '-4px',   // 40px to tap, same place in the row
 cursor: 'pointer',
 opacity: 0.9,
 }}
 >
 <Flag size={24} />
 </button>
 {open && (
 <div role="menu" style={{
 /* The flag sits at the far left on the Hebrew site and the far right on the
    others, so the menu opens inward from that side (it was cut off on www). */
 position: 'absolute', top: '100%', ...(i18n.language === 'he' ? { left: 0 } : { right: 0 }), zIndex: 1000,
 background: '#fff', borderRadius: '12px', boxShadow: '0 8px 28px rgba(0,0,0,0.14)',
 padding: '6px', minWidth: '150px', direction: 'ltr',
 }}>
 {LANGS.map(l => (
 <button key={l.code} role="menuitem" onClick={() => switchLang(l.code)} style={{
 display: 'flex', alignItems: 'center', gap: '10px', width: '100%',
 padding: '9px 10px', border: 'none', borderRadius: '8px', cursor: 'pointer',
 background: l.code === current.code ? '#F3F0FF' : 'transparent',
 fontFamily: "'Mazzard', 'Ploni', sans-serif", fontSize: '14px', color: '#0A0818',
 fontWeight: l.code === current.code ? 700 : 500, textAlign: 'left',
 }}>
 <l.Flag size={20} />
 <span>{l.label}</span>
 </button>
 ))}
 </div>
 )}
 </div>
 );
}

function scrollToSection(href, offset = 124) {
 const id = href.replace('#', '');
 const el = document.getElementById(id);
 if (!el) return;
 const top = el.getBoundingClientRect().top + window.scrollY - offset;
 window.scrollTo({ top, behavior: 'smooth' });
}

function MegaMenu({ type, onClose, onKeepOpen }) {
 const navigate = useNavigate();
 const { t, i18n } = useTranslation();
 const isEn = i18n.language !== 'he';
 const dir = isEn ? 'ltr' : 'rtl';

 /* Derived automatically from the expedition data (expeditionGroups.js): add a
    destination to mockData and it appears here on its own, no list to update. */
 const MEGA_TREKS  = MENU_TREKS.map(g => ({ label: t('explorer.continents.' + g.i18n), flag: g.flag, exps: g.exps }));
 const MEGA_CLIMBS = MENU_CLIMBS.map(g => ({ label: t('explorer.continents.' + g.i18n), flag: g.flag, exps: g.exps }));

 /* The private safaris, from the data like the rest. The heading links to /safari: on desktop a
    click opens that page and a hover opens this menu (isPage + hasMega). */
 const MEGA_SAFARI = MENU_SAFARIS.map(g => ({ label: isEn ? tx("Tanzania") : 'טנזניה', flag: g.flag, exps: g.exps }));


 /* Israel trips – same layout as international menus */
 if (type === 'israel') {
 const liveTrips = ISRAEL_TRIPS.filter(isNavTripCurrent).sort(byDeparture);
 return (
  <div
  onMouseEnter={onKeepOpen}
  onMouseLeave={onClose}
  style={{
  position: 'fixed',
  top: '124px',
  left: 0,
  right: 0,
  zIndex: 998,
  background: '#FFFFFF',
  boxShadow: '0 12px 40px rgba(0,0,0,0.10)',
  borderTop: '1px solid #F0F0F0',
  padding: '32px 5% 28px',
  direction: dir,
  }}
  >
   <div style={{
   maxWidth: '1280px',
   margin: '0 auto',
   display: 'grid',
   gridTemplateColumns: 'repeat(4, 1fr)',
   gap: '0',
   }}>
   <div style={{
   padding: '0 24px',
   borderRight: '1px solid #EDE9FE',
   }}>
   {/* Column header — identical style to international */}
   <div style={{
   marginBottom: '10px',
   paddingBottom: '10px',
   borderBottom: '1px solid #EEEEEE',
   }}>
   <span style={{
   fontFamily: "'Ploni', sans-serif",
   fontSize: '14px',
   fontWeight: 800,
   color: '#6D28D9',
   letterSpacing: '0.01em',
   }}>
   {isEn ? tx("Israel") : 'ישראל'}
   </span>
   </div>
   <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
   {liveTrips.map(trip => (
   <IsraelMegaItem key={trip.id || trip.slug} trip={trip} onClose={onClose} />
   ))}
   </div>
   </div>
   </div>
  </div>
 );
 }

 const MEGA_CONTINENTS_I18N = type === 'treks' ? MEGA_TREKS : type === 'safari' ? MEGA_SAFARI : MEGA_CLIMBS;

 return (
 <div
 onMouseEnter={onKeepOpen}
 onMouseLeave={onClose}
 style={{
 position: 'fixed',
 top: '124px',
 left: 0,
 right: 0,
 zIndex: 998,
 background: '#FFFFFF',
 boxShadow: '0 12px 40px rgba(0,0,0,0.10)',
 borderTop: '1px solid #F0F0F0',
 padding: '32px 5% 28px',
 direction: dir,
 }}
 >
 <div style={{
 maxWidth: '1280px',
 margin: '0 auto',
 display: 'grid',
 gridTemplateColumns: 'repeat(4, 1fr)',
 gap: '0',
 }}>
 {MEGA_CONTINENTS_I18N.map((cont, ci) => {
 const exps = cont.exps || cont.expIds.map(id => EXPS.find(e => e.id === id)).filter(Boolean);
 return (
 <div key={cont.label} style={{
 padding: '0 24px',
 borderRight: ci < MEGA_CONTINENTS_I18N.length - 1 ? '1px solid #EDE9FE' : 'none',
 }}>
 {/* Continent header */}
 <div style={{
 marginBottom: '10px',
 paddingBottom: '10px',
 borderBottom: '1px solid #EEEEEE',
 }}>
 <span style={{
 fontFamily: "'Ploni', sans-serif",
 fontSize: '14px',
 fontWeight: 800,
 color: '#6D28D9',
 letterSpacing: '0.01em',
 }}>
 {cont.label}
 </span>
 </div>

 {/* Expedition links */}
 <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
 {exps.map(exp => (
 <MegaItem key={exp.id} exp={exp} onClose={onClose} />
 ))}
 </div>
 </div>
 );
 })}
 </div>
 </div>
 );
}

function MegaItem({ exp, onClose }) {
 const [hovered, setHovered] = useState(false);
 const navigate = useNavigate();
 const { i18n } = useTranslation();
 const isEn = i18n.language !== 'he';
 const isTeaser = !!exp.teaser;   // "בקרוב" item with no page — not clickable

 return (
  <button
  className="nav-menu-item"
  onMouseEnter={() => setHovered(true)}
  onMouseLeave={() => setHovered(false)}
  onMouseDown={e => e.preventDefault()}
  onClick={isTeaser ? () => { openWaitlist(exp); onClose(); } : () => { navigate(`/expedition/${exp.slug}`); onClose(); }}
  style={{
  display: 'block',
  padding: '8px 10px',
  borderRadius: '8px',
  border: 'none',
  background: hovered ? '#F5F3FF' : 'transparent',
  cursor: 'pointer',
  textAlign: isEn ? 'left' : 'right',
  direction: isEn ? 'ltr' : 'rtl',
  width: '100%',
  fontFamily: "'Ploni', sans-serif",
  fontSize: '14px',
  fontWeight: 500,
  color: hovered ? '#4C1D95' : '#3D3B5A',
  transition: 'background 0.15s ease, color 0.15s ease',
  }}
  >
   {isEn ? (loc(exp, "name") || exp.name) : exp.nameHe}
   {exp.comingSoon && <ComingSoonTag />}
  </button>
 );
}

/* The same amber pill the homepage card carries, sized down for a menu row. A
   trek that is still being built has to say so wherever it is offered, or the
   menu promises a page the visitor cannot book from yet. */
function ComingSoonTag() {
 const { i18n } = useTranslation();
 return (
  <span style={{
  display: 'inline-block',
  margin: i18n.language !== 'he' ? '0 0 0 8px' : '0 8px 0 0',
  padding: '1px 7px',
  borderRadius: '999px',
  background: '#FEF3C7',
  fontFamily: "'Ploni', sans-serif",
  fontSize: '10px',
  fontWeight: 700,
  color: '#92400E',
  verticalAlign: '2px',
  }}>
   {i18n.language !== 'he' ? tx("Coming soon") : 'בקרוב'}
  </span>
 );
}

function IsraelMegaItem({ trip, onClose }) {
 const [hovered, setHovered] = useState(false);
 const navigate = useNavigate();
 const { i18n } = useTranslation();
 const isEn = i18n.language !== 'he';

 return (
  <button
  className="nav-menu-item"
  onMouseEnter={() => setHovered(true)}
  onMouseLeave={() => setHovered(false)}
  onMouseDown={e => e.preventDefault()}
  onClick={() => { navigate(`/israel/${trip.slug}`); onClose(); }}
  style={{
  display: 'block',
  padding: '8px 10px',
  borderRadius: '8px',
  border: 'none',
  background: hovered ? '#F5F3FF' : 'transparent',
  cursor: 'pointer',
  textAlign: isEn ? 'left' : 'right',
  direction: isEn ? 'ltr' : 'rtl',
  width: '100%',
  fontFamily: "'Ploni', sans-serif",
  fontSize: '14px',
  fontWeight: 500,
  color: hovered ? '#4C1D95' : '#3D3B5A',
  transition: 'background 0.15s ease, color 0.15s ease',
  }}
  >
   {isEn ? (loc(trip, "name") || trip.name) : trip.name}
  </button>
 );
}

function NavLink({ label, href, isPage, hasMega, onClick, onNavigate, onMegaEnter, isTransparent = false, fontSize = FS.body }) {
 const [hovered, setHovered] = useState(false);
 const location = useLocation();
 const navigate = useNavigate();

 function handleClick(e) {
 e.preventDefault();
 if (isPage) {
   // A page-backed heading (may also carry a mega): a CLICK opens the page,
   // while HOVER still opens the mega menu via onMouseEnter.
   navigate(href);
   onClick?.();
   return;
 }
 if (hasMega) {
   // On click, open the mega menu (in addition to hover)
   onMegaEnter?.();
   return;
 }
 if (location.pathname === '/') {
 scrollToSection(href);
 } else {
 onNavigate?.(href);
 }
 onClick?.();
 }

 const textColor = isTransparent
 ? (hovered ? '#FFFFFF' : 'rgba(255,255,255,0.85)')
 : (hovered ? '#0A0818' : '#3D3D3D');

 return (
 <a
 href={href}
 onClick={handleClick}
 onMouseEnter={() => { setHovered(true); if (hasMega) onMegaEnter?.(); }}
 onMouseLeave={() => setHovered(false)}
 style={{
 position: 'relative',
 fontFamily: "'Ploni', sans-serif",
 fontSize,
 fontWeight: 500,
 color: textColor,
 textDecoration: 'none',
 letterSpacing: '0.01em',
 paddingBottom: '3px',
 whiteSpace: 'nowrap',
 transition: 'color 0.3s ease',
 }}
 >
 {label}
 {hasMega && (
 <span style={{
 fontSize: '10px',
 marginRight: '3px',
 opacity: 0.5,
 display: 'inline-block',
 transform: 'translateY(-1px)',
 }}>▾</span>
 )}

 {/* Underline on hover */}
 <span style={{
 position: 'absolute',
 bottom: 0,
 left: 0,
 right: 0,
 height: '1.5px',
 background: isTransparent ? '#FFFFFF' : '#0A0818',
 borderRadius: '2px',
 transform: hovered ? 'scaleX(1)' : 'scaleX(0)',
 transformOrigin: 'center',
 transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
 }} />
 </a>
 );
}

/* Hamburger / close toggle for the phone header. */
function MenuToggle({ open, onClick, isEn }) {
 return (
 <button
 onClick={onClick}
 aria-label={isEn ? (open ? 'Close menu' : 'Open menu') : (open ? 'סגור תפריט' : 'פתח תפריט')}
 aria-expanded={open}
 style={{
 background: 'none', border: 'none', cursor: 'pointer',
 padding: '8px', color: '#0A0818',
 display: 'flex', alignItems: 'center', justifyContent: 'center',
 }}
 >
 {open ? (
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
 <line x1="18" y1="6" x2="6" y2="18"/>
 <line x1="6" y1="6" x2="18" y2="18"/>
 </svg>
 ) : (
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
 <line x1="3" y1="6" x2="21" y2="6"/>
 <line x1="3" y1="12" x2="21" y2="12"/>
 <line x1="3" y1="18" x2="21" y2="18"/>
 </svg>
 )}
 </button>
 );
}

function MobileMenu({ navigate, closeMenu, handleNavigation, links }) {
 const [openMegaKey, setOpenMegaKey] = useState(null);
 const { t, i18n } = useTranslation();
 const isEn = i18n.language !== 'he';

 const MEGA_BY_TYPE = {
 treks:  MENU_TREKS.map(g  => ({ label: t('explorer.continents.' + g.i18n), flag: g.flag, exps: g.exps })),
 climbs: MENU_CLIMBS.map(g => ({ label: t('explorer.continents.' + g.i18n), flag: g.flag, exps: g.exps })),
 safari: MENU_SAFARIS.map(g => ({ label: isEn ? tx("Tanzania") : 'טנזניה', flag: g.flag, exps: g.exps })),
 israel: [
 { label: isEn ? tx("Israel") : 'ישראל', isIsrael: true, trips: ISRAEL_TRIPS.filter(isNavTripCurrent).sort(byDeparture) },
 ],
 };

 return (
  <div
  role="dialog"
  aria-modal="true"
  aria-label={isEn ? tx("Navigation menu") : 'תפריט ניווט'}
  style={{
  position: 'fixed',
  top: '80px',
  left: 0,
  right: 0,
  background: '#FFFFFF',
  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
  zIndex: 999,
  padding: '8px 5% 20px',
  direction: isEn ? 'ltr' : 'rtl',
  borderTop: '1px solid #F0EEF8',
  maxHeight: 'calc(100vh - 80px)',
  overflowY: 'auto',
  }}>

   {links.map(link => {
   if (link.hasMega) {
   const isOpen = openMegaKey === link.key;
   const continents = MEGA_BY_TYPE[link.megaType] || [];
   return (
    <div key={link.key}>
     {/* Accordion row */}
     <button
     onClick={() => setOpenMegaKey(prev => prev === link.key ? null : link.key)}
     style={{
     display: 'flex',
     alignItems: 'center',
     justifyContent: 'space-between',
     width: '100%',
     background: 'none',
     border: 'none',
     borderBottom: '1px solid #F0EEF8',
     padding: '14px 0',
     fontFamily: "'Ploni', sans-serif",
     fontSize: FS.btn,
     fontWeight: 500,
     color: '#0A0818',
     cursor: 'pointer',
     textAlign: isEn ? 'left' : 'right',
     direction: isEn ? 'ltr' : 'rtl',
     }}
     >
     {link.label}
     <span style={{
     fontSize: '13px',
     color: '#6D28D9',
     transition: 'transform 0.2s ease',
     transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
     display: 'inline-block',
     }}>▾</span>
     </button>

     {/* Accordion content */}
     {isOpen && (
     <div style={{ paddingBottom: '8px', paddingRight: isEn ? 0 : '8px', paddingLeft: isEn ? '8px' : 0 }}>
     {/* Page-backed section: a shortcut to the dedicated landing page, above the list */}
     {link.isPage && link.href && (
     <a
     href={link.href}
     onClick={e => { e.preventDefault(); navigate(link.href); closeMenu(); }}
     style={{
     display: 'block',
     padding: '10px 10px',
     fontFamily: "'Ploni', sans-serif",
     fontSize: '14px',
     fontWeight: 700,
     color: '#6D28D9',
     textDecoration: 'none',
     borderRadius: '8px',
     }}
     >
     {link.megaType === 'israel'
       ? (isEn ? tx("View all treks in Israel") : 'צפו בכל הטרקים בארץ')
       : link.megaType === 'climbs'
         ? (isEn ? tx("View all expeditions") : 'צפו בכל המשלחות')
         : link.megaType === 'safari'
         ? 'צפו בכל טיולי הספארי'   /* Hebrew site only (HIDDEN_ON_EN) */
         : (isEn ? tx("View all world treks") : 'צפו בכל הטרקים בעולם')}
     </a>
     )}
     {continents.map(cont => {
     if (cont.isIsrael) {
     return (
      <div key={cont.label} style={{ marginTop: '12px' }}>
       <div style={{
       fontFamily: "'Ploni', sans-serif",
       fontSize: '11px',
       fontWeight: 800,
       color: '#6D28D9',
       letterSpacing: '0.05em',
       padding: '4px 10px',
       marginBottom: '4px',
       }}>
       {cont.label}
       </div>
       {cont.trips.map(trip => (
       <a
       key={trip.slug}
       className="nav-menu-link"
       href={`/israel/${trip.slug}`}
       onClick={e => { e.preventDefault(); navigate(`/israel/${trip.slug}`); closeMenu(); }}
       style={{
       display: 'block',
       padding: '8px 10px',
       fontFamily: "'Ploni', sans-serif",
       fontSize: '14px',
       fontWeight: 400,
       color: '#3D3B5A',
       textDecoration: 'none',
       borderRadius: '8px',
       }}
       >
       {isEn ? (loc(trip, "name") || trip.name) : trip.name}
       </a>
       ))}
      </div>
     );
     }
     const exps = cont.exps || cont.expIds.map(id => EXPS.find(e => e.id === id)).filter(Boolean);
     return (
      <div key={cont.label} style={{ marginTop: '12px' }}>
       <div style={{
       fontFamily: "'Ploni', sans-serif",
       fontSize: '11px',
       fontWeight: 800,
       color: '#6D28D9',
       letterSpacing: '0.05em',
       padding: '4px 10px',
       marginBottom: '4px',
       }}>
       {cont.label}
       </div>
       {exps.map(exp => {
       const linkStyle = {
       display: 'block',
       padding: '8px 10px',
       fontFamily: "'Ploni', sans-serif",
       fontSize: '14px',
       fontWeight: 400,
       color: '#3D3B5A',
       textDecoration: 'none',
       borderRadius: '8px',
       };
       const label = (<>{isEn ? (loc(exp, "name") || exp.name) : exp.nameHe}{exp.comingSoon && <ComingSoonTag />}</>);
       /* teaser = "בקרוב" with no page: a tap opens its waitlist (website/waitlist.js) */
       return exp.teaser ? (
       <button key={exp.id} type="button" className="nav-menu-link"
       onClick={() => { openWaitlist(exp); closeMenu(); }}
       style={{ ...linkStyle, width: '100%', border: 'none', background: 'none', textAlign: 'start', cursor: 'pointer' }}>
       {label}
       </button>
       ) : (
       <a
       key={exp.id}
       className="nav-menu-link"
       href={`/expedition/${exp.slug}`}
       onClick={e => { e.preventDefault(); navigate(`/expedition/${exp.slug}`); closeMenu(); }}
       style={linkStyle}
       >
       {label}
       </a>
       );
       })}
      </div>
     );
     })}
     </div>
     )}
    </div>
   );
   }

   return (
   <a
   key={link.key}
   href={link.href}
   onClick={e => {
   e.preventDefault();
   if (link.isPage) { navigate(link.href); }
   else { handleNavigation(link.href); }
   closeMenu();
   }}
   style={{
   display: 'block',
   fontFamily: "'Ploni', sans-serif",
   fontSize: FS.btn,
   fontWeight: 500,
   color: '#0A0818',
   textDecoration: 'none',
   padding: '14px 0',
   borderBottom: '1px solid #F0EEF8',
   letterSpacing: '0.01em',
   }}
   >
   {link.label}
   </a>
   );
   })}

   {/* App login button */}
   <a
   href="https://app.highair-expeditions.com"
   target="_blank"
   rel="noopener noreferrer"
   onClick={closeMenu}
   style={{
   display: 'inline-flex',
   alignItems: 'center',
   justifyContent: 'center',
   gap: '8px',
   marginTop: '16px',
   padding: '12px 24px',
   borderRadius: '50px',
   background: '#6D28D9',
   color: '#FFFFFF',
   fontFamily: "'Ploni', sans-serif",
   fontSize: FS.btn,
   fontWeight: 600,
   textDecoration: 'none',
   width: '100%',
   direction: isEn ? 'ltr' : 'rtl',
   }}
   >
   {isEn ? tx("My Account →") : 'כניסה לאזור אישי ←'}
   </a>
  </div>
 );
}

/* A safari is searched by its parks, which its name does not say */
const SAFARI_PARKS = 'סרנגטי נגורונגורו טרנגירי serengeti ngorongoro tarangire';

function SearchModal({ onClose }) {
 const [query, setQuery] = useState('');
 const { i18n } = useTranslation();
 const isRtl = i18n.language === 'he';
 const navigate = useNavigate();
 const inputRef = useRef(null);

 useEffect(() => { setTimeout(() => inputRef.current?.focus(), 60); }, []);
 useEffect(() => {
 const h = (e) => { if (e.key === 'Escape') onClose(); };
 window.addEventListener('keydown', h);
 return () => window.removeEventListener('keydown', h);
 }, [onClose]);

 /* Israel treks are for the Hebrew site only. */
 const israelResults = (query.trim().length < 1 || i18n.language !== 'he') ? [] : ISRAEL_TRIPS.filter(isNavTripCurrent).filter(trip => {
 const q = query.toLowerCase();
 return (trip.name?.includes(query) || loc(trip, "name")?.toLowerCase().includes(q));
 }).map(trip => ({
 ...trip,
 slug: trip.slug,
 nameHe: trip.name,
 flag: '🇮🇱',
 countryHe: 'ישראל',
 country: 'Israel',
 elev: trip.elevStr || '',
 typeHe: 'טרק בארץ',
 type: 'Israel Trek',
 _isIsrael: true,
 }));

 const results = query.trim().length < 1 ? [] : [
 ...(i18n.language === 'he' ? EXPS : SITE_EXPS).filter(exp => {
 const q = query.toLowerCase();
 return (exp.name?.toLowerCase().includes(q) ||
 exp.nameHe?.includes(query) ||
 loc(exp, "name")?.toLowerCase().includes(q) ||
 exp.country?.toLowerCase().includes(q) || exp.countryHe?.includes(query) ||
 (exp.type === 'Safari' && SAFARI_PARKS.includes(q)));
 }),
 ...israelResults,
 ].slice(0, 7);

 return (
  <div
  onClick={onClose}
  style={{
  position: 'fixed', inset: 0, zIndex: 3000,
  background: 'rgba(10,8,24,0.82)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  display: 'flex', flexDirection: 'column',
  alignItems: 'center', paddingTop: '100px',
  }}
  >
   <div
   onClick={e => e.stopPropagation()}
   style={{ width: '100%', maxWidth: '620px', padding: '0 20px' }}
   >
   {/* Input row */}
   <div style={{
   display: 'flex', alignItems: 'center', gap: '12px',
   background: '#FFFFFF', borderRadius: '16px',
   padding: '14px 18px',
   boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
   }}>
   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
   <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
   </svg>
   <input
   ref={inputRef}
   value={query}
   onChange={e => setQuery(e.target.value)}
   placeholder={isRtl ? 'חפשו הר, מדינה, יעד...' : tx("Search mountain, country, destination...")}
   style={{
   flex: 1, border: 'none', outline: 'none',
   fontSize: '17px', fontFamily: "'Ploni', sans-serif",
   color: '#0A0818', background: 'transparent',
   direction: 'auto',
   }}
   />
   {query && (
   <button onClick={() => setQuery('')} style={{
   background: 'none', border: 'none', cursor: 'pointer',
   color: '#9CA3AF', fontSize: '18px', padding: '0 2px',
   }}>✕</button>
   )}
   </div>

   {/* Results */}
   {results.length > 0 && (
   <div style={{
   marginTop: '8px', background: '#FFFFFF',
   borderRadius: '16px', overflow: 'hidden',
   boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
   }}>
   {results.map((exp, idx) => (
   <button
   key={exp.id}
   onClick={() => { navigate(exp._isIsrael ? `/israel/${exp.slug}` : `/expedition/${exp.slug}`); onClose(); }}
   style={{
   display: 'flex', alignItems: 'center', gap: '14px',
   width: '100%', padding: '13px 18px',
   background: 'transparent', border: 'none',
   borderTop: idx > 0 ? '1px solid #F5F3FF' : 'none',
   cursor: 'pointer', textAlign: isRtl ? 'right' : 'left',
   transition: 'background 0.12s',
   }}
   onMouseEnter={e => e.currentTarget.style.background = '#F8F6FF'}
   onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
   >
   <FlagImg emoji={exp.flag} size={22} />
   <div style={{ flex: 1 }}>
   <div style={{
   fontSize: '15px', fontWeight: 600,
   color: '#0A0818', fontFamily: "'Ploni', sans-serif",
   }}>
   {isRtl ? exp.nameHe : (loc(exp, "name") || exp.name)}
   </div>
   <div style={{
   fontSize: '13px', color: '#6B6B8A',
   fontFamily: "'Ploni', sans-serif", marginTop: '1px',
   }}>
   {isRtl ? exp.countryHe : (loc(exp, 'country') || exp.country)}{exp.elev ? ` · ${metresText(exp.elev, isRtl ? 'he' : 'en') || exp.elev}` : ''}
   </div>
   </div>
   <span style={{ fontSize: '13px', color: '#A78BFA', flexShrink: 0 }}>
   {isRtl ? exp.typeHe : exp.type}
   </span>
   </button>
   ))}
   </div>
   )}

   {query.trim().length > 0 && results.length === 0 && (
   <p style={{
   textAlign: 'center', marginTop: '28px',
   color: 'rgba(255,255,255,0.55)', fontFamily: "'Ploni', sans-serif",
   fontSize: '16px',
   }}>
   {isRtl ? 'לא נמצאו תוצאות' : tx("No results found")}
   </p>
   )}

   <p style={{
   textAlign: 'center', marginTop: '20px',
   color: 'rgba(255,255,255,0.3)', fontFamily: "'Ploni', sans-serif",
   fontSize: '13px',
   }}>
   {isRtl ? 'לחצו ESC לסגירה' : tx("Press ESC to close")}
   </p>
   </div>
  </div>
 );
}

export default function Header() {
  const google = useGoogleRating();   /* the top bar's rating, live from Google */
 const [searchOpen, setSearchOpen] = useState(false);
 const [menuOpen, setMenuOpen] = useState(false);
 const [megaType, setMegaType] = useState(null); // null | 'treks' | 'climbs' (the courses link has no dropdown)
 const megaTimeout = useRef(null);
 const { isMobile } = useBreakpoint();
 const navigate = useNavigate();
 const { t, i18n } = useTranslation();
 const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
 const isRtl = dir === 'rtl';
 const isEn = !isRtl;
 const isTransparent = false;

 /* Build translated links array (israelTrips mega only in Hebrew) */
 const LINK_DEFS = [
 { key: 'home', href: '#hero' },
 { key: 'climbs', href: '/climbs', isPage: true, hasMega: true, megaType: 'climbs' },
 { key: 'treks', href: '/treks', isPage: true, hasMega: true, megaType: 'treks' },
 /* The mountaineering course, its own page after the treks (owner, 15 Dec 2026). One course
    today, so a plain link to /courses with no dropdown; only on a site that offers a course. */
 ...(MENU_COURSES.length ? [{ key: 'courses', href: '/courses', isPage: true }] : []),
 /* Israel treks hidden by the owner (23 Oct 2026) via ISRAEL_TREKS_LIVE */
 ...(ISRAEL_TREKS_LIVE ? [{ key: 'israelTrips', href: '/israel', isPage: true, hasMega: true, megaType: 'israel' }] : []),
 /* The private Tanzania safaris (owner, 19 Dec 2026), back after the course; only on a site that offers them */
 ...(MENU_SAFARIS.length ? [{ key: 'safari', href: '/safari', isPage: true, hasMega: true, megaType: 'safari' }] : []),
 { key: 'annualPlan', href: '/annual-plan', isPage: true },
 /* Magazine -> the blog, back in the header now that Israel + Safari are hidden (owner, 23 Oct 2026) */
 { key: 'news', href: '/blog', isPage: true },
 { key: 'about', href: '/about', isPage: true },
 /* Contact back in the header on every site (owner, 8 Nov 2026: "תכניס צור
    קשר בתפריט"). It had moved to the footer on Jul 30 2026 only because the
    Safari heading left no room; Safari and Israel are hidden now. */
 { key: 'contact', href: '/contact', isPage: true },
 // { key: 'shop', href: '/shop', isPage: true }, // hidden until shop is ready
 ];
 /* German and Spanish carry the core pages and the magazine posts written for
    them (lang.js, blogLangs.js). */
 const PARTIAL = PARTIAL_LANGS.includes(i18n.language);
 const LINKS = (PARTIAL
   ? LINK_DEFS.filter(d => (d.key !== 'news' || hasPage(i18n.language, '/blog')) && d.key !== 'israelTrips')
   : LINK_DEFS).map(def => ({ ...def, label: t(`nav.${def.key}`) }));

 const closeMenu = () => setMenuOpen(false);

 /* ── Fit-to-width desktop nav (owner, 23 Oct 2026) ──
    Logo, links and the login button always share one row, with the links
    centred between the logo and the button (equal space on both sides). Wide
    screens get the full sizes (NAV_MAX: 16px links, 40px gaps). As the window
    narrows, gaps, link type and button shrink together toward NAV_MIN, which
    still fits the Hebrew menu at the 768px tablet edge. The amount is solved
    from hidden copies of the labels, so it holds in both languages and after
    menu changes; below NAV_MIN it may shrink a little further rather than wrap.
    NAV_MIN was 13/16/16/13/16 for seven links; the eighth, the course (15 Dec
    2026), needs 11.5/10/12/12/12 to keep the Hebrew row whole at 768px. Even at
    the -0.3 floor the link type stays above 10px. */
 const NAV_MAX = { font: 16, gap: 40, side: 32, ctaFont: 14, ctaPadX: 22 };
 const NAV_MIN = { font: 11.5, gap: 10, side: 12, ctaFont: 12, ctaPadX: 12 };
 const headerRef = useRef(null);
 const logoRef = useRef(null);
 const measureRef = useRef(null);
 const ctaMeasureRef = useRef(null);
 const [navFit, setNavFit] = useState(1);
 const navSize = {};
 for (const k of Object.keys(NAV_MAX)) {
   navSize[k] = Math.round((NAV_MIN[k] + (NAV_MAX[k] - NAV_MIN[k]) * navFit) * 10) / 10;
 }
 useLayoutEffect(() => {
   if (isMobile) return undefined;
   const fit = () => {
     const h = headerRef.current, m = measureRef.current, l = logoRef.current, c = ctaMeasureRef.current;
     if (!h || !m || !l || !c) return;
     const cs = getComputedStyle(h);
     const inner = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
     const gaps = LINKS.length - 1;
     // Row width for a size set: logo + side spaces + links + button (1.5px border each side)
     const rowWidth = z => l.offsetWidth + 2 * z.side
       + m.offsetWidth * z.font / NAV_MAX.font + gaps * z.gap
       + c.offsetWidth * z.ctaFont / NAV_MAX.ctaFont + 2 * z.ctaPadX + 3;
     const k = (inner - 4 - rowWidth(NAV_MIN)) / (rowWidth(NAV_MAX) - rowWidth(NAV_MIN));
     setNavFit(Math.round(Math.min(1, Math.max(-0.3, k)) * 1000) / 1000);
   };
   fit();
   // Re-fit whenever any measured box changes: the header (window width), the
   // label copies (web fonts arriving) and the logo, which is 0px wide until the
   // image decodes when switching from the phone header. Window resize is a
   // belt-and-braces trigger on top of the observer.
   const ro = new ResizeObserver(fit);
   [headerRef, measureRef, logoRef, ctaMeasureRef].forEach(r => r.current && ro.observe(r.current));
   window.addEventListener('resize', fit, { passive: true });
   document.fonts?.ready?.then(fit);
   return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
 }, [isMobile, i18n.language, LINKS.length]);
 /* Leaving the phone layout closes its dropdown. */
 useEffect(() => { if (!isMobile) setMenuOpen(false); }, [isMobile]);

 /* Notify SocialProofTicker so it pauses while the mobile menu is open */
 useEffect(() => {
   window.dispatchEvent(new CustomEvent('ha:modal', { detail: menuOpen }));
 }, [menuOpen]);

 function handleNavigation(href) {
 navigate('/');
 setTimeout(() => scrollToSection(href, isMobile ? 80 : 118), 100);
 }

 function openMega(type) {
 clearTimeout(megaTimeout.current);
 setMegaType(type);
 }

 function keepMegaOpen() {
 clearTimeout(megaTimeout.current);
 }

 function closeMega() {
 megaTimeout.current = setTimeout(() => setMegaType(null), 300);
 }

 return (
  <>
   {/* ── Utility top bar (desktop only) ── */}
   {!isMobile && (
   <div style={{
    position: 'fixed',
    top: 0, left: 0, right: 0,
    height: '44px',
    background: '#F5F4FB',
    borderBottom: '1px solid #E8E5F2',
    zIndex: 1001,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 5%',
    boxSizing: 'border-box',
    direction: dir,
   }}>
    {/* Google rating (visual right in RTL) */}
    <div style={{
     display: 'flex', alignItems: 'center', gap: '6px',
     fontFamily: "'Ploni', sans-serif", fontSize: '12px', color: '#4A4770',
    }}>
     <span style={{ color: '#FBBC04', fontSize: '13px', letterSpacing: '1px' }}>★★★★★</span>
     <span style={{ fontWeight: 700 }}>{ratingText(google.rating)}</span>
     <span style={{ color: '#6B6B8A' }}>{isEn ? tx("{0} reviews on Google", [google.count.toLocaleString('en-US')]) : 'מדורגים #1 ב-Google'}</span>
    </div>
    {/* Search + Language switcher (visual left in RTL) */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
     <button
      onClick={() => setSearchOpen(true)}
      aria-label={isEn ? tx("Search") : 'חיפוש'}
      style={{
       display: 'flex', alignItems: 'center', justifyContent: 'center',
       background: 'transparent', border: 'none', padding: '8px', margin: '-4px',
       cursor: 'pointer', color: '#5B5788', opacity: 0.85,
       transition: 'opacity 0.15s ease',
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = '1'; }}
      onMouseLeave={e => { e.currentTarget.style.opacity = '0.85'; }}
     >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
       <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
     </button>
     <LangSwitcher />
    </div>
   </div>
   )}

   <header ref={headerRef} style={{
   position: 'fixed',
   top: isMobile ? 0 : '44px',
   left: 0,
   right: 0,
   zIndex: 1000,
   width: '100%',
   boxSizing: 'border-box',
   height: '80px',
   padding: '0 5%',
   background: '#FFFFFF',
   boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
   display: 'grid',
   gridTemplateColumns: isMobile ? '1fr auto 1fr' : 'auto 1fr auto',
   columnGap: isMobile ? 0 : `${navSize.side}px`,
   alignItems: 'center',
   direction: dir,
   }}>

   <a
   href="#main-content"
   style={{
   position: 'absolute',
   top: '-100px',
   right: 0,
   background: '#6D28D9',
   color: '#fff',
   padding: '8px 16px',
   fontFamily: "'Ploni', sans-serif",
   fontSize: '14px',
   fontWeight: 700,
   textDecoration: 'none',
   zIndex: 9999,
   transition: 'top 0.2s',
   }}
   onFocus={e => { e.currentTarget.style.top = '0'; }}
   onBlur={e => { e.currentTarget.style.top = '-100px'; }}
   >
   {t('nav.skipToContent')}
   </a>

   {isMobile ? (
   <>
   <div style={{ justifySelf: 'start' }}>
   <MenuToggle open={menuOpen} isEn={isEn} onClick={() => setMenuOpen(prev => !prev)} />
   </div>
   <div style={{ justifySelf: 'center' }}>
   <button
   onClick={() => { navigate('/'); window.scrollTo(0, 0); }}
   aria-label="HighAir Expeditions - Home"
   style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'block' }}
   >
   <img
   src={LOGO_SRC}
   alt="HighAir Expeditions"
   style={{ height: '60px', width: '60px', display: 'block', objectFit: 'contain' }}
   />
   </button>
   </div>

   {/* Mobile right-side icons: Search + WhatsApp */}
   <div style={{ justifySelf: 'end', display: 'flex', alignItems: 'center', gap: '6px' }}>
   {/* Search */}
   <button
   onClick={() => setSearchOpen(true)}
   aria-label={isEn ? tx("Search") : 'חיפוש'}
   className="nav-menu-item"
   style={{
   display: 'flex', alignItems: 'center', justifyContent: 'center',
   width: '40px', height: '40px', margin: '-2px',
   background: 'transparent', border: 'none',
   cursor: 'pointer',
   color: '#3D3D3D',
   opacity: 0.85,
   }}
   >
   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
   <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
   </svg>
   </button>

   {/* Language switcher */}
   <LangSwitcher />
   </div>
   </>
   ) : (
   <>
   <div ref={logoRef} style={{ justifySelf: 'start' }}>
   <button
   onClick={() => { navigate('/'); window.scrollTo(0, 0); }}
   aria-label="HighAir Expeditions - Home"
   style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'block' }}
   >
   <img
   src={LOGO_SRC}
   alt="HighAir Expeditions"
   style={{
   height: '64px',
   /* Fixed width (the logo is square): no reflow while the 2000px PNG decodes,
      so the fit-to-width nav measures the real row from the first paint (the file is the 256px copy since 11 Nov 2026) */
   width: '64px',
   display: 'block',
   objectFit: 'contain',
   filter: isTransparent ? 'brightness(0) invert(1)' : 'none',
   transition: 'filter 0.35s ease',
   }}
   />
   </button>
   </div>
   <nav
   onMouseLeave={closeMega}
   style={{ justifySelf: 'center', display: 'flex', gap: `${navSize.gap}px`, alignItems: 'center', justifyContent: 'center' }}
   >
   {LINKS.map(link => (
   <NavLink
   key={link.key}
   label={link.label}
   href={link.href}
   isPage={link.isPage}
   hasMega={link.hasMega}
   onNavigate={handleNavigation}
   onMegaEnter={link.hasMega ? () => openMega(link.megaType) : undefined}
   isTransparent={isTransparent}
   fontSize={`${navSize.font}px`}
   />
   ))}
   </nav>
   <div style={{ justifySelf: 'end', display: 'flex', alignItems: 'center' }}>
   {/* Personal area login button */}
   <a
   href="https://app.highair-expeditions.com"
   target="_blank"
   rel="noopener noreferrer"
   style={{
   display: 'inline-flex',
   alignItems: 'center',
   gap: '6px',
   padding: `9px ${navSize.ctaPadX}px`,
   borderRadius: '50px',
   border: '1.5px solid #6D28D9',
   color: '#FFFFFF',
   background: '#6D28D9',
   fontFamily: "'Ploni', sans-serif",
   fontSize: `${navSize.ctaFont}px`,
   fontWeight: 600,
   textDecoration: 'none',
   whiteSpace: 'nowrap',
   transition: 'background 0.2s ease, box-shadow 0.2s ease',
   direction: isEn ? 'ltr' : 'rtl',
   }}
   onMouseEnter={e => { e.currentTarget.style.background = '#5B21B6'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(109,40,217,0.35)'; }}
   onMouseLeave={e => { e.currentTarget.style.background = '#6D28D9'; e.currentTarget.style.boxShadow = 'none'; }}
   >
   {isEn ? tx("My Account") : 'כניסה לאזור אישי'}
   </a>
   </div>
   {/* Hidden copies of the labels at full size, measured by the fit (never visible) */}
   <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, visibility: 'hidden', pointerEvents: 'none', whiteSpace: 'nowrap' }}>
   <div ref={measureRef} style={{ display: 'inline-flex' }}>
   {LINKS.map(link => (
   <span key={link.key} style={{ fontFamily: "'Ploni', sans-serif", fontSize: `${NAV_MAX.font}px`, fontWeight: 500, letterSpacing: '0.01em' }}>
   {link.label}
   {link.hasMega && <span style={{ fontSize: '10px', marginRight: '3px', display: 'inline-block' }}>▾</span>}
   </span>
   ))}
   </div>
   <span ref={ctaMeasureRef} style={{ display: 'inline-block', fontFamily: "'Ploni', sans-serif", fontSize: `${NAV_MAX.ctaFont}px`, fontWeight: 600 }}>
   {isEn ? tx("My Account") : 'כניסה לאזור אישי'}
   </span>
   </div>
   </>
   )}

   {!isMobile && megaType && (
   <MegaMenu type={megaType} onClose={closeMega} onKeepOpen={keepMegaOpen} />
   )}

   {isMobile && menuOpen && (
   <MobileMenu
   navigate={navigate}
   closeMenu={closeMenu}
   handleNavigation={handleNavigation}
   links={LINKS}
   />
   )}

   </header>

   {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
  </>
 );
}
