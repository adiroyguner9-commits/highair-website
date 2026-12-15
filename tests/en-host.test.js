/* The English site on the en. host (5 Nov 2026, going international).
   middleware.js sends en. page requests to the English shells that
   generate-html-shells.mjs writes to dist/en/, and the en. host is no longer
   kept out of search. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { englishShellPath, config } from '../middleware.js';

describe('en. host routing', () => {
  it('sends the en. homepage and trip pages to their English shells', () => {
    expect(englishShellPath('en.highair-expeditions.com', '/')).toBe('/en/index.html');
    expect(englishShellPath('en.highair-expeditions.com', '/expedition/kilimanjaro-kosher')).toBe('/en/expedition/kilimanjaro-kosher/index.html');
    expect(englishShellPath('en.highair-expeditions.com', '/expedition/kilimanjaro/')).toBe('/en/expedition/kilimanjaro/index.html');
  });

  it('leaves www, assets, api and other paths alone', () => {
    expect(englishShellPath('www.highair-expeditions.com', '/')).toBeNull();
    expect(englishShellPath('www.highair-expeditions.com', '/expedition/kilimanjaro')).toBeNull();
    for (const p of ['/assets/index-abc.js', '/api/submit-lead', '/expedition/../api', '/expedition/a/b', '/blog/a/b']) {
      expect(englishShellPath('en.highair-expeditions.com', p), p).toBeNull();
    }
  });

  it('only runs on page paths', () => {
    expect(config.matcher).toEqual(['/', '/expedition/:slug', '/about', '/blog', '/contact', '/app', '/annual-plan', '/treks', '/climbs', '/courses',
      '/blog/:slug', '/terms', '/privacy', '/cancellation', '/accessibility', '/shop', '/safari', '/nepal', '/book', '/book/:path*',
      '/sitemap.xml', '/robots.txt']);
    /* a translated post has its own page now (de-es-sites.test.js); an unknown one still gets the app shell */
    for (const p of ['/blog/no-such-post', '/book/kilimanjaro', '/book/kilimanjaro/ABC123']) {
      expect(englishShellPath('en.highair-expeditions.com', p), p).toBe('/en/spa.html');
      expect(englishShellPath('de.highair-expeditions.com', p), p).toBe('/de/spa.html');
      expect(englishShellPath('www.highair-expeditions.com', p), p).toBeNull();
    }
    /* The legal pages have a page of their own on every foreign site. They were the bare app shell,
       whose canonical is the homepage, while the sitemaps listed them (review, 1 Dec 2026). */
    for (const p of ['/terms', '/privacy', '/cancellation', '/accessibility', '/privacy/']) {
      const page = p.replace(/\//g, '');
      for (const l of ['en', 'de', 'es']) expect(englishShellPath(`${l}.highair-expeditions.com`, p), `${l} ${p}`).toBe(`/${l}/${page}/index.html`);
      expect(englishShellPath('www.highair-expeditions.com', p), p).toBeNull();
    }
    expect(englishShellPath('en.highair-expeditions.com', '/about')).toBe('/en/about/index.html');
    expect(englishShellPath('en.highair-expeditions.com', '/annual-plan/')).toBe('/en/annual-plan/index.html');
  });

  it('the en. host is no longer marked noindex', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const enRule = vercel.headers.find(h => (h.has || []).some(c => c.type === 'host' && /^en\./.test(c.value)));
    expect(enRule).toBeUndefined();
    expect(readFileSync('src/website/usePageMeta.js', 'utf8')).not.toMatch(/isEnHost \? 'noindex/);
  });
});
