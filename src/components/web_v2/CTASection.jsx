/**
 * CTASection.jsx - סקשן סגירה + טופס יצירת קשר
 * שולח לטבלת "Website Leads" ב-Airtable → התראה לאדמין
 */

import { useState, useRef } from 'react';
import { getAttribution } from '../../utils/attribution.js';
import { useTranslation } from 'react-i18next';
import { RADIUS, EASING, FS, COLOR } from '../../website/theme.js';
import { useBreakpoint } from '../../website/useBreakpoint.js';
import { nameTyped, emailLooksRight, revealField, FIELD_NEEDED_HE, FIELD_NEEDED_EN, CONSENT_NEEDED_HE, CONSENT_NEEDED_EN } from '../../website/formRules.js';
import { tx } from '../../website/lang.js';
import PhoneField, { defaultDial, formatFullPhone, validatePhone } from './PhoneField.jsx';
import { Analytics, trackLead } from '../../utils/analytics.js';
import { identifyFromResponse } from '../../utils/posthog.js';
import EmailHint from './EmailHint.jsx';

/* ── Submit lead ── */
async function submitLead({ name, dial, phone, email, message }) {
  const res = await fetch('/api/submit-lead', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      ...getAttribution(),
      fields: {
        'Name':      name,
        'Phone':     formatFullPhone(dial, phone),
        ...(email && email.trim() ? { 'Email': email.trim() } : {}),
        'Message':   message,
        'Source':    'Contact',
        'Submitted': new Date().toISOString(),
      },
    }),
  });
  if (!res.ok) throw new Error(`Submit error ${res.status}`);
  identifyFromResponse(res);
  return res.json();
}

const INPUT_STYLE_BASE = {
  width:        '100%',
  padding:      '13px 16px',
  borderRadius: RADIUS.md,
  background:   'rgba(255,255,255,0.07)',
  border:       '1px solid rgba(255,255,255,0.15)',
  color:        '#FFFFFF',
  fontFamily:   'Ploni, sans-serif',
  fontSize:     FS.body,
  fontWeight:   400,
  outline:      'none',
  boxSizing:    'border-box',
  transition:   'border-color 0.2s ease',
};

const LABEL_STYLE = {
  display:      'block',
  fontFamily:   'Ploni, sans-serif',
  fontSize:     '13px',
  fontWeight:   600,
  color:        'rgba(255,255,255,0.55)',
  marginBottom: '6px',
};

export default function CTASection() {
  const { isMobile } = useBreakpoint();
  const { t, i18n } = useTranslation();
  const dir = i18n.language !== 'he' ? 'ltr' : 'rtl';
  const isRtl = dir === 'rtl';
  const INPUT_STYLE = { ...INPUT_STYLE_BASE, direction: dir };
  const [form,       setForm]       = useState({ name: '', dial: defaultDial(), phone: '', email: '', message: '', privacy: false });
  /* Abroad the answer to a lead goes out by e-mail only (owner, 5 Nov 2026), and
     this form asked for a name, a phone and a message: a lead nobody could
     answer automatically (11 Nov 2026). So the foreign sites ask for the address
     too; the Hebrew site, where the answer is on WhatsApp, is unchanged. */
  const asksEmail = !isRtl;
  /* a required field still empty at the last press of send (name, message) */
  const [needed, setNeeded] = useState({});
  const neededLine = (
    <p role="alert" style={{ fontFamily: 'Ploni, sans-serif', fontSize: '12px', color: 'rgba(248,113,113,0.9)', margin: '6px 0 0', textAlign: 'start' }}>
      {isRtl ? FIELD_NEEDED_HE : tx(FIELD_NEEDED_EN)}
    </p>
  );
  const [emailError, setEmailError] = useState(false);
  const [focused,    setFocused]    = useState(null);
  const [submitted,  setSubmitted]  = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [submitErr,  setSubmitErr]  = useState(false);
  const [phoneError, setPhoneError] = useState(false);

  // Fire `lead_form_start` once when the user first interacts with the form,
  // so we can compute funnel rates (start → submit → success) in GA4.
  const formStarted = useRef(false);

  function handleChange(field, value) {
    if (!formStarted.current) {
      formStarted.current = true;
      Analytics.leadFormStart('cta_section');
    }
    if (field === 'name') {
      const letters = nameTyped(value);
      setForm(prev => ({ ...prev, name: letters }));
      return;
    }
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    /* every check says itself and brings its field into view; the browser's own check is off
       (noValidate: its bubble is not seen in the Facebook and Instagram in-app browsers,
       website/formRules.js), and a missing name or message used to return without a word */
    if (!form.name.trim())                              { setNeeded(n => ({ ...n, name: true }));    revealField('cta-name');    Analytics.leadSubmitError('missing_name');    return; }
    if (!validatePhone(form.dial, form.phone))          { setPhoneError(true); revealField('cta-phone'); Analytics.leadSubmitError('invalid_phone'); return; }
    if (asksEmail && !emailLooksRight(form.email))      { setEmailError(true); revealField('cta-email'); Analytics.leadSubmitError('invalid_email'); return; }
    if (!form.message.trim())                           { setNeeded(n => ({ ...n, message: true })); revealField('cta-message'); Analytics.leadSubmitError('missing_message'); return; }
    if (!form.privacy)                                  { setNeeded(n => ({ ...n, privacy: true })); revealField('cta-privacy'); Analytics.leadSubmitError('no_consent'); return; }

    setPhoneError(false);
    setEmailError(false);
    setSubmitErr(false);
    setLoading(true);

    try {
      await submitLead(form);
      Analytics.leadSubmit({ source: 'cta_section' });
      trackLead({ source: 'cta_section' });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      Analytics.leadSubmitError('network');
      setSubmitErr(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="contact"
      style={{
        background: 'linear-gradient(160deg, #0A0818 0%, #1E1B4B 55%, #4C1D95 100%)',
        padding:    '80px 5%',
        boxSizing:  'border-box',
        direction:  dir,
        textAlign:  'center',
      }}
    >
      <div style={{ maxWidth: '560px', margin: '0 auto' }}>

        {/* Heading */}
        <h2 style={{
          fontFamily:    'Ploni, sans-serif',
          fontSize:      FS.h2,
          fontWeight:    700,
          color:         '#FFFFFF',
          margin:        '0 0 12px',
          letterSpacing: '-0.02em',
          lineHeight:    1.15,
        }}>
          {t('cta.heading')}
        </h2>

        <p style={{
          fontFamily: 'Ploni, sans-serif',
          fontSize:   FS.body,
          fontWeight: 300,
          color:      'rgba(255,255,255,0.50)',
          margin:     '0 0 48px',
          lineHeight: 1.7,
        }}>
          {t('cta.subtitle')}
        </p>

        {/* ── Form ── */}
        {!submitted ? (
          <form
            noValidate
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'start' }}
          >

            {/* Name */}
            <div>
              <label htmlFor="cta-name" style={LABEL_STYLE}>{t('cta.nameLabel')}</label>
              <input
                id="cta-name" name="name" autoComplete="name"
                type="text"
                placeholder={t('cta.namePlaceholder')}
                value={form.name}
                required
                onChange={e => { handleChange('name', e.target.value); if (needed.name) setNeeded(n => ({ ...n, name: false })); }}
                onMouseEnter={e => { e.target.style.borderColor = 'rgba(167,139,250,0.6)'; }}
                onMouseLeave={e => { e.target.style.borderColor = needed.name ? 'rgba(248,113,113,0.9)' : 'rgba(255,255,255,0.15)'; }}
                style={{ ...INPUT_STYLE, ...(needed.name ? { borderColor: 'rgba(248,113,113,0.9)' } : {}) }}
              />
              {needed.name && neededLine}
            </div>

            {/* Phone */}
            <PhoneField
              id="cta-phone"
              dark
              label={t('cta.phoneLabel')}
              dial={form.dial}
              onDialChange={v => setForm(p => ({ ...p, dial: v }))}
              local={form.phone}
              onLocalChange={v => { setForm(p => ({ ...p, phone: v })); setPhoneError(false); }}
              error={phoneError}
              errorMsg={t('cta.phoneError')}
            />

            {/* Email - the foreign sites only (see asksEmail) */}
            {asksEmail && (
              <div>
                <label htmlFor="cta-email" style={LABEL_STYLE}>{tx("Email *")}</label>
                <input
                  id="cta-email" name="email" autoComplete="email" inputMode="email"
                  type="email"
                  placeholder="name@example.com"
                  value={form.email}
                  required
                  aria-invalid={emailError || undefined}
                  onChange={e => { handleChange('email', e.target.value); if (emailError) setEmailError(false); }}
                  onMouseEnter={e => { e.target.style.borderColor = 'rgba(167,139,250,0.6)'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                  style={{ ...INPUT_STYLE, direction: 'ltr', ...(emailError ? { borderColor: 'rgba(248,113,113,0.9)' } : {}) }}
                />
                <EmailHint inputId="cta-email" value={form.email} style={{ color: COLOR.lighter }}
                  onPick={v => { handleChange('email', v); setEmailError(false); }} />
                {emailError && (
                  <p role="alert" style={{ fontFamily: 'Ploni, sans-serif', fontSize: '12px', color: 'rgba(248,113,113,0.9)', margin: '6px 0 0', textAlign: 'start' }}>
                    {tx("Please enter a valid email address.")}
                  </p>
                )}
              </div>
            )}

            {/* Message - required */}
            <div>
              <label htmlFor="cta-message" style={LABEL_STYLE}>{t('cta.messageLabel')}</label>
              <textarea
                id="cta-message" name="message"
                placeholder={t('cta.messagePlaceholder')}
                value={form.message}
                rows={3}
                required
                onChange={e => { handleChange('message', e.target.value); if (needed.message) setNeeded(n => ({ ...n, message: false })); }}
                onMouseEnter={e => { e.target.style.borderColor = 'rgba(167,139,250,0.6)'; }}
                onMouseLeave={e => { e.target.style.borderColor = needed.message ? 'rgba(248,113,113,0.9)' : 'rgba(255,255,255,0.15)'; }}
                style={{
                  ...INPUT_STYLE,
                  resize:      'none',
                  lineHeight:  1.6,
                  ...(needed.message ? { borderColor: 'rgba(248,113,113,0.9)' } : {}),
                }}
              />
              {needed.message && neededLine}
            </div>

            {/* Submit error */}
            {submitErr && (
              <div style={{
                fontFamily: 'Ploni, sans-serif',
                fontSize:   '13px',
                color:      'rgba(248,113,113,0.9)',
                textAlign:  'center',
              }}>
                {t('cta.sendError')}
              </div>
            )}

            {/* צ'קבוקס הסכמה */}
            <label style={{
              display: 'flex', alignItems: 'flex-start', gap: '10px',
              cursor: 'pointer', direction: dir,
            }}>
              <input
                type="checkbox"
                id="cta-privacy"
                required
                checked={form.privacy}
                onChange={e => { const on = e.target.checked; setForm(f => ({ ...f, privacy: on })); if (on && needed.privacy) setNeeded(n => ({ ...n, privacy: false })); }}
                style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0, accentColor: '#a78bfa', cursor: 'pointer' }}
              />
              <span style={{ fontFamily: 'Ploni, sans-serif', fontSize: '13px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.7 }}>
                {t('cta.agree')}&nbsp;·&nbsp;
                <a href="/privacy" target="_blank" rel="noopener noreferrer"
                  style={{ color: '#a78bfa', textDecoration: 'underline', fontWeight: 600 }}
                  onClick={e => e.stopPropagation()}>
                  {t('cta.privacyLink')}
                </a>
              </span>
            </label>
            {needed.privacy && (
              <p style={{ margin: '-6px 0 0', fontSize: '12px', color: '#F87171', fontFamily: 'Ploni, sans-serif', textAlign: 'start' }}>
                {isRtl ? CONSENT_NEEDED_HE : tx(CONSENT_NEEDED_EN)}
              </p>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                display:        'inline-flex',
                alignItems:     'center',
                justifyContent: 'center',
                gap:            '8px',
                padding:        '15px 36px',
                borderRadius:   RADIUS.full,
                background:     loading ? 'rgba(109,40,217,0.4)' : COLOR.primary,
                color:          '#FFFFFF',
                fontFamily:     'Ploni, sans-serif',
                fontSize:       FS.body,
                fontWeight:     700,
                border:         'none',
                cursor:         loading ? 'not-allowed' : 'pointer',
                marginTop:      '8px',
                letterSpacing:  '0.01em',
                boxShadow:      loading ? 'none' : '0 4px 18px rgba(109,40,217,0.4)',
                transition:     `all 0.22s ${EASING.out}`,
                width:          '100%',
              }}
              onMouseEnter={e => {
                if (loading) return;
                e.currentTarget.style.background  = '#5b21b6';
                e.currentTarget.style.boxShadow   = '0 10px 32px rgba(109,40,217,0.55)';
                e.currentTarget.style.transform   = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                if (loading) return;
                e.currentTarget.style.background  = COLOR.primary;
                e.currentTarget.style.boxShadow   = '0 4px 18px rgba(109,40,217,0.4)';
                e.currentTarget.style.transform   = 'translateY(0)';
              }}
            >
              {loading ? t('cta.sending') : t('cta.send')}
            </button>

          </form>

        ) : (
          /* ── Success state ── */
          <div style={{
            padding:      '40px 32px',
            borderRadius: RADIUS.xl,
            background:   'rgba(255,255,255,0.06)',
            border:       '1px solid rgba(255,255,255,0.12)',
          }}>

            <h3 style={{
              fontFamily:    'Ploni, sans-serif',
              fontSize:      FS.h3,
              fontWeight:    700,
              color:         '#FFFFFF',
              margin:        '0 0 10px',
            }}>
              {t('cta.thankYou', { name: form.name })}
            </h3>
            <p style={{
              fontFamily: 'Ploni, sans-serif',
              fontSize:   FS.body,
              fontWeight: 300,
              color:      'rgba(255,255,255,0.55)',
              margin:     0,
              lineHeight: 1.7,
            }}>
              {t('cta.received')}
            </p>
            <button
              onClick={() => { setSubmitted(false); setForm({ name: '', dial: defaultDial(), phone: '', email: '', message: '', privacy: false }); }}   /* the whole form: without `dial` the next lead's phone was sent as "undefined 050..." */
              style={{
                marginTop:    '24px',
                padding:      '10px 24px',
                borderRadius: RADIUS.full,
                background:   'transparent',
                border:       '1px solid rgba(255,255,255,0.25)',
                color:        'rgba(255,255,255,0.7)',
                fontFamily:   'Ploni, sans-serif',
                fontSize:     FS.btn,
                cursor:       'pointer',
              }}
            >
              {t('cta.sendAnother')}
            </button>
          </div>
        )}

      </div>
    </section>
  );
}
