/* The <title> a blog post's static shell carries is the one the page sets when it loads: the post's
   seoTitle (else its title), then the brand. The shell put the brand first and the short card title
   after it, so Google, link previews and AI crawlers read "HighAir Expeditions | ויזה לטנזניה:
   המדריך המלא" while the page said "ויזה לטנזניה ולזנזיבר לישראלים: מחיר, אתר רשמי ושלבים" (30 Nov 2026). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('blog post titles', () => {
  it('the shell and the page build the same title', () => {
    const shell = readFileSync('scripts/generate-html-shells.mjs', 'utf8');
    const page = readFileSync('src/components/web_v2/BlogPost.jsx', 'utf8');
    expect(shell).toContain('const shellTitle = post.seoTitle || postTitle;');
    expect(shell).toContain('`${shellTitle} | HighAir Expeditions`');
    expect(shell).not.toContain('`HighAir Expeditions | ${postTitle}`');
    expect(page).toContain("(lang === 'he' ? (post.seoTitle || postTitle)");
    expect(page).toContain('title:         `${postSeoTitle} | HighAir Expeditions`');
  });
});
