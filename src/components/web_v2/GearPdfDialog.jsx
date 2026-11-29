/**
 * GearPdfDialog.jsx - the window that hands out a gear list PDF for a name and an email.
 *
 * Owner, 29 Nov 2026: "לייטבוקס כזה, רק עם שם ומייל, והם יקבלו את זה גם ישירות למייל. ואז ככה גם
 * נוכל לדעת כמה אנשים מורידים ומי." The request goes to /api/gear-pdf (a row in "Gear Downloads"
 * and the email); the PDF opens from the window's own link at once, so nobody waits for the mail.
 * The same consent box and words as the site's lead forms. A browser that already asked opens the
 * PDF straight away next time (localStorage ha_gear_pdf_asked).
 */
import { useEffect, useRef, useState } from 'react';
import { getAttribution } from '../../utils/attribution.js';
import { trackEvent } from '../../utils/analytics.js';

export const ASKED_KEY = 'ha_gear_pdf_asked';
const NEEDED = 'נא למלא את השדה';
const CONSENT_NEEDED = 'יש לסמן את האישור כדי לשלוח';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export const askedBefore = () => { try { return localStorage.getItem(ASKED_KEY) === '1'; } catch { return false; } };

export default function GearPdfDialog({ dest, title, pdf, cover, onClose }) {
  const [form, setForm] = useState({ name: '', email: '', consent: false, _hp: '' });
  const [needed, setNeeded] = useState({});
  const [state, setState] = useState('form');   // form | sending | done | failed
  const first = useRef(null);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => first.current?.focus(), 60);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; clearTimeout(t); };
  }, [onClose]);

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); if (needed[k]) setNeeded(n => ({ ...n, [k]: '' })); };

  async function submit(e) {
    e.preventDefault();
    const miss = {};
    if (form.name.trim().length < 2) miss.name = NEEDED;
    if (!EMAIL_RE.test(form.email.trim())) miss.email = form.email.trim() ? 'כתובת המייל לא תקינה' : NEEDED;
    if (!form.consent) miss.consent = CONSENT_NEEDED;
    if (Object.keys(miss).length) { setNeeded(miss); return; }
    setState('sending');
    try {
      const r = await fetch('/api/gear-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), dest, consent: true, _hp: form._hp,
          utm: getAttribution().utmParams || {}, referrer: document.referrer || '' }),
      });
      if (r.status === 400) {
        const d = await r.json().catch(() => ({}));
        if (d.error === 'email') { setNeeded({ email: 'כתובת המייל לא תקינה' }); setState('form'); return; }
        if (d.error === 'name') { setNeeded({ name: NEEDED }); setState('form'); return; }
      }
      setState(r.ok ? 'done' : 'failed');
    } catch { setState('failed'); }
    try { localStorage.setItem(ASKED_KEY, '1'); } catch { /* private mode */ }
    trackEvent('gear_pdf_request', { list: dest });
  }

  const field = (k, label, type, auto) => (
    <label className="gpd-field">
      <span>{label}</span>
      <input ref={k === 'name' ? first : undefined} type={type} autoComplete={auto} value={form[k]} dir={type === 'email' ? 'ltr' : undefined}
        onChange={e => set(k, e.target.value)} aria-invalid={!!needed[k]} />
      {needed[k] && <em>{needed[k]}</em>}
    </label>
  );

  return (
    <div className="gpd" role="dialog" aria-modal="true" aria-label={title} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="gpd-card" dir="rtl" lang="he">
        <button type="button" className="gpd-x" onClick={onClose} aria-label="סגירה">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
        <img className="gpd-cover" src={cover} alt="" width="480" height="679" />
        {state === 'done' || state === 'failed' ? (
          <div className="gpd-done">
            <h3>{state === 'done' ? 'הרשימה בדרך למייל' : 'הרשימה מוכנה'}</h3>
            <p>{state === 'done' ? <>שלחנו אותה ל-<bdi dir="ltr">{form.email.trim()}</bdi>. אפשר לפתוח אותה כבר עכשיו:</> : 'אפשר לפתוח אותה כאן:'}</p>
            <a href={pdf} target="_blank" rel="noopener" className="gpd-btn">פתיחת ה-PDF</a>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h3>{title}</h3>
            <p className="gpd-sub">השאירו שם ומייל: הרשימה תיפתח מיד ותגיע גם אליכם למייל.</p>
            {field('name', 'שם מלא', 'text', 'name')}
            {field('email', 'מייל', 'email', 'email')}
            <input className="gpd-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form._hp} onChange={e => set('_hp', e.target.value)} />
            <label className="gpd-consent">
              <input type="checkbox" checked={form.consent} onChange={e => set('consent', e.target.checked)} />
              <span>אני מסכימ/ה למדיניות הפרטיות ולקבלת דיוור שיווקי · <a href="/privacy" target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>לצפייה במדיניות פרטיות</a></span>
            </label>
            {needed.consent && <em className="gpd-need">{needed.consent}</em>}
            <button type="submit" className="gpd-btn" disabled={state === 'sending'}>{state === 'sending' ? 'שולחים...' : 'קבלת הרשימה'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
