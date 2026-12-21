/**
 * WaitlistDialog.jsx - the waitlist form for a trip with no page yet (website/waitlist.js).
 * A sheet from the bottom on a phone, a box in the middle on a computer. Name, phone, email
 * and the consent box, sent to /api/submit-lead like every other lead form, with the
 * Source "Waitlist - <Hebrew name>" that a trip page's own waitlist button sends.
 */
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getAttribution } from '../../utils/attribution.js';
import { Analytics, trackLead } from '../../utils/analytics.js';
import { identifyFromResponse } from '../../utils/posthog.js';
import { RADIUS, COLOR } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { tx } from '../../website/lang.js';
import { nameTyped, emailLooksRight, leadErrorKind, LEAD_ERROR_HE, LEAD_ERROR_EN,
         FIELD_NEEDED_HE, FIELD_NEEDED_EN, CONSENT_NEEDED_HE, CONSENT_NEEDED_EN } from '../../website/formRules.js';
import { waitlistFields } from '../../website/waitlist.js';
import PhoneField, { defaultDial, formatFullPhone, validatePhone } from './PhoneField.jsx';
import EmailHint from './EmailHint.jsx';

const FONT = "'Ploni', sans-serif";

export default function WaitlistDialog({ trip, onClose }) {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'he';
  const { isMobile } = useBreakpoint();
  const [shown, setShown] = useState(false);
  const [form, setForm] = useState({ name: '', dial: defaultDial(), phone: '', email: '', privacy: false });
  const [bad, setBad] = useState({});
  const [status, setStatus] = useState('idle');   // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const panelRef = useRef(null);
  const tripName = isRtl ? (trip.nameHe || trip.name) : (trip.nameEn || trip.name || trip.nameHe);

  /* slide in, lock the page behind, Escape closes */
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('ha-lead-sheet');   // WhatsApp and accessibility buttons step aside (index.html)
    const onKey = e => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => { try { panelRef.current?.focus({ preventScroll: true }); } catch { /* */ } }, 60);
    return () => {
      cancelAnimationFrame(r); clearTimeout(t);
      document.body.style.overflow = prev;
      document.body.classList.remove('ha-lead-sheet');
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  function close() {
    setShown(false);
    setTimeout(onClose, 300);
  }

  async function submit(e) {
    e.preventDefault();
    const miss = {
      name: !form.name.trim(),
      phone: !validatePhone(form.dial, form.phone),
      email: !emailLooksRight(form.email),
      privacy: !form.privacy,
    };
    setBad(miss);
    const first = ['name', 'phone', 'email', 'privacy'].find(k => miss[k]);
    if (first) {
      Analytics.leadSubmitError(`waitlist_${first}`);
      try { document.getElementById(`wl-${first}`)?.focus({ preventScroll: false }); } catch { /* */ }
      return;
    }
    setStatus('loading');
    try {
      const res = await fetch('/api/submit-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...getAttribution(),
          fields: {
            Name: form.name.trim(),
            Phone: formatFullPhone(form.dial, form.phone),
            Email: form.email.trim(),
            ...waitlistFields(trip),
          },
          expeditionTag: trip.nameHe || trip.name || '',
        }),
      });
      if (!res.ok) {
        let said = '';
        try { said = (await res.json())?.error || ''; } catch { /* */ }
        const kind = leadErrorKind(res.status, said);
        setErrorMsg(isRtl ? LEAD_ERROR_HE[kind] : tx(LEAD_ERROR_EN[kind]));
        setStatus('error');
        return;
      }
      identifyFromResponse(res);
      Analytics.leadSubmit({ source: 'waitlist', expedition: trip.nameHe || trip.name });
      trackLead({ source: 'waitlist', slug: trip.slug, name: trip.nameHe || trip.name });
      setStatus('success');
    } catch {
      setErrorMsg(isRtl ? LEAD_ERROR_HE.general : tx(LEAD_ERROR_EN.general));
      setStatus('error');
    }
  }

  const input = (key) => ({
    id: `wl-${key}`,
    style: {
      width: '100%', boxSizing: 'border-box', height: '48px', padding: '0 14px',
      borderRadius: '10px', border: `1.5px solid ${bad[key] ? 'rgba(248,113,113,0.8)' : 'rgba(255,255,255,0.15)'}`,
      background: 'rgba(255,255,255,0.07)', color: '#fff', fontFamily: FONT, fontSize: '16px', outline: 'none',
    },
  });
  const label = { display: 'block', fontFamily: FONT, fontSize: '14px', fontWeight: 600, color: 'rgba(255,255,255,0.65)', marginBottom: '6px' };
  const need = text => <p style={{ fontFamily: FONT, fontSize: '13px', color: '#FCA5A5', margin: '6px 0 0' }}>{text}</p>;
  const fieldNeeded = isRtl ? FIELD_NEEDED_HE : tx(FIELD_NEEDED_EN);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, direction: isRtl ? 'rtl' : 'ltr' }}>
      <div onClick={close} style={{ position: 'absolute', inset: 0, background: 'rgba(17,15,31,0.6)', opacity: shown ? 1 : 0, transition: 'opacity 0.25s' }} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={isRtl ? `רשימת המתנה: ${tripName}` : tx("Waitlist: {0}", [tripName])}
        tabIndex={-1}
        style={{
          position: 'absolute', outline: 'none', boxSizing: 'border-box', overflowY: 'auto', overscrollBehavior: 'contain',
          background: 'linear-gradient(135deg, #1e1b4b, #2d1b69)', color: '#fff',
          ...(isMobile
            ? { left: 0, right: 0, bottom: 0, maxHeight: '92dvh', borderRadius: '24px 24px 0 0',
                padding: '8px 18px calc(22px + env(safe-area-inset-bottom, 0px))',
                transform: shown ? 'translateY(0)' : 'translateY(102%)', transition: 'transform 0.3s ease-out' }
            : { top: '50%', left: '50%', width: 'min(440px, 92vw)', maxHeight: '90vh', borderRadius: RADIUS.xl,
                padding: '24px 28px 28px',
                transform: shown ? 'translate(-50%, -50%)' : 'translate(-50%, -46%)', opacity: shown ? 1 : 0,
                transition: 'transform 0.25s ease-out, opacity 0.25s' }),
        }}
      >
        {isMobile && <div style={{ width: '44px', height: '5px', borderRadius: '9px', background: 'rgba(255,255,255,0.3)', margin: '4px auto 10px' }} />}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" onClick={close} aria-label={isRtl ? 'סגירה' : tx("Close")}
            style={{ width: '36px', height: '36px', borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: '20px', lineHeight: 1, cursor: 'pointer' }}>×</button>
        </div>

        {status === 'success' ? (
          <div style={{ textAlign: 'center', padding: '12px 0 8px' }}>
            <div style={{ fontSize: '40px', marginBottom: '8px' }} aria-hidden="true">✓</div>
            <h2 style={{ fontFamily: FONT, fontSize: '22px', fontWeight: 800, margin: '0 0 8px' }}>
              {isRtl ? 'נרשמתם לרשימת ההמתנה' : tx("You're on the waitlist")}
            </h2>
            <p style={{ fontFamily: FONT, fontSize: '15px', color: 'rgba(255,255,255,0.75)', margin: '0 0 20px', lineHeight: 1.6 }}>
              {isRtl ? `נעדכן אתכם ראשונים כשייפתחו תאריכים ל${tripName}.` : tx("We'll let you know first when dates for {0} open.", [tripName])}
            </p>
            <button type="button" onClick={close} style={{ background: COLOR.primary, color: '#fff', border: 'none', borderRadius: RADIUS.full, padding: '13px 28px', fontFamily: FONT, fontSize: '16px', fontWeight: 700, cursor: 'pointer' }}>
              {isRtl ? 'סגירה' : tx("Close")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: RADIUS.full, background: '#FEF3C7', color: '#92400E', fontFamily: FONT, fontSize: '12px', fontWeight: 700 }}>
              {isRtl ? 'בקרוב' : tx("Coming soon")}
            </span>
            <h2 style={{ fontFamily: FONT, fontSize: '22px', fontWeight: 800, margin: '10px 0 6px', lineHeight: 1.25 }}>{tripName}</h2>
            <p style={{ fontFamily: FONT, fontSize: '15px', color: 'rgba(255,255,255,0.75)', margin: '0 0 18px', lineHeight: 1.6 }}>
              {isRtl ? 'המסע הזה עוד בהכנה. השאירו פרטים ונעדכן אתכם ראשונים כשייפתחו תאריכים.' : tx("This trip is still being prepared. Leave your details and we'll tell you first when dates open.")}
            </p>

            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label htmlFor="wl-name" style={label}>{isRtl ? 'שם מלא' : tx("Full name")}</label>
                <input {...input('name')} autoComplete="name" value={form.name}
                  onChange={e => { const v = nameTyped(e.target.value); setForm(f => ({ ...f, name: v })); setBad(b => ({ ...b, name: false })); }} />
                {bad.name && need(fieldNeeded)}
              </div>
              <PhoneField id="wl-phone" dark label={isRtl ? 'טלפון' : tx("Phone")}
                dial={form.dial} onDialChange={d => setForm(f => ({ ...f, dial: d }))}
                local={form.phone} onLocalChange={v => { setForm(f => ({ ...f, phone: v })); setBad(b => ({ ...b, phone: false })); }}
                error={bad.phone} errorMsg={isRtl ? 'נא להזין מספר טלפון תקין' : tx("Please enter a valid phone number")} />
              <div>
                <label htmlFor="wl-email" style={label}>{isRtl ? 'אימייל' : tx("Email")}</label>
                <input {...input('email')} type="email" inputMode="email" autoComplete="email" dir="ltr" value={form.email}
                  onChange={e => { const v = e.target.value; setForm(f => ({ ...f, email: v })); setBad(b => ({ ...b, email: false })); }} />
                <EmailHint inputId="wl-email" value={form.email} style={{ color: COLOR.lighter }}
                  onPick={v => { setForm(f => ({ ...f, email: v })); setBad(b => ({ ...b, email: false })); }} />
                {bad.email && need(isRtl ? 'נא להזין אימייל תקין' : tx("Please enter a valid email"))}
              </div>
              <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', cursor: 'pointer' }}>
                <input id="wl-privacy" type="checkbox" checked={form.privacy}
                  onChange={e => { const on = e.target.checked; setForm(f => ({ ...f, privacy: on })); setBad(b => ({ ...b, privacy: false })); }}
                  style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0, accentColor: COLOR.lighter }} />
                <span style={{ fontFamily: FONT, fontSize: '13px', color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
                  {isRtl ? 'אני מסכימ/ה למדיניות הפרטיות ולקבלת דיוור שיווקי' : tx("I agree to the privacy policy and marketing communications")}&nbsp;·&nbsp;
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: COLOR.lighter, textDecoration: 'underline' }}>
                    {isRtl ? 'לצפייה במדיניות פרטיות' : tx("View privacy policy")}
                  </a>
                </span>
              </label>
              {bad.privacy && need(isRtl ? CONSENT_NEEDED_HE : tx(CONSENT_NEEDED_EN))}
              {status === 'error' && errorMsg && need(errorMsg)}
              <button type="submit" disabled={status === 'loading'} style={{
                width: '100%', border: 'none', borderRadius: RADIUS.full, padding: '15px',
                background: status === 'loading' ? '#9CA3AF' : COLOR.primary, color: '#fff',
                fontFamily: FONT, fontSize: '16px', fontWeight: 700, cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                touchAction: 'manipulation',
              }}>
                {status === 'loading' ? (isRtl ? 'שולח...' : tx("Sending...")) : (isRtl ? 'הצטרפו לרשימת ההמתנה' : tx("Join the waitlist"))}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
