/**
 * VideoTestimonials.jsx — Kilimanjaro climber video testimonials
 * Portrait cards (9:16) · slider with arrows on desktop, swipe on a phone · YouTube modal
 * (owner, 12 Dec 2026: the section looked weak. Sharper portrait covers from YouTube's own
 *  9:16 frame instead of the blurry 4:3 thumbnail with black bars, four cards in view with
 *  arrows like the Google reviews slider, and no repeated "קילימנג׳רו" line under every name.)
 */

import { scrollerProps } from '../../website/a11y.js';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { COLOR, RADIUS, EASING } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { Analytics } from '../../utils/analytics.js';
import { SK_DARK } from './Skeleton.jsx';

export const KILI_TESTIMONIALS = [
  { id: 'k4F_rx8JBWk', name: 'צחי',   pos: 'center top' },
  { id: 'q3MCC6fmytI', name: 'אהוד',  pos: 'center 25%' },
  { id: '0yWZHR7XHkk', name: 'אביטל', pos: 'center 20%' },
  { id: 'xIisavnAoTY', name: 'אבי',   pos: 'center top' },
  { id: 't0nRH2LODw8', name: 'נתנאל', pos: 'center 30%' },
  { id: '9SsFVN-lTGQ', name: 'טניה',  pos: 'center 15%' },
  { id: 'rD-bUmCphjY', name: 'בוריס', pos: 'center 55%' },
  { id: 'j0zIBWzrBto', name: 'מאיה',  pos: 'center 15%' },
];

function PlayIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="24" fill="rgba(0,0,0,0.48)" />
      <circle cx="24" cy="24" r="23" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
      <polygon points="19,15 37,24 19,33" fill="white" />
    </svg>
  );
}

function VideoCard({ video, onClick, flex }) {
  const [hov, setHov] = useState(false);
  /* YouTube's portrait frame (oar2) fills a 9:16 card sharply; the old 4:3 thumbnail
     had black bars and a burned-in title. Fall back to it if a video has no portrait frame. */
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${video.id}/oar2.jpg`);
  const [portrait, setPortrait] = useState(true);
  const toOldCover = () => { if (portrait) { setPortrait(false); setThumb(`https://img.youtube.com/vi/${video.id}/hqdefault.jpg`); } };

  return (
    <div
      onClick={() => { onClick(video); Analytics.clickCTA('video_testimonial', 'kilimanjaro'); }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        flex,
        borderRadius: RADIUS.xl,
        overflow: 'hidden',
        cursor: 'pointer',
        transform: hov ? 'translateY(-4px) scale(1.02)' : 'none',
        boxShadow: hov
          ? '0 20px 48px rgba(0,0,0,0.22)'
          : '0 4px 16px rgba(0,0,0,0.10)',
        transition: `all 0.25s ${EASING.out}`,
        scrollSnapAlign: 'start',
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '9/16', overflow: 'hidden', background: '#0A0818' }}>
        <img
          loading="lazy"
          src={thumb}
          alt={video.name}
          onError={toOldCover}
          /* YouTube answers a missing portrait frame with a small grey placeholder, not an error */
          onLoad={(e) => { const im = e.currentTarget; if (portrait && im.naturalHeight <= im.naturalWidth) toOldCover(); }}
          style={{
            width: '100%', height: '100%',
            objectFit: 'cover',
            objectPosition: portrait ? 'center' : video.pos,
            display: 'block',
          }}
        />
        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.05) 50%, transparent 100%)',
        }} />
        {/* Play button */}
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          opacity: hov ? 1 : 0.82,
          transition: `opacity 0.2s`,
        }}>
          <PlayIcon />
        </div>
        {/* Name + destination */}
        <div style={{
          position: 'absolute', bottom: '14px', right: '14px', left: '14px',
          direction: 'rtl',
        }}>
          <p style={{
            margin: 0,
            fontFamily: "'Ploni', sans-serif",
            fontSize: '15px',
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: '-0.2px',
          }}>
            {video.name}
          </p>
          <p style={{
            margin: '3px 0 0',
            fontFamily: "'Ploni', sans-serif",
            fontSize: '12px',
            color: 'rgba(255,255,255,0.8)',
          }}>
            צפו בסרטון ▶
          </p>
        </div>
      </div>
    </div>
  );
}

function Modal({ video, onClose }) {
  if (!video) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.88)',
        zIndex: 9999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '340px',
          maxWidth: '90vw',
          borderRadius: RADIUS['2xl'],
          overflow: 'hidden',
          boxShadow: '0 32px 80px rgba(0,0,0,0.6)',
          position: 'relative',
        }}
      >
        {/* the player's frame shimmers until YouTube draws over it (owner, 21 Dec 2026) */}
        <div style={{ aspectRatio: '9/16', position: 'relative', background: SK_DARK, backgroundSize: '400% 100%', animation: 'shimmer 1.6s ease-in-out infinite' }}>
          <iframe
            src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.name}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
          />
        </div>
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: '10px', left: '10px',
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'rgba(0,0,0,0.6)', border: 'none',
            color: 'white', fontSize: '16px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            lineHeight: 1,
          }}
          aria-label="סגור"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

/**
 * @param {number}  [limit]       – cap cards shown. undefined = all.
 * @param {string}  [seeAllHref]  – "see all" link when limit is set
 * @param {boolean} [darkBg]      – true for dark section background
 */
export default function VideoTestimonials({ limit, seeAllHref, darkBg = false, note }) {
  const { i18n } = useTranslation();
  const isEn = i18n.language !== 'he';
  const { isMobile } = useBreakpoint();
  const [active, setActive] = useState(null);
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const readEdge = () => {
    const el = track.current;
    if (!el) return;
    const x = Math.abs(el.scrollLeft);
    setEdge({ start: x < 4, end: x + el.clientWidth >= el.scrollWidth - 4 });
  };
  useEffect(() => { readEdge(); }, [isMobile]);
  /* Hebrew-only content (Hebrew videos, Israeli press, the Hebrew WhatsApp
     community): not shown on the English site (5 Nov 2026). */
  if (isEn) return null;

  const videos = limit ? KILI_TESTIMONIALS.slice(0, limit) : KILI_TESTIMONIALS;
  const textColor   = darkBg ? '#FFFFFF' : '#0A0818';
  const accentColor = darkBg ? COLOR.lighter : COLOR.primary;
  const gap = 14;
  /* Four in view on desktop, two and a bit on a phone so it is plain there is more. */
  const cardFlex = isMobile ? '0 0 44%' : `0 0 calc((100% - ${gap * 3}px) / 4)`;
  const step = (dir) => {
    const el = track.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    el.scrollBy({ left: -dir * (card.offsetWidth + gap), behavior: 'smooth' });
  };
  const arrowStyle = (off) => ({
    width: '44px', height: '44px', borderRadius: '50%', border: `1.5px solid ${off ? '#DDDAF0' : accentColor}`,
    background: '#fff', color: off ? '#B9B6D3' : accentColor, cursor: off ? 'default' : 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', lineHeight: 1, padding: 0,
  });

  return (
    <section
      id="testimonials"
      style={{
        padding: isMobile ? '48px 0' : '72px 0',
        background: darkBg ? 'linear-gradient(160deg,#0A0818,#1E1B4B)' : 'transparent',
        direction: 'rtl',
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: '28px', position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px' }}>
        <div>
        <span style={{
          fontSize: isEn ? '11px' : '14px', fontWeight: 700,
          color: accentColor,
          textTransform: isEn ? 'uppercase' : 'none', letterSpacing: isEn ? '2px' : 0,
          display: 'block', marginBottom: isEn ? '8px' : '6px',
        }}>
          {isEn ? 'Testimonials' : 'ממליצים'}
        </span>
        <h2 style={{
          fontFamily: "'Ploni', sans-serif",
          fontSize: 'clamp(26px, 3.5vw, 32px)',
          fontWeight: 700,
          color: textColor,
          letterSpacing: '-0.02em',
          margin: 0,
          lineHeight: 1.1,
        }}>
          {isEn ? 'What our Kilimanjaro climbers say' : 'מה אומרים אלה שכבר עלו לקילימנג׳רו'}
        </h2>
        {/* a line under the heading (the safari pages explain whose videos these are) */}
        {note && (
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14.5px', fontWeight: 300,
            color: darkBg ? 'rgba(255,255,255,0.7)' : '#6B6B8A', margin: '10px 0 0', lineHeight: 1.6 }}>
            {note}
          </p>
        )}
        </div>
        {!isMobile && !limit && videos.length > 4 && (
          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
            <button type="button" aria-label="הסרטון הקודם" disabled={edge.start} onClick={() => step(-1)} style={arrowStyle(edge.start)}>→</button>
            <button type="button" aria-label="הסרטון הבא" disabled={edge.end} onClick={() => step(1)} style={arrowStyle(edge.end)}>←</button>
          </div>
        )}
        {limit && seeAllHref && (
          <a
            href={seeAllHref}
            style={{
              position: 'absolute', bottom: 0, left: 0,
              fontSize: '14px', fontWeight: 700,
              color: accentColor,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              borderBottom: '1px solid',
              paddingBottom: '1px',
            }}
          >
            {isEn ? 'See all →' : 'לכל הסרטונים ←'}
          </a>
        )}
      </div>

      {/* Horizontal scroll */}
      <style>{'.video-track::-webkit-scrollbar{display:none;}'}</style>
      <div ref={track} className="video-track" onScroll={readEdge} {...scrollerProps('Video testimonials')} style={{
        display: 'flex',
        gap: `${gap}px`,
        overflowX: 'auto',
        padding: isMobile ? '4px 5vw 16px' : '4px 0 16px',
        ...(isMobile ? { margin: '0 -5vw', scrollPaddingInline: '5vw' } : {}),
        marginBottom: '-16px',   /* the shadow room is not extra space: every section ends the same (owner, 17 Nov 2026) */
        scrollSnapType: 'x mandatory',
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}>
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} onClick={setActive} flex={cardFlex} />
        ))}
      </div>

      <Modal video={active} onClose={() => setActive(null)} />
    </section>
  );
}
