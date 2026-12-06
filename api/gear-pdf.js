/**
 * POST /api/gear-pdf: a visitor asks for a gear list PDF on a gear article.
 *
 * Owner, 29 Nov 2026: "כדי שנדע כמה אנשים באמת מורידים, אז אולי לעשות לייטבוקס כזה, רק עם שם
 * ומייל, והם יקבלו את זה גם ישירות למייל. ואז ככה גם נוכל לדעת כמה אנשים מורידים ומי."
 *
 * Body: { name, email, dest: 'kilimanjaro' | 'ebc' | 'aconcagua', consent: true, utm, referrer, _hp }.
 * Writes one row to the Airtable table "Gear Downloads" and emails the visitor the PDF (attached,
 * and a button to it) in the site's email template. Answers { ok, pdf } so the page opens the PDF at
 * once: the visitor gets the list even when the row or the email fails, which is only logged.
 */
export const config = { api: { bodyParser: true } };

import { isValidEmail, isValidName, checkRateLimit, setSecurityHeaders, escapeHtml } from './_security.js';
import { emailShell, p, button } from './_lib/email-shell.js';
import { heFirstName } from './_lib/hebFirstNames.js';

const SITE = 'https://www.highair-expeditions.com';
export const GEAR_PDFS = {
  kilimanjaro: { label: 'Kilimanjaro', he: 'קילימנג׳רו', pdf: '/docs/gear/kilimanjaro.pdf', file: 'HighAir-Kilimanjaro-gear-list.pdf' },
  ebc:         { label: 'Everest Base Camp', he: 'הטרק לאוורסט בייס קמפ', pdf: '/docs/gear/ebc.pdf', file: 'HighAir-Everest-Base-Camp-gear-list.pdf' },
  aconcagua:   { label: 'Aconcagua', he: 'אקונקגואה', pdf: '/docs/gear/aconcagua.pdf', file: 'HighAir-Aconcagua-gear-list.pdf' },
};
const TABLE = 'Gear Downloads';
const clip = (v, n) => String(v ?? '').trim().slice(0, n);

/** The visitor's email, in the site's template. `first` is the first name, already escaped. */
export function gearEmail({ first, dest }) {
  const g = GEAR_PDFS[dest];
  const url = `${SITE}${g.pdf}`;
  return {
    subject: `רשימת הציוד ל${g.he} | HighAir Expeditions`,
    html: emailShell({
      title: `רשימת הציוד ל${g.he}`,
      subtitle: 'HighAir Expeditions',
      preheader: 'הרשימה המלאה, מוכנה להדפסה',
      body: [
        p(first ? `היי ${first},` : 'היי,'),
        p(`מצורפת רשימת הציוד המלאה ל${g.he}, אותה רשימה שהמשתתפים שלנו מקבלים לפני היציאה. אפשר להדפיס אותה ולסמן כל פריט שנארז.`),
        button(url, 'לפתיחת הרשימה'),
        p('יש שאלה על ציוד או על המסע? אפשר להשיב למייל הזה ונחזור אליכם.'),
      ].join(''),
    }),
    attachments: [{ filename: g.file, path: url }],
  };
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!checkRateLimit(req, 'gear-pdf')) return res.status(429).json({ error: 'Too many requests' });

  const b = req.body || {};
  if (b._hp) return res.status(400).json({ error: 'Invalid submission' });   // bots fill the hidden field
  const name = clip(b.name, 100), email = clip(b.email, 200).toLowerCase(), dest = String(b.dest || '');
  const g = GEAR_PDFS[dest];
  if (!g) return res.status(400).json({ error: 'unknown_list' });
  if (!isValidName(name)) return res.status(400).json({ error: 'name' });
  if (!isValidEmail(email)) return res.status(400).json({ error: 'email' });
  if (b.consent !== true) return res.status(400).json({ error: 'consent' });

  const utm = b.utm || {};
  const row = {
    Name: name, Email: email, Destination: g.label, Consent: true, 'Requested At': new Date().toISOString(),
    'UTM Source': clip(utm.utm_source, 100), 'UTM Campaign': clip(utm.utm_campaign, 200), Referrer: clip(b.referrer, 300),
  };

  let id = null;
  const { AIRTABLE_TOKEN: TOKEN, AIRTABLE_BASE: BASE, RESEND_API_KEY: RESEND } = process.env;
  if (TOKEN && BASE) {
    try {
      const r = await fetch(`https://api.airtable.com/v0/${BASE}/${encodeURIComponent(TABLE)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: [{ fields: row }], typecast: true }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) id = d.records?.[0]?.id || null;
      else console.error('[gear-pdf] airtable', r.status, d.error?.type || '');
    } catch (e) { console.error('[gear-pdf] airtable', e.message); }
  }

  let emailed = false;
  if (RESEND) {
    try {
      /* Hebrew letters only in a Hebrew greeting (./_lib/hebFirstNames.js): a name typed in English is
         written in Hebrew when the table knows it, and left out when it does not. */
      const mail = gearEmail({ first: escapeHtml(heFirstName(name)), dest });
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'HighAir Expeditions <noreply@highair-expeditions.com>',
          reply_to: 'info@highair-expeditions.com',
          to: [email], subject: mail.subject, html: mail.html, attachments: mail.attachments,
        }),
      });
      emailed = r.ok;
      if (!r.ok) console.error('[gear-pdf] resend', r.status);
    } catch (e) { console.error('[gear-pdf] resend', e.message); }
  }
  if (id && emailed) {
    try {
      await fetch(`https://api.airtable.com/v0/${BASE}/${encodeURIComponent(TABLE)}/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { Emailed: true } }),
      });
    } catch { /* the row stays, only the tick is missing */ }
  }
  return res.status(200).json({ ok: true, pdf: g.pdf, emailed });
}
