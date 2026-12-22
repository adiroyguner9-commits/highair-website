/* A visitor's source survives the move between www, en, de and es (owner, 22 Dec 2026).
   Each host has its own localStorage, so the source was lost at the flag and our own address was recorded
   instead: Ruth Einhorn's sale read "highair-expeditions.com". */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { captureAttribution, getAttribution, carryAttribution } from '../src/utils/attribution.js';

const KEY = 'ha_attr_v1';
const AD = 'utm_source=fb&utm_campaign=' + encodeURIComponent('Lead | ILS | Exped | Kili | Nastia 07.10.26') + '&fbclid=IwAR123';
const stores = {};
/** Open an address in the browser, as if by a click from `from`. */
function visit(url, from = '') {
  const u = new URL(url), box = (stores[u.hostname] ||= {});
  vi.stubGlobal('localStorage', { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } });
  vi.stubGlobal('document', { referrer: from });
  const location = { hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash };
  vi.stubGlobal('window', { location, history: { state: null, replaceState: (_s, _t, to) => { const n = new URL(to, u); Object.assign(location, { pathname: n.pathname, search: n.search, hash: n.hash }); } } });
  captureAttribution();
  return location;
}
const flag = to => to + carryAttribution();   // what the language switch opens
const days = n => new Date(Date.now() - n * 864e5).toISOString();
afterEach(() => { vi.unstubAllGlobals(); for (const k of Object.keys(stores)) delete stores[k]; });

describe('the source moves with the visitor', () => {
  it('an ad on the Hebrew site is still the source on the English one', () => {
    visit(`https://www.highair-expeditions.com/expedition/kilimanjaro?${AD}`, 'https://m.facebook.com/');
    visit('https://www.highair-expeditions.com/', 'https://www.highair-expeditions.com/expedition/kilimanjaro');
    const at = visit(flag('https://en.highair-expeditions.com/'), 'https://www.highair-expeditions.com/');
    expect(at.hash).toBe('');   // off the address before the page is drawn
    const { utmParams, attribution } = getAttribution();
    expect(utmParams.utm_campaign).toBe('Lead | ILS | Exped | Kili | Nastia 07.10.26');
    expect(attribution).toMatchObject({ firstSource: 'fb · Lead | ILS | Exped | Kili | Nastia 07.10.26', firstLanding: '/expedition/kilimanjaro', fbclid: 'IwAR123', referrer: 'm.facebook.com' });
  });
  it('a Google visit, and there and back again', () => {
    visit('https://en.highair-expeditions.com/', 'https://www.google.com/');
    visit(flag('https://www.highair-expeditions.com/'), 'https://en.highair-expeditions.com/');
    expect(getAttribution().attribution.firstSource).toBe('google.com');
    visit(flag('https://de.highair-expeditions.com/'), 'https://www.highair-expeditions.com/');
    expect(getAttribution().attribution).toMatchObject({ firstSource: 'google.com', lastSource: 'google.com', referrer: 'google.com' });
  });
  it('the query of the address stays, only our own part goes', () => {
    visit('https://www.highair-expeditions.com/', 'https://www.google.com/');
    const at = visit(flag('https://en.highair-expeditions.com/treks?month=5'), 'https://www.highair-expeditions.com/');
    expect(at).toMatchObject({ pathname: '/treks', search: '?month=5', hash: '' });
    expect(visit('https://www.highair-expeditions.com/faq#visa').hash).toBe('#visa');   // any other # is left alone
  });
  it('the earliest first touch and the latest last touch win', () => {
    stores['en.highair-expeditions.com'] = { [KEY]: JSON.stringify({ first: { at: days(20), landing: '/', referrer: 'google.com' }, last: { at: days(20), landing: '/', referrer: 'google.com' } }) };
    visit(`https://www.highair-expeditions.com/?${AD}`);
    visit(flag('https://en.highair-expeditions.com/'), 'https://www.highair-expeditions.com/');
    expect(getAttribution().attribution).toMatchObject({ firstSource: 'google.com', lastSource: 'fb · Lead | ILS | Exped | Kili | Nastia 07.10.26' });
  });
});

describe('our own site is never a source', () => {
  it('moving between languages with nothing known records nothing', () => {
    visit('https://en.highair-expeditions.com/');
    expect(carryAttribution()).toBe('');
    for (const [to, from] of [['www', 'en'], ['en', 'www'], ['es', 'de']]) {
      visit(`https://${to}.highair-expeditions.com/`, `https://${from}.highair-expeditions.com/`);
      expect(getAttribution().attribution, `${from} to ${to}`).toMatchObject({ firstSource: '', referrer: '' });
    }
    expect(stores['www.highair-expeditions.com'][KEY]).toBeUndefined();
  });
  it('a record that already says our own address is mended', () => {
    const own = { at: days(3), landing: '/', referrer: 'en.highair-expeditions.com' };
    stores['www.highair-expeditions.com'] = { [KEY]: JSON.stringify({ first: own, last: { at: days(1), landing: '/', referrer: 'instagram.com' } }) };
    visit('https://www.highair-expeditions.com/');
    expect(getAttribution().attribution.firstSource).toBe('instagram.com');
    stores['www.highair-expeditions.com'] = { [KEY]: JSON.stringify({ first: own, last: own }) };
    visit('https://www.highair-expeditions.com/', 'https://www.google.com/');
    expect(getAttribution().attribution.firstSource).toBe('google.com');
  });
  it('the customers\' app is another place, as before', () => {
    visit('https://www.highair-expeditions.com/', 'https://app.highair-expeditions.com/');
    expect(getAttribution().attribution.firstSource).toBe('app.highair-expeditions.com');
  });
});

describe('what arrives in the address is not trusted', () => {
  it('broken, foreign or old content is dropped, and the address is cleaned', () => {
    const put = v => 'https://en.highair-expeditions.com/#ha-from=' + v;
    for (const bad of ['%E0%A4%A', 'null', '5', encodeURIComponent('{"first":{"at":"x","utm_source":"fb"}}'), encodeURIComponent(JSON.stringify({ first: { at: days(120), utm_source: 'fb' }, last: { at: days(1), utm_source: 'fb' } }))]) {
      expect(visit(put(bad)).hash, bad).toBe('');
      expect(getAttribution().attribution.firstSource, bad).toBe('');
    }
    visit(put(encodeURIComponent(JSON.stringify({ first: { at: days(1), utm_source: 'fb', evil: 'x', utm_campaign: 'k'.repeat(900) } }))));
    const kept = JSON.parse(stores['en.highair-expeditions.com'][KEY]).first;
    expect(kept.evil).toBeUndefined();
    expect(kept.utm_campaign).toHaveLength(300);
  });
  it('90 days still end the record', () => {
    stores['www.highair-expeditions.com'] = { [KEY]: JSON.stringify({ first: { at: days(91), utm_source: 'fb' }, last: { at: days(91), utm_source: 'fb' } }) };
    visit('https://www.highair-expeditions.com/');
    expect(getAttribution().utmParams).toEqual({});
  });
});

it('the flag takes the record along', () => {
  const s = readFileSync(new URL('../src/components/web_v2/Header.jsx', import.meta.url), 'utf8');
  expect(s).toMatch(/window\.location\.href = `https:\/\/\$\{target\}\$\{keep \? pathname \+ search : '\/'\}\$\{carryAttribution\(\)\}`/);
});
