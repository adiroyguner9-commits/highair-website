/* Leads abroad, by their own clock. It began with the USA and Canada (owner, 30 Dec 2026: "לידים מארהב צריך לתאם להם שיחות לפי
   שעון ארהב ולהתאים את השעות של ההודעות האוטומטיות").

   Until then all of +1 was New York and every hour was said in Israel time. On 27 Dec a lead from Atlanta was
   booked for 10:30, which was 03:30 at home; on 30 Dec one from California got an automatic message at 07:00.

   Whose clock (owner, 31 Dec 2026): first the clock of the device the form on the site was filled on, kept on the
   card in {Time Zone}. It knows an Israeli who lives in New York with a 050 number, and an American number whose
   owner is in Tel Aviv. With none (WhatsApp, a card made by hand, an older one), the area code of the number. That
   says where the number was opened, not where the person is today, so an hour is always said with the name of its
   clock, and with the Israel hour next to it when a call is set.

   The rest of the world (owner, 31 Dec 2026: "יש גם לקוחות שנמצאים במקומות אחרים בעולם"): the same, by the clock of
   the device only. A foreign number alone, other than +1, stays on Israel's clock (owner, 17 Nov 2026).

   THE SAME FILE, byte for byte, in the two repos: the app's src/data/usClock.js and the website's
   api/_lib/us-clock.js (the app's tests/drift.test.js).

   The codes: Wikipedia's list of the numbering plan, read 31 Dec 2026. A code that covers two zones takes the
   one most of its people live in (850/448 Florida's west and 605 South Dakota: Central). */
const ISRAEL = 'Asia/Jerusalem';
const ZONES = [
  ['America/New_York', 'ניו יורק', 'Eastern Time',
    '203 475 860 959 302 202 771 239 305 321 324 352 386 407 561 645 656 689 727 728 754 772 786 813 863 904 941 954 '
    + '229 404 470 478 678 706 762 770 912 943 260 317 463 574 765 812 930 502 606 859 207 227 240 301 410 443 667 '
    + '339 351 413 508 617 774 781 857 978 231 248 269 313 517 586 616 679 734 810 906 947 989 603 '
    + '201 551 609 640 732 848 856 862 908 973 212 315 329 332 347 363 465 516 518 585 607 624 631 646 680 716 718 838 845 914 917 929 934 '
    + '252 336 472 704 743 828 910 919 980 984 216 220 234 283 326 330 380 419 436 440 513 567 614 740 937 '
    + '215 223 267 272 412 445 484 570 582 610 717 724 814 835 878 401 803 821 839 843 854 864 423 865 '
    + '802 276 434 540 571 686 703 757 804 826 948 304 681'],
  ['America/Chicago', 'שיקגו', 'Central Time',
    '205 251 256 334 483 659 938 327 479 501 870 448 850 217 224 309 312 331 447 464 618 630 708 730 773 779 815 847 861 872 219 '
    + '319 515 563 641 712 316 620 785 913 270 364 225 318 337 457 504 985 218 320 507 612 651 763 924 952 228 471 601 662 769 '
    + '235 314 417 557 573 636 660 816 975 308 402 531 701 405 539 572 580 918 605 615 629 729 731 901 931 '
    + '210 214 254 281 325 346 361 409 430 432 469 512 621 682 713 726 737 806 817 830 832 903 936 940 945 956 972 979 '
    + '262 274 353 414 534 608 715 920'],
  ['America/Denver', 'דנבר', 'Mountain Time', '303 719 720 748 970 983 208 986 406 505 575 915 385 435 801 307'],
  ['America/Phoenix', 'אריזונה', 'Arizona time', '480 520 602 623 928'],
  ['America/Los_Angeles', 'לוס אנג׳לס', 'Pacific Time',
    '209 213 279 310 323 341 350 357 369 408 415 424 442 510 530 559 562 619 626 628 650 657 661 669 707 714 738 747 760 805 818 820 831 837 840 858 909 916 925 949 951 '
    + '702 725 775 458 503 541 971 206 253 360 425 509 564'],
  ['America/Anchorage', 'אלסקה', 'Alaska time', '907'],
  ['Pacific/Honolulu', 'הוואי', 'Hawaii time', '808'],
  ['America/Puerto_Rico', 'פוארטו ריקו', 'Puerto Rico time', '787 939'],
  ['America/Toronto', 'טורונטו', 'Eastern Time',
    '226 249 289 343 365 382 416 437 519 548 613 647 683 705 742 753 807 905 942 263 354 367 418 438 450 468 514 579 581 819 873'],
  ['America/Winnipeg', 'ויניפג', 'Central Time', '204 431 584'],
  ['America/Regina', 'סאסקצ׳ואן', 'Saskatchewan time', '306 474 639'],
  ['America/Edmonton', 'קלגרי', 'Mountain Time', '368 403 587 780 825 867'],
  ['America/Vancouver', 'ונקובר', 'Pacific Time', '236 250 257 604 672 778'],
  ['America/Halifax', 'הליפקס', 'Atlantic Time', '428 506 782 902'],
  ['America/St_Johns', 'ניופאונדלנד', 'Newfoundland time', '709 879'],
];
const BY_AREA = new Map(ZONES.flatMap(([zone, , , codes]) => codes.split(' ').map(c => [c, zone])));

/* ── The clock of the device ───────────────────────────────────────────────────
   The names a device in the USA or Canada can give, by the clock above that keeps the same hour (a village or two in
   the north and the Aleutians differ by an hour for part of the year). A place that is not listed is its own clock. */
const PLACES = new Map([
  ['America/New_York', 'America/Detroit America/Louisville America/Kentucky/Louisville America/Kentucky/Monticello America/Fort_Wayne America/Indianapolis America/Indiana/Indianapolis America/Indiana/Marengo America/Indiana/Petersburg America/Indiana/Vevay America/Indiana/Vincennes America/Indiana/Winamac US/Eastern US/Michigan US/East-Indiana'],
  ['America/Chicago', 'America/Menominee America/Indiana/Knox America/Knox_IN America/Indiana/Tell_City America/North_Dakota/Beulah America/North_Dakota/Center America/North_Dakota/New_Salem US/Central US/Indiana-Starke'],
  ['America/Denver', 'America/Boise America/Shiprock US/Mountain'],
  ['America/Phoenix', 'US/Arizona'],
  ['America/Los_Angeles', 'US/Pacific'],
  ['America/Anchorage', 'America/Juneau America/Metlakatla America/Nome America/Sitka America/Yakutat US/Alaska'],
  ['Pacific/Honolulu', 'Pacific/Johnston US/Hawaii'],
  ['America/Puerto_Rico', 'America/St_Thomas America/Virgin'],
  ['America/Toronto', 'America/Montreal America/Nipigon America/Thunder_Bay America/Iqaluit America/Pangnirtung Canada/Eastern'],
  ['America/Winnipeg', 'America/Rainy_River America/Rankin_Inlet America/Resolute Canada/Central'],
  ['America/Regina', 'America/Swift_Current Canada/Saskatchewan'],
  ['America/Edmonton', 'America/Cambridge_Bay America/Inuvik America/Yellowknife Canada/Mountain'],
  ['America/Vancouver', 'Canada/Pacific'],
  ['America/Halifax', 'America/Glace_Bay America/Goose_Bay America/Moncton Canada/Atlantic'],
  ['America/St_Johns', 'Canada/Newfoundland'],
].flatMap(([zone, names]) => [zone, ...names.split(' ')].map(n => [n, zone])));

const isPlace = who => /^[A-Za-z]+\//.test(String(who || ''));
/** What the browser said about its clock, when it is a real place: "America/New_York". '' for anything else: UTC, and
    Reykjavik, which is what a browser that hides its owner answers. */
export function deviceZone(raw) {
  const name = String(raw || '').trim();
  if (!/^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Canada|Europe|Indian|Pacific|US)\/[A-Za-z0-9_+/-]{2,40}$/.test(name) || name === 'Atlantic/Reykjavik') return '';
  try { new Intl.DateTimeFormat('en-GB', { timeZone: name }); } catch { return ''; }
  return ['Asia/Tel_Aviv', 'Asia/Hebron', 'Asia/Gaza'].includes(name) ? ISRAEL : name;
}
/** Whose clock a lead goes by: the device's, and with none the number's. What comes back goes wherever a phone went for
    its clock. */
export const clockOf = (phone, device) => deviceZone(device) || String(phone || '');
/** An Israeli number, however it is written. */
export const israeliNumber = phone => { const d = String(phone || '').replace(/\D/g, ''); return /^(972|0(?!0)|00972)/.test(d) || (d.length === 9 && d[0] === '5'); };
/** Not on Israel's clock, by the place or by the number. */
export const isAbroad = who => (isPlace(who) ? who !== ISRAEL : !israeliNumber(who));

/* Greece, Romania, Finland and more keep Israel's hour (but for a day or two in March): there is nothing to turn, and no
   other clock to name. Asked of the middle of every month, so Egypt, an hour apart in April, is not one of them. */
const sameAsHere = {};
function keepsOurHour(zone) {
  if (!(zone in sameAsHere)) {
    const year = new Date().getUTCFullYear();
    sameAsHere[zone] = Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(year, m, 10, 12))).every(d => { const a = nowIn(zone, d), b = nowIn(ISRAEL, d); return a.date === b.date && a.time === b.time; });
  }
  return sameAsHere[zone];
}
/** The lead's own zone, '' when it is Israel's clock that they go by. `who`: a place (clockOf), or a number, which tells
    only for the USA and Canada (+1 212…, 001212…, 1212…). */
export function theirZone(who) {
  if (isPlace(who)) return PLACES.get(who) || (keepsOurHour(who) ? '' : who);
  let d = String(who || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  return d.length === 11 && d[0] === '1' ? BY_AREA.get(d.slice(1, 4)) || 'America/New_York' : '';
}
const NAMES = { 'Asia/Dubai': ['שעון דובאי', 'Dubai Time'], 'Asia/Hong_Kong': ['שעון הונג קונג', 'Hong Kong Time'], 'Asia/Macau': ['שעון מקאו', 'Macau Time'] };
/** What its clock is called: "שעון ניו יורק", "Eastern Time"; elsewhere by the country, or by the city where a country
    has several: "שעון תאילנד", "Thailand Time". `lang`: he | en | de | es. */
export function clockName(zone, lang = 'he') {
  if (!zone) return '';
  const row = ZONES.find(z => z[0] === zone), at = ['he', 'en'].indexOf(lang);
  if (row && at >= 0) return at ? row[2] : `שעון ${row[1]}`;
  if (NAMES[zone] && at >= 0) return NAMES[zone][at];
  const say = locale => {
    try { return (new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: 'shortGeneric' }).formatToParts(new Date()).find(p => p.type === 'timeZoneName')?.value || '').replace(/ \(.*\)$/, ''); } catch { return ''; }
  };
  const name = say(lang), city = zone.split('/').pop().replace(/_/g, ' ');
  if (lang === 'he') return /^שעון /.test(name) ? name : `שעון ${city}`;
  return lang !== 'en' ? name || city : / Time$/.test(name) ? name : / Time$/.test(say('en-GB')) ? say('en-GB') : `${city} Time`;   // never a bare "CST"
}

/* ── From one clock to the other ─────────────────────────────────────────────── */
const formats = {};
/** { date: 'YYYY-MM-DD', time: 'HH:MM' } of an instant in a zone. */
export function nowIn(zone, at = new Date()) {
  formats[zone] = formats[zone] || new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(formats[zone].formatToParts(at).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const stamp = (date, time) => Date.parse(`${date}T${time}:00Z`);
function convert(from, to, date, time) {
  let at = stamp(date, time);
  for (let i = 0; i < 2; i++) { const is = nowIn(from, new Date(at)); at += stamp(date, time) - stamp(is.date, is.time); }   // twice: once more across a clock change
  return nowIn(to, new Date(at));
}
/** An Israel day and hour, as they are at the lead's. */
export const toTheirs = (zone, date, time) => convert(ISRAEL, zone, date, time);
/** Their day and hour, as they are in Israel. */
export const toIsrael = (zone, date, time) => convert(zone, ISRAEL, date, time);

/* ── The hours we offer them ──────────────────────────────────────────────────
   Our own hours (Sunday to Thursday, 09:00 to 18:00 in Israel) that are a decent hour for them: from 08:00 to
   22:00. On the west coast our day ends at their 08:00, so there it is from 07:00, the only hour left. */
const mins = hm => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const OUR_DAY = Array.from({ length: 18 }, (_, i) => hm(540 + i * 30));
const EARLY = 7 * 60, MORNING = 8 * 60, LATE = 22 * 60;
const between = (time, from) => mins(time) >= from && mins(time) <= LATE;

/** Of the free Israel hours of that day, the ones to offer this lead. */
export function goodHours(zone, date, slots) {
  const from = OUR_DAY.some(t => between(toTheirs(zone, date, t).time, MORNING)) ? MORNING : EARLY;
  return slots.filter(t => between(toTheirs(zone, date, t).time, from));
}
const dayFrom = (ymd, n) => new Date(Date.parse(`${ymd}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** When we call them, on their clock: { date, from, to }. `date`: the Israel day. */
export function callHours(zone, date, look = 3) {
  const good = goodHours(zone, date, OUR_DAY).map(t => toTheirs(zone, date, t));
  /* Alaska on the Sunday its clock goes back: no hour of ours is one of theirs. Its usual hours are the next day's. */
  if (!good.length) { const next = look ? callHours(zone, dayFrom(date, 1), look - 1) : { date, from: '08:00', to: '08:00' }; return { ...next, date: look ? dayFrom(next.date, -1) : date }; }
  return { date: good[0].date, from: good[0].time, to: hm(mins(good[good.length - 1].time) + 30) };
}

/** From when until when, in minutes of their day, we may write to somebody there within our own hours: 09:00 to 20:00;
    until 22:00 where our day begins after that (New Zealand), and from 08:00 where it ends before that (Alaska).
    `open`, `close`: our hours, Israel time. */
export function writeHours(zone, date, open = '09:00', close = '20:00') {
  const begins = zone ? toTheirs(zone, date, open).time : '';
  if (begins >= '20:00' && begins < '22:00') return [540, LATE];
  return [zone && toTheirs(zone, date, close).time <= '09:00' ? MORNING : 540, 1200];
}

/** A booked call as its customer reads it: { date, time }, the hour with the name of its clock. Anyone who goes by
    Israel's clock (theirZone '') keeps Israel's hour, and in English is told that it is Israel's. `who`: a number or clockOf(). */
export function theirWhen(who, date, time, lang = 'he') {
  const zone = theirZone(who), he = lang === 'he';
  const t = zone ? toTheirs(zone, date, time) : null;
  if (!t || (t.date === date && t.time === time)) return { date, time: he ? time : `${time} (Israel time)` };   // Cairo in winter: the same hour
  return { date: t.date, time: he ? `${t.time} ${clockName(zone)} (${time} בישראל)` : `${t.time} ${clockName(zone, 'en')} (${time} in Israel)` };
}
