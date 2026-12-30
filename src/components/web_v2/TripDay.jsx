/**
 * TripDay.jsx - what an opened day of a trip's programme shows (owner, 30 Dec 2026,
 * chose "design 5" out of six): the story with the day's photo beside it, a thin line,
 * the figures of the day, and where you sleep. On a phone the photo comes first and the
 * figures sit two by two. Used by ExpeditionDetail.
 *
 * A day without a photo we may show gives its text the full width. The photo is asked
 * for only once its day is opened, so a long programme costs nothing to load.
 */
import { useState } from 'react';
import { tx } from '../../website/lang.js';
import { RADIUS, EASING } from '../../website/theme.js';
import { dayFigures } from '../../website/dayFigures.js';
import { SK_LIGHT } from './Skeleton.jsx';

const FONT = "'Ploni', sans-serif";
const LABEL = { fontSize: '14px', color: '#7A7893', fontWeight: 400 };

const ICONS = {
  bus:    <><rect x="1" y="3" width="15" height="13" rx="2" /><path d="M16 8h4l3 3v5h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></>,
  plane:  <><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" /></>,
  home:   <><path d="m3 9.5 9-7 9 7V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 13 15 13 15 22" /></>,
  dining: <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6h5zm0 0v7" /></>,
};

function Line({ icon, label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '16px', lineHeight: 1.4, color: '#0A0818' }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: '3px' }}>{ICONS[icon]}</svg>
      <span>
        {label && <span style={{ color: '#7A7893', marginInlineEnd: '8px' }}>{label}</span>}
        <span style={{ fontWeight: 600 }}>{children}</span>
      </span>
    </div>
  );
}

export default function TripDay({ id, item, photo, alt = '', isOpen, isRtl, isMobile }) {
  /* Opened once = the photo stays, so closing and opening again does not flicker.
     State set while rendering, not in an effect: the photo is there on the first frame. */
  const [seen, setSeen] = useState(isOpen);
  if (isOpen && !seen) setSeen(true);
  const [failed, setFailed] = useState(false);
  const pic = !failed && photo;

  const label = {
    distance: isRtl ? 'מרחק' : tx("Distance"),
    walk:     isRtl ? 'זמן הליכה' : tx("Walking time"),
    length:   isRtl ? 'משך' : tx("Duration"),
    up:       isRtl ? 'עלייה' : tx("Ascent"),
    down:     isRtl ? 'ירידה' : tx("Descent"),
  };
  const figures = dayFigures(item);
  const paragraphs = String(item.desc || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const hasLines = item.travelTime || item.accommodation || item.meals;

  const story = (
    <div style={{ minWidth: 0 }}>
      {paragraphs.map((p, i) => (
        <p key={i} style={{ margin: i ? '10px 0 0' : 0, fontSize: '16px', lineHeight: 1.75, color: '#55536F' }}>{p}</p>
      ))}
      {figures.length > 0 && (
        <dl style={{
          margin: paragraphs.length ? '18px 0 0' : 0, paddingTop: paragraphs.length ? '16px' : 0,
          borderTop: paragraphs.length ? '1px solid #ECEAF8' : 'none',
          ...(isMobile
            ? { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 12px' }
            : { display: 'flex', flexWrap: 'wrap', gap: '14px 44px', justifyContent: figures.length > 3 ? 'space-between' : 'flex-start', columnGap: figures.length > 3 ? '20px' : '44px' }),
        }}>
          {figures.map(f => (
            <div key={f.key} style={f.long ? (isMobile ? { gridColumn: '1 / -1' } : { flex: '1 1 100%' }) : undefined}>
              <dt style={LABEL}>{label[f.key]}</dt>
              <dd style={{ margin: 0, fontSize: f.long ? '16px' : '19px', fontWeight: 700, color: '#0A0818', lineHeight: 1.4 }}>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {hasLines && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: (paragraphs.length || figures.length) ? '16px' : 0 }}>
          {item.travelTime    && <Line icon={/טיסה|flight|flug|vuelo/i.test(item.travelTime) ? 'plane' : 'bus'}>{item.travelTime}</Line>}
          {item.meals         && <Line icon="dining">{item.meals}</Line>}
          {item.accommodation && <Line icon="home" label={isRtl ? 'לינה' : tx("Overnight")}>{item.accommodation}</Line>}
        </div>
      )}
    </div>
  );

  const picture = pic && (
    <figure style={{
      margin: 0, position: 'relative', overflow: 'hidden', borderRadius: '18px',
      minHeight: isMobile ? '190px' : '250px', order: isMobile ? -1 : 0,
      background: SK_LIGHT, backgroundSize: '400% 100%', animation: 'shimmer 1.6s ease-in-out infinite',
    }}>
      {seen && (
        <img src={photo.src} alt={alt} decoding="async"
          onError={() => setFailed(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: photo.at || '50% 50%', display: 'block' }} />
      )}
      {photo.credit && (
        <figcaption dir="ltr" style={{
          position: 'absolute', insetInlineEnd: 0, bottom: 0, padding: '3px 9px', borderStartStartRadius: RADIUS.xs,
          background: 'rgba(10,8,24,0.55)', color: '#fff', fontSize: '11px', lineHeight: 1.4,
        }}>{photo.credit}</figcaption>
      )}
    </figure>
  );

  return (
    /* 0fr to 1fr: opens to the height of its own text, however long */
    <div id={id} style={{ display: 'grid', gridTemplateRows: isOpen ? '1fr' : '0fr', transition: `grid-template-rows 0.35s ${EASING.smooth}` }}>
      <div style={{ overflow: 'hidden', minHeight: 0, visibility: isOpen ? 'visible' : 'hidden', transition: isOpen ? 'none' : 'visibility 0s 0.35s' }}>
        <div style={{
          padding: isMobile ? '16px 16px 20px' : '18px 20px 22px', fontFamily: FONT, background: '#fff',
          display: 'grid', gridTemplateColumns: pic && !isMobile ? 'minmax(0, 1fr) 330px' : 'minmax(0, 1fr)',
          gap: isMobile ? '16px' : '28px',
        }}>
          {story}
          {picture}
        </div>
      </div>
    </div>
  );
}
