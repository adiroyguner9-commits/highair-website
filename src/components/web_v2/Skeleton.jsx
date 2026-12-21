/**
 * Skeleton.jsx: the site's loading shapes (owner, 21 Dec 2026: "בכל מקום באתר או באפליקציה
 * ... שאם יש מקום שצריך להיטען או לחכות שיעלה אז שיהיה סקלטון מסודר").
 *
 * Wherever a visitor waits, the page draws what it is about to show, in shimmer, at its
 * real size, so nothing jumps when it lands. Never a "טוען..." line, a spinner in a content
 * area, or a blank gap. One shimmer for the whole site: the colours of the annual plan's
 * skeleton (AnnualPlan.jsx) on the `shimmer` keyframes of global.css. `dark` is the white
 * alpha version for the dark booking card and the photo viewers.
 */
import { useState } from 'react';
import { RADIUS } from '../../website/theme.js';
import SkeletonCard from './SkeletonCard.jsx';

export const SK_LIGHT = 'linear-gradient(90deg,#ECEAF8 25%,#F5F3FF 50%,#ECEAF8 75%)';
export const SK_DARK = 'linear-gradient(90deg,rgba(255,255,255,0.06) 25%,rgba(255,255,255,0.16) 50%,rgba(255,255,255,0.06) 75%)';

/** The one block. `delay` staggers a row so it does not pulse as a single slab. */
export function Sk({ w = '100%', h = 14, r = 8, dark = false, delay = 0, inline = false, style = {} }) {
  /* `inline`: a span, for a label inside a button or a line inside a paragraph */
  const Tag = inline ? 'span' : 'div';
  return (
    <Tag aria-hidden="true" style={{
      display: inline ? 'inline-block' : undefined, verticalAlign: inline ? 'middle' : undefined,
      width: w, height: h, borderRadius: r, flexShrink: 0,
      background: dark ? SK_DARK : SK_LIGHT, backgroundSize: '400% 100%',
      animation: `shimmer 1.6s ease-in-out ${delay}s infinite`,
      ...style,
    }} />
  );
}

/** Marks a skeleton for screen readers: one "loading" instead of a pile of empty boxes. */
const busy = { role: 'status', 'aria-busy': 'true', 'aria-label': 'Loading' };

/** A trip page's departures while the dates come in (ExpeditionDetail, IsraelDetail): the
    month pills, then departure rows of the same frame (date and its length, the seats badge,
    the button). */
export function SkDepartures({ isMobile = false, rows = 3, months = true }) {
  return (
    <div {...busy}>
      {months && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', overflow: 'hidden' }}>
          {[92, 104, 86, 98, 90].map((w, i) => <Sk key={i} w={w} h={38} r={RADIUS.full} delay={i * 0.1} />)}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{
            display: isMobile ? 'flex' : 'grid', justifyContent: isMobile ? 'space-between' : undefined,
            gridTemplateColumns: '1fr 1fr 1fr', alignItems: 'center', gap: '10px',
            border: '1px solid #E9E7F3', borderRadius: RADIUS.lg, background: '#fff',
            padding: isMobile ? '14px 16px' : '12px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
            opacity: Math.max(0.5, 1 - i * 0.18),
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <Sk w={isMobile ? 96 : 128} h={16} delay={i * 0.1} />
              <Sk w={isMobile ? 64 : 82} h={11} delay={i * 0.1} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center' }}><Sk w={76} h={24} r={999} delay={i * 0.1} /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Sk w={isMobile ? 84 : 112} h={isMobile ? 38 : 44} r={RADIUS.full} delay={i * 0.1} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The call times of a day (BookingWidget): the grid of four the times arrive in. */
export function SkTimes({ n = 8 }) {
  return (
    <div {...busy}>
      <div style={{ display: 'flex', justifyContent: 'center', margin: '0 0 10px' }}><Sk dark w={86} h={11} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px' }}>
        {Array.from({ length: n }, (_, i) => <Sk key={i} dark h={40} r={RADIUS.md} delay={(i % 4) * 0.08} />)}
      </div>
    </div>
  );
}

/** An article while its text comes in (blog posts, the training guide, gear articles): the
    photo, the title, and paragraphs at the reading width. */
export function SkArticle({ isMobile = typeof window !== 'undefined' && window.innerWidth < 768, header = true }) {
  return (
    <div {...busy} style={{ minHeight: '100vh', background: '#fff' }}>
      {header && <SkHeader isMobile={isMobile} />}
      <Sk h={isMobile ? 260 : 420} r={0} />
      <div style={{ maxWidth: '760px', margin: '0 auto', padding: isMobile ? '28px 5%' : '44px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <Sk w="28%" h={12} />
        <Sk w="86%" h={isMobile ? 26 : 34} r={10} />
        <Sk w="54%" h={isMobile ? 26 : 34} r={10} style={{ marginBottom: '14px' }} />
        {[100, 96, 92, 98, 64, 0, 100, 94, 97, 72].map((w, i) => (
          w ? <Sk key={i} w={`${w}%`} h={14} delay={(i % 5) * 0.06} /> : <div key={i} style={{ height: '10px' }} />
        ))}
      </div>
    </div>
  );
}

/** Review cards (ReviewsSection): a face, a name, the stars, a few lines. */
export function SkReviews({ n = 3, isMobile = false }) {
  return (
    <div {...busy} style={{ maxWidth: '1280px', margin: '0 auto', padding: isMobile ? '40px 5%' : '64px 5%' }}>
      <Sk w={isMobile ? '60%' : '32%'} h={isMobile ? 26 : 34} r={10} style={{ margin: '0 auto 28px' }} />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : `repeat(${n}, 1fr)`, gap: '16px' }}>
        {Array.from({ length: isMobile ? 1 : n }, (_, i) => (
          <div key={i} style={{ background: '#fff', borderRadius: RADIUS['2xl'], border: '1px solid #ECEAF8', padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Sk w={44} h={44} r="50%" delay={i * 0.1} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <Sk w="48%" h={14} delay={i * 0.1} />
                <Sk w="34%" h={11} delay={i * 0.1} />
              </div>
            </div>
            {[100, 94, 88, 60].map((w, j) => <Sk key={j} w={`${w}%`} h={13} delay={i * 0.1} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A section of trip cards still on its way (the home page below the fold): its title and a
    row of the cards it holds, so the footer does not show first and then get pushed away. */
export function SkCardsSection({ isMobile = typeof window !== 'undefined' && window.innerWidth < 768, n = 3 }) {
  return (
    <div {...busy} style={{ maxWidth: '1280px', margin: '0 auto', padding: isMobile ? '48px 5%' : '80px 5%' }}>
      <Sk w={isMobile ? '64%' : '36%'} h={isMobile ? 28 : 38} r={10} style={{ margin: '0 auto 12px' }} />
      <Sk w={isMobile ? '80%' : '46%'} h={14} style={{ margin: '0 auto 32px' }} />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : `repeat(${n}, 1fr)`, gap: '20px' }}>
        {Array.from({ length: isMobile ? 1 : n }, (_, i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );
}

/** The header bar's shape: the logo, the menu (on a computer) and the button. */
export function SkHeader({ isMobile = typeof window !== 'undefined' && window.innerWidth < 768 }) {
  return (
    <div style={{ height: 80, boxSizing: 'border-box', borderBottom: '1px solid #ECEAF8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 5%', background: '#fff' }}>
      <Sk w={isMobile ? 110 : 150} h={isMobile ? 34 : 42} r={10} />
      {!isMobile && <div style={{ display: 'flex', gap: '22px' }}>{[70, 84, 64, 76, 90].map((w, i) => <Sk key={i} w={w} h={14} delay={i * 0.08} />)}</div>}
      <Sk w={isMobile ? 40 : 132} h={isMobile ? 40 : 44} r={RADIUS.full} />
    </div>
  );
}

/** A page whose code is still on its way: the header bar, the hero, and the first cards.
    The first visit of a page with a pre-hero keeps that pre-hero (main.jsx BootFallback). */
export function SkPage({ isMobile = typeof window !== 'undefined' && window.innerWidth < 768 }) {
  return (
    <div {...busy} style={{ minHeight: '100vh', background: '#fff' }}>
      <SkHeader isMobile={isMobile} />
      <Sk h={isMobile ? 300 : 460} r={0} />
      <SkCardsSection isMobile={isMobile} />
    </div>
  );
}

/** The waitlist window before its code is in (WaitlistDialog): the same dark panel, a sheet
    from the bottom on a phone and a centred card on a computer, with its title, fields and
    button in shimmer. */
export function SkDialog({ fields = 3, isMobile = typeof window !== 'undefined' && window.innerWidth < 768 }) {
  return (
    <div {...busy} style={{ position: 'fixed', inset: 0, zIndex: 10000 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(17,15,31,0.6)' }} />
      <div style={{
        position: 'absolute', boxSizing: 'border-box', background: 'linear-gradient(135deg, #1e1b4b, #2d1b69)',
        display: 'flex', flexDirection: 'column', gap: '12px',
        ...(isMobile
          ? { left: 0, right: 0, bottom: 0, borderRadius: '24px 24px 0 0', padding: '8px 18px calc(22px + env(safe-area-inset-bottom, 0px))' }
          : { top: '50%', left: '50%', width: 'min(440px, 92vw)', transform: 'translate(-50%, -50%)', borderRadius: RADIUS.xl, padding: '24px 28px 28px' }),
      }}>
        {isMobile && <div style={{ width: '44px', height: '5px', borderRadius: '9px', background: 'rgba(255,255,255,0.3)', margin: '4px auto 0' }} />}
        <Sk dark w="66%" h={22} r={10} style={{ marginTop: '6px' }} />
        <Sk dark w="88%" h={13} style={{ marginBottom: '6px' }} />
        {Array.from({ length: fields }, (_, i) => <Sk key={i} dark h={48} r={10} delay={i * 0.08} />)}
        <Sk dark h={50} r={RADIUS.full} style={{ marginTop: '6px' }} />
      </div>
    </div>
  );
}

/** A thin line along the top of the window while the next page is on its way. The site keeps
    the current page on screen during the wait (React Router runs every move as a transition,
    and openPost in blogContent.js does so on purpose), so without it a click looked like
    nothing happened. Shown only after 150ms, so a quick move shows nothing. `on` comes from
    NavProgress in main.jsx. */
export function SkNavLine({ on }) {
  return (
    <div aria-hidden="true" style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: '3px', zIndex: 100000, pointerEvents: 'none',
      opacity: on ? 1 : 0, transition: on ? 'opacity 0.2s ease 0.15s' : 'opacity 0.2s ease',
      background: 'linear-gradient(90deg, rgba(109,40,217,0.15) 25%, #6D28D9 50%, rgba(109,40,217,0.15) 75%)',
      backgroundSize: '400% 100%', animation: 'shimmer 1.2s linear infinite',
    }} />
  );
}

/** A photo in a full-screen viewer: until it is in, the image holds a photo's frame in dark
    shimmer, so the viewer is never an empty black screen while a large photo comes in. */
export function ViewerImg({ src, style, onLoad, ...rest }) {
  const [done, setDone] = useState(null);   // the address that has finished
  const loading = done !== src;
  return (
    <img
      {...rest}
      src={src}
      onLoad={e => { setDone(src); onLoad?.(e); }}
      onError={() => setDone(src)}
      style={{
        ...style,
        ...(loading ? {
          width: 'min(1100px, 86vw)', aspectRatio: '4 / 3', maxHeight: '80vh',
          background: SK_DARK, backgroundSize: '400% 100%', animation: 'shimmer 1.6s ease-in-out infinite',
        } : null),
      }}
    />
  );
}
