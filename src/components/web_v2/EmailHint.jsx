/* "Did you mean …?" under an email field (owner, 21 Dec 2026: "שיהיה קצר וקולע").
   About one registration in a hundred came in with a slip in the domain (gmail.con, hmail.com,
   gamil.com…); the confirmation then went nowhere. Once the visitor leaves the field, one short
   line offers the address as it was probably meant, and a tap puts it in. A real domain is never
   touched (src/website/emailTypo.js, the app's own rule). Hidden while the field is being typed in,
   so it never flashes half way through "gmail.co". */
import { useEffect, useState } from 'react';
import { suggestEmail } from '../../website/emailTypo.js';
import { currentLang, tx } from '../../website/lang.js';
import { COLOR } from '../../website/theme.js';

export default function EmailHint({ inputId, value, onPick, style }) {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const on = e => { if (e.target?.id === inputId) setFocused(e.type === 'focusin'); };
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', on);
    setFocused(document.activeElement?.id === inputId);
    return () => { document.removeEventListener('focusin', on); document.removeEventListener('focusout', on); };
  }, [inputId]);
  const fix = suggestEmail(value);
  if (!fix || focused) return null;
  const he = currentLang() === 'he';
  return (
    <button type="button" data-email-hint onClick={() => onPick(fix)} style={{
      alignSelf: 'flex-start', display: 'block', margin: '4px 0 0', padding: 0, border: 'none', background: 'none',
      cursor: 'pointer', fontFamily: "'Ploni', sans-serif", fontSize: '13px', fontWeight: 700, color: COLOR.primary,
      textAlign: 'start', textDecoration: 'underline', textUnderlineOffset: '2px', ...style,
    }}>
      {he ? <>התכוונת ל-<bdi dir="ltr">{fix}</bdi>?</> : tx('Did you mean {0}?', [fix])}
    </button>
  );
}
