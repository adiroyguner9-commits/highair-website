/* The app reads the blog in two parts (scripts/lib/vite-blog-split.mjs, 28 Oct
   2026): an index without the articles' text, and each post's text in each
   language as its own chunk. Before, the homepage downloaded every article
   (307KB compressed) to show three cards. */
import { describe, it, expect } from 'vitest';
import { readIntl } from '../scripts/lib/vite-blog-split.mjs';
const INTL = readIntl();
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import blogSplit from '../scripts/lib/vite-blog-split.mjs';
import { POSTS } from '../src/data/blogData.js';

const root = resolve(__dirname, '..');
const plugin = blogSplit({ root });
const ctx = { addWatchFile() {}, error(m) { throw new Error(m); } };
const load = id => plugin.load.call(ctx, plugin.resolveId(id));
const evalModule = src => import(`data:text/javascript;base64,${Buffer.from(src.replace(/import\(/g, '(() => null)(')).toString('base64')}`);

const files = dir => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : [p];
});

describe('blog split', () => {
  it('the dev server watches files only, never a folder (a folder broke the homepage in dev, 30 Nov 2026)', async () => {
    const watched = [];
    await plugin.load.call({ ...ctx, addWatchFile: f => watched.push(f) }, plugin.resolveId('virtual:blog-index'));
    expect(watched.length).toBeGreaterThan(10);
    expect(watched.filter(f => statSync(f).isDirectory())).toEqual([]);
    expect(watched.some(f => /blog-intl\/de\/.+\.json$/.test(f))).toBe(true);
  });
  it('the index has every post, without its text', async () => {
    const src = await load('virtual:blog-index');
    const index = await evalModule(src);
    expect(index.POSTS.map(p => p.slug)).toEqual(POSTS.map(p => p.slug));
    expect(index.POSTS.some(p => 'content' in p || 'contentEn' in p)).toBe(false);
    expect(src.length).toBeLessThan(74 * 1024);   // 60 KB until 23 Nov 2026 (training guide, Balkan diary), 64 KB until 29 Nov 2026 (three gear articles), 68 KB until 30 Nov 2026 (three Nepal guides, question titles)
    expect(Object.keys(index.CONTENT)).toEqual(POSTS.map(p => p.slug));
    expect(index.isNewsPost({ category: 'חדשות' })).toBe(true);
    expect(index.isNewsPost({ category: 'מדריכים', categoryEn: 'Guides' })).toBe(false);
  });

  it('each post\'s text, in each language, is exactly the one in blogData.js', async () => {
    for (const p of POSTS) {
      const he = (await evalModule(await load(`virtual:blog-content/${p.slug}.he`))).default;
      const en = (await evalModule(await load(`virtual:blog-content/${p.slug}.en`))).default;
      expect(he, p.slug).toEqual(p.content);
      /* English: the version written for international readers where there is
         one (src/data/blog-intl/en), else blogData.js's contentEn. */
      expect(en, p.slug).toEqual(INTL.en[p.slug]?.content || p.contentEn || p.content);
      for (const l of ['de', 'es']) {
        if (!INTL[l][p.slug]) continue;
        const t = (await evalModule(await load(`virtual:blog-content/${p.slug}.${l}`))).default;
        expect(t, `${l} ${p.slug}`).toEqual(INTL[l][p.slug].content);
      }
    }
  /* about 1s alone; the pre-push hook runs every file at once, and on this
     8GB Mac under load it passed 5s and stopped two pushes (8 Nov 2026) */
  }, 20000);

  it('no page in the app imports blogData.js itself', () => {
    const offenders = files(join(root, 'src')).filter(f => /\.(jsx?|tsx?)$/.test(f))
      .filter(f => /from ['"][^'"]*blogData\.js['"]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('the post page waits for its text, and links open posts as transitions', () => {
    const post = readFileSync(join(root, 'src/components/web_v2/BlogPost.jsx'), 'utf8');
    expect(post).toContain("readPostContent(post.slug, lang)");
    expect(post).toContain("openPost(navigate, p.slug, lang)");
    for (const f of ['Blog.jsx', 'BlogPreview.jsx']) {
      expect(readFileSync(join(root, 'src/components/web_v2', f), 'utf8'), f).toContain("openPost(navigate, post.slug, lang)");
    }
    expect(readFileSync(join(root, 'vite.config.js'), 'utf8')).toContain('plugins: [react(), blogSplit()]');
  });
});
