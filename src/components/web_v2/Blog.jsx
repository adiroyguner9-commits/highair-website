/**
 * Blog.jsx - /blog
 * Article listing page - Hebrew RTL
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { COLOR, RADIUS, EASING, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePageMeta } from '../../website/usePageMeta.js';
import { POSTS, isNewsPost } from 'virtual:blog-index';   // titles and covers only (scripts/lib/vite-blog-split.mjs)
import { blogLang, postField, postInLang } from '../../data/blogLang.js';
import { magazineSections, inSection, postBadge } from '../../data/blogSections.js';
import { tx } from '../../website/lang.js';
import { openPost } from '../../data/blogContent.js';
import { smallOf } from '../../website/imageVariants.js';
import { useNearView } from '../../website/useInView.js';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import MountainBackdrop from './MountainBackdrop.jsx';

/* Newest first. The posts live in blogData.js; there is no Blog table. */
const SORTED_POSTS = [...POSTS].sort((a, b) => (b.dateIso || '').localeCompare(a.dateIso || ''));

function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function PostCard({ post }) {
  const navigate = useNavigate();
  const [photoRef, photoNear] = useNearView();
  const { isMobile } = useBreakpoint();
  const { t, i18n } = useTranslation();
  const isEn = i18n.language !== 'he';
  const dir  = isEn ? 'ltr' : 'rtl';

  const lang     = blogLang(i18n.language);
  const title    = postField(post, 'title', lang);
  const excerpt  = postField(post, 'excerpt', lang);
  const category = postBadge(post, lang);   // a guide shows its destination (blogSections.js)

  function handleNav() { openPost(navigate, post.slug, lang); }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={title}
      onClick={handleNav}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleNav()}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 12px 40px rgba(109,40,217,0.14)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.05)'; }}
      style={{
        background:   '#FFFFFF',
        borderRadius: RADIUS.xl,
        border:       '1px solid #ECEAF8',
        overflow:     'hidden',
        cursor:       'pointer',
        boxShadow:    '0 2px 12px rgba(0,0,0,0.05)',
        transition:   `box-shadow 0.25s ${EASING.out}`,
        display:      'flex',
        flexDirection:'column',
        outline:      'none',
      }}
    >
      {/* Image or gradient placeholder */}
      <div ref={photoRef} style={{
        height:     '200px',
        background: post.img && photoNear
          ? `url(${smallOf(post.img)}) ${post.imgPositionCard || post.imgPosition || 'center'}/cover no-repeat`
          : 'linear-gradient(135deg, #1e1b4b, #4338ca, #7c3aed)',
        flexShrink: 0,
        position:   'relative',
      }}>
        {/* Category badge */}
        <div style={{
          position:   'absolute',
          top:        '14px',
          right:      '14px',
          background: 'rgba(109,40,217,0.85)',
          backdropFilter: 'blur(6px)',
          color:      '#fff',
          fontFamily: "'Ploni', sans-serif",
          fontSize:   '12px',
          fontWeight: 700,
          padding:    '4px 12px',
          borderRadius: RADIUS.full,
        }}>
          {category}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '22px 24px 28px', direction: dir, flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h2 style={{
          fontFamily:    "'Ploni', sans-serif",
          fontSize:      isMobile ? '18px' : '20px',
          fontWeight:    700,
          color:         '#0A0818',
          margin:        0,
          lineHeight:    1.35,
          letterSpacing: '-0.01em',
          /* every title is one line (owner, 25 Oct 2026; titles are kept to 33 characters) */
          height:        '1.35em',
          overflow:      'hidden',
          display:       '-webkit-box',
          WebkitLineClamp: 1,
          WebkitBoxOrient: 'vertical',
        }}>
          {title}
        </h2>

        <p style={{
          fontFamily: "'Ploni', sans-serif",
          fontSize:   '15px',
          fontWeight: 300,
          color:      '#6B6B8A',
          margin:     0,
          lineHeight: 1.7,
          /* exactly 3 lines on every card, so all cards are the same height (owner, 25 Oct 2026) */
          height:     `calc(1.7em * 3)`,
          overflow:   'hidden',
          display:    '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
        }}>
          {excerpt}
        </p>

        <div style={{
          display:    'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop:  '4px',
        }}>
          <div style={{
            display:    'flex',
            alignItems: 'center',
            gap:        '6px',
            color:      COLOR.primary,
            fontFamily: "'Ploni', sans-serif",
            fontSize:   '14px',
            fontWeight: 700,
          }}>
            {t('blog.readMore')}
          </div>
          {post.dateIso && isNewsPost(post) && (
            <div style={{
              fontFamily: "'Ploni', sans-serif",
              fontSize:   '12px',
              color:      '#6B6B8A',
              direction:  'ltr',
            }}>
              {fmtDate(post.dateIso)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Blog() {
  const { isMobile, isTablet } = useBreakpoint();
  const { t, i18n } = useTranslation();
  const isEn = i18n.language !== 'he';
  const dir  = isEn ? 'ltr' : 'rtl';
  /* Use a stable key ('all', a destination, or the category string) rather than a
     translated label so the filter survives language switches. */
  const [activeCategory, setActiveCategory] = useState('all');
  usePageMeta({
    title:         isEn
      ? tx('Trekking & Climbing Magazine | HighAir Expeditions')
      : 'HighAir Expeditions | מגזין טיפוס הרים וטרקים',
    description:   isEn
      ? tx('Complete guides to all our destinations, and news from the world of climbing and trekking, by HighAir Expeditions.')
      : 'מדריכים מלאים לכל היעדים שלנו, וחדשות מעולם טיפוס ההרים והטרקים, מבית HighAir Expeditions.',
    canonicalPath: '/blog',
  });

  const allLabel = t('blog.all');

  const lang  = blogLang(i18n.language);
  /* German and Spanish list only the posts written for them (blogLang.js). */
  const posts = SORTED_POSTS.filter(p => postInLang(p, lang));
  /* A chip per destination in place of "Guides" (owner, 30 Nov 2026), then News and the diaries.
     A news post or a diary about a destination shows under both (blogSections.js). */
  const categories = magazineSections(posts, lang, allLabel);

  const filtered = posts.filter(p => inSection(p, activeCategory));

  const cols = isMobile ? 1 : isTablet ? 2 : 3;

  return (
    <>
      <MountainBackdrop />
      <Header />
      <main id="main-content" style={{ background: 'transparent', minHeight: '100vh', paddingTop: isMobile ? '80px' : '124px', direction: dir }}>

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
            {t('blog.pageTitle')}
          </h1>
          <p style={{
            fontFamily: "'Ploni', sans-serif",
            fontSize:   FS.body,
            fontWeight: 300,
            color:      '#6B6B8A',
            margin:     0,
            lineHeight: 1.7,
          }}>
            {t('blog.subtitle')}
          </p>
        </div>

        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: isMobile ? '32px 5%' : '48px 5%' }}>

          {/* Category filter */}
          {/* On a phone one row that scrolls sideways, as the trip pages' months: a chip per
              destination ran to five rows and pushed the articles off the first screen. */}
          {categories.length > 1 && (
            <div style={isMobile
              ? { display: 'flex', gap: '8px', flexWrap: 'nowrap', overflowX: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none', margin: '0 0 28px', paddingBottom: '4px' }
              : { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '36px' }}>
              {categories.map(({ key, label }) => {
                const active = key === activeCategory;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveCategory(key)}
                    aria-pressed={active}
                    style={{
                      padding:      '8px 20px',
                      borderRadius: RADIUS.full,
                      border:       `2px solid ${active ? COLOR.primary : '#E5E3F0'}`,
                      background:   active ? COLOR.primary : '#FFFFFF',
                      color:        active ? '#FFFFFF' : '#4B4869',
                      fontFamily:   "'Ploni', sans-serif",
                      fontSize:     FS.btn,
                      fontWeight:   700,
                      cursor:       'pointer',
                      whiteSpace:   'nowrap',
                      flexShrink:   0,
                      transition:   `all 0.2s ${EASING.out}`,
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Grid */}
          <div style={{
            display:             'grid',
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap:                 '24px',
            minHeight:           '400px',
            alignContent:        'start',
          }}>
            {filtered.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: '#6B6B8A', fontFamily: "'Ploni', sans-serif" }}>
              {t('blog.empty')}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
