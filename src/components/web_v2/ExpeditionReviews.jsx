/**
 * ExpeditionReviews.jsx - real Google reviews on an expedition page (owner, 12 Dec 2026).
 * A slider right after the dates: three cards in view with arrows on desktop, a swipe on a phone
 * (owner, 12 Dec 2026: more reviews in a slider, heading in the same font as the rest of the page).
 * Text as on Google with spelling lightly fixed; "קראו עוד" opens the rest in place.
 * Also exports RatingPill, the small "5.0 · 305 ביקורות בגוגל" line for the hero.
 */
import { useEffect, useRef, useState } from 'react';
import { scrollerProps } from '../../website/a11y.js';
import { COLOR } from '../../website/theme.js';
import { useGoogleRating } from '../../website/useGoogleRating.js';
import { ratingText } from '../../data/googleRating.js';
import { GOOGLE_REVIEWS_URL } from '../../data/googleReviews.js';

const CUT = { mobile: 200, desktop: 240 };
const LINES = 5;

function GoogleG({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

const Stars = ({ n = 5, size = 16 }) => (
  <span role="img" aria-label={`${n} כוכבים`} style={{ color: '#E8A400', fontSize: `${size}px`, letterSpacing: '2px', lineHeight: 1 }}>
    {'★'.repeat(n)}
  </span>
);

/* Cut at a word, never mid-word; the full text is one tap away. */
const cut = (text, n) => (text.length <= n ? text : text.slice(0, text.slice(0, n).lastIndexOf(' ')) + '…');

function Card({ review, isMobile, flex }) {
  const [open, setOpen] = useState(false);
  const limit = isMobile ? CUT.mobile : CUT.desktop;
  const long = review.text.length > limit;
  return (
    <div style={{
      flex, scrollSnapAlign: 'start',
      background: '#fff', border: '1px solid #ECEAF8', borderRadius: '16px', padding: '22px',
      display: 'flex', flexDirection: 'column', gap: '12px', boxSizing: 'border-box',
      boxShadow: '0 2px 16px rgba(10,8,24,0.05)', direction: 'rtl',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div aria-hidden="true" style={{
            width: '40px', height: '40px', borderRadius: '50%', background: COLOR.primary, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px', flexShrink: 0,
          }}>{review.name[0].toUpperCase()}</div>
          <div>
            <div dir="auto" style={{ fontWeight: 700, fontSize: '15px', color: '#0A0818', textAlign: 'right' }}>{review.name}</div>
            <div style={{ fontSize: '13px', color: '#6B6B8A' }}>ביקורת בגוגל</div>
          </div>
        </div>
        <GoogleG />
      </div>
      <Stars n={review.rating || 5} />
      {/* Every closed card is the same height (owner, 13 Dec 2026: the review cards should be
          uniform): the text takes exactly LINES lines, and the "קראו עוד" row is kept even on a
          short review, so a short one no longer makes a shorter card. */}
      <p style={open ? {
        margin: 0, fontSize: '15px', lineHeight: 1.7, color: '#3D3B5A', maxHeight: '340px', overflowY: 'auto',
      } : {
        margin: 0, fontSize: '15px', lineHeight: 1.7, color: '#3D3B5A',
        height: `${1.7 * LINES}em`, overflow: 'hidden',
        display: '-webkit-box', WebkitLineClamp: LINES, WebkitBoxOrient: 'vertical',
      }}>
        {open ? review.text : cut(review.text, limit)}
      </p>
      <div style={{ minHeight: '32px', display: 'flex' }}>
        {long && (
          <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
            style={{
              alignSelf: 'flex-start', background: 'none', border: 0, padding: '6px 0', minHeight: '32px',
              color: COLOR.primary, font: "700 14px 'Ploni', sans-serif", cursor: 'pointer',
            }}>
            {open ? 'פחות' : 'קראו עוד'}
          </button>
        )}
      </div>
    </div>
  );
}

export function RatingPill({ href, isMobile }) {
  const google = useGoogleRating();
  return (
    <a href={href} {...(href.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '8px', direction: 'rtl',
        background: 'rgba(255,255,255,0.95)', color: '#0A0818', textDecoration: 'none',
        padding: isMobile ? '8px 14px' : '9px 16px', minHeight: '40px', boxSizing: 'border-box',
        borderRadius: '999px', fontFamily: "'Ploni', sans-serif", fontSize: '14px', fontWeight: 700,
        textShadow: 'none', boxShadow: '0 4px 18px rgba(0,0,0,0.18)',
      }}>
      <GoogleG size={18} />
      <span>{ratingText(google.rating)}</span>
      <Stars size={14} />
      <span style={{ color: '#4B4869', fontWeight: 400 }}>{`${google.count.toLocaleString('en-US')} ביקורות בגוגל`}</span>
    </a>
  );
}

export default function ExpeditionReviews({ reviews, subtitle, isMobile }) {
  const google = useGoogleRating();
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const n = reviews?.length || 0;
  const gap = isMobile ? 12 : 20;
  const perView = Math.min(3, n);

  /* RTL scroller: scrollLeft is 0 at the first card and goes negative toward the last one. */
  const readEdge = () => {
    const el = track.current;
    if (!el) return;
    const x = Math.abs(el.scrollLeft);
    setEdge({ start: x < 4, end: x + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => { readEdge(); }, [n, isMobile]);
  const step = (dir) => {
    const el = track.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    el.scrollBy({ left: -dir * (card.offsetWidth + gap), behavior: 'smooth' });
  };

  if (!n) return null;
  const arrows = !isMobile && n > perView;
  const arrowStyle = (off) => ({
    width: '44px', height: '44px', borderRadius: '50%', border: `1.5px solid ${off ? '#DDDAF0' : COLOR.primary}`,
    background: '#fff', color: off ? '#B9B6D3' : COLOR.primary, cursor: off ? 'default' : 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', lineHeight: 1, padding: 0,
  });

  return (
    <section id="reviews" style={{ padding: isMobile ? '48px 0' : '72px 0', scrollMarginTop: '90px', direction: 'rtl' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: '28px' }}>
        <div>
          <span style={{
            fontSize: '14px', fontWeight: 700, color: COLOR.primary,
            display: 'block', marginBottom: '6px',
          }}>
            ביקורות בגוגל
          </span>
          <h2 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: 'clamp(26px, 3.5vw, 32px)', fontWeight: 700,
            color: '#0A0818', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.1,
          }}>
            {`${ratingText(google.rating)} בגוגל, מתוך ${google.count.toLocaleString('en-US')} ביקורות`}
          </h2>
          {subtitle && (
            <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14.5px', fontWeight: 300, color: '#6B6B8A', margin: '10px 0 0', lineHeight: 1.6 }}>
              {subtitle}
            </p>
          )}
        </div>
        {arrows && (
          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
            <button type="button" aria-label="הביקורת הקודמת" disabled={edge.start} onClick={() => step(-1)} style={arrowStyle(edge.start)}>→</button>
            <button type="button" aria-label="הביקורת הבאה" disabled={edge.end} onClick={() => step(1)} style={arrowStyle(edge.end)}>←</button>
          </div>
        )}
      </div>

      <style>{'.reviews-track::-webkit-scrollbar{display:none;}'}</style>
      <div ref={track} className="reviews-track" onScroll={readEdge} {...scrollerProps('Google reviews')} style={{
        display: 'flex', gap: `${gap}px`, overflowX: 'auto', scrollSnapType: 'x mandatory',
        WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none', alignItems: 'flex-start',
        ...(isMobile
          ? { margin: '0 -5vw', padding: '2px 5vw 16px', scrollPaddingInline: '5vw' }
          : { padding: '2px 0 16px' }),
        marginBottom: isMobile ? undefined : '-16px',
      }}>
        {reviews.map((r, i) => (
          <Card key={i} review={r} isMobile={isMobile}
            flex={isMobile ? '0 0 82%' : `0 0 calc((100% - ${gap * (perView - 1)}px) / ${perView})`} />
        ))}
      </div>

      {isMobile && n > 1 && (
        <div style={{ fontSize: '13px', color: '#6B6B8A', textAlign: 'center', marginTop: '4px' }}>← החליקו לביקורת הבאה</div>
      )}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: isMobile ? '16px' : '28px' }}>
        <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: isMobile ? '100%' : undefined,
          minHeight: '48px', padding: '0 28px', border: `1.5px solid ${COLOR.primary}`, borderRadius: '999px', boxSizing: 'border-box',
          fontFamily: "'Ploni', sans-serif", fontWeight: 700, fontSize: '15px', color: COLOR.primary, textDecoration: 'none',
        }}>
          <GoogleG size={18} /> לכל הביקורות בגוגל ←
        </a>
      </div>
    </section>
  );
}
