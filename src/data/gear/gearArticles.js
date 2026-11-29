/* The gear articles (owner, 29 Nov 2026: Kilimanjaro first, then "כן תעשה את שתיהם": links to them
   and the same article for Everest Base Camp and Aconcagua). One entry a destination: its data
   (generated from the app by the webapp's scripts/gear/export-web.mjs), its address and the few
   sentences that differ. GearArticle.jsx draws the page, gearPost.js the text, blogData.js the
   posts, ExpeditionDetail.jsx the link from the trip page. */
import KILI from './kilimanjaro.js';
import EBC from './ebc.js';
import ACO from './aconcagua.js';

export const GEAR_ARTICLES = {
  kilimanjaro: {
    slug: 'kilimanjaro-gear-list', data: KILI, place: 'טנזניה', people: 'המטפסים',
    trip: '/expedition/kilimanjaro', tripLabel: 'לטיפוס לקילימנג׳רו', tripName: 'הטיפוס לקילימנג׳רו',
    nameEn: 'Kilimanjaro', where: 'בקילימנג׳רו',
    listTitle: 'רשימת הציוד: מה לארוז לקילימנג׳רו',
    heroAlt: 'מטפסים של HighAir בדרך לפסגת הקילימנג׳רו',
    endTitle: 'מתכננים לטפס על הקילימנג׳רו?',
    endText: 'הרשימה הזו היא רק ההתחלה. במשלחות של HighAir מקבלים באפליקציה גם תכנית אימונים, מפגש ציוד לפני הטיסה ואפשרות לשכור חלק מהציוד ולקבל אותו בטנזניה.',
    summary: [
      'נעלי טרקים גבוהות עם ממברנת GoreTex, שכבר התאמנתם בהן.',
      'ביגוד בשיטת השכבות: סט תרמי מנדף, פליז וסופטשל, וג׳קט ומכנס אטומים למים.',
      'ללילה של הפסגה: מעיל פוך, כפפות עבות, כובע צמר עבה וגרביים עבות.',
      'שק שינה לטמפרטורת נוחות של מינוס 5 מעלות ותרמיל גב של 35 ליטר.',
      'דרכון בתוקף לחצי שנה, ויזה לטנזניה וביטוח נסיעות.',
    ],
  },
  ebc: {
    slug: 'everest-base-camp-gear-list', data: EBC, place: 'נפאל', people: 'המטיילים',
    trip: '/expedition/everest-base-camp', tripLabel: 'לטרק לבסיס האוורסט', tripName: 'הטרק לבסיס האוורסט',
    nameEn: 'Everest Base Camp', where: 'בטרק לבסיס האוורסט',
    listTitle: 'רשימת הציוד: מה לארוז לטרק לבסיס האוורסט',
    heroAlt: 'מטיילים של HighAir בטרק לבסיס האוורסט, מול פסגות ההימלאיה',
    endTitle: 'מתכננים את הטרק לבסיס האוורסט?',
    endText: 'הרשימה הזו היא רק ההתחלה. בטרק של HighAir מקבלים באפליקציה גם תכנית אימונים ומפגש ציוד לפני הטיסה, דאפל באג במתנה, ואת שק השינה אפשר לשכור ולקבל בנפאל.',
    summary: [
      'נעלי טרקים גבוהות עם ממברנת GoreTex, שכבר התאמנתם בהן.',
      'ביגוד בשיטת השכבות: סט תרמי מנדף, פליז וסופטשל, וג׳קט ומכנס אטומים למים.',
      'לימים הקרים בגובה: מעיל פוך, כפפות עבות, כובע צמר עבה וגרביים עבות.',
      'שק שינה לטמפרטורת נוחות של מינוס 5 מעלות ותרמיל גב של 35 ליטר.',
      'דרכון בתוקף לחצי שנה, ויזה לנפאל וביטוח נסיעות.',
    ],
  },
  aconcagua: {
    slug: 'aconcagua-gear-list', data: ACO, place: 'ארגנטינה', people: 'המטפסים',
    trip: '/expedition/aconcagua', tripLabel: 'לטיפוס לאקונקגואה', tripName: 'הטיפוס לאקונקגואה',
    nameEn: 'Aconcagua', where: 'באקונקגואה',
    listTitle: 'רשימת הציוד: מה לארוז לאקונקגואה',
    heroAlt: 'מטפסים של HighAir עם התרמילים בשלג בדרך לפסגת האקונקגואה',
    endTitle: 'מתכננים לטפס על האקונקגואה?',
    endText: 'הרשימה הזו היא רק ההתחלה. במשלחות של HighAir מקבלים באפליקציה גם תכנית אימונים ומפגש ציוד לפני הטיסה, ודאפל באג במתנה.',
    summary: [
      'נעלי טיפוס ל-7,000 מטר ליום הפסגה, ונעלי טרקים לדרך אל מחנה הבסיס.',
      'לקור הקיצוני: מעיל פוך עבה ומכנס פוך עבה (FP 800), וכפפות פוך לפסגה.',
      'שק שינה לטמפרטורת נוחות של מינוס 20 מעלות ומזרן שטח מבודד.',
      'ציוד טיפוס: קסדה, גרזן קרח, קרמפונים חצי אוטומטיים וקרבינות נעילה.',
      'שני תרמילים, של 70 ושל 45 ליטר, דרכון בתוקף לחצי שנה וביטוח נסיעות.',
    ],
  },
};

export { GEAR_ARTICLE_FOR_TRIP } from './gearLinks.js';
