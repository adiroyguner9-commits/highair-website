/**
 * BlogPost.jsx - /blog/:slug
 * Individual blog post page - Hebrew RTL
 */
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Analytics } from '../../utils/analytics.js';
import { COLOR, RADIUS, EASING, FS } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { usePhoneHero } from '../../website/phoneHero.js';
import { useNearView } from '../../website/useInView.js';
import { SK_LIGHT } from './Skeleton.jsx';
import { srcSetOf, smallOf } from '../../website/imageVariants.js';
import { usePageMeta } from '../../website/usePageMeta.js';
import { POSTS, isNewsPost } from 'virtual:blog-index';   // titles and covers only (scripts/lib/vite-blog-split.mjs)
import { blogLang, postField, postInLang, postShare } from '../../data/blogLang.js';
import { postBadge, relatedPosts } from '../../data/blogSections.js';
import { tx } from '../../website/lang.js';
import { readPostContent, preloadPostContent, openPost } from '../../data/blogContent.js';
import { authorOf } from '../../data/authors.js';
import Header from './Header.jsx';
import SiteFooter from './SiteFooter.jsx';
import MountainBackdrop from './MountainBackdrop.jsx';
import BlogDiagram from './BlogDiagram.jsx';

// ── Helpers ──────────────────────────────────────────────

/* One photo inside a post. The soft blurred fill behind it is a CSS background, and a browser
   downloads a background with the page wherever it sits: every photo of a guide came down in
   full before the reader had scrolled to it (audit, 11 Nov 2026: 3.2MB on load, ten photos of
   460-590KB). The fill now waits until the photo is near the screen and takes the lighter copy
   (it is blurred, so nothing looks different), and the photo offers that copy to a screen that
   needs no more. `sizes` is never narrower than the column, so the photo keeps the size it had. */
/* A YouTube video inside the article, so the reader stays on the site (owner, 16 Nov 2026: "הסרטון
   שיוטמע בתוך הכתבה ולא יוציא מהאתר"). Only the thumbnail loads with the page; the player
   (youtube-nocookie, allowed by the CSP) loads on the first press, so the page stays fast. */
function YouTubeEmbed({ block, lang }) {
  const [on, setOn]       = useState(false);
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${block.id}/maxresdefault.jpg`);
  const title = block.title || '';
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: RADIUS.xl, overflow: 'hidden', background: '#000' }}>
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${block.id}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setOn(true)}
          aria-label={(lang === 'en' ? 'Play the video: ' : 'הפעלת הסרטון: ') + title}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 0, background: 'none', cursor: 'pointer' }}
        >
          <img loading="lazy" decoding="async" src={thumb} alt=""
            onError={() => setThumb(`https://i.ytimg.com/vi/${block.id}/hqdefault.jpg`)}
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

/* A photo still to come (`pending` in the post's data): an empty, marked frame, a draft state
   that is not for publishing (owner, 24 Nov 2026, the day trips in Tanzania). `n` numbers a
   collage slot. */
function EmptyPhoto({ src, n, style }) {
  return (
    <div data-photo-slot={src || ''} aria-hidden="true" style={{
      boxSizing:      'border-box',
      background:     '#F5F0FF',
      border:         '1.5px dashed #C4B5FD',
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      gap:            '6px',
      color:          '#7C3AED',
      ...style,
    }}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <circle cx="9" cy="10" r="1.8" />
        <path d="M21 16l-5-5L7 20" />
      </svg>
      {n && <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 600 }}>{n}</span>}
    </div>
  );
}

function PostImage({ block }) {
  const [ref, near] = useNearView();
  const srcSet = srcSetOf(block.src);
  /* Until the photo is in, its frame holds a photo's usual shape in shimmer: the box had no
     height, so the text below jumped down when each photo landed (owner, 21 Dec 2026). */
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);
  useEffect(() => { if (imgRef.current?.complete && imgRef.current.naturalWidth) setLoaded(true); }, []);
  return (
    <div ref={ref} style={{
      position:     'relative',
      width:        '100%',
      maxHeight:    '560px',
      aspectRatio:  loaded ? undefined : '16 / 10',
      borderRadius: RADIUS.xl,
      overflow:     'hidden',
      display:      'flex',
      alignItems:   'center',
      justifyContent: 'center',
      background:   loaded ? '#000' : SK_LIGHT,
      backgroundSize: loaded ? undefined : '400% 100%',
      animation:    loaded ? undefined : 'shimmer 1.6s ease-in-out infinite',
    }}>
      {/* Blurred background fill */}
      {near && (
        <div style={{
          position:   'absolute',
          inset:      0,
          backgroundImage:    `url(${smallOf(block.src)})`,
          backgroundSize:     'cover',
          backgroundPosition: 'center',
          filter:     'blur(18px)',
          transform:  'scale(1.12)',
          opacity:    0.7,
        }} />
      )}
      {/* Actual image, full and unclipped */}
      <img
        loading="lazy"
        src={block.src}
        ref={imgRef}
        srcSet={srcSet}
        sizes={srcSet ? '(max-width: 768px) 100vw, 960px' : undefined}
        alt={block.alt || block.caption || ''}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        style={{
          position:  'relative',
          zIndex:    1,
          maxWidth:  '100%',
          maxHeight: '560px',
          width:     'auto',
          height:    'auto',
          display:   'block',
        }}
      />
    </div>
  );
}

/* The cover of a related post, at the foot of the page. It is 140px tall and was the full
   photo, downloaded with the page: three covers, about half a megabyte, for cards most readers
   never reach. Now the lighter copy, once the reader is near, the way the blog list does it. */
function RelatedCover({ post }) {
  const [ref, near] = useNearView();
  return (
    <div ref={ref} style={{
      height:     '140px',
      background: post.img && near
        ? `url(${smallOf(post.img)}) ${post.imgPosition || 'center'}/cover no-repeat`
        : 'linear-gradient(135deg, #1e1b4b, #4338ca, #7c3aed)',
    }} />
  );
}

function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function calcReadingTime(content) {
  const textWords = content
    .filter(b => ['text', 'heading', 'section'].includes(b.type))
    .map(b => b.value || '')
    .join(' ')
    .split(/\s+/).length;
  const listWords = content
    .filter(b => b.type === 'list' || b.type === 'stops')
    .flatMap(b => b.type === 'stops' ? b.items.map(x => `${x.title} ${x.text}`) : b.items)
    .join(' ')
    .split(/\s+/).length;
  return Math.max(1, Math.round((textWords + listWords) / 200));
}

function extractTOC(content) {
  return content
    .map((block, i) => {
      if (block.type === 'section') return { id: `toc-${i}`, label: block.value, level: 'section' };
      if (block.type === 'heading') return { id: `toc-${i}`, label: block.value, level: 'heading' };
      return null;
    })
    .filter(Boolean);
}

/* text: a darker shade for the label where the brand colour is too light on
   white (foreign sites, WCAG AA; owner approved the mockup, 6 Nov 2026). */
function ShareBtn({ color, text, onClick, children }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display:      'inline-flex',
        alignItems:   'center',
        gap:          '5px',
        padding:      '7px 12px',
        borderRadius: '999px',
        border:       `1.5px solid ${color}`,
        background:   hovered ? color : 'transparent',
        color:        hovered ? '#fff' : (text || color),
        fontFamily:   "'Ploni', sans-serif",
        fontSize:     '12px',
        fontWeight:   600,
        cursor:       'pointer',
        transition:   'all 0.2s',
        whiteSpace:   'nowrap',
        flexShrink:   0,
      }}
    >
      {children}
    </button>
  );
}

// ── Main component ────────────────────────────────────────

/* slug: for a post that has a page of its own on the Hebrew site and its own route
   (TrekTrainingGuide.jsx), which shows its text here on the other sites. */
export default function BlogPost({ slug: fixedSlug }) {
  const params     = useParams();
  const slug       = fixedSlug || params.slug;
  const navigate   = useNavigate();
  const { isMobile } = useBreakpoint();
  const { t, i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl = dir === 'rtl';
  const isEn = i18n.language !== 'he';
  const lang = blogLang(i18n.language);
  /* A post not published in this site's language is not there (blogLang.js). */
  const post = POSTS.find(p => p.slug === slug && postInLang(p, lang));
  const heroImg = usePhoneHero(post?.img, 'blog');   // a phone gets the slice it shows

  const [copied, setCopied] = useState(false);
  const progressBarRef = useRef(null);

  // Scroll tracking - progress bar (direct DOM, no React re-render)
  useEffect(() => {
    const onScroll = () => {
      const el    = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      const pct   = total > 0 ? (el.scrollTop / total) * 100 : 0;
      if (progressBarRef.current) progressBarRef.current.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* The related posts' text, once the browser is idle, so opening one is instant. */
  useEffect(() => {
    if (!post) return undefined;
    const go = () => relatedPosts(post, POSTS, lang)
      .forEach(p => preloadPostContent(p.slug, lang));
    const id = 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2000);
    return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id));
  }, [post, isEn]);

  /* NOTE: Article + FAQPage + BreadcrumbList JSON-LD is baked into the static
     HTML shell by scripts/generate-html-shells.mjs (single source of truth,
     crawlable without JS). Do NOT inject schema at runtime here — it would
     duplicate the shell's and trip Google's Rich Results duplicate-schema flags. */

  /* Language-aware fields — must be declared before usePageMeta */
  const postTitle    = postField(post, 'title', lang);
  /* The page's own headline, when the post has one longer than the card's one-line title
     (owner's Tali Varshavsky article, 22 Nov 2026: the full headline on the page, the
     32-character title on the magazine card). Hebrew and English only. */
  const postHeadline = (lang === 'he' ? post?.headline : lang === 'en' ? post?.headlineEn : '') || postTitle;
  const postExcerpt  = postField(post, 'excerpt', lang);
  const postContent  = post ? readPostContent(post.slug, lang) : [];   // waits (Suspense) for the text
  const postCategory = postBadge(post, lang);   // a guide shows its destination, as in the magazine
  const author       = authorOf(post);

  /* seoTitle — optional shorter version for <title> / og:title (H1 still uses postTitle) */
  const postSeoTitle = post
    ? (lang === 'he' ? (post.seoTitle || postTitle) : (post[{ en: 'seoTitleEn', de: 'seoTitleDe', es: 'seoTitleEs' }[lang]] || postTitle))
    : '';

  const BASE = 'https://www.highair-expeditions.com';

  usePageMeta(post ? {
    title:         `${postSeoTitle} | HighAir Expeditions`,
    description:   postExcerpt,
    canonicalPath: `/blog/${post.slug}`,
    image:         (post.ogImg || post.img) ? `${BASE}${post.ogImg || post.img}` : undefined,
    ogType:        'article',
    /* jsonLd intentionally omitted — schema lives in the static shell (see note above) */
  } : {
    title:         isRtl ? 'מאמר לא נמצא | המגזין של HighAir' : 'Article Not Found | The HighAir Magazine',
    description:   isRtl ? 'המאמר המבוקש לא נמצא. חזרו למגזין של HighAir Expeditions: מדריכים מלאים לכל היעדים שלנו, וחדשות מעולם טיפוס ההרים והטרקים.' : 'The requested article was not found. Back to the HighAir Expeditions magazine: complete guides to all our destinations, and news from the world of climbing and trekking.',
    canonicalPath: `/blog/${slug}`,
    noIndex:       true,
  });

  /* An article that does not exist goes to the magazine, in the same language
     (owner, 5 Nov 2026: no dead ends). */
  if (!post) return <Navigate to="/blog" replace />;

  /* The title and the address the share buttons send: this site's own */
  const { title: shareTitle, url: pageUrl } = postShare(post, lang);
  const readingTime = calcReadingTime(postContent);

  const shareWA = () => {
    Analytics.shareWhatsApp(post.title);
    const text = encodeURIComponent(`${shareTitle}\n${pageUrl}?utm_source=whatsapp&utm_medium=social&utm_campaign=blog`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const shareFB = () => {
    Analytics.shareFacebook(post.title);
    const url = encodeURIComponent(`${pageUrl}?utm_source=facebook&utm_medium=social&utm_campaign=blog`);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
  };

  const copyLink = () => {
    Analytics.shareCopyLink(post.title);
    navigator.clipboard.writeText(`${pageUrl}?utm_source=copy&utm_medium=social&utm_campaign=blog`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ direction: dir, fontFamily: "'Ploni', sans-serif", background: 'transparent', minHeight: '100vh' }}>
      <MountainBackdrop />
      <Header />

      {/* ── Reading Progress Bar ── */}
      <div style={{ position: 'fixed', top: isMobile ? '80px' : '124px', right: 0, left: 0, height: '3px', background: '#ECEAF8', zIndex: 999, willChange: 'transform', transform: 'translateZ(0)' }}>
        <div ref={progressBarRef} style={{
          height:     '100%',
          width:      '0%',
          background: 'linear-gradient(to left, #7C3AED, #6D28D9)',
          transition: 'width 0.1s linear',
        }} />
      </div>

      {/* ── Hero ── */}
      <div style={{
        width:      '100%',
        height:     isMobile ? '300px' : '440px',
        background: post.img
          ? `url(${heroImg}) ${post.imgPosition || 'center'}/cover no-repeat`
          : 'linear-gradient(135deg, #1e1b4b, #4338ca, #7c3aed)',
        position:   'relative',
        marginTop:  '80px',
      }}>
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
        <div style={{
          position:       'absolute',
          inset:          0,
          display:        'flex',
          flexDirection:  'column',
          justifyContent: 'flex-end',
          padding:        isMobile ? '32px 6%' : '48px 5%',
          direction:      dir,
        }}>
          <div style={{ maxWidth: '960px', margin: '0 auto', width: '100%' }}>
            {/* Category + reading time badges */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
              {postCategory && (
                <span style={{
                  background:     'rgba(109,40,217,0.85)',
                  backdropFilter: 'blur(6px)',
                  color:          '#fff',
                  fontFamily:     "'Ploni', sans-serif",
                  fontSize:       '12px',
                  fontWeight:     700,
                  padding:        '4px 12px',
                  borderRadius:   RADIUS.full,
                }}>
                  {postCategory}
                </span>
              )}
              <span style={{
                background:     'rgba(255,255,255,0.15)',
                backdropFilter: 'blur(6px)',
                color:          'rgba(255,255,255,0.9)',
                fontFamily:     "'Ploni', sans-serif",
                fontSize:       '12px',
                fontWeight:     400,
                padding:        '4px 12px',
                borderRadius:   RADIUS.full,
              }}>
                {readingTime} {t('blogPost.readTime')}
              </span>
              {/* The guide's author (guides only; news is the company's) */}
              {author && (
                <span style={{
                  background:     'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(6px)',
                  color:          'rgba(255,255,255,0.9)',
                  fontFamily:     "'Ploni', sans-serif",
                  fontSize:       '12px',
                  fontWeight:     400,
                  padding:        '4px 12px',
                  borderRadius:   RADIUS.full,
                }}>
                  {isEn ? tx('By {0}', [author.nameEn]) : `מאת ${author.nameHe}`}
                </span>
              )}
              {post.dateIso && isNewsPost(post) && (
                <span style={{
                  background:     'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(6px)',
                  color:          'rgba(255,255,255,0.9)',
                  fontFamily:     "'Ploni', sans-serif",
                  fontSize:       '12px',
                  fontWeight:     400,
                  padding:        '4px 12px',
                  borderRadius:   RADIUS.full,
                  direction:      'ltr',
                }}>
                  {fmtDate(post.dateIso)}
                </span>
              )}
            </div>
            <h1 style={{
              fontFamily:    "'Ploni', sans-serif",
              fontSize:      isMobile ? '24px' : '40px',
              fontWeight:    800,
              color:         '#FFFFFF',
              margin:        0,
              letterSpacing: '-0.02em',
              lineHeight:    1.2,
              textShadow:    '0 2px 16px rgba(0,0,0,0.4)',
              textAlign:     'start',
            }}>
              {postHeadline}
            </h1>
          </div>
        </div>
      </div>

      {/* ── Photo credit ── */}
      {post.imgCredit && (
        <div style={{
          textAlign:  'right',
          padding:    '6px 16px',
          background: '#F5F4FB',
          borderBottom: '1px solid #ECEAF8',
          fontFamily: "'Ploni', sans-serif",
          fontSize:   '11px',
          color:      '#6B6B8A',
          direction:  'ltr',
        }}>
          📷 {post.imgCredit}
        </div>
      )}

      {/* ── Content ── */}
      <div
        id="main-content"
        style={{
          maxWidth: '960px',
          margin:   '0 auto',
          padding:  isMobile ? '40px 5% 80px' : '60px 5% 100px',
        }}>

        {/* Back link */}
        <button
          onClick={() => navigate('/blog')}
          style={{
            display:    'inline-flex',
            alignItems: 'center',
            gap:        '6px',
            background: 'transparent',
            border:     'none',
            color:      COLOR.primary,
            fontFamily: "'Ploni', sans-serif",
            fontSize:   '14px',
            fontWeight: 600,
            cursor:     'pointer',
            padding:    '0 0 32px',
            transition: `color 0.2s ${EASING.out}`,
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#7C3AED'; }}
          onMouseLeave={e => { e.currentTarget.style.color = COLOR.primary; }}
        >
          {t('blogPost.back')}
        </button>

        {/* ── Article Body ── */}
        <article>
          {postContent.map((block, i) => {
            const id = `toc-${i}`;

            if (block.type === 'section') return (
              <div key={i} id={id} style={{ margin: '72px 0 44px', textAlign: 'center' }}>
                <h2 style={{
                  fontFamily:    "'Ploni', sans-serif",
                  fontSize:      isMobile ? '26px' : '34px',
                  fontWeight:    800,
                  color:         '#0A0818',
                  letterSpacing: '-0.03em',
                  lineHeight:    1.15,
                  margin:        '0 0 14px',
                }}>
                  {block.value}
                </h2>
                <div style={{
                  width:        '48px',
                  height:       '4px',
                  borderRadius: '2px',
                  background:   'linear-gradient(to left, #7C3AED, #6D28D9)',
                  margin:       '0 auto',
                }} />
              </div>
            );

            if (block.type === 'heading') return (
              <div key={i} id={id} style={{ margin: '32px 0 20px' }}>
                <div style={{
                  height:       '1px',
                  background:   'linear-gradient(to left, transparent, #DDD6FE, transparent)',
                  margin:       '0 0 32px',
                }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', direction: dir }}>
                  <div style={{
                    width:        '4px',
                    height:       '28px',
                    borderRadius: '2px',
                    background:   'linear-gradient(to bottom, #7C3AED, #6D28D9)',
                    flexShrink:   0,
                  }} />
                  <h2 style={{
                    fontFamily:    "'Ploni', sans-serif",
                    fontSize:      isMobile ? '20px' : '26px',
                    fontWeight:    700,
                    color:         '#0A0818',
                    letterSpacing: '-0.02em',
                    lineHeight:    1.3,
                    margin:        0,
                  }}>
                    {block.value}
                  </h2>
                </div>
              </div>
            );

            if (block.type === 'subheading') return (
              <h3 key={i} id={id} style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      isMobile ? '17px' : '20px',
                fontWeight:    700,
                color:         '#4C1D95',
                letterSpacing: '-0.01em',
                lineHeight:    1.4,
                margin:        '28px 0 10px',
              }}>
                {block.value}
              </h3>
            );

            if (block.type === 'text') return (
              <p key={i} style={{
                fontFamily: "'Ploni', sans-serif",
                fontSize:   isMobile ? '16px' : '18px',
                fontWeight: 300,
                color:      '#3D3B5A',
                lineHeight: 1.85,
                margin:     '0 0 20px',
              }}>
                {block.value}
              </p>
            );

            if (block.type === 'list') return (
              <ul key={i} style={{
                margin:      '0 0 24px',
                paddingRight: block.noMarker ? '4px' : '20px',
                paddingLeft: 0,
                listStyle:   block.noMarker ? 'none' : 'disc',
              }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{
                    fontFamily:   "'Ploni', sans-serif",
                    fontSize:     isMobile ? '16px' : '18px',
                    fontWeight:   400,
                    color:        '#3D3B5A',
                    lineHeight:   1.85,
                    marginBottom: '6px',
                  }}>
                    {item}
                  </li>
                ))}
              </ul>
            );

            if (block.type === 'cta') return (
              <div key={i} style={{ margin: '56px 0 32px', textAlign: 'center' }}>
                <a
                  href={block.href}
                  style={{
                    display:       'inline-block',
                    direction:     dir,
                    padding:       '13px 28px',
                    borderRadius:  '50px',
                    background:    'linear-gradient(135deg, #6D28D9, #7C3AED)',
                    color:         '#FFFFFF',
                    fontFamily:    "'Ploni', sans-serif",
                    fontSize:      isMobile ? '15px' : '16px',
                    fontWeight:    700,
                    textDecoration:'none',
                    boxShadow:     '0 4px 16px rgba(109,40,217,0.30)',
                    transition:    'transform 0.2s ease, box-shadow 0.2s ease',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(109,40,217,0.40)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)';    e.currentTarget.style.boxShadow = '0 4px 16px rgba(109,40,217,0.30)'; }}
                >
                  {isEn ? (block.textEn || block.text) : block.text} {isEn ? '→' : '←'}
                </a>
              </div>
            );

            if (block.type === 'extlink') return (
              <a
                key={i}
                href={block.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display:        'flex',
                  alignItems:     'center',
                  gap:            '12px',
                  margin:         '0 0 24px',
                  padding:        '14px 18px',
                  background:     '#F8F7FF',
                  border:         '1px solid #E2DCFF',
                  borderRadius:   '10px',
                  textDecoration: 'none',
                  direction:      dir,
                  transition:     'border-color 0.15s ease, background 0.15s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#A78BFA'; e.currentTarget.style.background = '#F0EBFF'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#E2DCFF'; e.currentTarget.style.background = '#F8F7FF'; }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                  <polyline points="15 3 21 3 21 9"/>
                  <line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: isMobile ? '14px' : '15px', fontWeight: 600, color: '#4C1D95', lineHeight: 1.3 }}>
                    {isEn ? (block.textEn || block.text) : block.text}
                  </div>
                  <div style={{ fontFamily: "'Ploni', sans-serif", fontSize: '12px', fontWeight: 300, color: '#9CA3AF', marginTop: '2px', direction: 'ltr', textAlign: isEn ? 'left' : 'right' }}>
                    {block.href}
                  </div>
                </div>
              </a>
            );

            if (block.type === 'callout') return (
              <div key={i} style={{
                background:   '#F5F0FF',
                border:       '1.5px solid #DDD6FE',
                borderRadius: RADIUS.lg,
                padding:      isMobile ? '20px 20px' : '24px 28px',
                margin:       '28px 0',
                direction:    dir,
              }}>
                {block.title && (
                  <p style={{
                    fontFamily:    "'Ploni', sans-serif",
                    fontSize:      isMobile ? '15px' : '16px',
                    fontWeight:    700,
                    color:         '#4C1D95',
                    margin:        '0 0 10px',
                    letterSpacing: '-0.01em',
                  }}>
                    {block.title}
                  </p>
                )}
                {block.items ? (
                  <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                    {block.items.map((item, idx) => (
                      <li key={idx} style={{
                        fontFamily:  "'Ploni', sans-serif",
                        fontSize:    isMobile ? '15px' : '17px',
                        fontWeight:  300,
                        color:       '#3D3B5A',
                        lineHeight:  1.8,
                        display:     'flex',
                        gap:         '10px',
                        marginBottom: idx < block.items.length - 1 ? '6px' : 0,
                      }}>
                        <span style={{ color: '#7C3AED', fontWeight: 700, flexShrink: 0 }}>✦</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   isMobile ? '15px' : '17px',
                    fontWeight: 300,
                    color:      '#3D3B5A',
                    lineHeight: 1.8,
                    margin:     0,
                  }}>
                    {block.value}
                  </p>
                )}
              </div>
            );

            if (block.type === 'image') return (
              <figure key={i} style={{ margin: '36px 0' }}>
                {block.pending ? (
                  <EmptyPhoto src={block.src} style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: RADIUS.xl }} />
                ) : block.src ? (
                  <PostImage block={block} />
                ) : (
                  <div style={{
                    width:        '100%',
                    height:       '320px',
                    borderRadius: RADIUS.xl,
                    background:   block.grad || 'linear-gradient(135deg, #1a1a3e, #2d4a7a)',
                  }} />
                )}
                {block.caption && (
                  <figcaption style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   '13px',
                    color:      '#6B6B8A',
                    textAlign:  'center',
                    marginTop:  '10px',
                  }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

            /* Six photos of one place, 3 by 2 on a computer and 2 by 3 on a phone (owner,
               24 Nov 2026, the day trips in Tanzania: "קולאז׳ של 6 תמונות בכל טיול"). The photos
               come from the post's data; a slot marked `pending` has no photo yet and shows an
               empty, numbered frame (a draft, not for publishing). Each tile is about 300px wide,
               so it takes the lighter copy. */
            if (block.type === 'collage') return (
              <figure key={i} style={{ margin: '32px 0 36px' }}>
                <div style={{
                  display:             'grid',
                  gridTemplateColumns: `repeat(${isMobile ? 2 : 3}, minmax(0, 1fr))`,
                  gap:                 isMobile ? '8px' : '10px',
                }}>
                  {(block.images || []).map((im, j) => {
                    const tile = { aspectRatio: '4 / 3', borderRadius: RADIUS.md, overflow: 'hidden', boxSizing: 'border-box' };
                    if (im.pending || !im.src) return <EmptyPhoto key={j} src={im.src} n={j + 1} style={tile} />;
                    return (
                      <div key={j} style={{ ...tile, background: '#ECEAF8' }}>
                        <img
                          loading="lazy"
                          decoding="async"
                          src={smallOf(im.src)}
                          alt={(isEn ? im.altEn : im.alt) || `${block.alt || ''} ${j + 1}`.trim()}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: im.pos || 'center', display: 'block' }}
                        />
                      </div>
                    );
                  })}
                </div>
                {block.caption && (
                  <figcaption style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   '13px',
                    color:      '#6B6B8A',
                    textAlign:  'center',
                    marginTop:  '10px',
                  }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

            if (block.type === 'youtube') return (
              <figure key={i} style={{ margin: '36px 0' }}>
                <YouTubeEmbed block={block} lang={lang} />
                {block.caption && (
                  <figcaption style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   '13px',
                    color:      '#6B6B8A',
                    textAlign:  'center',
                    marginTop:  '10px',
                  }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

            /* A drawn figure (BlogDiagram.jsx), its labels in the page's language */
            if (block.type === 'diagram') return (
              <figure key={i} style={{ margin: '36px 0' }}>
                <BlogDiagram name={block.name} lang={lang} big={isMobile} />
                {block.caption && (
                  <figcaption style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   '13px',
                    color:      '#6B6B8A',
                    textAlign:  'center',
                    marginTop:  '10px',
                  }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

            /* The stops of a route, one card each: photo, name, height, a few lines
               (owner's Tali Varshavsky article, 22 Nov 2026). `tone: 'yellow'` marks one card. */
            if (block.type === 'stops') return (
              <div key={i} style={{ display: 'grid', gap: '14px', margin: '28px 0 40px', direction: dir }}>
                {block.items.map((it, j) => {
                  const yellow = it.tone === 'yellow';
                  return (
                    <div key={j} style={{
                      display:             'grid',
                      gridTemplateColumns: isMobile ? 'minmax(0,1fr)' : '180px minmax(0,1fr)',
                      background:          yellow ? '#FFFAEB' : '#F5F0FF',
                      border:              `1.5px solid ${yellow ? '#F2C230' : '#DDD6FE'}`,
                      borderRadius:        '14px',
                      overflow:            'hidden',
                    }}>
                      <img
                        loading="lazy"
                        decoding="async"
                        src={smallOf(it.src)}
                        alt={it.alt || ''}
                        style={{
                          width:          isMobile ? '100%' : '180px',
                          height:         isMobile ? 'auto' : '180px',
                          aspectRatio:    isMobile ? '4 / 3' : undefined,
                          objectFit:      'cover',
                          objectPosition: it.pos || 'center',
                          display:        'block',
                        }}
                      />
                      <div style={{ padding: '18px 22px', minWidth: 0 }}>
                        <h3 style={{
                          fontFamily: "'Ploni', sans-serif",
                          fontSize:   '20px',
                          fontWeight: 700,
                          color:      '#0A0818',
                          margin:     '0 0 6px',
                        }}>
                          {it.title}
                          {it.tag && (
                            <span style={{
                              fontSize:          '14px',
                              fontWeight:        600,
                              color:             yellow ? '#9A6B00' : '#6D28D9',
                              marginInlineStart: '8px',
                              whiteSpace:        'nowrap',
                            }}>
                              {it.tag}
                            </span>
                          )}
                        </h3>
                        <p style={{
                          fontFamily: "'Ploni', sans-serif",
                          fontSize:   '16px',
                          fontWeight: 300,
                          color:      '#3D3B5A',
                          lineHeight: 1.75,
                          margin:     0,
                        }}>
                          {it.text}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            );

            if (block.type === 'video') return (
              <figure key={i} style={{ margin: '36px 0' }}>
                <div style={{
                  position:       'relative',
                  width:          '100%',
                  borderRadius:   RADIUS.xl,
                  overflow:       'hidden',
                  display:        'flex',
                  alignItems:     'center',
                  justifyContent: 'center',
                  background:     '#000',
                }}>
                  {/* Blurred poster background — same treatment as images */}
                  {block.poster && (
                    <div style={{
                      position:           'absolute',
                      inset:              0,
                      backgroundImage:    `url(${block.poster})`,
                      backgroundSize:     'cover',
                      backgroundPosition: 'center',
                      filter:             'blur(18px)',
                      transform:          'scale(1.12)',
                      opacity:            0.6,
                    }} />
                  )}
                  <video
                    src={block.src}
                    poster={block.poster}
                    controls
                    playsInline
                    preload="none"
                    style={{
                      position:  'relative',
                      zIndex:    1,
                      maxWidth:  '100%',
                      maxHeight: '680px',
                      width:     'auto',
                      height:    'auto',
                      display:   'block',
                    }}
                  />
                </div>
                {block.caption && (
                  <figcaption style={{
                    fontFamily: "'Ploni', sans-serif",
                    fontSize:   '13px',
                    color:      '#6B6B8A',
                    textAlign:  'center',
                    marginTop:  '10px',
                  }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

            return null;
          })}
        </article>

        {/* ── Bottom Share Bar ── */}
        <div style={{
          display:    'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap:        '8px',
          margin:     '72px 0 40px',
          overflowX:  'auto',
          /* The label was squeezed and cut at the edge on a phone ("אהבתם? שתפו:",
             "Gefällt es Ihnen? Teilen:"), so the row wraps (6 Nov 2026, all sites). */
          flexWrap:   'wrap',
        }}>
          <span style={{ fontFamily: "'Ploni', sans-serif", fontSize: '14px', color: '#6B6B8A', fontWeight: 600 }}>
            {t('blogPost.share')}
          </span>
          <ShareBtn color="#25D366" text={isRtl ? undefined : '#0F7B5F'} onClick={shareWA}>
            <WhatsAppIcon /> WhatsApp
          </ShareBtn>
          <ShareBtn color="#1877F2" text={isRtl ? undefined : '#1466D6'} onClick={shareFB}>
            <FacebookIcon /> Facebook
          </ShareBtn>
          <ShareBtn color={copied ? '#059669' : '#6B6B8A'} onClick={copyLink}>
            {copied ? t('blogPost.copied') : t('blogPost.copyLink')}
          </ShareBtn>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '1px solid #ECEAF8', margin: '0 0 48px' }} />

        {/* ── Related Posts ── */}
        {(() => {
          /* Related = same category only (e.g. News shows News); a guide's own destination first (blogSections.js) */
          const related = relatedPosts(post, POSTS, lang);
          if (!related.length) return null;
          return (
            <div style={{ marginBottom: '56px' }}>
              <h3 style={{
                fontFamily:    "'Ploni', sans-serif",
                fontSize:      isMobile ? '20px' : '24px',
                fontWeight:    700,
                color:         '#0A0818',
                letterSpacing: '-0.02em',
                margin:        '0 0 24px',
                textAlign:     'start',
              }}>
                {t('blogPost.moreArticles')}
              </h3>
              <div style={{
                display:             'grid',
                gridTemplateColumns: isMobile ? '1fr' : `repeat(${Math.min(related.length, 3)}, 1fr)`,
                gap:                 '20px',
              }}>
                {related.map(p => (
                  <div
                    key={p.slug}
                    onClick={() => openPost(navigate, p.slug, lang)}
                    style={{
                      background:   '#FFFFFF',
                      borderRadius: RADIUS.xl,
                      border:       '1px solid #ECEAF8',
                      overflow:     'hidden',
                      cursor:       'pointer',
                      transition:   `all 0.25s ${EASING.out}`,
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform  = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow  = '0 12px 40px rgba(109,40,217,0.12)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform  = 'translateY(0)';
                      e.currentTarget.style.boxShadow  = 'none';
                    }}
                  >
                    <RelatedCover post={p} />
                    <div style={{ padding: '16px 18px 20px', direction: dir }}>
                      <p style={{
                        fontFamily:    "'Ploni', sans-serif",
                        fontSize:      '15px',
                        fontWeight:    700,
                        color:         '#0A0818',
                        margin:        '0 0 8px',
                        lineHeight:    1.35,
                        letterSpacing: '-0.01em',
                        display:         '-webkit-box',
                        WebkitLineClamp: 1,
                        WebkitBoxOrient: 'vertical',
                        overflow:        'hidden',
                      }}>
                        {postField(p, 'title', lang)}
                      </p>
                      <p style={{
                        fontFamily:      "'Ploni', sans-serif",
                        fontSize:        '13px',
                        color:           '#6B6B8A',
                        margin:          0,
                        lineHeight:      1.6,
                        fontWeight:      300,
                        height:          'calc(1.6em * 3)',
                        display:         '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow:        'hidden',
                      }}>
                        {postField(p, 'excerpt', lang)}
                      </p>
                      <div style={{ color: COLOR.primary, fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700, marginTop: '10px' }}>
                        {t('blogPost.readMore')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ── CTA ── */}
        <div style={{
          background:   'linear-gradient(135deg, #F5F0FF, #EDE9FE)',
          borderRadius: RADIUS.xl,
          padding:      isMobile ? '28px 24px' : '36px 40px',
          textAlign:    'center',
          border:       '1px solid #DDD6FE',
        }}>
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '22px', fontWeight: 700, color: '#0A0818', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
            {t('blogPost.ctaTitle')}
          </p>
          <p style={{ fontFamily: "'Ploni', sans-serif", fontSize: '15px', color: '#6B6B8A', margin: '0 0 24px', fontWeight: 300, lineHeight: 1.7 }}>
            {t('blogPost.ctaDesc')}
          </p>
          <button
            onClick={() => navigate('/')}
            style={{
              padding:      '13px 32px',
              borderRadius: RADIUS.full,
              border:       'none',
              background:   COLOR.primary,
              color:        '#FFFFFF',
              fontFamily:   "'Ploni', sans-serif",
              fontSize:     FS.btn,
              fontWeight:   700,
              cursor:       'pointer',
              transition:   `background 0.2s ${EASING.out}`,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#7C3AED'; }}
            onMouseLeave={e => { e.currentTarget.style.background = COLOR.primary; }}
          >
            {t('blogPost.ctaBtn')}
          </button>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────

function WhatsAppIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
      <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.532 5.862L.057 23.882l6.214-1.47A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-4.964-1.348l-.356-.212-3.69.873.939-3.601-.232-.369A9.818 9.818 0 1112 21.818z"/>
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}
