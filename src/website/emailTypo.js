/* The same rule as the app's src/utils/emailTypo.js (owner, 21 Dec 2026): keep the two copies equal. */
/* "Did you mean …?" for an email typed with a slip in its domain (owner, 21 Dec 2026).
   About one registration in a hundred came in as gmail.con, gmil.com, hmail.com, gamil.com,
   0gmail.com or outlook.con. The address was fixed later by hand, but the booking
   confirmation had already gone to the slip and was never sent again.

   suggestEmail(text) gives the address as it was probably meant, or null. It only ever
   proposes one of the common mail domains below, and never touches an address whose
   domain is itself a real one on that list, so a company or university address is left
   alone. */

const COMMON = [
  'gmail.com', 'hotmail.com', 'yahoo.com', 'outlook.com', 'icloud.com', 'live.com', 'msn.com',
  'walla.co.il', 'walla.com', 'hotmail.co.il', 'outlook.co.il', 'bezeqint.net', 'netvision.net.il',
  'zahav.net.il', '012.net.il', 'googlemail.com', 'me.com', 'mac.com', 'aol.com', 'protonmail.com',
];
/* Real domains that sit one or two letters from a common one: never "corrected". */
const REAL = new Set([
  ...COMMON, 'ymail.com', 'mail.com', 'email.com', 'gmx.com', 'gmx.de', 'gmx.net', 'web.de', 'proton.me',
  'yahoo.co.uk', 'yahoo.fr', 'yahoo.de', 'yahoo.co.il', 'hotmail.fr', 'hotmail.co.uk', 'hotmail.de',
  'live.co.uk', 'live.fr', 'outlook.fr', 'outlook.de', 'mail.ru', 'yandex.ru', 'inbox.ru', 'bk.ru',
  'list.ru', 'qq.com', '163.com', 'naver.com',
]);
/* Slips that are too far for the distance rule but common enough to know by name. */
const KNOWN = {
  'gmail.co.il': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail': 'gmail.com', 'hotmail': 'hotmail.com',
  'yahoo': 'yahoo.com', 'outlook': 'outlook.com', 'icloud': 'icloud.com', 'walla': 'walla.co.il',
  'walla.co': 'walla.co.il', 'wala.co.il': 'walla.co.il',
};

/* Damerau-Levenshtein (a swapped pair of letters counts as one slip, as in gamil). */
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

export function suggestEmail(text) {
  const s = String(text ?? '').trim();
  const at = s.lastIndexOf('@');
  if (at < 1 || s.indexOf('@') !== at) return null;
  const local = s.slice(0, at);
  const domain = s.slice(at + 1).toLowerCase().replace(/\.+$/, '');
  if (!domain || REAL.has(domain)) return null;
  let fix = KNOWN[domain] || null;
  if (!fix && domain.length >= 5) {
    let best = null, bestD = 3;
    for (const c of COMMON) {
      const dd = distance(domain, c);
      if (dd < bestD) { best = c; bestD = dd; }
    }
    /* two slips only on a long domain, so a short real one (gmx.com, aol.com) is never pulled across */
    if (best && (bestD === 1 || (bestD === 2 && best.length >= 9))) fix = best;
  }
  return fix && fix !== domain ? `${local}@${fix}` : null;
}
