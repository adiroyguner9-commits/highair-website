import { heFirstName } from './hebFirstNames.js';

/* First name only for friendly WhatsApp greetings — never the surname.
   Most names on the website are typed on our Hebrew forms, so the first word is
   already the Hebrew first name. The English messages (./lead-en.js) greet with it. */
export function firstName(full) {
  return String(full || '').trim().split(/\s+/)[0] || '';
}

/* A Hebrew message greets in Hebrew letters only (owner's rule, 11 Aug 2026: a customer always reads
   their own name in Hebrew). A lead who typed their name in English got "היי Yaniv" (owner, 6 Dec
   2026, chat upgrades): a name the shared table knows (./hebFirstNames.js, a twin of the app's) is
   written in Hebrew, and any other Latin name is left out, so the greeting reads "היי," with no name. */
export function hiHe(full, word = 'היי') {
  const name = heFirstName(full);
  return name ? `${word} ${name}` : word;
}
