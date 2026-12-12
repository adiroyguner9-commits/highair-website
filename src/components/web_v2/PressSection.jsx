/**
 * PressSection.jsx - Dream Site (web_v2)
 * Press & media coverage · RTL Hebrew · single-row slider (owner, 30 Nov 2026: "להוסיף לשם את כל
 * הסרטוני יוטיוב שלנו של חן וצחי ושרונה בסליידר בדף בית בנוסף לשלושה שיש כרגע"), the same slider
 * as the Israel treks row (cards, arrows, snap). Title 2 lines, text 3 lines at most (owner,
 * 30 Nov 2026: "שהכותרת תהיה מוגבלת ל2 שורות בלבד והתיאור ל3 שורות בלבד").
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { RADIUS, COLOR, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';

/* ── Extract YouTube video ID from watch URL ── */
export function getYouTubeId(href) {
  try {
    const url = new URL(href);
    return url.searchParams.get('v') ?? null;
  } catch {
    return null;
  }
}

/* ── Press items ──
   The live list comes from the Airtable Press table; this list is the fallback and the source of
   the items that are not in Airtable yet (mergePress keeps both, one card per video). */
export const PRESS_ITEMS = [
  {
    outlet:    'N12',
    color:     '#0057A8',
    date:      '2024',
    headline:  'מפציעה בשדה הקרב לפסגת אפריקה: בוריס טיפס על הקילימנג\'רו עם רגל אחת',
    headlineEn: 'From Battlefield Injury to Africa\'s Summit: Boris Climbed Kilimanjaro on One Leg',
    excerpt:   'לוחם שאיבד את רגלו במלחמת חרבות ברזל יצא עם HighAir למשלחת טיפוס הקילימנג׳רו. הוא הגיע לפסגה הגבוהה באפריקה, וסיפורו הפך לאחד המרגשים שלנו.',
    excerptEn: 'A soldier who lost his leg in the Iron Swords War joined HighAir on a Kilimanjaro climbing expedition. He reached Africa\'s highest summit, and his story became one of our most moving.',
    href:      'https://www.youtube.com/watch?v=tuxv0s1zzbk',
    isVideo:   true,
  },
  {
    outlet:    'פודקאסט',
    outletEn:  'Podcast',
    color:     '#7C3AED',
    date:      '2024',
    headline:  'מייסד HighAir חן שקד על הדרך מהאובדן לפסגות הגבוהות בעולם',
    headlineEn: 'HighAir Founder Chen Shaked on the Journey from Loss to the World\'s Highest Peaks',
    excerpt:   'ראיון עם חן שקד על טיפוס הרים כדרך חיים, על משלחות HighAir ברחבי העולם ועל למה כל יציאה לפסגה תורמת לחולי סרטן בישראל. שיחה שכדאי לשמוע.',
    excerptEn: 'A conversation with Chen Shaked about mountaineering as a way of life, HighAir expeditions worldwide, and why every summit supports cancer patients in Israel. Worth listening to.',
    href:      'https://www.youtube.com/watch?v=3wV2ckjnnKc',
    isVideo:   true,
  },
  {
    outlet:    'ערוץ 13',
    outletEn:  'Channel 13',
    color:     '#E31E24',
    date:      '2024',
    headline:  'חן שקד: "מתוך אובדן אישי הקמתי את HighAir ועכשיו אני עוזר לאנשים להגשים את עצמם"',
    headlineEn: 'Chen Shaked: "From Personal Loss I Founded HighAir and Now I Help People Fulfill Themselves"',
    excerpt:   'חן שקד סיפר בחדשות הבוקר כיצד אובדן אישי הוביל להקמת HighAir, חברת משלחות טיפוס הרים שתורמת לחולי סרטן בכל מסע. פחות ראיון, יותר סיפור חיים.',
    excerptEn: 'Chen Shaked told the morning news how personal loss led to founding HighAir, a mountain expedition company that donates to cancer patients on every trip. Less interview, more life story.',
    href:      'https://www.youtube.com/watch?v=8fE5LqCGG2M&t=1s',
    isVideo:   true,
  },
  /* New TV pieces go here, newest first. */
  {
    outlet:    'כאן 11',
    outletEn:  'Kan 11',
    color:     '#C2410C',
    date:      '2026',
    headline:  'חן שקד על טיפוס הרים בהימלאיה, בקילימנג׳רו ובאוורסט',
    headlineEn: 'Chen Shaked on climbing in the Himalayas, on Kilimanjaro and on Everest',
    excerpt:   'בפינה "קח אותנו לשם" בתכנית "גליק ותמר בשישי" התארח מייסד HighAir חן שקד ודיבר על טיפוס להרים הגבוהים בעולם, מהימלאיה ועד הקילימנג׳רו והאוורסט.',
    excerptEn: 'HighAir founder Chen Shaked was a guest on Kan 11\'s Friday show, talking about climbing the world\'s highest mountains, from the Himalayas to Kilimanjaro and Everest.',
    href:      'https://www.youtube.com/watch?v=obu1Bo53_q8',
    isVideo:   true,
  },
  {
    outlet:    'כאן 11',
    outletEn:  'Kan 11',
    color:     '#C2410C',
    date:      '2026',
    headline:  'צחי מיארה ויתר על הפסגה באמא דאבלם כדי להציל חיים',
    headlineEn: 'Tzachi Miara gave up the Ama Dablam summit to help save a life',
    excerpt:   'בתכנית "גליק ותמר" סיפר צחי על הלילה במחנה 2 באמא דאבלם, כשנשאר לצד מטפס הולנדי שאיבד את ההכרה, והיה היחיד מביניהם שבחר לוותר על הפסגה שלו.',
    excerptEn: 'On Kan 11, Tzachi told the story of the night at Camp 2 on Ama Dablam, when he stayed beside a Dutch climber who had lost consciousness, and was the only one to give up his own summit.',
    href:      'https://www.youtube.com/watch?v=4zgliUglxPs',
    isVideo:   true,
  },
  {
    outlet:    'ערוץ 13',
    outletEn:  'Channel 13',
    color:     '#E31E24',
    date:      '2026',
    headline:  'צחי מיארה: המטפס שוויתר על החלום כדי להציל מטפס הולנדי',
    headlineEn: 'Tzachi Miara: the climber who gave up his dream to save a Dutch climber',
    excerpt:   'בתכנית "פותחים יום" סיפר צחי איך בחר להישאר עם מטפס הולנדי שאיבד את ההכרה במחנה 2 באמא דאבלם. בראיון מוצג גם מסר מהמטפס, שחזר הביתה בשלום.',
    excerptEn: 'On Channel 13\'s morning show, Tzachi described choosing to stay with a Dutch climber who lost consciousness at Camp 2 on Ama Dablam. The interview also shows a message from the climber, who made it home safely.',
    href:      'https://www.youtube.com/watch?v=0xxxYbu7qA8',
    isVideo:   true,
  },
  {
    outlet:    'כאן 11',
    outletEn:  'Kan 11',
    color:     '#C2410C',
    date:      '2026',
    headline:  'שרונה טל, רכזת חינוך גופני, העפילה לפסגת הקילימנג׳רו',
    headlineEn: 'Sharona Tal, a PE coordinator, summited Kilimanjaro',
    excerpt:   'שרונה, רכזת חינוך גופני במקיף רבין בבאר שבע, מספרת על הדרך לפסגה, על ההתמודדות המנטלית והפיזית בתנאים קיצוניים ועל הרגע שבו הגיעה לפסגה.',
    excerptEn: 'Sharona, PE coordinator at Rabin High School in Be\'er Sheva, talks about the road to the summit, the mental and physical challenge in extreme conditions, and the moment she reached the top.',
    href:      'https://www.youtube.com/watch?v=Ui-k7k2_UGg',
    isVideo:   true,
  },
];

/* One card per video: the Airtable rows first, in their order (their wording wins), then every
   item of this file that Airtable does not have yet. */
export function mergePress(loaded, base = PRESS_ITEMS) {
  const key = it => getYouTubeId(it.href) || it.href;
  const seen = new Set((loaded || []).map(key));
  return [...(loaded || []), ...base.filter(it => !seen.has(key(it)))];
}

/* ── Video: only the thumbnail loads with the page; the player loads on the first press
   (the same player as the magazine articles, BlogPost.jsx YouTubeEmbed). ── */
function PressVideo({ videoId, title, isRtl }) {
  const [on, setOn]       = useState(false);
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`);
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', flexShrink: 0, background: '#000' }}>
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setOn(true)}
          aria-label={(isRtl ? 'הפעלת הסרטון: ' : 'Play the video: ') + title}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 0, background: 'none', cursor: 'pointer' }}
        >
          <img loading="lazy" decoding="async" src={thumb} alt="" width="1280" height="720"
            onError={() => setThumb(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)}
            /* a video that is not public yet answers with YouTube's small grey placeholder */
            onLoad={e => { if (e.currentTarget.naturalWidth < 200 && thumb.includes('maxres')) setThumb(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`); }}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.35))' }}>
            <svg width="68" height="48" viewBox="0 0 68 48" style={{ filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.35))' }}>
              <rect width="68" height="48" rx="14" fill="#6D28D9" />
              <path d="M27 15 L47 24 L27 33 Z" fill="#fff" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

/* At most `lines` lines, and always the room of `lines` lines, so the cards line up. */
const clamp = (lines, lineHeight) => ({
  display:         '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: lines,
  lineClamp:       lines,
  overflow:        'hidden',
  lineHeight,
  minHeight:       `calc(${lineHeight}em * ${lines})`,
});

/* ── Press Card ── */
function PressCard({ item }) {
  const { outlet, outletEn, color, date, headline, headlineEn, excerpt, excerptEn, href, isVideo } = item;
  const [hovered, setHovered] = useState(false);
  const { i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl = dir === 'rtl';
  const videoId = isVideo ? getYouTubeId(href) : null;
  const title = isRtl ? headline : (headlineEn || headline);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display:       'flex',
        flexDirection: 'column',
        height:        '100%',
        boxSizing:     'border-box',
        background:    '#FFFFFF',
        border:        '1px solid #ECEAF8',
        borderRadius:  RADIUS.xl,
        overflow:      'hidden',
        boxShadow:     hovered ? '0 8px 28px rgba(0,0,0,0.10)' : '0 2px 12px rgba(0,0,0,0.06)',
        transform:     hovered ? 'translateY(-3px)' : 'none',
        transition:    'all 0.22s ease',
        direction:     dir,
      }}
    >
      {/* ── Video ── */}
      {videoId && <PressVideo videoId={videoId} title={title} isRtl={isRtl} />}

      {/* ── Card body ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px 24px 24px' }}>

        {/* Outlet badge + date */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{
            display:       'inline-flex',
            alignItems:    'center',
            padding:       '4px 12px',
            borderRadius:  RADIUS.full,
            background:    color,
            fontFamily:    "'Ploni', sans-serif",
            fontSize:      FS.sm,
            fontWeight:    700,
            color:         '#FFFFFF',
            letterSpacing: '0.03em',
          }}>
            {isRtl ? outlet : (outletEn || outlet)}
          </div>
          <span style={{
            fontFamily: "'Ploni', sans-serif",
            fontSize:   FS.sm,
            fontWeight: 300,
            color:      '#6B6B8A',
          }}>
            {date}
          </span>
        </div>

        {/* Headline: 2 lines at most */}
        <h3 title={title} style={{
          fontFamily:    "'Ploni', sans-serif",
          fontSize:      FS.h3,
          fontWeight:    700,
          color:         '#0A0818',
          margin:        0,
          letterSpacing: '-0.01em',
          ...clamp(2, 1.4),
        }}>
          {title}
        </h3>

        {/* Excerpt: 3 lines at most */}
        <p style={{
          fontFamily: "'Ploni', sans-serif",
          fontSize:   FS.body,
          fontWeight: 300,
          color:      '#6B6B8A',
          margin:     0,
          ...clamp(3, 1.65),
        }}>
          {isRtl ? excerpt : (excerptEn || excerpt)}
        </p>

      </div>
    </div>
  );
}

/* ── Slider arrow (the same button as the Israel treks and world climbs rows) ── */
function NavArrow({ direction, disabled, onClick, isRtl }) {
  const [hovered, setHovered] = useState(false);
  const symbol = direction === 'prev' ? (isRtl ? '→' : '←') : (isRtl ? '←' : '→');
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 'prev' ? (isRtl ? 'הקודם' : 'Previous') : (isRtl ? 'הבא' : 'Next')}
      onMouseEnter={() => !disabled && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '44px', height: '44px', borderRadius: '50%',
        border: `2px solid ${disabled ? '#E5E3F0' : hovered ? COLOR.primary : '#C4C0DC'}`,
        background: disabled ? '#FAFAFA' : hovered ? COLOR.primary : '#FFFFFF',
        color: disabled ? '#C4C0DC' : hovered ? '#FFFFFF' : '#3D3B5A',
        cursor: disabled ? 'default' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '18px', lineHeight: 1, flexShrink: 0,
        transition: 'all 0.18s ease',
        boxShadow: hovered && !disabled ? '0 4px 12px rgba(109,40,217,0.20)' : 'none',
      }}
    >
      {symbol}
    </button>
  );
}

const GAP = 20;

/* ── Magazine layout (home page only; owner, 12 Dec 2026: "בדף בית תעשה היי אייר בתקשורת כמו
   המגזין"): the "magazine with photos" direction of the trip-page design review. White, no
   boxes or shadows, numbered items (01, 02...), the outlet as a purple word, hairlines between
   items, and the newest piece as a big lead story. ── */
const HAIR = '1px solid #E7E5EF';
const num = i => String(i + 1).padStart(2, '0');

function MagMeta({ item, index, isRtl, size = 15 }) {
  const { outlet, outletEn, date } = item;
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', fontFamily: "'Ploni', sans-serif" }}>
      <span style={{ fontSize: `${size}px`, fontWeight: 800, color: '#6D28D9' }}>{num(index)}</span>
      <span style={{ fontSize: FS.sm, fontWeight: 700, color: '#0A0818' }}>{isRtl ? outlet : (outletEn || outlet)}</span>
      {date && <span style={{ fontSize: FS.sm, fontWeight: 400, color: '#6B6B8A' }}>· {date}</span>}
    </div>
  );
}

/* Lead story: big video, then the number, outlet, a large headline and the text (side by side on desktop). */
function MagLead({ item, isRtl, isMobile }) {
  const videoId = item.isVideo ? getYouTubeId(item.href) : null;
  const title = isRtl ? item.headline : (item.headlineEn || item.headline);
  const text = isRtl ? item.excerpt : (item.excerptEn || item.excerpt);
  return (
    <article style={{
      display: 'grid',
      gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'minmax(0, 1.55fr) minmax(0, 1fr)',
      gap: isMobile ? '18px' : '40px',
      alignItems: 'center',
      paddingBottom: isMobile ? '28px' : 0,
      borderBottom: isMobile ? HAIR : 'none',
    }}>
      {videoId && <div style={{ margin: isMobile ? '0 -5vw' : 0 }}><PressVideo videoId={videoId} title={title} isRtl={isRtl} /></div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <MagMeta item={item} index={0} isRtl={isRtl} size={isMobile ? 15 : 17} />
        <h3 style={{
          fontFamily: "'Ploni', sans-serif",
          fontSize: isMobile ? '24px' : 'clamp(26px, 2.4vw, 32px)',
          fontWeight: 800, color: '#0A0818', margin: 0,
          letterSpacing: '-0.02em', lineHeight: 1.2,
        }}>{title}</h3>
        <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 300, color: '#4B4869', margin: 0, lineHeight: 1.7 }}>
          {text}
        </p>
      </div>
    </article>
  );
}

/* Desktop: a column of the grid (video, number + outlet, headline, text), a hairline on top. */
function MagItem({ item, index, isRtl }) {
  const videoId = item.isVideo ? getYouTubeId(item.href) : null;
  const title = isRtl ? item.headline : (item.headlineEn || item.headline);
  const text = isRtl ? item.excerpt : (item.excerptEn || item.excerpt);
  return (
    <article style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '28px', borderTop: HAIR }}>
      {videoId && <PressVideo videoId={videoId} title={title} isRtl={isRtl} />}
      <MagMeta item={item} index={index} isRtl={isRtl} />
      <h3 title={title} style={{
        fontFamily: "'Ploni', sans-serif", fontSize: FS.h3, fontWeight: 800, color: '#0A0818',
        margin: 0, letterSpacing: '-0.01em', ...clamp(2, 1.35),
      }}>{title}</h3>
      <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 300, color: '#6B6B8A', margin: 0, ...clamp(3, 1.65) }}>
        {text}
      </p>
    </article>
  );
}

/* Phone: a row (small picture beside the number, outlet and headline); a press on the picture
   opens the video full width under the row. */
function MagRow({ item, index, isRtl }) {
  const [open, setOpen] = useState(false);
  const videoId = item.isVideo ? getYouTubeId(item.href) : null;
  const title = isRtl ? item.headline : (item.headlineEn || item.headline);
  return (
    <article style={{ padding: '18px 0', borderBottom: HAIR }}>
      <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
        {videoId && (
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            aria-expanded={open}
            aria-label={(isRtl ? 'הפעלת הסרטון: ' : 'Play the video: ') + title}
            style={{ position: 'relative', flex: '0 0 38%', aspectRatio: '16/9', padding: 0, border: 0, background: '#000', cursor: 'pointer', overflow: 'hidden' }}
          >
            <img loading="lazy" decoding="async" src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" width="320" height="180"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: open ? 0.5 : 1 }} />
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="34" height="24" viewBox="0 0 68 48"><rect width="68" height="48" rx="14" fill="#6D28D9" /><path d="M27 15 L47 24 L27 33 Z" fill="#fff" /></svg>
            </span>
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <MagMeta item={item} index={index} isRtl={isRtl} />
          <h3 style={{
            fontFamily: "'Ploni', sans-serif", fontSize: '17px', fontWeight: 700, color: '#0A0818',
            margin: 0, ...clamp(3, 1.35), minHeight: 0,
          }}>{title}</h3>
        </div>
      </div>
      {open && videoId && (
        <div style={{ marginTop: '14px' }}>
          <PressVideoOpen videoId={videoId} title={title} />
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 300, color: '#4B4869', margin: '12px 0 0', lineHeight: 1.65 }}>
            {isRtl ? item.excerpt : (item.excerptEn || item.excerpt)}
          </p>
        </div>
      )}
    </article>
  );
}

/* The player itself, already started (the row's press was the user's press). */
function PressVideoOpen({ videoId, title }) {
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000' }}>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none', display: 'block' }}
      />
    </div>
  );
}

function PressMagazine({ items, isMobile, isRtl, t }) {
  const [lead, ...rest] = items;
  return (
    <section style={{ background: 'transparent', padding: isMobile ? '44px 5%' : '72px 5%', boxSizing: 'border-box', overflow: 'hidden', direction: isRtl ? 'rtl' : 'ltr' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', width: '100%' }}>
        <h2 style={{
          fontFamily: "'Ploni', sans-serif", fontSize: FS.h2, fontWeight: 800, color: '#0A0818',
          margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.1, textAlign: 'start',
        }}>
          {t('press.title')}
        </h2>
        <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: FS.body, fontWeight: 300, color: '#6B6B8A', margin: `0 0 ${isMobile ? '24px' : '36px'}`, lineHeight: 1.7, textAlign: 'start' }}>
          {t('press.subtitle')}
        </p>

        {lead && <MagLead item={lead} isRtl={isRtl} isMobile={isMobile} />}

        {isMobile ? (
          <div>{rest.map((item, i) => <MagRow key={getYouTubeId(item.href) || item.href} item={item} index={i + 1} isRtl={isRtl} />)}</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', columnGap: '36px', rowGap: '44px', marginTop: '44px' }}>
            {rest.map((item, i) => (
              <div key={getYouTubeId(item.href) || item.href} style={{ gridColumn: (rest.length % 3 === 2 && i >= rest.length - 2) ? 'span 3' : 'span 2', minWidth: 0 }}>
                <MagItem item={item} index={i + 1} isRtl={isRtl} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ── Main Section ── */
export default function PressSection({ variant = 'slider', home = false }) {
  const { isMobile } = useBreakpoint();
  const { t, i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl = dir === 'rtl';

  const [pressItems, setPressItems] = useState(PRESS_ITEMS);
  const trackRef = useRef(null);
  const [cardWidth, setCardWidth] = useState(360);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  useEffect(() => {
    fetch('/api/airtable/Press')
      .then(r => r.json())
      .then(data => {
        const loaded = (data.records || [])
          .map(r => r.fields)
          .filter(f => f.Active)
          .map(f => ({
            outlet:     f.Outlet,
            outletEn:   f.Outlet_En,
            color:      f.Color,
            date:       f.Date,
            headline:   f.Headline,
            headlineEn: f.Headline_En,
            excerpt:    f.Excerpt,
            excerptEn:  f.Excerpt_En,
            href:       f.URL,
            isVideo:    f.Is_Video || false,
          }));
        if (loaded.length) setPressItems(mergePress(loaded));
      })
      .catch(() => {}); // silently keep hardcoded fallback
  }, []);

  /* ── Slider: card width (mobile 1 card and a peek of the next, desktop 3) ── */
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const visible = isMobile ? 1 : 3;
    const calc = () => setCardWidth(isMobile
      ? el.offsetWidth * 0.82
      : (el.offsetWidth - (visible - 1) * GAP) / visible);
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, isRtl]);

  /* ── Slider: arrow states ── */
  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const sl  = Math.abs(Math.round(el.scrollLeft));
    const max = Math.round(el.scrollWidth - el.clientWidth);
    setCanPrev(sl > 4);
    setCanNext(sl < max - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener('scroll', updateArrows, { passive: true });
    return () => el.removeEventListener('scroll', updateArrows);
  }, [updateArrows, cardWidth, pressItems.length, isRtl]);

  const scrollByCard = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const delta = (cardWidth + GAP) * (direction === 'next' ? 1 : -1) * (isRtl ? -1 : 1);
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  /* Hebrew-only content (Hebrew videos, Israeli press, the Hebrew WhatsApp
     community): not shown on the English site (5 Nov 2026). */
  if (!isRtl) return null;

  /* Home page: Tzachi's Ama Dablam rescue once, not twice (owner, 12 Dec 2026: "תטפל בהכל").
     The "Our story" page keeps both pieces. */
  const HOME_SKIP = ['0xxxYbu7qA8'];
  /* On the home page Tzachi's Ama Dablam story shows once (owner, 13 Dec 2026), so the Channel 13 piece is left out there. */
  const shown = (home || variant === 'magazine') ? pressItems.filter(it => !HOME_SKIP.includes(getYouTubeId(it.href))) : pressItems;
  if (variant === 'magazine') return <PressMagazine items={shown} isMobile={isMobile} isRtl={isRtl} t={t} />;

  const many = shown.length > (isMobile ? 1 : 3);

  return (
    <section style={{
      background: 'transparent',
      padding:    isMobile ? '36px 5%' : '60px 5%',
      boxSizing:  'border-box',
      direction:  dir,
    }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', width: '100%' }}>

        {/* Header (+ the arrows on desktop, as in the Israel treks row) */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: '40px' }}>
          <div>
            <h2 style={{
              fontFamily:    "'Ploni', sans-serif",
              fontSize:      FS.h2,
              fontWeight:    700,
              color:         '#0A0818',
              margin:        '0 0 12px',
              letterSpacing: '-0.02em',
              lineHeight:    1.1,
              textAlign:     'start',
            }}>
              {t('press.title')}
            </h2>
            <p style={{
              fontFamily: "'Ploni', sans-serif",
              fontSize:   FS.body,
              fontWeight: 300,
              color:      '#6B6B8A',
              margin:     0,
              lineHeight: 1.7,
              textAlign:  'start',
            }}>
              {t('press.subtitle')}
            </p>
          </div>

          {!isMobile && many && (
            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              <NavArrow direction="prev" disabled={!canPrev} onClick={() => scrollByCard('prev')} isRtl={isRtl} />
              <NavArrow direction="next" disabled={!canNext} onClick={() => scrollByCard('next')} isRtl={isRtl} />
            </div>
          )}
        </div>

        {/* Slider */}
        <div
          ref={trackRef}
          className="press-track"
          style={{
            display:                 'flex',
            gap:                     `${GAP}px`,
            direction:               dir,
            overflowX:               'auto',
            scrollSnapType:          'x mandatory',
            scrollBehavior:          'smooth',
            scrollbarWidth:          'none',
            msOverflowStyle:         'none',
            WebkitOverflowScrolling: 'touch',
            paddingTop:              '12px',
            marginTop:               '-12px',
            paddingBottom:           '16px',
            marginBottom:            '-16px',
            paddingInlineEnd:        isMobile ? '5%' : 0,
          }}
        >
          <style>{'.press-track::-webkit-scrollbar{display:none;}'}</style>
          {shown.map((item) => (
            <div
              key={getYouTubeId(item.href) || item.href}
              style={{ flex: `0 0 ${cardWidth}px`, width: `${cardWidth}px`, scrollSnapAlign: 'start' }}
            >
              <PressCard item={item} />
            </div>
          ))}
        </div>

        {/* Mobile arrows (as in the Israel treks row) */}
        {isMobile && many && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginTop: '28px' }}>
            <NavArrow direction="prev" disabled={!canPrev} onClick={() => scrollByCard('prev')} isRtl={isRtl} />
            <NavArrow direction="next" disabled={!canNext} onClick={() => scrollByCard('next')} isRtl={isRtl} />
          </div>
        )}

      </div>
    </section>
  );
}
