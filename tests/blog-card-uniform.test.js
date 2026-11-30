/* The magazine cards look the same (owner, 25 Oct 2026): every title is one
   line (at most 32 characters, Hebrew and English) and every description is
   3 lines (135 to 145 Hebrew characters). Only two categories. */
import { describe, it, expect } from 'vitest';
import { POSTS } from '../src/data/blogData.js';

describe('magazine cards are uniform', () => {
  it('titles fit one line', () => {
    expect(POSTS.filter(p => p.title.length > 32).map(p => p.title)).toEqual([]);
    expect(POSTS.filter(p => p.titleEn.length > 32).map(p => p.titleEn)).toEqual([]);
  });
  it('descriptions fill three lines', () => {
    expect(POSTS.filter(p => p.excerpt.length < 135 || p.excerpt.length > 145).map(p => `${p.slug} ${p.excerpt.length}`)).toEqual([]);
  });
  it('three categories only: news, guides and trip diaries (owner, 29 Nov 2026: "קטגוריה גם של יומן מסע")', () => {
    expect([...new Set(POSTS.map(p => p.category))].sort()).toEqual(['חדשות', 'יומן מסע', 'מדריכים']);
    expect([...new Set(POSTS.map(p => p.categoryEn))].sort()).toEqual(['Guides', 'News', 'Trip Diary']);
  });
  it('every post has its own cover photo (owner, 30 Nov 2026: two posts with the same Kilimanjaro cover "זה לא תקין")', () => {
    const seen = {};
    for (const p of POSTS) (seen[p.img] = seen[p.img] || []).push(p.slug);
    expect(Object.entries(seen).filter(([, slugs]) => slugs.length > 1)).toEqual([]);
  });
  it('a title that asks a question ends with a question mark (owner, 30 Nov 2026: "אם זה שאלה אז שיהיה סימן שאלה בסוף")', () => {
    const asks = s => /^(מתי|איך|כמה|איזה|איזו|אילו|באיזה|באיזו|מה|למה|האם|איפה|היכן|מי)\s/.test(s);
    expect(POSTS.filter(p => asks(p.title) && !p.title.endsWith('?')).map(p => p.title)).toEqual([]);
    expect(POSTS.filter(p => p.seoTitle && asks(p.seoTitle) && !p.seoTitle.includes('?')).map(p => p.seoTitle)).toEqual([]);
    const asksEn = s => /^(When|How|What|Which|Why|Where|Who|Is|Are|Can|Do|Does|Should)\s/.test(s);
    expect(POSTS.filter(p => asksEn(p.titleEn) && !p.titleEn.endsWith('?')).map(p => p.titleEn)).toEqual([]);
  });
});
