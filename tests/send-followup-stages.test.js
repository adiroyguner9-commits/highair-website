/* The manual "send the follow-up now" (api/send-followup.js) refuses every closed
   stage the automatic follow-up skips (api/lead-messaging.js). It had no
   'Cancelled' and no 'לקוח רשום', so the Lead Center's "Send again now" could send
   "how did the call go?" to a customer who had just cancelled (audit, 7 Dec 2026). */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = f => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
const list = (src, anchor, close) => {
  const at = src.indexOf(anchor);
  expect(at).toBeGreaterThan(-1);
  return [...src.slice(at, src.indexOf(close, at)).matchAll(/'([^']+)'/g)].map(m => m[1]);
};

describe('the manual follow-up and the automatic one stop at the same closed stages', () => {
  const manual = list(read('api/send-followup.js'), 'const SKIP_STAGES = new Set([', ']);');
  const auto = list(read('api/lead-messaging.js'), 'export const FOLLOW_UP_SKIP_STAGES = [', '];');
  /* The automatic list also waits while a call is still ahead; the manual button is
     the repair tool for those, so only the closed ones are shared. */
  const waiting = new Set(['New Lead', 'No Answer', 'Call Scheduled']);

  it('every closed stage the cron skips, the manual send refuses', () => {
    for (const s of auto.filter(s => !waiting.has(s))) expect(manual).toContain(s);
  });
  it('a cancelled customer and a registered one included', () => {
    expect(manual).toEqual(expect.arrayContaining(['Cancelled', 'לקוח רשום', 'Deposit A Paid']));
  });
});
