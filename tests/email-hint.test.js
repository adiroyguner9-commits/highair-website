/* "Did you mean …?" under every email field on the site (owner, 21 Dec 2026), the app's rule. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { suggestEmail } from '../src/website/emailTypo.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('the rule', () => {
  it('catches the slips customers really made', () => {
    expect(suggestEmail('dana@gmail.con')).toBe('dana@gmail.com');
    expect(suggestEmail('dana@hmail.com')).toBe('dana@gmail.com');
    expect(suggestEmail('dana@gamil.com')).toBe('dana@gmail.com');
    expect(suggestEmail('dana@outlook.con')).toBe('dana@outlook.com');
    expect(suggestEmail('dana@walla.co')).toBe('dana@walla.co.il');
  });
  it('leaves real addresses alone', () => {
    for (const a of ['dana@gmail.com', 'dana@walla.co.il', 'dana@ymail.com', 'dana@technion.ac.il', 'dana@company.io', '', 'dana'])
      expect(suggestEmail(a)).toBeNull();
  });
});

describe('every form shows it', () => {
  const forms = {
    'src/components/web_v2/ContactPage.jsx': 'email',
    'src/components/web_v2/BookCall.jsx': 'email',
    'src/components/web_v2/WaitlistDialog.jsx': 'wl-email',
    'src/components/web_v2/CTASection.jsx': 'cta-email',
    'src/components/web_v2/IsraelDetail.jsx': 'israel-email',
    'src/components/web_v2/ExpeditionDetail.jsx': 'lead-email',
  };
  for (const [file, id] of Object.entries(forms)) {
    it(file, () => {
      const s = read(file);
      expect(s).toContain("import EmailHint from './EmailHint.jsx';");
      expect(s).toContain(`<EmailHint inputId="${id}" value={form.email}`);
      expect(s).toContain(`"${id}"`);   // the field it sits under (the waitlist builds its id as wl-${key})
    });
  }
  it('the trek quiz', () => {
    const s = read('src/website/trekMatch.js');
    expect(s).toContain("import { suggestEmail } from './emailTypo.js';");
    expect(s).toContain('id="email-hint"');
  });
  it('short, in every language of the site', () => {
    expect(read('src/components/web_v2/EmailHint.jsx')).toContain('התכוונת ל-');
    expect(JSON.parse(read('src/i18n/ui-de.json'))['Did you mean {0}?']).toBe('Meinten Sie {0}?');
    expect(JSON.parse(read('src/i18n/ui-es.json'))['Did you mean {0}?']).toBe('¿Quisiste decir {0}?');
  });
});
