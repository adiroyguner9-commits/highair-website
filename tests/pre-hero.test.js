/* The pre-hero (scripts/generate-html-shells.mjs) is a static copy of each
   page's header bar and hero, painted before any JavaScript runs. It only works
   if it matches the React hero to the pixel, so every size and overlay it uses
   is checked here against the component that draws the real one. If a hero's
   size or overlay changes, change PRE_HERO_CSS / PRE_HERO_BG with it.
   Measured identical at 360, 412, 800 and 1350px wide on 24 Oct 2026. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = p => readFileSync(resolve(__dirname, '..', p), 'utf8');
const shells = read('scripts/generate-html-shells.mjs');
const has = (file, ...needles) => { const src = read(file); for (const n of needles) expect(src, `${file} should contain ${n}`).toContain(n); };

describe('pre-hero matches the real hero', () => {
  it('header bar: 80px, white', () => {
    expect(shells).toContain('#ha-pre .b{position:fixed;top:0;left:0;right:0;height:80px;background:#fff;z-index:10}');
  });

  it('home: 90vh under a 124px spacer (80px on phones), poster under a 72% overlay', () => {
    has('src/components/web_v2/HomeV2.jsx', "paddingTop: isMobile ? '80px' : '124px'");
    has('src/components/web_v2/HeroSection.jsx', "height: '90vh'", "backgroundPosition: 'center'", "background: 'rgba(10,8,24,0.72)'");
    expect(shells).toContain("'#ha-pre .sp{height:124px}'");
    expect(shells).toContain('#ha-pre .home{height:90vh}');
    expect(shells).toContain('{#ha-pre .sp{height:80px}');
    /* a spacer, never a margin: HomeV2 pads <main>, so #root must start at 0 */
    expect(shells).not.toMatch(/\.home\{margin-top/);
    expect(shells).toContain('linear-gradient(rgba(10,8,24,.72),rgba(10,8,24,.72))');
  });

  /* phones: at least 520px since 12 Dec 2026 (room between the title and the rating pill, 08d4caa) */
  it('trip page: full screen (65% on phones), same gradient and backdrop', () => {
    has('src/components/web_v2/ExpeditionDetail.jsx',
      "height: isMobile ? '65dvh' : '100dvh'",
      "minHeight: isMobile ? '520px' : '600px'",
      "background: '#0A0818'",
      "background: 'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.65) 100%)'");
    expect(shells).toContain('#ha-pre .trip{height:100dvh;min-height:600px}');
    expect(shells).toContain('#ha-pre .trip{height:65dvh;min-height:520px}');
    expect(shells).toContain('linear-gradient(to bottom,rgba(0,0,0,.35),rgba(0,0,0,.65))');
  });

  it('Treks / Climbs: 440px (340 on phones), same gradient', () => {
    has('src/components/web_v2/WorldExpeditionsPage.jsx',
      "minHeight: isMobile ? '340px' : '440px'",
      "background: 'linear-gradient(to bottom, rgba(10,8,24,0.55), rgba(10,8,24,0.78))'");
    expect(shells).toContain('#ha-pre .list{height:440px}');
    expect(shells).toContain('#ha-pre .list{height:340px}');
  });

  it('blog post: 440px (300 on phones) under 80px, 45% overlay, the post\'s own focus', () => {
    has('src/components/web_v2/BlogPost.jsx',
      "height:     isMobile ? '300px' : '440px'",
      "marginTop:  '80px'",
      "background: 'rgba(0,0,0,0.45)'",
      "${post.imgPosition || 'center'}/cover no-repeat");
    expect(shells).toContain('#ha-pre .blog{margin-top:80px;height:440px}');
    expect(shells).toContain('#ha-pre .blog{height:300px}');
  });

  it('the Balkan diary (a page of its own): its .bd-hero, under 80px, with its own gradient', () => {
    has('src/components/web_v2/diary/diary.css',
      '.bd-hero{position:relative;margin-top:80px;height:min(78vh,640px);min-height:440px;',
      '.bd-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
      '.bd-hero:after{background:linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.55) 42%,rgba(10,8,24,.08) 78%)}');
    expect(shells).toContain("'#ha-pre .diary{margin-top:80px;height:min(78vh,640px);min-height:440px}'");
    expect(shells).toContain("linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.55) 42%,rgba(10,8,24,.08) 78%),url(${img}) ${pos || 'center'}/cover no-repeat");
    expect(shells).toContain("post.ownText ? { heroKind: post.heroKind || 'diary', preHero: preHeroHtml(post.heroKind || 'diary', localImg(post.img), post.imgPosition) }");
    /* the hero photo's focus (the page's object-position) is the post's, so the pre-hero shows the same slice */
    has('src/components/web_v2/diary/DiaryPage.jsx', 'style={{ objectPosition: trip.pos(trip.heroPhoto) }}');
    has('src/data/blogData.js', 'imgPosition:      photoPos(HERO_PHOTO),');
  });

  it('the Everest diary: the same .bd-hero box, its own gradient (diary-ev), at its photo\'s focus', () => {
    has('src/components/web_v2/diary/everest.css',
      '.bd.ev .bd-hero.ev:after{background:linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.5) 45%,rgba(10,8,24,.05) 80%)}');
    expect(shells).toContain("'#ha-pre .diary-ev{margin-top:80px;height:min(78vh,640px);min-height:440px}'");
    expect(shells).toContain("linear-gradient(to top,rgba(10,8,24,.92) 0%,rgba(30,27,75,.5) 45%,rgba(10,8,24,.05) 80%),url(${img}) ${pos || 'center'}/cover no-repeat");
    has('src/data/blogData.js', "heroKind:         'diary-ev',", 'imgPosition:      everestPos(EVEREST_HERO),');
    has('src/components/web_v2/EverestDiary.jsx', "heroClass: 'ev'");
  });

  it('phones break at the same width as useBreakpoint', () => {
    has('src/website/useBreakpoint.js', '(max-width: 767.98px)');
    expect(shells).toContain('@media (max-width:767.98px)');
  });
});

describe('pre-hero lifecycle', () => {
  it('the first Suspense fallback repeats it, only on the page it was painted for', () => {
    has('src/main.jsx',
      "getComputedStyle(bootPre).display !== 'none' ? bootPre.outerHTML : ''",
      'pathname === BOOT_PATH',
      '<Suspense fallback={<BootFallback />}>');
  });

  /* 8 Nov 2026: lab Chrome can hold its first frames 1-2s after the image is
     ready; the swap then waits for the first recorded paint, at most 3s more */
  it('the first render waits for the pre-hero image (800ms at most), then for its first paint (3s at most)', () => {
    has('src/main.jsx', 'Promise.all([preHeroOnScreen(), foreignTexts()]).then(() => createRoot(', 'wait(800)', 'wait(3000)',
      "type: 'largest-contentful-paint', buffered: true", "document.visibilityState === 'hidden'", "const box = BOOT_HTML && bootPre.querySelector('.h')");
  });

  it('the homepage copy hides itself before the body on every other route', () => {
    expect(shells).toContain('.ha-nopre #ha-pre{display:none}');
    expect(shells).toContain('if(location.pathname!=="/")document.documentElement.classList.add("ha-nopre")');
  });
});
