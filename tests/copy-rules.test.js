/* Wording rules the owner set, kept from coming back (29 Nov 2026).
   Each line is one of his corrections:
     "אוורסט בייס קמפ", never "בסיס האוורסט" (29 Nov 2026)
     Lhotse = להוטסה, never לוצה / להוצה (23 Oct 2026); Nuptse = נופטסה, as the rest of the site
     התאקלמות, never אקלום (24 Oct 2026: "ימי אקלום זה לא תקין")
     פאר-אתלט is not Hebrew
     no raised maqaf (U+05BE), a plain hyphen (26 Oct 2026) */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|jsx|mjs|json|html)$/.test(name)) files.push(p);
  }
})(path.join(ROOT, 'src'));
files.push(...readdirSync(path.join(ROOT, 'api')).filter(n => n.endsWith('.js')).map(n => path.join(ROOT, 'api', n)));

const HE = 'א-ת';
const RULES = [
  ['בסיס האוורסט', new RegExp(`(?<![${HE}])[לבמוכש]?בסיס ה?אוורסט`)],
  ['לוצה / להוצה', new RegExp(`(?<![${HE}])[הולמב]{0,2}(לוצה|להוצה)(?![${HE}])`)],
  ['נופצה', new RegExp(`(?<![${HE}])[הולמב]{0,2}נופצה(?![${HE}])`)],
  ['אקלום', /אקלום/],
  ['פאר-אתלט', /פאר-?אתלט/],
  ['raised maqaf', /־/],
  ['Everest 8,849', /(?<![\d,.])8[,.]?849(?!\d)/],   // owner, 29 Nov 2026: Everest is 8,848
];
/* formRules.js lets a customer type a maqaf in a name field: that is input, not our copy */
const EXEMPT = { 'raised maqaf': ['src/website/formRules.js'] };

describe('wording rules', () => {
  for (const [name, re] of RULES) {
    it(`no "${name}" on the site`, () => {
      const hits = files.filter(f => re.test(readFileSync(f, 'utf8'))).map(f => path.relative(ROOT, f))
        .filter(f => !(EXEMPT[name] || []).includes(f));
      expect(hits).toEqual([]);
    });
  }
});
