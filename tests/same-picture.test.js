import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8');

/* Owner, 31 Dec 2026: a refresh shows the page as it was at once, on every system of ours, the website too. */
describe('a refresh keeps the picture of the page', () => {
  const html = read('index.html'), js = read('public/same-picture.js'), place = read('src/utils/refreshPlace.js');
  it('a visitor\'s first page never waits for it: read in the head only on a refresh that has a picture', () => {
    const at = html.indexOf('/same-picture.js" data-keep="tab"');
    expect(at).toBeGreaterThan(0); expect(at).toBeLessThan(html.indexOf('<body>'));
    expect(html.slice(at - 260, at)).toContain("type === 'reload' && sessionStorage.getItem('ha-picture')");
    expect(html).not.toMatch(/\n\s*<script[^>]*src="\/same-picture\.js"/);
  });
  it('and it is brought once the page has loaded', () => {
    expect(place).toContain("window.addEventListener('load', later, { once: true })"); expect(place).toContain("s.setAttribute('data-keep', 'tab')");
    expect(read('src/main.jsx')).toContain('keepPictureForRefresh();');
  });
  it('what a visitor typed is not kept', () => {
    expect(js).toContain("else if (worker && o.type !== 'password' && o.type !== 'file') c.setAttribute('value', o.value); else c.removeAttribute('value');");
    expect(js).toContain("c.textContent = worker ? o.value : '';");
  });
});
