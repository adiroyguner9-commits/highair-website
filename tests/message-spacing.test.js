/* Every automatic WhatsApp to a lead is laid out by one rule (owner, 28 Dec 2026: "אני רוצה שיהיו מרווחים ולא
   ככה", "בכללי בכל ההודעות שנשלחות ללקוחות שיהיו מרווחים ואחידות"): the greeting alone on the first line, an
   empty line between one thing we say and the next, and a link on the line right under the words that lead to it.
   The app has the same test for its own messages (tests/message-spacing.test.js there). Made-up people. */
import { describe, it, expect } from 'vitest';
import { msgNudge, msgNudge2 } from '../api/lead-messaging.js';
import { msgBooked } from '../api/book-slot.js';
import { msgReschedule } from '../api/notify-reschedule.js';
import { msgReminder } from '../api/send-reminders.js';
import { msgNoAnswer } from '../api/_lib/no-answer.js';
import { msgFollowUp, msgFollowUpFar } from '../api/_lib/followup.js';
import { msgDepositA, msgDepositRegistered } from '../api/_lib/deposit-welcome.js';
import { msgRegisterReminder } from '../api/_lib/register-reminder.js';
import * as EN from '../api/_lib/lead-en.js';

const isLink = l => /^https?:\/\/\S+$/.test(l);
const isItem = l => /^[*•\-]\s|^(🗓️|⏰|📍)/u.test(l);
export function layoutProblem(text) {
  const lines = String(text).split('\n');
  if (/\n{3,}/.test(text)) return 'two empty lines together';
  if (!/^(היי|Hi)(?=[ ,]|$)/.test(lines[0]) || !/ 🙂$/u.test(lines[0]) || lines[0].length > 45 || lines[1] !== '') return `the greeting is not alone: ${lines[0]}`;
  for (let i = 1; i < lines.length; i++) {
    const a = lines[i - 1], b = lines[i];
    if (isLink(b) && a === '') return `the link is away from its sentence: ${b}`;
    if (isLink(a) && b !== '') return `no empty line after the link: ${b}`;
    if (a && b && !isLink(b) && !(isItem(a) && isItem(b))) return `no empty line before: ${b}`;
  }
  return '';
}

const K = 'Kilimanjaro', day = '2027-01-05';
const all = {
  'ten minutes': msgNudge('נועה טסט', K, 'abc123'), 'a day later': msgNudge2('נועה טסט', K),
  'booked': msgBooked('נועה טסט', 'טיפוס לקילימנג׳רו', day, '11:00'), 'moved': msgReschedule('נועה טסט', K, day, '11:00'), 'reminder': msgReminder('נועה טסט', K, '11:00'),
  'no answer': msgNoAnswer('נועה טסט', K, 'דנה', '+972500000000'),
  'four days': msgFollowUp('נועה טסט', K), 'four days, far': msgFollowUpFar('נועה טסט', K, { days: ['2027-09-01', '2027-09-10', '2027-10-04'], months: ['2027-09', '2027-10'], filling: true }), 'four days, far, one date': msgFollowUpFar('נועה טסט', K, { days: ['2027-09-01'], months: ['2027-09'] }),
  'deposit': msgDepositA('נועה טסט'), 'deposit, registered on a hold': msgDepositRegistered('נועה טסט'), 'register': msgRegisterReminder('נועה טסט', 9 * 60), 'no name': msgNudge('', K, 'abc123'),
};
const english = {
  'ten minutes': EN.msgNudgeEn('Emma Test', K, 'abc123'), 'a day later': EN.msgNudge2En('Emma Test', K, '+447700900000', new Date('2026-12-28T10:00:00Z')),
  'booked': EN.msgBookedEn('Emma Test', K, day, '11:00'), 'moved': EN.msgRescheduleEn('Emma Test', K, day, '11:00'), 'reminder': EN.msgReminderEn('Emma Test', K, '11:00'),
  'no answer': EN.msgNoAnswerEn('Emma Test', K, 'Dana', '+972500000000'), 'four days': EN.msgFollowUpEn('Emma Test', K), 'four days, far': EN.msgFollowUpFarEn('Emma Test', K, { days: ['2027-09-01'], months: ['2027-09'], filling: true }),
  'deposit': EN.msgDepositAEn('Emma Test', 'https://app.highair-expeditions.com/register'), 'deposit, registered on a hold': EN.msgDepositRegisteredEn('Emma Test', 'https://app.highair-expeditions.com'), 'register': EN.msgRegisterReminderEn('Emma Test', 'https://app.highair-expeditions.com/register'),
};

describe('one layout for every automatic message', () => {
  it.each(Object.entries(all))('%s', (_, t) => { expect(layoutProblem(t)).toBe(''); expect(t).not.toMatch(/undefined|null|NaN/); });
  it.each(Object.entries(english))('%s, English', (_, t) => { expect(layoutProblem(t)).toBe(''); expect(t).not.toMatch(/undefined|null|NaN|[א-ת]/); });
  it('the check itself sees a message that is not spaced', () => {
    expect(layoutProblem('היי נועה, בוקר טוב 🙂\nמתי נוח לך?')).toMatch(/greeting/);
    expect(layoutProblem('היי נועה, ראינו שהתעניינת בטיפוס\n\nכדי שנוכל')).toMatch(/greeting/);
    expect(layoutProblem('היי נועה 🙂\n\nאפשר לבחור כאן 👇\n\nhttps://x.co/a')).toMatch(/away/);
    expect(layoutProblem('היי נועה 🙂\n\nראינו שהתעניינת.\nמתי נוח?')).toMatch(/no empty line/);
  });
});
