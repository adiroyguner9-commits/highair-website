/**
 * faqData.js - the single source for the "שאלות נפוצות" (FAQ) shown on every
 * expedition page (ExpeditionDetail reads it by slug; the FAQPage JSON-LD and the
 * visible accordion both come from here). Written to read like a real guide
 * answering a real traveller - warm, specific, keyword-rich for SEO/GEO - while
 * every fact (heights, days, success rates, seasons, prices) stays exact.
 *
 * He and En are kept as a translation pair. A destination without an entry here
 * falls back to makeDefaultFaq() below.
 */

export const FAQ_BY_SLUG = {
  /* ── Kilimanjaro ── */
  'kilimanjaro': {
    he: [
      { q: 'כמה קשה לטפס על קילימנג׳רו?', a: 'קילימנג׳רו (5895 מ׳) הוא ההר העצמאי הגבוה בעולם, הר שעומד לבדו ולא חלק מרכס הרים. לא צריך ניסיון טיפוס טכני, חבלים או קרמפונים. מי שבכושר סביר ומסוגל ללכת 6 עד 10 ק״מ ביום, ו-17 ק״מ ביום הפסגה, יכול לעמוד על הפסגה. האתגר האמיתי הוא הגובה והקור בלילה שלפני הפסגה, ובדיוק בשביל זה בנוי הלו״ז שלנו סביב התאקלמות נכונה.' },
      { q: 'מה שיעור ההצלחה שלכם בקילימנג׳רו?', a: 'שיעור ההצלחה שלנו הוא 94%, מהגבוהים בענף. הוא נובע מבחירה במסלול מצ׳אמה על פני 7 ימים, שנותן לגוף זמן להתאקלם בהדרגה, וממדריכים מקומיים מנוסים שמכירים כל קטע בהר ויודעים מתי להאיץ ומתי לתת מנוחה.' },
      { q: 'איך מתכוננים לטיפוס על קילימנג׳רו?', a: 'ההכנה הכי חשובה היא אירובית: הליכות ארוכות, אימוני מדרגות, ריצה קלה או אופניים לאורך כשלושה חודשים לפני היציאה. לקבוצה שלנו יש גם מפגש הכנה על הציוד וטרק הכנה חד-יומי בארץ, כדי שתגיעו להר מוכנים ומכירים אחד את השני.' },
      { q: 'מה גיל המינימום לטיפוס על קילימנג׳רו?', a: 'גיל המינימום הוא 10, בליווי הורה או מבוגר. אין גיל מקסימום - יצאו איתנו מטפסים בני 60 ומעלה שעמדו על הפסגה. מה שקובע הוא הכושר הגופני והבריאות, לא המספר בתעודת הזהות.' },
      { q: 'האם כדאי לצרף ספארי לטיפוס בקילימנג׳רו?', a: 'בהחלט. שלושה ימי ספארי בטרנגירי ובמכתש נגורונגורו, שתיים מהשמורות המרהיבות באפריקה, מתווספים למסע בתוספת מחיר סבירה. אחרי שבוע מאמץ על ההר, הספארי הוא הפרס המושלם.' },
      { q: 'מתי העונה הטובה לטפס על קילימנג׳רו?', a: 'שתי עונות מועדפות: ינואר-פברואר ויוני-אוקטובר. בחודשים האלה הגשם מועט ומזג האוויר יציב יותר. את נובמבר ואפריל, חודשי הגשמים הכבדים, עדיף להימנע - ואנחנו מוציאים את הקבוצות בדיוק בחלונות הטובים.' },
    ],
    en: [
      { q: 'How hard is it to climb Kilimanjaro?', a: 'Kilimanjaro (5,895 m) is the most accessible high mountain in the world - no technical climbing experience, ropes or crampons needed. Anyone in reasonable shape who can walk about eight hours a day can reach the summit. The real challenge is the altitude and the cold on summit night, which is exactly why our itinerary is built around proper acclimatization.' },
      { q: 'What is your Kilimanjaro success rate?', a: 'Our summit success rate is 94%, one of the highest in the industry. It comes from choosing the scenic Machame Route over 7 days, which gives the body time to acclimatize gradually, and from experienced local guides who know every stretch of the mountain and when to push and when to rest.' },
      { q: 'How do I prepare for climbing Kilimanjaro?', a: 'The most important preparation is aerobic: long hikes, light running or cycling over about three months before departure. Before departure the group also meets online for a gear briefing and a preparation call, so you reach the mountain ready and already knowing each other.' },
      { q: 'What is the minimum age for Kilimanjaro?', a: 'The minimum age is 10, accompanied by a parent or an adult. There is no maximum - climbers in their 60s and beyond have summited with us. What matters is fitness and health, not the number on your ID.' },
      { q: 'Is it worth adding a safari to a Kilimanjaro climb?', a: 'Absolutely. Three safari days in Tarangire and the Ngorongoro Crater, two of Africa\'s most spectacular reserves, can be added for a reasonable extra cost. After a hard week on the mountain, the safari is the perfect reward.' },
      { q: 'When is the best season to climb Kilimanjaro?', a: 'Two preferred seasons: January-February and June-October. In these months rain is light and the weather more stable. It is best to avoid November and April, the heavy rain months - and we run our groups precisely in the good windows.' },
    ],
  },

  /* ── Aconcagua ── */
  'aconcagua': {
    he: [
      { q: 'כמה אקונקגואה קשה לעומת קילימנג׳רו?', a: 'אקונקגואה קשה משמעותית. זו הפסגה הגבוהה מחוץ לאסיה (6,962 מ׳) והמסע נמשך 20 יום: הגובה גדול יותר והקור חריף יותר. את הציוד הכבד במחנות הגבוהים נושא פורטר אישי (עד 20 ק״ג לאדם). נדרש ניסיון קודם בגובה של 5,000 מ׳ לפחות, כמו קילימנג׳רו או טרק אוורסט בייס קמפ.' },
      { q: 'מה עלות ההיתר לאקונקגואה?', a: 'היתר הכניסה לפארק הפרובינציאלי אקונקגואה עולה כ-1,000 עד 1,300 דולר לאדם, לפי העונה והמסלול. הוא אינו כלול במחיר ומשולם ישירות לרשות הפארק, ואנחנו מלווים אתכם ברכישה ובכל הניירת הנדרשת.' },
      { q: 'האם נדרש ניסיון טיפוס טכני לאקונקגואה?', a: 'לא. מסלול הנורמל, שבו אנחנו עולים, הוא מסלול הליכה ולא טיפוס טכני - בלי חבלים וללא קרמפונים (אלא אם יורד שלג). עם זאת, הגובה הרב והקור הקיצוני דורשים ניסיון קודם בגובה וציוד חם ואיכותי.' },
      { q: 'מתי עונת הטיפוס על אקונקגואה?', a: 'העונה היא דצמבר עד פברואר, קיץ חצי הכדור הדרומי, ואז ניתן לטפס בתנאים הבטוחים ביותר. מחוץ לחלון הזה ההר נסגר רשמית. אנחנו יוצאים פעם בשנה, בינואר, בלב העונה.' },
      { q: 'מה שיעור ההצלחה באקונקגואה?', a: 'שיעור ההצלחה הכללי על אקונקגואה עומד על כ-40% בלבד; אצלנו הוא 75%, הרבה מעל הממוצע. הסוד הוא לו״ז התאקלמות מוקפד, מדריך שמכיר את ההר לעומק, ובחירה נכונה של מי יוצא ליום הפסגה.' },
    ],
    en: [
      { q: 'How hard is Aconcagua compared to Kilimanjaro?', a: 'Aconcagua is significantly harder. It is the highest peak outside Asia (6,962 m) and the expedition runs 20 days: the altitude is higher and the cold sharper. At the high camps a personal porter carries the heavy gear (up to 20 kg per person). Prior experience at an altitude of at least 5,000 m, such as Kilimanjaro or the Everest Base Camp trek, is required.' },
      { q: 'How much is the Aconcagua permit?', a: 'The Aconcagua Provincial Park permit costs about $1,000 to $1,300 per person, depending on the season and route. It is not included in the price and is paid directly to the park authority; we guide you through the purchase and all the required paperwork.' },
      { q: 'Do I need technical climbing experience for Aconcagua?', a: 'No. The Normal Route, which we climb, is a walking route rather than a technical climb - no ropes and no crampons (unless it snows). That said, the high altitude and extreme cold demand prior altitude experience and quality warm gear.' },
      { q: 'When is the Aconcagua climbing season?', a: 'The season is December to February, the southern-hemisphere summer, when the peak can be climbed in the safest conditions. Outside that window the mountain is officially closed. We run one expedition a year, in January, at the heart of the season.' },
      { q: 'What is the success rate on Aconcagua?', a: 'The overall success rate on Aconcagua is only about 40%; ours is 75%, well above average. The secret is a carefully paced acclimatization schedule, a guide who knows the mountain intimately, and choosing the right climbers for summit day.' },
    ],
  },

  /* ── Elbrus ── */
  'elbrus': {
    he: [
      { q: 'האם אלברוס קשה יותר מקילימנג׳רו?', a: 'אלברוס קשה יותר טכנית. בגובה דומה (5,642 מ׳) הוא דורש הליכה עם קרמפונים ומקל קרח, הקור חריף יותר ויש סיכון לסופות פתאומיות. שיעור ההצלחה שלנו הוא 85%, לעומת 94% בקילימנג׳רו. ההמלצה: אם זו הפסגה הגבוהה הראשונה שלכם, התחילו בקילימנג׳רו.' },
      { q: 'האם נדרש ניסיון לטיפוס על אלברוס?', a: 'נדרש ניסיון בסיסי בהליכה בשלג ובקרמפונים, אבל לא טיפוס טכני. ביום הראשון בבייס קמפ אנחנו עושים תרגול קרמפונים ואימון על שיפועי השלג, ומי שכבר היה בגובה - למשל קילימנג׳רו - מגיע עם יתרון גופני ומנטלי.' },
      { q: 'כמה קר בפסגת אלברוס?', a: 'בלילה שלפני הפסגה הטמפרטורה יורדת בדרך כלל ל-15° עד 25° מתחת לאפס, ועם רוח הקור זה יכול להרגיש כמו 35°- . לכן חובה כפפות חמות, שכבות תרמיות, מסכת פנים (באלקלבה) ומשקפי סקי טובים. רשימת ציוד מלאה נשלחת לכל נרשם.' },
      { q: 'מה מצב הכניסה לרוסיה לישראלים?', a: 'ישראלים נכנסים לרוסיה ללא ויזה, עם דרכון בתוקף, לשהייה של עד 90 יום בכל תקופה של 180 יום. כללי הכניסה עשויים להשתנות, ולכן כדאי לבדוק אותם לפני ההזמנה ושוב לפני הטיסה.' },
      { q: 'איזה ציוד טכני מקבלים מכם?', a: 'ציוד הטיפוס (קרמפונים, מקל קרח ורתמה) אינו כלול במחיר, ואפשר לשכור אותו במקום, כך שאין צורך לרכוש ציוד טיפוס יקר. כל מה שצריך להביא הוא ציוד חם בסיסי, נעלי הרים עם סוליה נוקשה וציוד שינה מתאים לגובה. רשימת ציוד מפורטת נשלחת לאחר ההרשמה.' },
    ],
    en: [
      { q: 'Is Elbrus harder than Kilimanjaro?', a: 'Elbrus is more technical. At a similar height (5,642 m) it requires walking on crampons with an ice axe, the cold is harsher, and sudden storms are a risk. Our summit success rate is 85%, versus 94% on Kilimanjaro. Our recommendation: if this is your first high peak, start with Kilimanjaro.' },
      { q: 'Do I need experience to climb Elbrus?', a: 'You need basic experience walking on snow and in crampons, but not technical climbing. On the first day at base camp we run crampon practice and training on the snow slopes, and anyone who has already been to altitude - Kilimanjaro, for example - arrives with a physical and mental advantage.' },
      { q: 'How cold is the Elbrus summit?', a: 'On summit night the temperature usually drops to between -15° and -25°C, and with wind chill it can feel like -35°C. That makes warm gloves, thermal layers, a face mask (balaclava) and good ski goggles essential. A full gear list is sent to every registrant.' },
      { q: 'Do I need a visa for Russia?', a: 'Most visitors from Europe and North America need a visa for Russia. Many nationalities can apply online for the unified e-visa, others apply through a consulate. Rules differ by passport and can change, and some governments advise against travel to Russia, so check the current rules and your government\'s travel advice before booking and again before your flight.' },
      { q: 'What technical gear do you provide?', a: 'Climbing gear (crampons, an ice axe and a harness) is not included in the price and can be rented on site, so there is no need to buy expensive climbing gear. All you need to bring is basic warm clothing, mountain boots with a stiff sole, and a sleeping setup suited to altitude. A detailed gear list is sent after registration.' },
    ],
  },

  /* ── Everest Base Camp & Gokyo ── */
  'everest-base-camp': {
    he: [
      { q: 'לאיזה גובה מגיעים בטרק אוורסט בייס קמפ?', a: 'הנקודה הגבוהה בטרק היא קאלה פטאר (5,545 מ׳), שממנה נשקפת פנורמה מרהיבה של פסגת אוורסט; בייס קמפ עצמו יושב על 5,364 מ׳. אלה הגבהים שמאתגרים את הגוף בהתאקלמות, ולכן הלו״ז שלנו בנוי בקפידה עם ימי מנוחה.' },
      { q: 'האם מחלת גובה היא סיכון אמיתי בטרק?', a: 'מחלת גובה היא האתגר המרכזי בטרק לאוורסט בייס קמפ - כשליש מהמטיילים חשים תסמינים קלים כמו כאב ראש ועייפות. לכן אנחנו מקדישים 19 יום למסע, עם ימי התאקלמות בנאמצ׳ה בזאר ובדינגבוצ׳ה. שתייה מרובה, עלייה הדרגתית ותשומת לב לתסמינים הם המפתח.' },
      { q: 'מה רמת הכושר הנדרשת לטרק EBC?', a: 'צריך כושר גופני טוב, אבל לא של ספורטאי מקצועי. המפתח הוא היכולת ללכת 5-7 שעות ביום עם תרמיל גב, יום אחרי יום, לאורך שבועיים. ההכנה הטובה ביותר היא הליכות ארוכות עם תיק בחודשים שלפני - הקושי מצטבר, לא טכני.' },
      { q: 'האם רואים את פסגת אוורסט מהבייס קמפ?', a: 'דווקא לא - מהבייס קמפ עצמו הקרחון חוסם את הנוף לפסגה. הנקודה הטובה ביותר לצפות באוורסט היא קאלה פטאר (5,545 מ׳), ומשם הנוף לאוורסט, ללהוטסה ולנופטסה הוא מהמרהיבים בעולם.' },
      { q: 'מתי העונה הטובה לטרק בנפאל?', a: 'שתי עונות מצוינות: אפריל-מאי לפני המונסון, וספטמבר-אוקטובר אחריו. בשתיהן השמיים בהירים, הנופים עוצרי נשימה ומזג האוויר נוח יחסית - ואנחנו מכוונים בדיוק אליהן. את חודשי המונסון (יוני-אוגוסט) עדיף להימנע.' },
      { q: 'האם הטרק לאוורסט בייס קמפ מתאים למתחילים?', a: 'כן, אם מגיעים מוכנים. זה טרק ולא טיפוס טכני: אין חבלים או גרזן קרח, וקרמפונים נדרשים רק כשיש שלג על השביל. מה שנדרש הוא סיבולת לב-ריאה, הכנה נפשית לגובה וציוד מתאים. מטיילים רבים בלי ניסיון קודם עשו אותו בהצלחה איתנו.' },
    ],
    en: [
      { q: 'How high do you go on the Everest Base Camp trek?', a: 'The highest point on the trek is Kala Patthar (5,545 m), which offers a stunning panorama of Everest; Base Camp itself sits at 5,364 m. These are the heights that challenge the body\'s acclimatization, which is why our itinerary is built carefully with rest days.' },
      { q: 'Is altitude sickness a real risk on the trek?', a: 'Altitude sickness is the main challenge on the Everest Base Camp trek - about a third of trekkers feel mild symptoms such as headache and fatigue. That is why we dedicate 19 days to the journey, with acclimatization days in Namche Bazaar and Dingboche. Drinking plenty, ascending gradually and watching for symptoms are the keys.' },
      { q: 'What fitness level does the EBC trek require?', a: 'You need good fitness, but not that of a professional athlete. The key is being able to walk 5-7 hours a day with a daypack, day after day, over two weeks. The best preparation is long hikes with a pack in the months before - the difficulty is cumulative, not technical.' },
      { q: 'Can you see the summit of Everest from Base Camp?', a: 'Actually no - from Base Camp itself the glacier blocks the view of the summit. The best place to see Everest is Kala Patthar (5,545 m), from where the view of Everest, Lhotse and Nuptse is among the most spectacular in the world.' },
      { q: 'When is the best season to trek in Nepal?', a: 'Two excellent seasons: April-May before the monsoon, and September-October after it. In both the skies are clear, the scenery breathtaking and the weather relatively comfortable - and we aim for exactly those. It is best to avoid the monsoon months (June-August).' },
      { q: 'Is the Everest Base Camp trek suitable for beginners?', a: 'Yes, if you come prepared. It is a trek, not a technical climb: no ropes or ice axe, and crampons are needed only when there is snow on the trail. What it takes is cardiovascular endurance, mental readiness for altitude and the right gear. Many trekkers with no prior experience have completed it successfully with us.' },
    ],
  },

  /* ── Annapurna Circuit ── */
  'annapurna': {
    he: [
      { q: 'מה ההבדל בין טרק סובב אנאפורנה לטרק אוורסט בייס קמפ?', a: 'סובב אנאפורנה מגוון יותר מבחינה נופית ותרבותית - הוא חוצה כפרים בסגנונות שונים, יערות ומעברים, בעוד שאוורסט בייס קמפ ממוקד יותר באתגר הגובה ובתחושת ״לב ההימלאיה״. אנאפורנה מושלם למי שרוצה את החוויה המלאה של נפאל; EBC למי שהגובה הוא המטרה.' },
      { q: 'מה הגובה המקסימלי בסובב אנאפורנה?', a: 'הנקודה הגבוהה היא מעבר תורונג לה (5,416 מ׳), אחד ממעברי ההרים הגבוהים בעולם שחוצים ברגל. העלייה אליו לפני עלות השחר, אל נוף הזריחה מעל ענני נפאל, היא שיא הטרק וחוויה שנשארת.' },
      { q: 'הטרק בכיוון השעון או נגדו?', a: 'אנחנו עושים את הסובב נגד כיוון השעון, מעמק המרסיאנדי ומנאנג אל מעבר תורונג לה, ומשם יורדים למוקטינאת. כך העלייה למעבר הדרגתית ומאפשרת התאקלמות טובה יותר, וממוקטינאת נוסעים בג׳יפ לפוקארה.' },
      { q: 'האם נדרש ניסיון לטרק סובב אנאפורנה?', a: 'לא נדרש ניסיון טיפוס. מי שמסוגל ללכת 6-8 שעות ביום ומגיע בכושר סביר יכול לסיים את הטרק. הקושי המרכזי הוא מעבר תורונג לה, שדורש יציאה בחשיכה ועלייה ממושכת - והמדריכים שלנו מכינים אתכם אליו לאורך כל הדרך.' },
      { q: 'מה כלול בטרק סובב אנאפורנה ומה לא?', a: 'כלול: העברות, לינה בלודג׳ים, שלוש ארוחות ביום, מדריך והיתרי הכניסה לאזור. לא כלול: טיסות בינלאומיות, ביטוח נסיעות, ויזה לנפאל (50 דולר) וציוד אישי. רשימת ציוד מפורטת נשלחת לאחר ההרשמה.' },
    ],
    en: [
      { q: 'What is the difference between the Annapurna Circuit and the Everest Base Camp trek?', a: 'The Annapurna Circuit is more varied in scenery and culture - it crosses villages of different styles, forests and passes, while Everest Base Camp is more focused on the altitude challenge and the "heart of the Himalayas" feeling. Annapurna is perfect for the full Nepal experience; EBC for when altitude is the goal.' },
      { q: 'What is the highest point on the Annapurna Circuit?', a: 'The highest point is the Thorong La Pass (5,416 m), one of the highest mountain passes in the world crossed on foot. The pre-dawn ascent to it, into a sunrise view above the clouds of Nepal, is the highlight of the trek and an experience that stays with you.' },
      { q: 'Is the trek clockwise or counter-clockwise?', a: 'We walk the circuit anticlockwise, up the Marsyangdi valley and through Manang to the Thorong La Pass, then down to Muktinath. This makes the ascent to the pass gradual and allows better acclimatization, and from Muktinath we drive by jeep to Pokhara.' },
      { q: 'Do I need experience for the Annapurna Circuit?', a: 'No climbing experience is needed. Anyone who can walk 6-8 hours a day and arrives in reasonable shape can complete the trek. The main challenge is the Thorong La Pass, which requires a start in the dark and a long ascent - and our guides prepare you for it along the way.' },
      { q: 'What is included in the Annapurna Circuit and what is not?', a: 'Included: transfers, lodge accommodation, three meals a day, a guide and the area entry permits. Not included: international flights, travel insurance, the Nepal visa ($50) and personal gear. A detailed gear list is sent after registration.' },
    ],
  },

  /* ── Peaks of the Balkans ── */
  'peaks-of-balkan': {
    he: [
      { q: 'כמה קשה טרק פסגות הבלקן?', a: 'הטרק ברמת קושי בינונית. ימי ההליכה נעים בין 13 ל-22 ק״מ עם עליות של עד 1,100 מ׳, ונדרש כושר גופני טוב ויכולת לשאת תיק יום 7-9 שעות. אין בו טיפוס טכני - זה מסלול הליכה במיטבו, בין אלבניה, קוסובו ומונטנגרו.' },
      { q: 'מה גודל הקבוצה בטרק פסגות הבלקן?', a: 'הקבוצות שלנו מוגבלות ל-14 משתתפים לכל היותר, כדי לשמור על ליווי אישי, גמישות בשטח ואיכות חוויה גבוהה.' },
      { q: 'האם יש אפשרות לחדר יחיד?', a: 'חדר יחיד זמין רק בלילות במלון בשקודרה, לפני הטרק ואחריו. במהלך הטרק עצמו הלינה היא בגסטהאוסים משפחתיים עם חדרים משותפים בלבד, ואין בהם אפשרות לחדר יחיד - וזה בדיוק חלק מהקסם של המסלול.' },
      { q: 'האם נדרש ניסיון טיפוס לטרק פסגות הבלקן?', a: 'לא נדרש ניסיון טכני - זהו מסלול טרק ללא טיפוס. עם זאת, הצטברות ימי ההליכה מחייבת כושר גופני סביר וניסיון קודם בהליכות ארוכות בשטח הררי.' },
      { q: 'מה קורה אם אני נסוג באמצע הטרק?', a: 'בטיחות המטיילים לפני הכול. אם מסיבה כלשהי צריך לרדת מוקדם, המדריך מלווה אתכם בחזרה בבטחה ומסדיר את ההמשך. חשוב לדעת שהוצאות נוספות שנובעות מירידה מוקדמת חלות על המטייל.' },
    ],
    en: [
      { q: 'How hard is the Peaks of the Balkans trek?', a: 'The trek is moderate. Walking days range from 13 to 22 km with ascents of up to 1,100 m, and it takes good fitness and the ability to carry a daypack for 7-9 hours. There is no technical climbing - it is trekking at its best, across Albania, Kosovo and Montenegro.' },
      { q: 'What is the group size on the Peaks of the Balkans trek?', a: 'Our groups are limited to a maximum of 14 participants, to keep personal guidance, flexibility on the trail and a high-quality experience.' },
      { q: 'Is a single room available?', a: 'A single room is available only for the hotel nights in Shkodra, before and after the trek. During the trek itself accommodation is in family guesthouses with shared rooms only, with no single-room option - and that is part of the route\'s charm.' },
      { q: 'Do I need climbing experience for the Peaks of the Balkans trek?', a: 'No technical experience is needed - this is a trek with no climbing. That said, the accumulation of walking days requires reasonable fitness and prior experience with long hikes in mountainous terrain.' },
      { q: 'What happens if I turn back mid-trek?', a: 'Trekker safety comes first. If for any reason you need to descend early, the guide accompanies you back safely and arranges what comes next. Note that any extra costs arising from an early descent are the traveller\'s responsibility.' },
    ],
  },

  /* ── Svaneti: Mestia to Ushguli (22 Dec 2026) ── */
  'mestia-ushguli': {
    he: [
      { q: 'כמה קשה טרק מסטיה אושגולי?', a: 'הטרק ברמת קושי בינונית. ברוב הימים הולכים בין 4 ל-6 שעות, והיום הארוך, שבו חוצים את מעבר צ׳כונדרי, הוא 17 עד 19 ק״מ ו-7 עד 9 שעות. אין בו טיפוס טכני, והולכים עם תיק יום קל, כי התיקים הגדולים נוסעים מכפר לכפר.' },
      { q: 'איפה ישנים במהלך הטרק?', a: 'לילה ראשון במלון בזוגדידי, ואחריו 6 לילות בבתי הארחה משפחתיים בכפרים של סוואנטי, בחדרים משותפים של עד 3 אנשים, עם מקלחת ושירותים בכל לילה. חדר יחיד אפשרי רק בלילה במלון, בתוספת תשלום.' },
      { q: 'אילו ארוחות כלולות?', a: 'כל הארוחות, מארוחת הערב ביום הראשון ועד ארוחת הצהריים ביום האחרון. בימי ההליכה ארוחת הצהריים ארוזה, ואוכלים אותה בדרך.' },
      { q: 'איך חוצים את נהר אדישי?', a: 'על סוסים, והם כלולים במחיר. החצייה היא ביום השישי, בדרך אל מעבר צ׳כונדרי, מול קרחון אדישי.' },
      { q: 'מה העונה הטובה לטרק בסוואנטי?', a: 'יולי עד ספטמבר. בחודשים האלה השבילים והמעבר הגבוה בדרך כלל פנויים משלג, והכפרים פעילים. אנחנו יוצאים ביולי ובספטמבר.' },
      { q: 'צריך ויזה לגאורגיה?', a: 'לא. בעלי דרכון ישראלי נכנסים לגאורגיה בלי ויזה. צריך דרכון בתוקף וביטוח נסיעות שמכסה טרקים בהרים ופינוי.' },
    ],
    en: [
      { q: 'How hard is the Mestia to Ushguli trek?', a: 'The trek is moderate. Most days are 4 to 6 hours of walking, and the long day, when you cross the Chkhunderi Pass, is 17 to 19 km and 7 to 9 hours. There is no technical climbing, and you walk with a light day pack, because the big bags travel from village to village.' },
      { q: 'Where do we sleep during the trek?', a: 'The first night is at a hotel in Zugdidi, followed by 6 nights in family guesthouses in the villages of Svaneti, in shared rooms for up to 3 people, with a shower and toilets every night. A single room is possible only on the hotel night, at extra cost.' },
      { q: 'Which meals are included?', a: 'All meals, from dinner on the first day to lunch on the last day. On walking days lunch is packed and eaten on the trail.' },
      { q: 'How do we cross the Adishi river?', a: 'On horseback, and the horses are included in the price. The crossing is on day six, on the way to the Chkhunderi Pass, opposite the Adishi Glacier.' },
      { q: 'What is the best season for trekking in Svaneti?', a: 'July to September. In these months the trails and the high pass are usually free of snow and the villages are active. Our groups leave in July and in September.' },
      { q: 'Do I need a visa for Georgia?', a: 'Many nationalities, including most European, American and Israeli passport holders, enter Georgia without a visa. Check the current rules for your passport before booking a flight. You also need travel insurance that covers mountain trekking and evacuation.' },
    ],
  },

  /* ── Morocco: Mount Toubkal (24 Dec 2026) ── */
  'toubkal': {
    he: [
      { q: 'כמה קשה הטיפוס לטובקאל?', a: 'הטיפוס ברמת קושי בינונית, ואין בו טיפוס טכני. יש 4 ימי הליכה. שני הימים המאתגרים הם מעבר אגלזים, כ-1350 מ׳ עלייה וכ-7 שעות הליכה, ויום הפסגה, כ-960 מ׳ בשביל של אבנים. הולכים עם תיק יום קל, כי הפרדות נושאות את התיקים הגדולים, תיק אחד של עד 15 ק״ג לאדם.' },
      { q: 'צריך ניסיון קודם בגובה?', a: 'לא. ישנים קודם ב-2250 מ׳, עוברים את מעבר אגלזים ב-3550 מ׳ ויורדים לישון בבקתה, וכך הגוף מתרגל לפני הפסגה. צריך כושר הליכה טוב, ולכל משתתף אנחנו נותנים תכנית אימונים.' },
      { q: 'איפה ישנים?', a: 'ארבעה לילות בריאד, בית מרוקאי מסורתי, בעיר העתיקה של מרקש, ושלושה לילות בבקתות ההרים, תמסולט ומופלון, בחדרים משותפים של 12 עד 24 אנשים, לכל אחד מיטה משלו, עם מקלחות ושירותים משותפים מחוץ לחדרים. לא ישנים באוהלים. שק שינה כלול במחיר ומקבלים אותו שם, וכדאי להביא כרית מתנפחת.' },
      { q: 'מי מוביל את הקבוצה?', a: 'את ההליכה בהרים מובילים מדריכים מקומיים דוברי אנגלית, שמכירים את הרי האטלס היטב. לאורך כל הטיול, מהיום הראשון ועד האחרון, נמצא עם הקבוצה גם מלווה ישראלי מטעם HighAir.' },
      { q: 'אילו ארוחות כלולות?', a: 'כל הארוחות, מארוחת הערב ביום הראשון ועד ארוחת הבוקר ביום האחרון, גם בהר וגם במרקש. מי שאוכל צמחוני, טבעוני או ללא גלוטן מעדכן אותנו מראש, והצוות המקומי נערך לזה.' },
      { q: 'צריך ויזה למרוקו?', a: 'כן. בדרכון ישראלי צריך ויזה אלקטרונית, שמוציאים באתר הרשמי של מרוקו לפני הטיסה. היא עולה 770 דירהם, כ-70€, ומטופלת בדרך כלל תוך 3 ימי עסקים.' },
      { q: 'מה העונה הטובה לטובקאל?', a: 'מאי עד ספטמבר. בחודשים האלה מעבר אגלזים פתוח להליכה, ומזג האוויר יציב יותר. במאי עוד יכול להיות שלג בחלק הגבוה של המסלול.' },
    ],
    en: [
      { q: 'How hard is the climb to Toubkal?', a: 'The climb is moderate, with no technical climbing. There are 4 hiking days. The two demanding ones are the Aguelzim pass, about 1350m of ascent and about 7 hours of walking, and summit day, about 960m on a stony trail. You walk with a light day pack, because mules carry the big bags, one bag of up to 15 kg per person.' },
      { q: 'Do I need previous altitude experience?', a: 'No. You first sleep at 2250m, cross the Aguelzim pass at 3550m and go down to sleep at the refuge, so your body adjusts before the summit. You need good walking fitness, and every participant gets a training plan from us.' },
      { q: 'Where do we sleep?', a: 'Four nights at a riad, a traditional Moroccan house, in the old city of Marrakech, and three nights in the mountain huts, Tamsoult and Les Mouflons, in shared rooms of 12 to 24 people, a bed for each person, with shared showers and toilets outside the rooms. No tents. A sleeping bag is included and provided there; we recommend bringing an inflatable pillow.' },
      { q: 'Who leads the group?', a: 'Local English-speaking guides, who know the Atlas Mountains well, lead the walking. A HighAir team member is with the group for the whole trip, from the first day to the last.' },
      { q: 'Which meals are included?', a: 'All of them, from dinner on the first day to breakfast on the last, on the mountain and in Marrakech. Tell us in advance if you eat vegetarian, vegan or gluten-free, and the local team prepares for it.' },
      { q: 'Do I need a visa for Morocco?', a: 'It depends on your passport. Many nationalities enter Morocco without a visa, and others need an electronic visa, issued online before the flight. Check the official Moroccan site before booking.' },
      { q: 'What is the best season for Toubkal?', a: 'May to September, when the Aguelzim pass is open for walking and the weather is more stable. In May there can still be snow on the high part of the route.' },
    ],
  },

  /* Rwenzori (29 Dec 2026): the page is a draft until the owner opens it. */
  'rwenzori': {
    he: [
      { q: 'כמה קשה הטיפוס לפסגת מרגריטה?', a: 'זה טיפוס קשה. יש 8 ימי הליכה ברצף, בשבילים רטובים ובוציים, ויום פסגה של 10 עד 12 שעות. ביום הפסגה עולים על קרחון עם קרמפונים, גרזן קרח, רתמה וחבל. מי שמגיע צריך כושר גבוה, ולכל משתתף אנחנו נותנים תכנית אימונים.' },
      { q: 'צריך ניסיון קודם בטיפוס?', a: 'ניסיון קודם מומלץ, אבל הוא לא תנאי. את השימוש בקרמפונים, ברתמה ובחבל מתרגלים עם המדריכים לפני יום הפסגה, ועל הקרחון יש מדריך לכל שני מטפסים.' },
      { q: 'מה קורה אם לא מגיעים לפסגה עד 10:00?', a: 'מסתובבים ויורדים עם המדריך, גם אם הפסגה כבר קרובה. אחר הצהריים מגיעים להר עננים כבדים ולפעמים שלג, ולכן השעה הזו קבועה.' },
      { q: 'איפה ישנים?', a: 'שני לילות במלון באנטבה, לילה בלודג׳ ליד יער קיבאלה, שני לילות במלון למרגלות ההרים ושבעה לילות בבקתות על ההר, בחדרים משותפים. לא ישנים באוהלים. שק השינה כלול.' },
      { q: 'מי מוביל את הקבוצה?', a: 'את ההליכה בהרים מובילים מדריכים מקומיים דוברי אנגלית, שמכירים את הרי הרוונזורי היטב. לאורך כל הטיול, מהיום הראשון ועד האחרון, נמצא עם הקבוצה גם מלווה ישראלי מטעם HighAir.' },
      { q: 'בטוח נראה שימפנזים?', a: 'יער קיבאלה הוא אחד המקומות הטובים בעולם לראות בו שימפנזים, ורוב הקבוצות מוצאות אותם. אלה חיות בר, ולכן אף אחד לא יכול להבטיח.' },
      { q: 'צריך ויזה לאוגנדה?', a: 'כן. בדרכון ישראלי צריך ויזה אלקטרונית, שמוציאים באתר הרשמי של אוגנדה לפני הטיסה. היא עולה 50$ לאדם, והדרכון צריך להיות בתוקף לפחות 6 חודשים.' },
      { q: 'אילו חיסונים צריך?', a: 'את החיסונים ואת הטיפול המונע נגד מלריה מתאימים במרפאת מטיילים, לפני הטיסה. כדאי לקבוע תור כחודשיים מראש, ולבדוק שם גם את הדרישה העדכנית לגבי קדחת צהובה.' },
      { q: 'מה העונה הטובה לרוונזורי?', a: 'יש שתי עונות יבשות יותר: דצמבר עד פברואר ויוני עד אוגוסט. גם בהן יכול לרדת גשם, כי הרוונזורי הוא אחד ההרים הרטובים באפריקה.' },
    ],
    en: [
      { q: 'How hard is the climb to Margherita Peak?', a: 'It is a hard climb. There are 8 walking days in a row on wet, muddy trails, and a summit day of 10 to 12 hours. On summit day you climb a glacier with crampons, an ice axe, a harness and a rope. You need to arrive in very good shape, and every participant gets a training plan from us.' },
      { q: 'Do I need previous climbing experience?', a: 'Previous experience is recommended but not required. You practise with the crampons, the harness and the rope together with the guides before summit day, and on the glacier there is one guide for every two climbers.' },
      { q: 'What happens if we do not reach the summit by 10:00?', a: 'You turn around and descend with the guide, even if the summit is already close. In the afternoon heavy clouds and sometimes snow reach the mountain, so this time is fixed.' },
      { q: 'Where do we sleep?', a: 'Two nights at a hotel in Entebbe, one night in a lodge near Kibale forest, two nights at a hotel at the foot of the mountains and seven nights in the mountain huts, in shared rooms. No tents. The sleeping bag is included.' },
      { q: 'Who leads the group?', a: 'Local English-speaking guides, who know the Rwenzori well, lead the walking. A HighAir team member is with the group for the whole trip, from the first day to the last.' },
      { q: 'Will we definitely see chimpanzees?', a: 'Kibale forest is one of the best places in the world to see chimpanzees, and most groups find them. They are wild animals, so nobody can promise it.' },
      { q: 'Do I need a visa for Uganda?', a: 'It depends on your passport. Most nationalities need an electronic visa, issued on the official Ugandan site before the flight, for $50 per person. Your passport should be valid for at least 6 months.' },
      { q: 'Which vaccinations do I need?', a: 'A travel clinic will advise you on vaccinations and malaria prevention before the flight. Book an appointment about two months ahead, and check the current yellow fever requirement there as well.' },
      { q: 'What is the best season for the Rwenzori?', a: 'There are two drier seasons: December to February and June to August. It can rain in them too, because the Rwenzori is one of the wettest mountains in Africa.' },
    ],
  },

  /* ── Ethiopia: Simien Mountains & Danakil ── */
  'ethiopia': {
    he: [
      { q: 'מה חשוב לבדוק לפני נסיעה לאתיופיה?', a: 'כמו לפני כל נסיעה לחו״ל, כדאי לבדוק לפני ההרשמה ושוב לפני היציאה את המלצות המסע העדכניות לישראלים, ולוודא שביטוח הנסיעות מכסה את כל האזורים שבמסלול. הצוות המקומי שלנו מכיר את הארץ לעומק ומלווה את הקבוצה לכל אורך המסע.' },
      { q: 'כמה מסוכן להתקרב לאגם הלבה של ארטה אלה?', a: 'הגישה לאגם הלבה של ארטה אלה נעשית עם מדריכים מקומיים מנוסים ובליווי מאבטח, ועומדים על שפת הלוע ממרחק בטוח. זו אחת החוויות הנדירות בעולם - לצפות בלבה רותחת בלילה - ורמת הבטיחות הגבוהה היא שהופכת אותה לנגישה.' },
      { q: 'מה הגובה המקסימלי בטיול לאתיופיה?', a: 'הגובה המקסימלי הוא פסגת ראס בוואהיט בהרי הסימיאן (4,430 מ׳). לעומתה, הר הגעש ארטה אלה מתנשא לגובה של 613 מ׳ בלבד, בלב מדבר דנקיל, שחלקים ממנו נמצאים מתחת לפני הים. הקטע הגבוה בסימיאן עלול לגרום לתסמיני גובה קלים, ולכן בנינו את הלו״ז עם התאקלמות הדרגתית.' },
      { q: 'אילו חיסונים נדרשים לנסיעה לאתיופיה?', a: 'חיסון נגד קדחת צהובה מומלץ למטיילים ברוב אזורי אתיופיה, ותעודת חיסון נדרשת בכניסה למדינה רק ממי שמגיע ממדינה שיש בה סיכון לקדחת צהובה. חיסון לטיפוס הבטן אינו תנאי כניסה. חיסונים נוספים שמומלצים לפי המסלול נפרט במסמך הרפואי שנשלח לאחר ההרשמה. כדאי לפנות למרפאת מטיילים לפחות שישה שבועות לפני הטיסה.' },
      { q: 'מה עונת הטיולים המומלצת לאתיופיה?', a: 'העונה הטובה היא נובמבר עד פברואר, החורף היבש. אז הרי הסימיאן ירוקים ויפים, ומזג האוויר בדנקיל נסבל יחסית (35-40 מעלות במקום 50 בקיץ) - ואנחנו מוציאים את המסעות בדיוק בחלון הזה.' },
      { q: 'במה שונה הטיול לאתיופיה מטרקים אחרים שלכם?', a: 'אתיופיה היא לא טיול טיפוס רגיל אלא שילוב של טרק, הרפתקה גיאוגרפית ומפגש אנתרופולוגי. בלילה אחד עומדים על שפת אגם לבה פעיל, ויומיים אחר כך מטפסים בהרים בין קופי ג׳לדה - אין מסע אחר כזה בעולם.' },
    ],
    en: [
      { q: 'What should I check before travelling to Ethiopia?', a: 'As before any trip abroad, check your government\'s current travel advice before registering and again before departure, and make sure your travel insurance covers every area on the route. Our local team knows the country deeply and accompanies the group throughout the journey.' },
      { q: 'How dangerous is it to approach the Erta Ale lava lake?', a: 'Access to the Erta Ale lava lake is done with experienced local guides and a security escort, and you stand at the crater rim from a safe distance. It is one of the rarest experiences on earth - watching boiling lava at night - and the high level of safety is what makes it accessible.' },
      { q: 'What is the maximum altitude on the Ethiopia trip?', a: 'The maximum altitude is the summit of Ras Bwahit in the Simien Mountains (4,430 m). By contrast, the Erta Ale volcano rises only 613 m, in the heart of the Danakil Depression, parts of which lie below sea level. The high section in the Simiens can cause mild altitude symptoms, so we built the itinerary with gradual acclimatization.' },
      { q: 'What vaccinations are required for Ethiopia?', a: 'The yellow fever vaccine is recommended for travellers to most of Ethiopia, and a vaccination certificate is required on entry only for travellers arriving from a country with a risk of yellow fever. Typhoid is not an entry requirement. Other vaccinations recommended for the route are detailed in the medical document sent after registration. It is worth visiting a travel clinic at least six weeks before the flight.' },
      { q: 'What is the recommended season for Ethiopia?', a: 'The best season is November to February, the dry winter. The Simien Mountains are green and beautiful, and the weather in Danakil is relatively bearable (35-40°C instead of 50 in summer) - and we run our journeys precisely in this window.' },
      { q: 'How is the Ethiopia trip different from your other treks?', a: 'Ethiopia is not a regular climbing trip but a blend of trekking, geographic adventure and anthropological encounter. One night you stand at the rim of an active lava lake, and two days later you climb mountains among gelada monkeys - there is no other journey like it in the world.' },
    ],
  },

  /* ── Sinai ── */
  'sinai': {
    he: [
      { q: 'איך מגיעים לטרק בסיני?', a: 'המסע מתחיל בתחנה המרכזית באילת, ומשם נוסעים בהסעה למעבר הגבול טאבה. חוצים את הגבול כקבוצה, ומשם ההסעות לסנטה קתרינה ובחזרה כלולות במחיר. המסע מסתיים במעבר טאבה. שימו לב שאגרות המעבר בצד הישראלי (120₪) ובצד המצרי (120$) אינן כלולות.' },
      { q: 'מה רמת הקושי של הטרק בסיני?', a: 'הטרק מתאים למטיילים בכושר גופני טוב: ימי הליכה מלאים בשטח הררי, בין 10 ל-15 ק״מ ביום, כולל עלייה לג׳בל קתרינה (2,642 מ׳) - ההר הגבוה במצרים. אין טיפוס טכני, אבל נדרשת מוטיבציה ויכולת הליכה של כמה שעות ביום.' },
      { q: 'איפה ישנים במהלך הטרק בסיני?', a: 'ארבעה לילות בלב הרי סיני - בבוסתנים בדואיים ובלינת שטח תחת שמיים זרועי כוכבים, עם ארוחות חמות בפנסיון מלא. את הלילה האחרון מעבירים במלון מפנק בדהב, בחדר יחיד, על שפת ים סוף.' },
      { q: 'מה הגובה המקסימלי בטרק?', a: 'הנקודה הגבוהה היא פסגת ג׳בל קתרינה (2,642 מ׳), ההר הגבוה בסיני ובמצרים כולה. בנוסף עולים לפסגת הר סיני (2,285 מ׳), שלפי המסורת עליו ניתנו לוחות הברית.' },
      { q: 'צריך ניסיון בצלילה בשביל הבלו הול?', a: 'לא. ביום האחרון מתקיים שנורקלינג בבלו הול - בלי צורך בניסיון קודם או בתעודת צלילה. השנורקלינג מתאים לכל מי שיודע לשחות, והשונית מציעה אלמוגים ודגים צבעוניים כבר מהמטרים הראשונים.' },
      { q: 'מה חשוב להביא לטרק בסיני?', a: 'ציוד אישי אינו כלול, וחשוב להצטייד בנעלי הליכה טובות, שק שינה, פנס ראש ובגדים חמים לערבים המדבריים הקרים. רשימת ציוד מפורטת נשלחת לכל נרשם לאחר ההרשמה.' },
    ],
    en: [
      { q: 'How do you get to the Sinai trek?', a: 'The journey starts at the Eilat central bus station, with a transfer to the Taba border crossing. You cross the border as a group, and from there the transfers to Saint Catherine and back are included. The journey ends at the Taba crossing. Note that the crossing fees on the Israeli side (120 NIS) and the Egyptian side ($120) are not included.' },
      { q: 'What is the difficulty level of the Sinai trek?', a: 'The trek suits travellers in good physical condition: full walking days in mountainous terrain, 10 to 15 km a day, including the ascent of Jabal Katherina (2,642 m) - the highest mountain in Egypt. There is no technical climbing, but it takes motivation and the ability to walk several hours a day.' },
      { q: 'Where do you sleep during the Sinai trek?', a: 'Four nights in the heart of the Sinai mountains - in Bedouin orchards and open-air camps under star-filled skies, with hot meals on a full-board basis. The last night is spent at a comfortable hotel in Dahab, in a single room, on the shore of the Red Sea.' },
      { q: 'What is the maximum altitude on the trek?', a: 'The highest point is the summit of Jabal Katherina (2,642 m), the highest mountain in Sinai and in all of Egypt. We also ascend Mount Sinai (2,285 m), where, by tradition, the Tablets of the Covenant were given.' },
      { q: 'Do I need diving experience for the Blue Hole?', a: 'No. On the last day there is snorkeling at the Blue Hole - no prior experience or diving certificate needed. The snorkeling suits anyone who can swim, and the reef offers corals and colorful fish from the very first meters.' },
      { q: 'What should I bring to the Sinai trek?', a: 'Personal gear is not included, and it is important to bring good hiking shoes, a sleeping bag, a headlamp and warm clothes for the cold desert evenings. A detailed gear list is sent to every registrant after registration.' },
    ],
  },

  /* ── The private safaris, each with its own season and length, and the hidden 3-day draft ── */
  'safari-5-days': { he: privateSafariHe('אפשר לצאת בכל חודש. יוני עד אוקטובר היא העונה היבשה, שבה החיות מתרכזות סביב מקורות המים והצפייה קלה יותר. בינואר ובפברואר, עונת ההמלטות, כדאי לבחור בספארי של 7 ימים, עם שני לילות בנדוטו, שם מתרכזים העדרים.', 'בערך שבוע: חמישה ימי ספארי מלאים, הטיסות, ולילה במושי לפני היציאה.') },
  'safari-6-days': { he: privateSafariHe('יולי עד אוקטובר, העונה שבה העדרים מגיעים לצפון הסרנגטי וחוצים את נהר המארה. החצייה היא אירוע טבע, והיום והשעה משתנים, ולכן אנחנו ישנים בצפון השמורה ונשארים ליד הנהר עד השקיעה.', 'בערך שמונה ימים: שישה ימי ספארי מלאים, הטיסות, ולילה במושי לפני היציאה.') },
  'safari-7-days-calving': { he: privateSafariHe('ינואר ופברואר, העונה שבה העדרים מתרכזים בנדוטו ונולדים מאות אלפי גורים.', 'בערך שמונה ימים: הטיסה לטנזניה ושבעת ימי התכנית, שמתחילים ישר משדה התעופה. ביום השישי טסים מהסרנגטי לארושה וישנים שם לילה, ובבוקר היום השביעי טסים חזרה לישראל. מי שרוצה להמשיך לחופשה בזנזיבר טס ביום השישי ישירות לאי.') },
  'safari-7-days': { he: privateSafariHe('יולי עד אוקטובר, העונה שבה העדרים מגיעים לצפון הסרנגטי וחוצים את נהר המארה. החצייה היא אירוע טבע, והיום והשעה משתנים, ולכן אנחנו ישנים שני לילות בצפון השמורה.', 'בערך תשעה ימים: הטיסה לטנזניה, לילה במושי ושבעת ימי התכנית. ביום השישי טסים מהסרנגטי לארושה וישנים שם לילה, ובבוקר היום השביעי טסים חזרה לישראל. מי שרוצה להמשיך לחופשה בזנזיבר טס ביום השישי ישירות לאי.') },
  'safari-3-days': { he: safariHe(), en: safariEn() },
};

/* The private safaris (owner, 19 Dec 2026): the same questions on every page, with the page's own
   answers on when to go and how long it takes door to door. */
function privateSafariHe(when, length) {
  return [
    { q: 'הספארי פרטי או בקבוצה?', a: 'פרטי. הג׳יפ והנהג-מדריך הם שלכם בלבד, ואתם בוחרים את תאריך היציאה. לא מצרפים לג׳יפ מטיילים שאתם לא מכירים.' },
    { q: 'כמה אנשים נכנסים לג׳יפ הספארי?', a: 'עד שישה. הגג פתוח, ואפשר לעמוד ולצלם. ככל שאתם יותר, המחיר לאדם יורד.' },
    { q: 'מתי הזמן הטוב ביותר לצאת לספארי הזה?', a: when },
    { q: 'כמה זמן לוקח הטיול מהבית לבית?', a: length },
    { q: 'מה עושים ביום ספארי בטנזניה?', a: 'יוצאים לשטח עם הג׳יפ ומחפשים חיות יחד עם המדריך. אין הליכות ארוכות ואין מאמץ גופני, וכמעט כל היום מתנהל מתוך הרכב. הקצב שלכם: אם משהו מרתק קורה בשטח, נשארים איתו.' },
    { q: 'צריך ויזה לטנזניה?', a: 'כן, אזרחי ישראל נדרשים בוויזה לטנזניה, ומגישים אותה מראש באתר הרשמי של רשות ההגירה. אנחנו מלווים אתכם בתהליך.' },
  ];
}

/* The older safari FAQ (the hidden 3-day draft). */
function safariHe() {
  return [
    { q: 'הספארי פרטי או בקבוצה?', a: 'כל הספארי שלנו פרטיים: ג׳יפ משלכם, נהג-מדריך משלכם ותאריך יציאה לפי היומן שלכם. החריג היחיד הוא ספארי 3 הימים, שיוצא בסמוך לקבוצות הקילימנג׳רו - שם אפשר להצטרף לקבוצה ולחלוק את עלות הג׳יפ.' },
    { q: 'כמה אנשים נכנסים לג׳יפ הספארי?', a: 'עד שישה נוסעים, ולכל אחד מקום ליד חלון. הגג נפתח לצילום בעמידה, כך שכולם רואים את החיות במיטבן.' },
    { q: 'מה עושים ביום ספארי בטנזניה?', a: 'יוצאים לשטח עם הג׳יפ ומחפשים חיות יחד עם המדריך. אין הליכות ארוכות ואין מאמץ גופני - כמעט כל היום מתנהל מתוך הרכב. הקצב שלכם: אם משהו מרתק קורה בשטח, נשארים איתו.' },
    { q: 'מתי הזמן הטוב ביותר לצאת לספארי?', a: 'אפשר לצאת כל השנה. יוני עד אוקטובר היא העונה היבשה, שבה החיות מתרכזות סביב מקורות מים והצפייה קלה יותר, וזו גם תקופת חציות הנהר בצפון הסרנגטי. ינואר-פברואר הם עונת ההמלטות במרכז הסרנגטי.' },
    { q: 'האם ספארי מתאים לילדים?', a: 'בהחלט. אין מאמץ גופני, והחוויה מרתקת בכל גיל. למשפחות עם ילדים קטנים נתאים מראש את אורך ימי הנסיעה כדי שיהיה נוח לכולם.' },
    { q: 'צריך ויזה לטנזניה?', a: 'כן, אזרחי ישראל נדרשים בוויזה לטנזניה, ומגישים אותה מראש באתר הרשמי של רשות ההגירה. אנחנו מלווים אתכם בתהליך.' },
  ];
}
function safariEn() {
  return [
    { q: 'Is the safari private or in a group?', a: 'All our safaris are private: your own jeep, your own driver-guide and a departure date to suit your calendar. The only exception is the 3-day safari, which runs alongside our Kilimanjaro groups - there you can join a group and share the cost of the jeep.' },
    { q: 'How many people fit in the safari jeep?', a: 'Up to six passengers, each with a window seat. The roof opens for standing photography, so everyone sees the animals at their best.' },
    { q: 'What do you do on a safari day in Tanzania?', a: 'You head into the bush in the jeep and look for animals together with the guide. There are no long walks and no physical effort - almost the whole day is spent from the vehicle. At your pace: if something fascinating is happening, we stay with it.' },
    { q: 'When is the best time to go on safari?', a: 'You can go year-round. June to October is the dry season, when animals gather around water sources and viewing is easier, and it is also the time of the river crossings in the northern Serengeti. January-February is the calving season in the central Serengeti.' },
    { q: 'Is a safari suitable for children?', a: 'Absolutely. There is no physical effort, and the experience is fascinating at any age. For families with young children we adjust the length of the driving days in advance so everyone is comfortable.' },
    { q: 'Do I need a visa for Tanzania?', a: 'Yes, most visitors, including UK, EU and US citizens, need a visa for Tanzania, applied for in advance on the official immigration website. We guide you through the process.' },
  ];
}

/* ── Default FAQ ── used by any destination without its own entry above.
   `cap` is the group capacity, interpolated so the group-size answer stays true. */
/* A trip that needs previous experience says so in experienceHe / experienceEn
   (mockData; owner, 25 Oct 2026). That line replaces the generic "no prior
   experience" FAQ answer and note, which would mislead on a technical climb. */
const NO_PRIOR_EXPERIENCE = /אם אין לכם ניסיון קודם|If you have no prior experience|No prior climbing experience required/;
export const notesWithExperience = (notes = [], line) => (line ? notes.map(n => (NO_PRIOR_EXPERIENCE.test(n) ? line : n)) : notes);

/* The single-room answer comes from the trip's own lists (owner, 15 Nov 2026), so it
   cannot drift from them: a hotel single room in the included list ("בחדר יחיד" /
   "single room"), a paid single room in the not-included list (a line that starts
   "חדר יחיד" / "Single room", its price after the " - "), both, or neither. A solo
   tent is not a room and is left out. Without a trip the old general answer stays. */
const priceParts = line => { const i = line.lastIndexOf(' - '); return i === -1 ? [line, ''] : [line.slice(0, i), line.slice(i + 3)]; };
export function singleRoomAnswer(exp, lang = 'he') {
  const he = lang === 'he';
  if (!exp) return he
    ? 'כן, ניתן לבקש חדר יחיד בתוספת תשלום. חשוב לציין זאת כבר בטופס ההרשמה כדי שנוכל להבטיח את החדר.'
    : 'Yes, a single room can be requested for an additional fee. Please note it on the registration form so we can secure the room for you.';
  const included = (he ? exp.included : exp.includedEn) || [];
  const notIncluded = (he ? exp.notIncluded : exp.notIncludedEn) || [];
  const hotelIncluded = included.some(l => (he ? /בחדר יחיד/ : /\bsingle room\b/i).test(l));
  const paid = notIncluded.filter(l => (he ? /^חדר יחיד/ : /^Single room\b/i).test(l)).map(priceParts);
  if (hotelIncluded && paid.length) return he
    ? `כן. הלילות במלון הם בחדר יחיד, והוא כלול במחיר. ${paid.map(([what, price]) => `${what} אפשרי בתוספת תשלום${price ? `, ${price}` : ''}.`).join(' ')}`
    : `Yes. The hotel nights are in a single room, included in the price. ${paid.map(([what, price]) => `A ${what.charAt(0).toLowerCase()}${what.slice(1)} is available for an additional fee${price ? `, ${price}` : ''}.`).join(' ')}`;
  if (hotelIncluded) return he
    ? 'כן. הלילות במלון הם בחדר יחיד, והוא כלול במחיר. בשאר הלילות של המסע אין אפשרות לחדר יחיד.'
    : 'Yes. The hotel nights are in a single room, included in the price. For the rest of the journey there is no single-room option.';
  if (paid.length) return he
    ? `כן, ניתן לבקש חדר יחיד בתוספת תשלום: ${paid.map(([what, price]) => (price ? `${what}, ${price}` : what)).join('; ')}. חשוב לציין זאת כבר בטופס ההרשמה כדי שנוכל להבטיח את החדר.`
    : `Yes, a single room can be requested for an additional fee: ${paid.map(([what, price]) => `${what.charAt(0).toLowerCase()}${what.slice(1)}${price ? `, ${price}` : ''}`).join('; ')}. Please note it on the registration form so we can secure the room for you.`;
  return he ? 'לא, במסע הזה אין אפשרות לחדר יחיד.' : 'No, this journey has no single-room option.';
}

export function makeDefaultFaq(cap = 15, experience, exp) {
  return [
    { q: 'האם נדרש ניסיון קודם?', a: experience || 'לרוב המסלולים שלנו לא נדרש ניסיון טיפוס קודם. מה שצריך הוא כושר גופני טוב, ראש פתוח ורצון להגיע לפסגה - וההכנה שאנחנו עושים יחד לפני היציאה עושה את השאר.' },
    { q: 'מה גודל הקבוצה?', a: `הקבוצות שלנו מוגבלות ל-${cap} משתתפים לכל היותר, כדי לשמור על ליווי אישי, יחס חם ואיכות חוויה גבוהה לאורך כל המסע.` },
    { q: 'האם יש אפשרות לחדר יחיד?', a: singleRoomAnswer(exp, 'he') },
    { q: 'מה קורה אם אני צריך לרדת באמצע?', a: 'בטיחות המשתתפים לפני הכול. אם צריך לרדת מוקדם מכל סיבה, המדריך מלווה אתכם בחזרה בבטחה. חשוב לדעת שהוצאות נוספות שנובעות מירידה מוקדמת חלות על המטייל.' },
    { q: 'מה כולל המחיר?', a: 'המחיר כולל את כל מה שמפורט בסעיף "מה כלול" בעמוד. טיסות בינלאומיות וביטוח נסיעות אינם כלולים, ורשימת ציוד מלאה נשלחת לכל נרשם לאחר ההרשמה.' },
  ];
}

export function makeDefaultFaqEn(cap = 15, experience, exp) {
  return [
    { q: 'Is prior experience required?', a: experience || 'For most of our routes no prior climbing experience is needed. What it takes is good fitness, an open mind and the will to reach the summit - and the preparation we do together before departure does the rest.' },
    { q: 'What is the group size?', a: `Our groups are limited to a maximum of ${cap} participants, to keep personal guidance, a warm touch and a high-quality experience throughout the journey.` },
    { q: 'Is a single room available?', a: singleRoomAnswer(exp, 'en') },
    { q: 'What happens if I need to descend early?', a: 'Participant safety comes first. If you need to descend early for any reason, the guide accompanies you back safely. Note that any extra costs arising from an early descent are the traveller\'s responsibility.' },
    { q: 'What is included in the price?', a: 'The price includes everything listed in the "What\'s Included" section on the page. International flights and travel insurance are not included, and a full gear list is sent to every registrant after registration.' },
  ];
}
