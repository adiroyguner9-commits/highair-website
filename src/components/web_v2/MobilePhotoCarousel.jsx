/**
 * MobilePhotoCarousel.jsx
 * Reusable full-width snap-scroll carousel for mobile galleries.
 * Used in: ExpeditionDetail, IsraelDetail
 *
 * Smart per-image rendering:
 *   Landscape → object-fit:cover  (fills card, tiny side-crop, zero bars)
 *   Portrait  → object-fit:contain + blurred backdrop (zero cropping, zero bars)
 *
 * Props:
 *   images        – string[]
 *   altPrefix     – string
 *   onImageClick  – (idx) => void
 *   thumbOf       – (src) => the lighter copy to show in the slide (the tap
 *                   still opens the original); defaults to the original
 *   hint          – string   (badge on first card; pass "" to hide)
 *   isRtl         – boolean
 */

import { scrollerProps } from '../../website/a11y.js';
import { tx } from '../../website/lang.js';
import i18n from '../../i18n.js';
import { useState, useRef } from 'react';
import { RADIUS } from '../../website/theme.js';
import CarouselDot from './CarouselDot.jsx';

const CARD_HEIGHT = 280; // px — fixed for all cards

export default function MobilePhotoCarousel({ images, altPrefix = '', onImageClick, hint, isRtl = false, thumbOf = src => src, cardHeight = CARD_HEIGHT }) {
  const [activeIdx, setActiveIdx]             = useState(0);
  const [imgOrientations, setImgOrientations] = useState({}); // 'landscape' | 'portrait'
  /* Slides up to here have their photo. The rest wait until they are next: in a
     side-scrolling row the browser's own lazy loading took all of them at once
     (Kilimanjaro: 13 photos, 1.5MB, for a visitor who may never swipe). */
  const [reach, setReach]                     = useState(1);
  const carouselRef = useRef(null);

  const hintLabel = hint !== undefined ? hint : (isRtl ? 'לחץ להגדלה' : tx("Tap to zoom"));

  const handleScroll = e => {
    const el  = e.currentTarget;
    const cardW = el.offsetWidth * 0.88 + 12;
    const idx = Math.round(Math.abs(el.scrollLeft) / cardW);
    setActiveIdx(Math.max(0, Math.min(idx, images.length - 1)));
    setReach(r => Math.max(r, idx + 1));
  };

  const scrollToIdx = i => {
    const el = carouselRef.current;
    if (!el) return;
    const cardW = el.offsetWidth * 0.88 + 12;
    el.scrollTo({ left: isRtl ? -(i * cardW) : i * cardW, behavior: 'smooth' });
    setActiveIdx(i);
    setReach(r => Math.max(r, i + 1));
  };

  return (
    <div style={{ position: 'relative' }}>

      {/* ── Scrollable track ── */}
      <div
        ref={carouselRef}
        {...scrollerProps('Photos')}
        onScroll={handleScroll}
        style={{
          display:                 'flex',
          gap:                     '12px',
          direction:               isRtl ? 'rtl' : 'ltr',
          overflowX:               'auto',
          scrollSnapType:          'x mandatory',
          scrollBehavior:          'smooth',
          scrollbarWidth:          'none',
          msOverflowStyle:         'none',
          WebkitOverflowScrolling: 'touch',
          paddingLeft:             '5%',
          paddingRight:            '5%',
          paddingBottom:           '4px',
        }}
      >
        {images.map((src, i) => {
          const orient    = imgOrientations[i];          // 'landscape' | 'portrait' | undefined
          const isPortrait = orient === 'portrait';

          return (
            <div
              key={src + i}
              onClick={() => onImageClick?.(i)}
              style={{
                flex:            '0 0 88%',
                scrollSnapAlign: 'center',
                borderRadius:    RADIUS.xl,
                overflow:        'hidden',
                height:          `${cardHeight}px`,
                cursor:          onImageClick ? 'zoom-in' : 'default',
                position:        'relative',
                boxShadow:       '0 4px 20px rgba(0,0,0,0.15)',
                background:      '#111',
              }}
            >
              {/* ── Blurred backdrop — only for portrait images ── */}
              {isPortrait && (
                <div style={{
                  position:   'absolute',
                  inset:      '-10px',
                  background: `url(${thumbOf(src)}) center/cover no-repeat`,
                  filter:     'blur(18px) brightness(0.55)',
                  transform:  'scale(1.05)',
                  zIndex:     0,
                }} />
              )}

              {/* ── Main image ── */}
              {i <= reach && <img
                loading="lazy"
                src={thumbOf(src)}
                alt={`${altPrefix} ${i + 1}`}
                decoding="async"
                onLoad={e => {
                  const { naturalWidth: w, naturalHeight: h } = e.target;
                  setImgOrientations(prev => ({
                    ...prev,
                    [i]: w >= h ? 'landscape' : 'portrait',
                  }));
                }}
                onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
                style={{
                  position:      'absolute',
                  inset:         0,
                  width:         '100%',
                  height:        '100%',
                  objectFit:     isPortrait ? 'contain' : 'cover',
                  objectPosition:'center',
                  display:       'block',
                  zIndex:        1,
                }}
              />}

              {/* ── Hint badge on first card ── */}
              {i === 0 && hintLabel && (
                <div style={{
                  position:       'absolute',
                  bottom:         '12px',
                  [isRtl ? 'right' : 'left']: '12px',
                  background:     'rgba(0,0,0,0.45)',
                  backdropFilter: 'blur(6px)',
                  borderRadius:   '20px',
                  padding:        '4px 10px',
                  color:          '#fff',
                  fontSize:       '11px',
                  fontFamily:     "'Ploni', sans-serif",
                  pointerEvents:  'none',
                  zIndex:         2,
                }}>
                  {hintLabel}
                </div>
              )}

              {/* ── Photo counter chip ── */}
              {images.length > 1 && (
                <div style={{
                  position:       'absolute',
                  top:            '12px',
                  [isRtl ? 'left' : 'right']: '12px',
                  background:     'rgba(0,0,0,0.45)',
                  backdropFilter: 'blur(6px)',
                  borderRadius:   '20px',
                  padding:        '3px 10px',
                  color:          '#fff',
                  fontSize:       '11px',
                  fontWeight:     600,
                  fontFamily:     "'Ploni', sans-serif",
                  pointerEvents:  'none',
                  direction:      'ltr',
                  zIndex:         2,
                }}>
                  {i + 1}/{images.length}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Dots — windowed (max 5 visible) so 12+ photos stay clean ── */}
      <div style={{
        display:        'flex',
        justifyContent: 'center',
        alignItems:     'center',
        marginTop:      '8px',
        direction:      'ltr',
      }}>
        {(() => {
          const MAX_DOTS = 5;
          const total = images.length;
          if (total <= MAX_DOTS) {
            return images.map((_, i) => (
              <CarouselDot
                key={i}
                onClick={() => scrollToIdx(i)}
                label={i18n.language !== 'he' ? tx("Photo {0}", [i + 1]) : `תמונה ${i + 1}`}
                width={activeIdx === i ? '20px' : '7px'}
                color={activeIdx === i ? '#6D28D9' : '#D1C9F0'}
                transition="all 0.25s ease"
              />
            ));
          }
          /* sliding window centred on the active dot */
          let start = Math.max(0, Math.min(activeIdx - Math.floor(MAX_DOTS / 2), total - MAX_DOTS));
          const visible = Array.from({ length: MAX_DOTS }, (_, k) => start + k);
          return visible.map(i => {
            const isActive = activeIdx === i;
            const isEdge = (i === visible[0] && i > 0) || (i === visible[MAX_DOTS - 1] && i < total - 1);
            return (
              <CarouselDot
                key={i}
                onClick={() => scrollToIdx(i)}
                label={i18n.language !== 'he' ? tx("Photo {0}", [i + 1]) : `תמונה ${i + 1}`}
                width={isActive ? '20px' : isEdge ? '5px' : '7px'}
                height={isActive ? '7px' : isEdge ? '5px' : '7px'}
                color={isActive ? '#6D28D9' : '#D1C9F0'}
                transition="all 0.25s ease"
              />
            );
          });
        })()}
      </div>

    </div>
  );
}
