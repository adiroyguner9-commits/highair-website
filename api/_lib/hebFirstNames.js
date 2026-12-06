/* Common Israeli first names, English (lowercase) to Hebrew, so a Hebrew message can greet a person by
   their name in Hebrew. The owner's rule (11 Aug 2026): a customer always reads their own name in
   Hebrew, never in Latin letters; a name the table does not know gets a greeting with no name.

   TWIN FILE. This file is byte-identical in the app (HighAir-webapp) and the website (HighAir-website):
   the website's lead messages greet with it too (owner, 6 Dec 2026, chat upgrades: a lead who typed
   his name in English got "היי Yaniv"). tests/drift.test.js in the app fails when the two differ, so
   a name added here is added in both repos in the same change. */
export const HEB_FIRST_NAMES = {
  /* ── Added Aug 11 2026, second census of the live Customers table. A customer
        (Moria) received the new onboarding WhatsApp greeting her in Latin
        letters, so every first name on file was re-checked: 253 distinct, 243
        already covered, these 10 falling through. Doron, Ora and Samuel are
        ordinary names that were simply missing.
        Samuel is סמואל rather than שמואל on the evidence of how a customer of
        that name writes it himself in our own records; someone Israeli named
        שמואל files as Shmuel, which is already here. ── */
  alain: 'אלן', constanta: 'קונסטנטה', daria: 'דריה', doron: 'דורון',
  israela: 'ישראלה', moria: 'מוריה', odeya: 'אודיה', ora: 'אורה',
  samuel: 'סמואל', vitaly: 'ויטלי',

  /* ── Added Jul 31 2026 after a census of the live Customers table: these are
        every first name we actually have on file that still fell through to
        English. Spellings follow the standard Israeli form of each name. ── */
  achia: 'אחיה', adar: 'אדר', adir: 'אדיר', ahikam: 'אחיקם', akiva: 'עקיבא',
  almog: 'אלמוג', amichai: 'עמיחי', amitai: 'אמיתי', amnon: 'אמנון', amos: 'עמוס',
  anat: 'ענת', arieh: 'אריה', ariel: 'אריאל', ariella: 'אריאלה', arik: 'אריק',
  asher: 'אשר', aviad: 'אביעד', avihu: 'אביהו', avinoam: 'אבינועם', avital: 'אביטל',
  ayala: 'איילה', ayelet: 'איילת', bluma: 'בלומה', chani: 'חני', dganit: 'דגנית',
  ehud: 'אהוד', elay: 'עילי', eldar: 'אלדר', elhanan: 'אלחנן', eliahu: 'אליהו',
  eliran: 'אלירן', elisheva: 'אלישבע', galit: 'גלית', gili: 'גילי',
  hagai: 'חגי', hagay: 'חגי', hagit: 'חגית', hana: 'חנה', hanna: 'חנה',
  idit: 'עידית', israel: 'ישראל', itshak: 'יצחק', yizhaq: 'יצחק', yitzik: 'איציק',
  jacov: 'יעקב', yacov: 'יעקב', yankel: 'יענקל', jehezkel: 'יחזקאל',
  joseph: 'יוסף', joshua: 'יהושע', kama: 'קמה', lea: 'לאה', liad: 'ליעד',
  lian: 'ליאן', liat: 'ליאת', lilach: 'לילך', manor: 'מנור', maor: 'מאור',
  marki: 'מרקי', matania: 'מתניה', may: 'מאי', menashe: 'מנשה', meron: 'מירון',
  mirit: 'מירית', mordechai: 'מרדכי', mordechy: 'מרדכי', moti: 'מוטי', motti: 'מוטי',
  naftali: 'נפתלי', naomi: 'נעמי', nataly: 'נטלי', nati: 'נתי', natty: 'נתי',
  nechama: 'נחמה', nechemya: 'נחמיה', nehoray: 'נהוראי', nessim: 'ניסים',
  neta: 'נטע', nittai: 'ניתאי', nitzan: 'ניצן', niv: 'ניב', nof: 'נוף',
  ofri: 'עפרי', ohad: 'אוהד', orel: 'אוראל', ori: 'אורי', orna: 'אורנה',
  osnat: 'אסנת', pinhas: 'פנחס', rahav: 'רהב', rani: 'רני', raphael: 'רפאל',
  reoven: 'ראובן', reuven: 'ראובן', roey: 'רועי', roie: 'רועי', ruty: 'רותי',
  saar: 'סער', sara: 'שרה', sharon: 'שרון', sharona: 'שרונה', shiran: 'שירן',
  shiri: 'שירי', shirly: 'שירלי', shlomi: 'שלומי', shoshi: 'שושי', shraga: 'שרגא',
  simcha: 'שמחה', solomon: 'שלמה', stav: 'סתיו', talia: 'טליה', tamir: 'תמיר',
  tidhar: 'תדהר', tohar: 'טוהר', tzufit: 'צופית', udi: 'אודי', vered: 'ורד',
  yahav: 'יהב', yarin: 'ירין', yaron: 'ירון', yedidya: 'ידידיה',
  yehonatan: 'יהונתן', yehudit: 'יהודית', yifat: 'יפעת', yiftach: 'יפתח',
  yishai: 'ישי', yochi: 'יוחי', yoel: 'יואל', yoram: 'יורם', zion: 'ציון',
  /* Names in common Israeli use that are not Hebrew in origin; the Hebrew
     spelling below is how they are written here. */
  alex: 'אלכס', alexander: 'אלכסנדר', boris: 'בוריס', denis: 'דניס',
  dmitry: 'דמיטרי', eddy: 'אדי', elie: 'אלי', evgeny: 'יבגני', igor: 'איגור',
  jenny: 'ג׳ני', jeny: 'ג׳ני', lev: 'לב', linda: 'לינדה', marat: 'מראט',
  maria: 'מריה', nikolay: 'ניקולאי', patrick: 'פטריק', remy: 'רמי',
  serge: 'סרז׳', sonia: 'סוניה', tamara: 'תמרה', tanya: 'טניה', thea: 'תיאה',
  victor: 'ויקטור', vladimir: 'ולדימיר', deborah: 'דבורה', aiman: 'איימן',
  inas: 'אינאס', sleman: 'סלימאן',
  yalemwork: 'יעלמוורק', marius: 'מריוס', giacomo: 'ג׳יאקומו',
  gedamnesh: 'גדמנש', berthy: 'ברטי',
  /* He sent one חוזה for the two names that sound alike. Applied to both;
     say the word if Hoza should read differently. */
  jose: 'חוזה', hoza: 'חוזה',
  // male
  avi: 'אבי', avraham: 'אברהם', avrahom: 'אברהם', adi: 'עדי', amir: 'אמיר', amit: 'עמית',
  aviv: 'אביב', ari: 'ארי', arie: 'אריה', arye: 'אריה', aharon: 'אהרן', aaron: 'אהרן',
  asaf: 'אסף', assaf: 'אסף', bar: 'בר', barak: 'ברק', ben: 'בן', boaz: 'בועז', chen: 'חן',
  dan: 'דן', daniel: 'דניאל', david: 'דוד', dawid: 'דוד', dor: 'דור', dror: 'דרור',
  eden: 'עדן', idan: 'עידן', edan: 'עידן', eitan: 'איתן', eytan: 'איתן', etan: 'איתן',
  eldad: 'אלדד', eli: 'אלי', elad: 'אלעד', eran: 'ערן', erez: 'ארז', eyal: 'אייל',
  gadi: 'גדי', gal: 'גל', gabriel: 'גבריאל', gavriel: 'גבריאל', gil: 'גיל', gilad: 'גלעד',
  guy: 'גיא', gai: 'גיא', hadar: 'הדר', haim: 'חיים', chaim: 'חיים', harel: 'הראל',
  ido: 'עידו', ilan: 'אילן', itamar: 'איתמר', itai: 'איתי', itay: 'איתי',
  itzhak: 'יצחק', yitzhak: 'יצחק', lior: 'ליאור', liav: 'ליאב', matan: 'מתן', meir: 'מאיר',
  michael: 'מיכאל', moshe: 'משה', nadav: 'נדב', naor: 'נאור', nir: 'ניר', nissim: 'ניסים',
  noam: 'נועם', ofek: 'אופק', ofer: 'עופר', omer: 'עומר', omri: 'עומרי', oren: 'אורן',
  or: 'אור', oz: 'עוז', paz: 'פז', ran: 'רן', raz: 'רז', roi: 'רועי', roy: 'רועי',
  ron: 'רון', ronen: 'רונן', rotem: 'רותם', sagi: 'שגיא', shahar: 'שחר', shai: 'שי',
  shay: 'שי', shalom: 'שלום', shaul: 'שאול', shimon: 'שמעון', shlomo: 'שלמה', shoham: 'שוהם',
  tal: 'טל', tom: 'טום', tomer: 'תומר', tzahi: 'צחי', uri: 'אורי', yair: 'יאיר',
  yaniv: 'יניב', yarden: 'ירדן', yehuda: 'יהודה', yoav: 'יואב', yonatan: 'יונתן',
  jonathan: 'יונתן', yona: 'יונה', yosef: 'יוסף', yossi: 'יוסי', yotam: 'יותם',
  zeev: 'זאב', zev: 'זאב', ziv: 'זיו', avishai: 'אבישי', elior: 'אליאור', nataniel: 'נתנאל',
  netanel: 'נתנאל', shmuel: 'שמואל', yuval: 'יובל',
  // female
  agam: 'אגם', aviya: 'אביה', avia: 'אביה', dana: 'דנה', dafna: 'דפנה', ela: 'אלה',
  ella: 'אלה', efrat: 'אפרת', einav: 'עינב', gali: 'גלי', gaya: 'גאיה', hila: 'הילה',
  hodaya: 'הודיה', inbal: 'ענבל', inbar: 'ענבר', karin: 'קארין', keren: 'קרן', liel: 'ליאל',
  lihi: 'ליהי', limor: 'לימור', liron: 'לירון', maya: 'מאיה', meital: 'מיטל', michal: 'מיכל',
  mor: 'מור', moran: 'מורן', naama: 'נעמה', noa: 'נועה', noy: 'נוי', noga: 'נגה',
  ofir: 'אופיר', oriya: 'אוריה', ortal: 'אורטל', reut: 'רעות', revital: 'רויטל', rinat: 'רינת',
  ronit: 'רונית', roni: 'רוני', shani: 'שני', shaked: 'שקד', shir: 'שיר', shira: 'שירה',
  sivan: 'סיון', tamar: 'תמר', tair: 'תאיר', tali: 'טלי', tehila: 'תהילה', yael: 'יעל',
  yaara: 'יערה', yasmin: 'יסמין', zohar: 'זוהר', hadas: 'הדס', dikla: 'דקלה', hen: 'חן',
};

const HEBREW_RE = /[\u0590-\u05FF]/;

/** The first name to greet in Hebrew: the table's Hebrew for a name written in English, the first
    word itself when it is already Hebrew, and otherwise '' (greet with no name; never Latin). */
export function heFirstName(full) {
  const first = String(full || '').trim().split(/\s+/)[0] || '';
  const en = first.toLowerCase().replace(/[^a-z]/g, '');
  return HEB_FIRST_NAMES[en] || (HEBREW_RE.test(first) ? first : '');
}
