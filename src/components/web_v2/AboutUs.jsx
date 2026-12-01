/**
 * AboutUs.jsx — הסיפור שלנו / Our Story
 * Route: /about
 */

import { scrollerProps } from '../../website/a11y.js';
import { tx, loc, currentLang } from '../../website/lang.js';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { RADIUS, EASING, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePageMeta } from '../../website/usePageMeta.js';
import Header       from './Header.jsx';
import SiteFooter   from './SiteFooter.jsx';
import PressSection from './PressSection.jsx';
import { STORY_HE, STORY_SIGN_HE, STORY_EN, STORY_SIGN_EN, TEAM_HE, TEAM_EN, ABOUT_I18N } from '../../data/aboutData.js';

/* ── Auto-load team photos from src/assets/team/ ── */
const _teamGlob = import.meta.glob('../../assets/team/*', { eager: true });
const TEAM_PHOTOS = Object.fromEntries(
  Object.entries(_teamGlob).map(([path, mod]) => {
    const filename = path.split('/').pop().replace(/\.[^.]+$/, ''); // "chen.jpg" → "chen"
    return [filename, mod.default];
  })
);

/* avatar gradient palette */
const AVATAR_GRADS = [
  'linear-gradient(135deg, #6D28D9, #4C1D95)',
  'linear-gradient(135deg, #7C3AED, #5B21B6)',
  'linear-gradient(135deg, #5B21B6, #3730A3)',
  'linear-gradient(135deg, #8B5CF6, #6D28D9)',
];

/* ── Single team card ── */
function TeamCard({ member }) {
  const grad = AVATAR_GRADS[member.initials.charCodeAt(0) % AVATAR_GRADS.length];
  const photo = TEAM_PHOTOS[member.key] || null;

  return (
    <div
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 12px 40px rgba(109,40,217,0.14)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'; e.currentTarget.style.transform = 'translateY(0)'; }}
      style={{
        background:    '#FFFFFF',
        borderRadius:  RADIUS.xl,
        border:        '1px solid #ECEAF8',
        boxShadow:     '0 2px 12px rgba(0,0,0,0.06)',
        transition:    `box-shadow 0.25s ${EASING.out}, transform 0.25s ${EASING.out}`,
        display:       'flex',
        flexDirection: 'column',
        alignItems:    'center',
        textAlign:     'center',
        padding:       '24px 20px 20px',
      }}
    >
      {/* Circular avatar */}
      <div style={{
        width:          '100px',
        height:         '100px',
        borderRadius:   '50%',
        background:     photo ? `url(${photo}) center/cover no-repeat` : grad,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        marginBottom:   '14px',
        flexShrink:     0,
        boxShadow:      '0 4px 16px rgba(109,40,217,0.20)',
      }}>
        {!photo && (
          <span style={{
            fontFamily:    "'Ploni', sans-serif",
            fontSize:      '22px',
            fontWeight:    800,
            color:         'rgba(255,255,255,0.95)',
            letterSpacing: '-0.5px',
            userSelect:    'none',
          }}>
            {member.initials}
          </span>
        )}
      </div>

      {/* Name */}
      <h3 style={{
        fontFamily:    "'Ploni', sans-serif",
        fontSize:      '16px',
        fontWeight:    700,
        color:         '#0A0818',
        margin:        '0 0 4px',
        lineHeight:    1.3,
        letterSpacing: '-0.01em',
      }}>
        {member.name}
      </h3>

      {/* Role */}
      <p style={{
        fontFamily:    "'Ploni', sans-serif",
        fontSize:      '11px',
        fontWeight:    600,
        color:         '#7C3AED',
        margin:        '0 0 12px',
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
      }}>
        {member.role}
      </p>

      {/* Divider */}
      <div style={{ width: '36px', height: '2px', background: '#EDE9FE', borderRadius: '2px', marginBottom: '16px' }} />

      {/* Bio */}
      <p style={{
        fontFamily: "'Ploni', sans-serif",
        fontSize:   '13px',
        fontWeight: 300,
        color:      '#6B6B8A',
        margin:     0,
        lineHeight: 1.65,
      }}>
        {member.bio}
      </p>
    </div>
  );
}

/* ── Real gift photos ── */
const GIFT_PHOTOS = [
  { name: 'דובי',   nameEn: 'Dubi',    age: 6,  ageLabel: 'בן', ageLabelEn: 'age', ageLabelDe: 'Alter', ageLabelEs: 'edad', gift: 'כיסא גיימינג',  giftEn: 'Gaming chair', giftDe: 'Gaming-Stuhl', giftEs: 'Silla gaming',   photo: '/images/gifts/dubi-gaming-chair.jpg' },
  { name: 'חנה',    nameEn: 'Hana',    age: 8,  ageLabel: 'בת', ageLabelEn: 'age', ageLabelDe: 'Alter', ageLabelEs: 'edad', gift: 'בית בובות',     giftEn: 'Dollhouse', giftDe: 'Puppenhaus', giftEs: 'Casa de muñecas',      photo: '/images/gifts/hani-dollhouse.jpg' },
  { name: 'נעם',    nameEn: 'Noam',    age: 25, ageLabel: 'בן', ageLabelEn: 'age', ageLabelDe: 'Alter', ageLabelEs: 'edad', gift: 'לגו פרארי',     giftEn: 'Ferrari Lego', giftDe: 'Lego-Ferrari', giftEs: 'Ferrari de Lego',   photo: '/images/gifts/noam-lego-ferrari.jpg' },
  { name: 'אפרים', nameEn: 'Efraim', age: 9,  ageLabel: 'בן', ageLabelEn: 'age', ageLabelDe: 'Alter', ageLabelEs: 'edad', gift: 'אופני הרים',       giftEn: 'Mountain bike', giftDe: 'Mountainbike', giftEs: 'Bicicleta de montaña',  photo: '/images/gifts/efraim-mountain-bike.jpg' },
  { name: 'רועי',  nameEn: 'Roei',   age: 20, ageLabel: 'בן', ageLabelEn: 'age', ageLabelDe: 'Alter', ageLabelEs: 'edad', gift: 'נעלי אייר ג׳ורדן', giftEn: 'Air Jordan shoes', giftDe: 'Air-Jordan-Schuhe', giftEs: 'Zapatillas Air Jordan', photo: '/images/gifts/roei-air-jordan.jpg' },
];

function GiftPhotoGrid({ isEn }) {
  const { isMobile } = useBreakpoint();

  const card = (g, i) => (
    <div key={i} style={{
      borderRadius: '20px',
      overflow:     'hidden',
      boxShadow:    '0 4px 20px rgba(109,40,217,0.12)',
      background:   '#fff',
      flexShrink:   0,
      width:        isMobile ? '80vw' : 'auto',
      scrollSnapAlign: isMobile ? 'center' : undefined,
    }}>
      <div style={{
        width:       '100%',
        aspectRatio: '4/5',
        background:  `url(${g.photo}) center/cover no-repeat`,
      }} />
      <div style={{ padding: '16px 18px', textAlign: 'center' }}>
        <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '17px', fontWeight: 700, color: '#0A0818' }}>
          {isEn ? loc(g, "name") : g.name}
          <span style={{ fontWeight: 400, color: '#7C3AED', fontSize: '14px', marginRight: '6px', marginLeft: '6px' }}>
            {isEn ? `${loc(g, "ageLabel")} ${g.age}` : `${g.ageLabel} ${g.age}`}
          </span>
        </div>
        <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', marginTop: '4px' }}>
          {isEn ? loc(g, "gift") : g.gift}
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div {...scrollerProps('Our team')} style={{
        display:                'flex',
        gap:                    '16px',
        overflowX:              'auto',
        scrollSnapType:         'x mandatory',
        WebkitOverflowScrolling:'touch',
        paddingBottom:          '12px',
        margin:                 '0 -5% 36px',
        paddingLeft:            '5%',
        paddingRight:           '5%',
        scrollbarWidth:         'none',
      }}>
        {GIFT_PHOTOS.map(card)}
      </div>
    );
  }

  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: `repeat(${GIFT_PHOTOS.length}, 1fr)`,
      gap:                 '20px',
      margin:              '0 0 36px',
    }}>
      {GIFT_PHOTOS.map(card)}
    </div>
  );
}

/* ── Birthday gifts data ── */
const GIFTS_HE = [
  { name: 'נועה',  age: 7,  gift: 'ערכת ציור וצבעים', emoji: '🎨', color: '#F3E8FF' },
  { name: 'יונתן', age: 9,  gift: 'אוזניות אלחוטיות', emoji: '🎧', color: '#EDE9FE' },
  { name: 'מיה',   age: 6,  gift: 'בובת בלרינה ובגד ריקוד', emoji: '🩰', color: '#FCE7F3' },
  { name: 'אריאל', age: 11, gift: 'ערכת לגו מורכבת', emoji: '🧩', color: '#DBEAFE' },
  { name: 'טל',    age: 8,  gift: 'אופניים חשמליים קטנים', emoji: '🚲', color: '#D1FAE5' },
  { name: 'שירה',  age: 10, gift: 'מחשב לוח לילדים', emoji: '💻', color: '#FEF3C7' },
];
const GIFTS_EN = [
  { name: 'Noa',     age: 7,  gift: 'Art kit and paints',       emoji: '🎨', color: '#F3E8FF' },
  { name: 'Yonatan', age: 9,  gift: 'Wireless headphones',      emoji: '🎧', color: '#EDE9FE' },
  { name: 'Mia',     age: 6,  gift: 'Ballerina doll & outfit',  emoji: '🩰', color: '#FCE7F3' },
  { name: 'Ariel',   age: 11, gift: 'Advanced Lego set',        emoji: '🧩', color: '#DBEAFE' },
  { name: 'Tal',     age: 8,  gift: 'Kids electric bike',       emoji: '🚲', color: '#D1FAE5' },
  { name: 'Shira',   age: 10, gift: 'Kids tablet',              emoji: '💻', color: '#FEF3C7' },
];

/* ── Gifts Slider ── */
function GiftsSlider({ gifts, isEn }) {
  const [active, setActive] = useState(0);
  const timerRef = useRef(null);
  const total = gifts.length;

  const go = (i) => {
    setActive((i + total) % total);
  };

  useEffect(() => {
    timerRef.current = setInterval(() => setActive(a => (a + 1) % total), 3800);
    return () => clearInterval(timerRef.current);
  }, [total]);

  const resetTimer = (i) => {
    clearInterval(timerRef.current);
    go(i);
    timerRef.current = setInterval(() => setActive(a => (a + 1) % total), 3800);
  };

  return (
    <div style={{ position: 'relative' }}>

      {/* Cards row */}
      <div style={{
        display:        'flex',
        gap:            '16px',
        justifyContent: 'center',
        flexWrap:       'wrap',
        marginBottom:   '32px',
      }}>
        {gifts.map((g, i) => (
          <div
            key={i}
            onClick={() => resetTimer(i)}
            style={{
              background:   i === active ? g.color : '#FFFFFF',
              border:       `2px solid ${i === active ? '#7C3AED' : '#ECEAF8'}`,
              borderRadius: '20px',
              padding:      '28px 24px',
              width:        '160px',
              textAlign:    'center',
              cursor:       'pointer',
              transition:   'all 0.3s ease',
              transform:    i === active ? 'translateY(-6px) scale(1.04)' : 'translateY(0) scale(1)',
              boxShadow:    i === active ? '0 12px 32px rgba(109,40,217,0.18)' : '0 2px 8px rgba(0,0,0,0.05)',
              flexShrink:   0,
            }}
          >
            <div style={{ fontSize: '36px', marginBottom: '12px' }}>{g.emoji}</div>
            <div style={{
              fontFamily:  "'Ploni', sans-serif",
              fontSize:    '16px',
              fontWeight:  700,
              color:       '#0A0818',
              marginBottom: '4px',
            }}>{g.name}</div>
            <div style={{
              fontFamily: "'Ploni', sans-serif",
              fontSize:   '12px',
              color:      '#7C3AED',
              fontWeight: 600,
              marginBottom: '10px',
            }}>
              {isEn ? tx("Age {0}", [g.age]) : `בת/בן ${g.age}`}
            </div>
            <div style={{
              fontFamily:  "'Ploni', sans-serif",
              fontSize:    '13px',
              color:       '#6B6B8A',
              lineHeight:  1.4,
            }}>{g.gift}</div>
          </div>
        ))}
      </div>

      {/* Dots */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
        {gifts.map((_, i) => (
          <button
            key={i}
            onClick={() => resetTimer(i)}
            style={{
              width:        i === active ? '24px' : '8px',
              height:       '8px',
              borderRadius: '4px',
              background:   i === active ? '#7C3AED' : '#DDD6FE',
              border:       'none',
              cursor:       'pointer',
              padding:      0,
              transition:   'all 0.3s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}


/* ════════════════════════════════════════════════ */
export default function AboutUs() {
  const { i18n }    = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const isEn = i18n.language !== 'he';
  const dir  = isEn ? 'ltr' : 'rtl';

  usePageMeta({
    title:         isEn ? tx("Our Story | HighAir Expeditions") : 'HighAir Expeditions | הסיפור שלנו',
    description:   isEn
      ? tx(
      "Meet the team behind HighAir Expeditions - founded from personal loss, built on mountains. Every expedition includes a donation to cancer patients."
    )
      : 'HighAir Expeditions הוקמה מתוך אובדן, עם החלטה אחת: לקום ולהגיע לכל פסגה. הכירו את האנשים שמאחורי כל טרק, ותורמים מדי חודש לילדים חולי סרטן.',
    canonicalPath: '/about',
  });

  const team        = isEn ? (ABOUT_I18N[currentLang()]?.team || TEAM_EN) : TEAM_HE;
  const storyParagraphs = isEn ? (ABOUT_I18N[currentLang()]?.story || STORY_EN) : STORY_HE;
  const storySign   = isEn ? (ABOUT_I18N[currentLang()]?.sign || STORY_SIGN_EN) : STORY_SIGN_HE;
  const teamCols    = isMobile ? 1 : isTablet ? 3 : 4;

  return (
    <>
      <Header />
      <main id="main-content" style={{ background: '#FAFAF8', minHeight: '100vh', paddingTop: isMobile ? '80px' : '124px', direction: dir }}>

        {/* ── Page header ── */}
        <div style={{
          background:   '#FFFFFF',
          borderBottom: '1px solid #ECEAF8',
          padding:      isMobile ? '36px 5% 28px' : '52px 5% 36px',
          textAlign:    'center',
        }}>
          <h1 style={{
            fontFamily:    "'Ploni', sans-serif",
            fontSize:      isMobile ? '28px' : '42px',
            fontWeight:    700,
            color:         '#0A0818',
            margin:        '0 0 12px',
            letterSpacing: '-0.03em',
            lineHeight:    1.1,
          }}>
            {isEn ? tx("Our Story") : 'הסיפור שלנו'}
          </h1>
          <p style={{
            fontFamily: "'Ploni', sans-serif",
            fontSize:   FS.body,
            fontWeight: 300,
            color:      '#6B6B8A',
            margin:     0,
            lineHeight: 1.7,
          }}>
            {isEn ? tx("Who We Are and Why We Do It?") : 'מי אנחנו ולמה אנחנו עושים את זה?'}
          </p>
        </div>

        {/* ── Story section: image + text ── */}
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: isMobile ? '40px 5%' : '64px 5%' }}>
          <div style={{
            display:       'flex',
            flexDirection: isMobile ? 'column' : 'row',
            gap:           isMobile ? '32px' : '56px',
            alignItems:    'center',
          }}>

            {/* Image container + caption */}
            <div style={{
              flex:          isMobile ? '0 0 auto' : '1 1 0',
              width:         isMobile ? '100%' : 'auto',
              display:       'flex',
              flexDirection: 'column',
              gap:           '10px',
            }}>
              <div style={{
                width:          '100%',
                height:         isMobile ? '280px' : '520px',
                borderRadius:   RADIUS.xl,
                overflow:       'hidden',
                boxShadow:      '0 8px 40px rgba(109,40,217,0.15)',
                background:     '#1a0a3a',
                position:       'relative',
                flexShrink:     0,
              }}>
                <img
                  loading="lazy"
                  src="/images/about-story.avif"
                  alt={isEn ? tx("Chen Shaked at the summit of Manaslu 8163m") : 'חן שקד בפסגת הר מנסלו 8163 מ׳ - ההר השמיני בגובהו בעולם'}
                  decoding="async"
                  style={{
                    position:       'absolute',
                    inset:          0,
                    width:          '100%',
                    height:         '100%',
                    objectFit:      'cover',
                    objectPosition: 'center',
                  }}
                />
              </div>
              {/* Caption */}
              <p style={{
                fontFamily:  "'Ploni', sans-serif",
                fontSize:    '13px',
                fontWeight:  400,
                color:       '#6B6B8A',
                margin:      0,
                textAlign:   'center',
                letterSpacing: '0.01em',
              }}>
                {isEn ? tx("Chen Shaked at the summit of Manaslu, 8163m") : 'חן שקד בפסגת הר מנסלו 8163 מ׳ - ההר השמיני בגובהו בעולם'}
              </p>
            </div>

            {/* Text container */}
            <div style={{
              flex:    isMobile ? '0 0 auto' : '1 1 0',
              display: 'flex',
              flexDirection: 'column',
              gap:     '20px',
            }}>
              {storyParagraphs.map((para, i) => (
                <p key={i} style={{
                  fontFamily: "'Ploni', sans-serif",
                  fontSize:   isMobile ? '16px' : '17px',
                  fontWeight: i === storyParagraphs.length - 1 ? 600 : 300,
                  color:      i === storyParagraphs.length - 1 ? '#3B1F8C' : '#3D3B52',
                  margin:     0,
                  lineHeight: 1.85,
                }}>
                  {para}
                </p>
              ))}

              {/* Signature */}
              <p style={{
                fontFamily:  "'Ploni', sans-serif",
                fontSize:    '16px',
                fontWeight:  500,
                color:       '#7C3AED',
                margin:      '8px 0 0',
                lineHeight:  1.6,
                whiteSpace:  'pre-line',
              }}>
                {storySign}
              </p>
            </div>

          </div>
        </div>



        {/* ── Team section ── */}
        <div style={{
          borderTop:  '1px solid #ECEAF8',
          background: '#FFFFFF',
          padding:    isMobile ? '40px 5%' : '64px 5%',
        }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto' }}>

            {/* Section heading */}
            <div style={{ textAlign: 'center', marginBottom: isMobile ? '32px' : '48px' }}>
              <p style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      '13px',
                fontWeight:    600,
                color:         '#7C3AED',
                margin:        '0 0 10px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}>
                {isEn ? tx("The people behind every summit") : 'האנשים מאחורי כל פסגה'}
              </p>
              <h2 style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      isMobile ? '26px' : '36px',
                fontWeight:    700,
                color:         '#0A0818',
                margin:        0,
                letterSpacing: '-0.03em',
                lineHeight:    1.1,
              }}>
                {isEn ? tx("Meet Our Team") : 'הכירו את הצוות שלנו'}
              </h2>
            </div>

            {/* Grid */}
            <div style={{
              display:             'grid',
              gridTemplateColumns: `repeat(${teamCols}, 1fr)`,
              gap:                 '24px',
              alignContent:        'start',
            }}>
              {team.map((member, i) => (
                <TeamCard key={i} member={member} />
              ))}
            </div>

          </div>
        </div>

        {/* ── Giving section ── */}
        <div style={{
          borderTop:  '1px solid #ECEAF8',
          background: '#FAF5FF',
          padding:    isMobile ? '48px 5%' : '72px 5%',
        }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto' }}>

            {/* Heading */}
            <div style={{ textAlign: 'center', marginBottom: isMobile ? '36px' : '52px' }}>
              <p style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      '13px',
                fontWeight:    600,
                color:         '#7C3AED',
                margin:        '0 0 10px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}>
                {isEn ? tx("Giving back") : 'נותנים בחזרה'}
              </p>
              <h2 style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      isMobile ? '26px' : '36px',
                fontWeight:    700,
                color:         '#0A0818',
                margin:        '0 0 16px',
                letterSpacing: '-0.03em',
                lineHeight:    1.2,
              }}>
                {isEn ? tx("Because Every Child Deserves to Celebrate") : 'כי כל ילד ראוי לחגוג'}
              </h2>
              <p style={{
                fontFamily: "'Ploni', sans-serif",
                fontSize:   FS.body,
                fontWeight: 300,
                color:      '#6B6B8A',
                margin:     '0 auto',
                lineHeight: 1.75,
                maxWidth:   '600px',
                direction:  isEn ? 'ltr' : 'rtl',
              }}>
                {isEn
                  ? tx(
                  "A child fighting cancer shouldn't have to give up their birthday. Every month we receive wishes directly from the children and make sure every one of them gets exactly what they dreamed of."
                )
                  : 'ילד שנלחם בסרטן לא צריך לוותר על יום ההולדת שלו. כל חודש אנחנו מקבלים משאלות ישירות מהילדים ומוודאים שכל אחד מקבל בדיוק את מה שחלם עליו.'}
              </p>
            </div>

            {/* Real photos */}
            <GiftPhotoGrid isEn={isEn} />


          </div>
        </div>

        {/* ── Press section ── */}
        <div style={{ borderTop: '1px solid #ECEAF8' }}>
          <PressSection />
        </div>

      </main>
      <SiteFooter />
    </>
  );
}
