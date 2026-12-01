/* International groups (5 Nov 2026): the English site sells separate
   international departures. A trip with airtableEventsEn lists only those on
   en., and the Hebrew site keeps its own groups and never shows them. */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { EXPS } from '../src/data/mockData.js';
import { groupEventsOf, INTERNATIONAL_GROUPS_OPEN } from '../src/website/sites.js';

const withIntl = EXPS.filter(e => e.airtableEventsEn?.length);

describe('international groups', () => {
  it('Kilimanjaro and Kilimanjaro Kosher have international group events', () => {
    expect(withIntl.map(e => e.slug).sort()).toEqual(['kilimanjaro', 'kilimanjaro-kosher']);
  });

  it('international events never overlap the Hebrew site\'s events', () => {
    const hebrew = new Set(EXPS.flatMap(e => e.airtableEvents || []).map(x => x.toLowerCase()));
    for (const e of withIntl) for (const ev of e.airtableEventsEn) expect(hebrew.has(ev.toLowerCase()), ev).toBe(false);
  });

  it('the English copy of those trips no longer points to Israel-only services', () => {
    for (const e of withIntl) {
      const text = JSON.stringify([e.descEn, e.includedEn, e.notIncludedEn, e.importantToNoteEn, e.itineraryEn]);
      expect(text, e.slug).not.toMatch(/trek in Israel|via our travel agent|via our insurance agent|back (home )?to Israel|Hebrew-speaking|preparation trek in Israel/);
    }
  });
});

describe('international copy keeps every line', () => {
  it('included / not-included lists have as many English lines as Hebrew ones', () => {
    for (const e of EXPS.filter(x => x.airtableEventsEn?.length)) {
      expect(e.includedEn.length, `${e.slug} included`).toBe(e.included.length);
      expect(e.notIncludedEn.length, `${e.slug} notIncluded`).toBe(e.notIncluded.length);
    }
  });
});

/* There are no international groups for now, so every site lists the Israeli groups' dates
   (owner, 2 Dec 2026: "כרגע שבאתר באנגלית הבינלאומי יראה את התאריכים של הקבוצות הישראליות"). */
describe('which groups a site lists', () => {
  const kili = EXPS.find(e => e.slug === 'kilimanjaro'), kosher = EXPS.find(e => e.slug === 'kilimanjaro-kosher'), ebc = EXPS.find(e => e.slug === 'everest-base-camp');

  it('the switch is off: the foreign sites list the Israeli groups, on every trip', () => {
    expect(INTERNATIONAL_GROUPS_OPEN).toBe(false);
    for (const l of ['en', 'de', 'es', 'he']) {
      expect(groupEventsOf(kili, l), l).toEqual(['Kilimanjaro', 'Kilimanjaro_with_Safari']);
      expect(groupEventsOf(kosher, l), l).toEqual(kosher.airtableEvents);
      expect(groupEventsOf(ebc, l), l).toEqual(ebc.airtableEvents);          // listed nothing abroad before
    }
    for (const e of EXPS) for (const l of ['en', 'de', 'es']) {
      expect(groupEventsOf(e, l).some(ev => /International/i.test(ev)), `${e.slug} ${l}`).toBe(false);
    }
    expect(groupEventsOf(null, 'en')).toEqual([]);
    expect(groupEventsOf({}, 'en')).toEqual([]);
  });
  it('the Hebrew site never lists an international group, whatever the switch says', () => {
    const src = fs.readFileSync('src/website/sites.js', 'utf8');
    expect(src).toContain("if (lang !== 'he' && INTERNATIONAL_GROUPS_OPEN && exp.airtableEventsEn?.length) return exp.airtableEventsEn;");
  });
  it('the trip page, the annual plan and the agents\u2019 knowledge file ask the one rule', () => {
    expect(fs.readFileSync('src/components/web_v2/ExpeditionDetail.jsx', 'utf8')).toContain('const groupEvents = groupEventsOf(exp, i18n.language);');
    const plan = fs.readFileSync('src/components/web_v2/AnnualPlan.jsx', 'utf8');
    expect(plan).toContain('return groupEventsOf(e, i18n.language).some(ev => ev.toLowerCase() === lower);');
    /* a foreign plan lists only the trips that site offers (no Sinai or Elbrus on the English one) */
    expect(plan).toContain('if (abroad && !SITE_EXPS.some(n => n.slug === e.slug)) return false;');
    expect(fs.readFileSync('scripts/generate-agent-knowledge.mjs', 'utf8')).toContain("internationalGroups: groupEventsOf(e, 'en'),");
  });
});
