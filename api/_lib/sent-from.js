/* Where a contact form was sent from (owner, 28 Dec 2026).

   On 27 Dec somebody wrote under a made-up name, phone and email, to warn the
   office about one of its travellers, and nothing said who it was: the site
   used the address only to count requests and kept it nowhere. The contact
   form now keeps the sender's IP address and the city Vercel places it in.

   Only the contact form. A lead from a trip page is somebody asking to be
   called back, and nothing here is needed for that. The city is the provider's
   area, not the person's street. Never logged. */
import { clientIp } from '../_security.js';

export const CONTACT_SOURCE = 'Contact Form';

const decode = v => { try { return decodeURIComponent(String(v || '')); } catch { return String(v || ''); } };
const clean = (v, n) => decode(v).replace(/[^\p{L}\p{M}\p{N} .,'’-]/gu, '').trim().slice(0, n);

/** { ip, place } of a contact form, or null for any other form. */
export function sentFrom(req, source) {
  if (source !== CONTACT_SOURCE) return null;
  const raw = String(clientIp(req) || '').trim();
  const ip = /^[0-9a-f.:]{3,45}$/i.test(raw) ? raw : '';
  const h = req?.headers || {};
  const place = [clean(h['x-vercel-ip-city'], 60), clean(h['x-vercel-ip-country'], 2).toUpperCase()].filter(Boolean).join(', ');
  return ip || place ? { ip, place } : null;
}

/** The {Sent From} column: "Tel Aviv, IL · 192.0.2.10". */
export const sentFromText = s => (s ? [s.place, s.ip].filter(Boolean).join(' · ') : '');
