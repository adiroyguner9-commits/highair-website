/**
 * PhotoGallery.jsx - the site's photo gallery. On a computer: one large photo and
 * four beside it in one rounded frame, with a button to all the photos (owner, 30 Dec
 * 2026, "gallery design 1" out of six; a gallery of fewer than five photos keeps the
 * three columns). On phones a mosaic (one large photo, four small, the last "+N"; the
 * snap carousel only when there are fewer than 3 photos). And a full-screen lightbox.
 * Used by: ExpeditionDetail (trip pages) and GallerySection (homepage), so the
 * two look and behave the same (owner, 24 Oct 2026).
 *
 * Props:
 *   images        – string[] (the originals; the lightbox opens these)
 *   orientations  – { [index]: 'landscape' | 'portrait' } known up front (from
 *                   galleryManifest.json); each photo is measured again on load
 *   thumbOf       – (src) => the lighter copy shown in the grid / carousel
 *   altPrefix     – the trip / section name, for the carousel's alt text
 *   altOf         – (index) => alt text (grid and lightbox)
 *   hint          – badge on the first phone card ("לחץ להגדלה")
 *   isRtl, isMobile
 *   mobileCarousel – trip pages: on phones, the swipe carousel of large photos
 *                   in place of the mosaic (owner, 13 Dec 2026), and the button to
 *                   all the photos under it (30 Dec 2026)
 */
import { tx } from '../../website/lang.js';
import { useState, useEffect, useRef } from 'react';
import { RADIUS } from '../../website/theme.js';
import MobilePhotoCarousel from './MobilePhotoCarousel.jsx';
import { SK_LIGHT, SK_DARK } from './Skeleton.jsx';

export default function PhotoGallery({ images, orientations = {}, thumbOf = src => src, altPrefix = '', altOf = i => `${altPrefix} ${i + 1}`.trim(), hint, isRtl, isMobile, mobileCarousel = false }) {
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [measured, setMeasured] = useState({});
  const [loadedFull, setLoadedFull] = useState({});   // originals that have arrived, by index
  const touchStart = useRef(null);
  const orient = i => measured[i] || orientations[i];   // the loaded photo has the last word, as before

  /* The button to all the photos: on the last tile on a computer, under the swipe on a phone */
  const allButton = style => (
    <button type="button" className="gallery-all" onClick={() => setLightboxIdx(0)} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
      background: '#fff', color: '#0A0818', borderRadius: RADIUS.full, cursor: 'pointer',
      fontFamily: "'Ploni', sans-serif", fontSize: '16px', fontWeight: 600, lineHeight: 1.3, ...style,
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
      {isRtl ? `לכל ${images.length} התמונות` : tx("All {0} photos", [images.length])}
    </button>
  );

  /* Keyboard in the lightbox (Escape, arrows), and the page behind it does not scroll */
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = e => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft')  setLightboxIdx(i => (isRtl ? Math.min(i + 1, images.length - 1) : Math.max(i - 1, 0)));
      if (e.key === 'ArrowRight') setLightboxIdx(i => (isRtl ? Math.max(i - 1, 0) : Math.min(i + 1, images.length - 1)));
    };
    window.addEventListener('keydown', onKey);
    /* The photos on either side load before they are asked for: a phone on cellular
       took a second or two for each 200-400KB original, so a tap on the arrow seemed
       to do nothing and people tapped again and again (PostHog, Nov-Dec 2026: ~70
       rage clicks on these arrows, nearly all on phones). */
    [lightboxIdx + 1, lightboxIdx + 2, lightboxIdx - 1].forEach(i => {
      if (i < 0 || i >= images.length) return;
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => setLoadedFull(m => (m[i] ? m : { ...m, [i]: true }));
      im.src = images[i];
    });
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [lightboxIdx, isRtl, images.length]);

  return (
    <>
      {/* ── Phone: mosaic or swipe / Computer: one large photo and four beside it ── */}
      {isMobile && images.length >= 3 && !mobileCarousel ? (
        /* Phone mosaic (owner, 17 Nov 2026, "בוא ננסה"): one large photo and up to four
           small ones, the last carrying "+N"; a tap opens the full-screen viewer at that
           photo. Five photos at a glance instead of one. Trip pages and the homepage alike. */
        (() => {
          const small = images.slice(1, 5);
          const more = images.length - 1 - small.length;
          const tile = (src, i, style, overlay) => (
            <button key={src} type="button" onClick={() => setLightboxIdx(i)}
              aria-label={altOf(i)}
              style={{ position: 'relative', padding: 0, border: 'none', overflow: 'hidden', cursor: 'zoom-in',
                       background: SK_LIGHT, backgroundSize: '400% 100%', animation: 'shimmer 1.6s ease-in-out infinite',
                       borderRadius: RADIUS.md, display: 'block', width: '100%', ...style }}>
              <img loading="lazy" decoding="async" src={thumbOf(src)} alt={altOf(i)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
              {overlay && (
                <span dir="ltr" style={{ position: 'absolute', inset: 0, background: 'rgba(10,8,24,0.55)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: "'Ploni', sans-serif", fontSize: '18px', fontWeight: 700 }}>
                  {overlay}
                </span>
              )}
            </button>
          );
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {tile(images[0], 0, { aspectRatio: '4/3', borderRadius: RADIUS.lg })}
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${small.length}, minmax(0, 1fr))`, gap: '6px' }}>
                {small.map((src, k) => tile(src, k + 1, { aspectRatio: '1/1' },
                  k === small.length - 1 && more > 0 ? `+${more}` : null))}
              </div>
            </div>
          );
        })()
      ) : isMobile ? (
        <div style={{ margin: '0 -5%' }}>
          <MobilePhotoCarousel
            images={images}
            altPrefix={altPrefix}
            onImageClick={i => setLightboxIdx(i)}
            thumbOf={thumbOf}
            hint={hint}
            isRtl={isRtl}
            cardHeight={mobileCarousel ? 340 : undefined}
          />
          {mobileCarousel && images.length >= 5 && (
            <div style={{ padding: '14px 5% 0' }}>
              {allButton({ width: '100%', padding: '12px 18px', border: '1.5px solid #E2DDF5' })}
            </div>
          )}
        </div>
      ) : images.length >= 5 ? (
        <div style={{
          display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gridTemplateRows: 'repeat(2, clamp(170px, 18vw, 250px))', gap: '10px',
          borderRadius: '22px', overflow: 'hidden', position: 'relative',
        }}>
          {images.slice(0, 5).map((src, i) => (
            <button key={src} type="button" onClick={() => setLightboxIdx(i)} aria-label={altOf(i)}
              style={{
                gridRow: i === 0 ? 'span 2' : undefined,
                position: 'relative', overflow: 'hidden', padding: 0, border: 'none', cursor: 'zoom-in', minWidth: 0,
                /* the tile shimmers until its photo covers it (owner, 21 Dec 2026) */
                background: SK_LIGHT, backgroundSize: '400% 100%', animation: `shimmer 1.6s ease-in-out ${i * 0.1}s infinite`,
              }}>
              {/* the large tile is wider than the 760px copy, so it takes the original */}
              <img className="gallery-tile" loading="lazy" decoding="async" src={i === 0 ? src : thumbOf(src)} alt={altOf(i)}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
            </button>
          ))}
          {allButton({ position: 'absolute', insetInlineEnd: '16px', bottom: '16px', padding: '9px 18px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.2)' })}
        </div>
      ) : (
        /* ── Computer, fewer than five photos: three columns ── */
        <div style={{ columnCount: 3, columnGap: '10px' }}>
          {images.map((src, i) => {
            const ratio = orient(i) === 'portrait' ? '3/4' : '4/3';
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
                  /* the tile shimmers until its photo covers it (owner, 21 Dec 2026) */
                  background: SK_LIGHT, backgroundSize: '400% 100%',
                  animation: `shimmer 1.6s ease-in-out ${(i % 3) * 0.1}s infinite`,
                }}
                onMouseEnter={e => e.currentTarget.querySelector('div')?.style && (e.currentTarget.querySelector('div').style.opacity = '1')}
                onMouseLeave={e => e.currentTarget.querySelector('div')?.style && (e.currentTarget.querySelector('div').style.opacity = '0')}
              >
                <img
                  loading="lazy"
                  src={thumbOf(src)}
                  alt={altOf(i)}
                  decoding="async"
                  style={{
                    width: '100%', height: '100%',
                    objectFit: 'cover', objectPosition: 'center',
                    display: 'block', transition: 'transform 0.3s ease',
                  }}
                  onLoad={e => {
                    const { naturalWidth: w, naturalHeight: h } = e.target;
                    setMeasured(prev => ({ ...prev, [i]: w >= h ? 'landscape' : 'portrait' }));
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

      {/* Lightbox */}
      {lightboxIdx !== null && (() => {
        const hasPrev = lightboxIdx > 0;
        const hasNext = lightboxIdx < images.length - 1;
        const goPrev  = () => setLightboxIdx(i => Math.max(i - 1, 0));
        const goNext  = () => setLightboxIdx(i => Math.min(i + 1, images.length - 1));
        const btnStyle = {
          background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
          width: isMobile ? '52px' : '48px', height: isMobile ? '52px' : '48px', fontSize: '26px', color: '#fff', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'absolute', zIndex: 2,
          touchAction: 'manipulation', transition: 'opacity 0.2s',
        };
        // In RTL: left = next, right = prev (reading direction flipped)
        const leftAction  = isRtl ? goNext : goPrev;
        const rightAction = isRtl ? goPrev : goNext;
        const leftArrow   = isRtl ? '›' : '‹';
        const rightArrow  = isRtl ? '‹' : '›';
        const leftOn      = isRtl ? hasNext : hasPrev;
        const rightOn     = isRtl ? hasPrev : hasNext;
        const ready       = !!loadedFull[lightboxIdx];
        /* At the first or last photo the arrow stays, dimmed and inactive: it used to vanish,
           so the next tap landed on the dark backdrop and closed the viewer. */
        const arrow = (side, on, action, label, glyph) => (
          <button type="button"
            onClick={e => { e.stopPropagation(); if (on) action(); }}
            aria-label={label} aria-disabled={!on}
            style={{ ...btnStyle, [side]: isMobile ? '8px' : '24px', opacity: on ? 1 : 0.3, cursor: on ? 'pointer' : 'default' }}>
            {glyph}
          </button>
        );
        /* A swipe moves to the next or previous photo on a phone, the way a photo app does.
           In Hebrew the next photo comes in from the left, so a swipe to the right moves on. */
        const onTouchStart = e => { const t = e.touches[0]; touchStart.current = { x: t.clientX, y: t.clientY }; };
        const onTouchEnd = e => {
          const s0 = touchStart.current; touchStart.current = null;
          if (!s0) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
          if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
          const forward = isRtl ? dx > 0 : dx < 0;
          if (forward) goNext(); else goPrev();
        };
        return (
          <div
            onClick={() => setLightboxIdx(null)}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            role="dialog" aria-modal="true"
            style={{
              position: 'fixed', inset: 0, zIndex: 9999,
              background: 'rgba(0,0,0,0.92)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '20px', touchAction: 'pan-y pinch-zoom',
            }}
          >
            {arrow('left', leftOn, leftAction, isRtl ? 'התמונה הבאה' : tx("Previous photo"), leftArrow)}
            {/* Until the full photo arrives, the photo's own frame shimmers in its place, never a
                spinner (owner, 21 Dec 2026) */}
            {!ready && (
              <span aria-hidden="true" style={{
                position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                width: orient(lightboxIdx) === 'portrait' ? 'min(64vh, 86vw)' : 'min(1100px, 86vw)',
                aspectRatio: orient(lightboxIdx) === 'portrait' ? '3 / 4' : '4 / 3', maxHeight: '86vh',
                borderRadius: RADIUS.xl, pointerEvents: 'none',
                background: SK_DARK, backgroundSize: '400% 100%', animation: 'shimmer 1.6s ease-in-out infinite',
              }} />
            )}
            <img
              key={lightboxIdx}
              src={images[lightboxIdx]}
              alt={altOf(lightboxIdx)}
              onClick={e => e.stopPropagation()}
              onLoad={() => setLoadedFull(m => (m[lightboxIdx] ? m : { ...m, [lightboxIdx]: true }))}
              style={{
                maxWidth: '100%', maxHeight: '90vh',
                borderRadius: RADIUS.xl,
                boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
                objectFit: 'contain',
                opacity: ready ? 1 : 0, transition: 'opacity 0.2s',
              }}
            />
            {arrow('right', rightOn, rightAction, isRtl ? 'התמונה הקודמת' : tx("Next photo"), rightArrow)}
            {/* Close */}
            <button onClick={() => setLightboxIdx(null)} aria-label={isRtl ? 'סגירה' : tx("Close")} style={{
              ...btnStyle, width: '40px', height: '40px', fontSize: '18px',
              top: '16px', right: '16px',
            }}>✕</button>
            {/* Counter — always LTR so numbers don't flip */}
            <div style={{
              position: 'absolute', bottom: '20px', direction: 'ltr',
              background: 'rgba(255,255,255,0.15)', borderRadius: '20px',
              padding: '6px 16px', color: '#fff', fontSize: '14px',
              fontFamily: "'Ploni', sans-serif",
            }}>
              {lightboxIdx + 1} / {images.length}
            </div>
          </div>
        );
      })()}
    </>
  );
}
