/* The "important to know" list on a trip page: which line opens it. Pure, so
   the rule tests can run it against every trip record. */

/* "The trek runs in groups...", not "The trekking runs in groups...". */
export const GROUP_NOUN = { Trekking: 'trek', Climbing: 'climb', Course: 'course' };

/* The activity word of the English trip page ("Gear List for Climbing", "Recommended Season for
   Climbing", "Climbing is Full"). A course (type Course, the Swiss alpine course, 15 Dec 2026) is a
   climbing course: it keeps the word it had, and only its group line says "course" (GROUP_NOUN). */
export const activityEn = exp => (exp?.type === 'Course' ? 'Climbing' : exp?.type);

/* Is the first "important to know" note the group-size line itself? Always in
   the Hebrew records and in the built-in defaults; in a trip's own English list
   only when it says so (Olympus, Sinai). Read from the English source, which is
   what the German and Spanish sites translate, so one answer serves all three. */
export function firstNoteIsGroupSize(exp, isRtl) {
  if (isRtl) return true;
  const own = exp?.importantToNoteEn;
  if (!own?.length) return true;
  /* A group SIZE: "groups of up to 10", "a small group of up to 15", "1:1". Not every line with
     the words "group of": "You will be joining a group of Israeli climbers" was taken for the
     size line and dropped from the page the day it was written (2 Dec 2026). */
  return /up to \d+|groups? of (up to |max(imum)? |at most )?\d+|1:1/i.test(String(own[0]));
}
