# HighAir SEO + GEO content plan

The weekly SEO agent (claude.ai routine "HighAir - סוכן SEO שבועי", Sunday 08:10 Israel) works from this file.
Each week it takes the FIRST topic marked `todo`, writes it, and changes its status to `in review`
in the same branch. The owner approves; after merge the status becomes `live`.
The weekly keyword planner (routine "HighAir - מתכנן מילות מפתח שבועי", Sunday 06:41 Israel, after the
Search Console email) may reorder `todo` rows and add new `todo` rows, committing ONLY this file to main
(owner, 2 Nov 2026). It never touches rows that are not `todo` and reports every change in its email.
The owner (or Claude in a session, on his instruction) may change anything.

## Why this plan exists (measured, 24 Oct 2026)

- Search Console, September 2026: 568 clicks, 8.79K impressions. The top queries are the brand
  ("high air", "highair", "highair expeditions"); generic searches such as "קילימנג'רו" or
  "טרק בנפאל" bring almost nobody. That generic demand is the opportunity.
- 73% of the clicks are on mobile.
- The blog has 10 posts, 6 of them news that dates. There is no evergreen guide for the questions
  people ask before booking (cost, season, route, difficulty, training, gear, altitude sickness).
- People already search the founder's name ("חן שקד"). Expert authorship is a ranking and AI-citation
  signal we are not using: every post is signed by the company.

## How every guide is written

1. Follow `BLOG_STYLE_GUIDE.md` to the letter (voice, no dashes of any kind, opening rule, blocks,
   metadata checklist, FAQ section, HighAir connection, Hebrew + English content arrays).
2. Evergreen and useful first. Answer the question in the first 2 to 3 sentences (AI engines quote
   the opening), then go deep. 1,500 to 2,500 Hebrew words.
3. Check every fact against a current source, but DO NOT name sources in the text (owner, 24 Oct
   2026: a guide by an expert, not a news report; the first guides had 15-19 "לפי ..." each). The only
   exception is a number that changes (a fee, permit price, rule): give it with its year, e.g.
   "3,000 רופי לאדם (נכון ל-2024)", at most 2 or 3 such numbers per guide, no newspaper names.
   Leave out trivia that does not help the reader decide or prepare (monthly visitor counts, a past
   year's disruption story, dates a lake was listed). Never invent numbers, quotes or experiences.
4. Our own facts come from the repo (`src/data/mockData.js`, `src/data/faqData.js`, the trip pages):
   our routes, days, group sizes, what is included, success rate as published. Do not contradict them.
5. Link the matching trip page(s) at least twice (`/expedition/<slug>`), and 2 to 3 related guides.
6. End with a FAQ section of 4 to 6 real questions (the style guide's FAQ format) and a CTA to the trip.
7. Images: ONLY photos that already exist in `public/images/` (our own, copyright-stamped). Never
   stock, never press, never generated. Reuse the destination's card/hero images if needed.
8. Category `מדריכים` / `Guides`. New post goes at the top of `POSTS` in `src/data/blogData.js`.
   Sign every guide as Chen Shaked: `author: 'חן שקד'` and `authorId: 'chen-shaked'` (src/data/authors.js;
   a plain-text byline, no author page). Guides show no date on the site (only news does), so never
   write "today" or "this week" in a guide; keep `dateIso` / `dateModified` accurate for the schema.
   Hebrew: התאקלמות, never אקלום; להעפיל, never לכבוש (BLOG_STYLE_GUIDE.md §2.1).
9. Travel warnings (owner, 25 Oct 2026: "אל תפחיד את הקורא"): one neutral line only, e.g. "כמו לפני
   כל נסיעה לחו״ל, כדאי לבדוק את המלצות המסע העדכניות לישראלים ולוודא שביטוח הנסיעות מכסה את
   המסע". No warning levels, no warning section, no warning FAQ. Never call a destination safe.
10. Guiding: local guides, no Hebrew guiding and no Israeli guide or escort on any destination; say it
   once in the body and in the FAQ ("האם יש הדרכה בעברית?").
11. Card description (`excerpt`): 135 to 145 characters in Hebrew (owner, 25 Oct 2026). The cards show
   exactly 3 lines, and this length fills 3 lines on every phone width without leaving a 2-line card.
12. Title: the question people type into Google or ask an AI (owner, 30 Nov 2026: "צריך שהכותרות יהיה ממש כמו שאלות שאנשים שואלים לבינה מלאכותית או לגוגל"), ending with "?"; never "X: המדריך המלא". One line on every card (owner, 25 Oct 2026): at most 32 characters in Hebrew and in English.
   Guides: "<topic>: המדריך המלא" / "<Topic>: Full Guide". News: "<name>: <what happened>".
   Category is `מדריכים` / `Guides` or `חדשות` / `News` only. The section is called מגזין / Magazine.
   Facts the owner set (24 Oct 2026): climbs are led by LOCAL guides in English. There is NO Hebrew
   guiding and NO Israeli guide or escort on any destination. Never write otherwise; say it plainly
   where a reader would ask (the kosher guide has an FAQ for it).
9. Run `npm test` and `npm run build`; both must pass.

## Topic queue (in order)

Order set 24 Oct 2026 from a Hebrew SERP study (27 core queries, HighAir present in 5): first
where HighAir has something nobody else answers well in Hebrew, then where only English pages rank.
Reordered 24 Oct 2026 (owner: content on EVERY destination): one full guide per destination first,
season-led (winter destinations and Nepal spring before summer peaks), then the cross-destination topics.
The agent takes the first `todo` row in TABLE order (the # column is only an id).
Reordered 8 Nov 2026 by the keyword planner (GSC email of 08/11): cost first (#3), then the Nepal visa guide (#33, new),
then the Nepal comparison (#4); #34 added at the end.
Reordered 15 Nov 2026 by the keyword planner (GSC email of 15/11): the Kilimanjaro season guide (#7) before the
Nepal comparison (#4), since Kilimanjaro queries carry the most generic impressions; #35 added at the end.
Reordered 22 Nov 2026 by the keyword planner (GSC email of 22/11): #7 stays first (Kilimanjaro spellings 348+104+72 impr);
the first-peak comparison (#15) before the 6,000 m comparison (#8), since "הר אלברוס" rose to 8.6 with 30 impr; #36 (Everest Base Camp cost) added after #4.
Reordered 29 Nov 2026 by the keyword planner (GSC email of 29/11): #7 stays first (Kilimanjaro spellings 125+46+24+22 impr);
#37 (Nepal season guide, new) after #36, since the Everest cluster carries 71+31 impr and spring trek bookings start now;
#38 (Elbrus cost, new) after #15 ("אלברוס" 22 impr at 10.2, "הר אלברוס" 14 at 7.4).
Reordered 6 Dec 2026 by the keyword planner (GSC email of 06/12): the Nepal money guide (#35) and the Nepal vaccinations guide (#34)
first, since their Tanzania twins keep earning impressions with no push (money 147 impr at 6.5, vaccinations 100 at 7.0, visa 509 at 7.4)
and "ויזה לנפאל" rose to 6.5 (11.2) with 23 impr; Elbrus queries left the table, so #15 and #38 follow; #16 (gear list) moved last,
since /blog/kilimanjaro-gear-list and /blog/everest-base-camp-gear-list already answer it (owner to decide whether to close it).
Reordered 13 Dec 2026 by the keyword planner (GSC email of 13/12): the Nepal vaccinations guide (#34) first, since its Tanzania twin
jumped to 324 impr at 6.4 with 6 clicks (100 impr on 06/12) and "חיסונים לזנזיבר" appeared with 23 impr at 7.1; a Hebrew search for
Nepal vaccinations returns English pages only. #35 (Nepal money) follows: it is already written in branch seo-nepal-money, waiting for the owner.
Checked 20 Dec 2026 by the keyword planner (GSC email of 20/12): order kept; #34 and #35 wait in their branches, so #15 is next
("mount kazbek" 77 impr at 9.0, "אלברוס" 25 at 9.0, Kilimanjaro spellings 119+118 impr); #39 (Kazbek cost, new) added after #38.
Reordered 27 Dec 2026 by the keyword planner (GSC email of 27/12): #34, #35 and #15 wait in their branches; the first 6,000 m comparison (#8)
moves before the Elbrus cost guide (#38), since "mera peak" entered the table (39 impr at 14.0), "מרה פיק" brings 2 clicks at 1.4, and the Nepal spring
departures (Mera 3 April, Island 1 May 2027) are booked now, while Elbrus and Kazbek queries left the table; #40 (Lenin Peak cost, new) added after #39,
since "lenin peak" is our biggest non-brand impression count (332 impr at 12.9) and a Hebrew search for the cost returns English operator pages only.

| # | Status | Topic (Hebrew working title) | Why | Links to |
|---|--------|------------------------------|-----|----------|
| 1 | live | טיפוס לקילימנג'רו כשר: שבת, כשרות ותפילה על ההר | unique product, HighAir absent for "קילימנג'רו כשר" | kilimanjaro-kosher, kilimanjaro |
| 9 | live | טרק לאוורסט בייס קמפ: המדריך המלא | core query, HighAir absent | everest-base-camp |
| 14 | live | טיפוס לאקונקגואה: המדריך המלא | Hebrew results are trip reports | aconcagua |
| 28 | live | טיפוס לקילימנג'רו: המדריך המלא | main product, no deep Hebrew guide | kilimanjaro, kilimanjaro-kosher |
| 22 | live | טרק סובב אנאפורנה: המדריך המלא | only a comparison exists (#4) | annapurna |
| 29 | live | טיפוס למרה פיק: המדריך המלא | first peak above 6,000 m, English results only | mera-peak |
| 18 | live | טיפוס לאלברוס: המדריך המלא | trip pages rank, no deep guide | elbrus |
| 27 | live | טיפוס לקזבק: המדריך המלא | only in the comparison (#15), English results dominate | kazbek |
| 21 | live | טרק להר הגבוה בסיני: המדריך המלא | new destination, winter season, no Hebrew guide | sinai |
| 13 | live | טרק סימיאן ודנקיל באתיופיה: המדריך המלא | thin Hebrew coverage | ethiopia |
| 11 | removed | טיפוס להר קניה: המדריך המלא בעברית | trip discontinued (owner, 4 Nov 2026): post deleted, its URL redirects to /blog; write nothing on Mount Kenya | mount-kenya |
| 19 | live | פסגות הבלקן: טרק בשלוש מדינות | thin Hebrew coverage | peaks-of-balkan |
| 12 | live | טיפוס לאולימפוס: המדריך המלא בעברית | Hebrew search returns English only | olympus |
| 10 | live | מנסלו סירקיט: המדריך המלא בעברית | Hebrew search returns English only | manaslu-circuit, manaslu |
| 30 | live | טיפוס לאיילנד פיק: המדריך המלא | technical first 6,000 m peak, English results only | island-peak |
| 25 | live | טיפוס ללנין פיק: המדריך המלא | 7,134 m, English results only | lenin-peak |
| 23 | live | טיפוס לאמא דאבלם: המדריך המלא | technical 6,812 m, English results only | ama-dablam |
| 24 | live | טיפוס להימלונג הימאל: הפסגה הראשונה מעל 7,000 מטרים | English results only | himlung-himal |
| 31 | live | טיפוס ללובוצ׳ה פיק: המדריך המלא | technical 6,119 m in the Khumbu, English results only | lobuche-peak |
| 32 | ready | טרק רכס הסקארדוס: המדריך המלא | written, waits for the trip to launch (teaser): docs/drafts/scardus-ridge-trek-guide.mjs | scardus |
| 26 | live | משלחת למנסלו: המדריך המלא | our 8,000 m expedition, no Hebrew guide | manaslu |
| 3 | live | כמה עולה טיפוס לקילימנג'רו ב-2026-27: פירוק מלא של העלויות | Hebrew answers are old forum posts | kilimanjaro, kilimanjaro-kosher |
| 33 | live | ויזה לנפאל: המדריך המלא | the Tanzania visa guide is our most-seen guide in GSC (147 impressions, week to 5 Nov 2026); Hebrew answers for a Nepal visa are old forum tips; 10 of our trips start in Kathmandu | everest-base-camp, annapurna, manaslu-circuit, mera-peak |
| 7 | live | מתי הכי טוב לטפס על הקילימנג'רו: עונות לפי חודשים (/blog/kilimanjaro-best-time-to-climb, 30 Nov 2026, Hebrew only) | Kilimanjaro is our biggest generic cluster in GSC (week to 12 Nov 2026: קלימנגרו 65 impr at 17.0, טיפוס קילימנג'רו 17 at 5.6, טיפוס לקילימנג'רו 15 at 7.5, /expedition/kilimanjaro 308 impr); Hebrew answers for the season are old forum tips, English month-by-month guides rank | kilimanjaro, kilimanjaro-kosher |
| 4 | live | אוורסט בייס קמפ או אנאפורנה: איזה טרק בנפאל מתאים לך (/blog/everest-base-camp-or-annapurna, 30 Nov 2026, title "אוורסט בייס קמפ או אנאפורנה?") | only English comparisons rank | everest-base-camp, annapurna |
| 36 | live | כמה עולה טרק לאוורסט בייס קמפ: פירוק מלא של העלויות (/blog/everest-base-camp-trek-cost, 30 Nov 2026) | the Kilimanjaro cost guide ranks at 3.7 with 24 impr (GSC 15/11); "אוורסט" 61 impr at 12.4 and "אוורסט בייס קמפ" 23 at 6.2 (GSC 22/11); our EBC guide has no cost section; a Hebrew search for the cost returns English pages only | everest-base-camp |
| 37 | live | מתי הכי טוב לטרק בנפאל: עונות לפי חודשים (/blog/nepal-best-time-to-trek, 30 Nov 2026, Hebrew only) | the Everest cluster is our second biggest generic group in GSC (29/11: אוורסט 71 impr at 12.1, אוורסט בייס קמפ 31 at 6.2, אנאפורנה 15 at 9.4, מנסלו 19 at 9.2); a Hebrew search for the Nepal trekking season returns English pages only; 10 of our trips start in Kathmandu and spring bookings start now | everest-base-camp, annapurna, manaslu-circuit, mera-peak |
| 2 | live | מסלולי הקילימנג'רו: מצ'אמה, לממשה, מרנגו ורונגאי, איזה מסלול מתאים לך | only English comparisons rank | kilimanjaro |
| 34 | todo | חיסונים והכנה רפואית לטרק בנפאל: המדריך המלא | the Tanzania vaccinations guide gets impressions (67, week to 5 Nov 2026); Hebrew results for Nepal are old forum posts | everest-base-camp, annapurna, manaslu-circuit |
| 35 | todo | כסף בנפאל: מזומן, כספומטים וכרטיסי אשראי לטרק | the Tanzania money guide gets 80 impressions at 7.3 (week to 12 Nov 2026) with no paid push; Hebrew answers for Nepal are scattered forum tips; 10 of our trips start in Kathmandu | everest-base-camp, annapurna, manaslu-circuit, mera-peak |
| 15 | todo | אלברוס, קזבק או קילימנג'רו: איזו פסגה ראשונה מתאימה לך | only English comparisons rank | elbrus, kazbek, kilimanjaro |
| 8 | in review (branch seo-mera-island-lobuche) | הפסגה הראשונה מעל 6,000 מטר: מרה פיק, איילנד פיק או לובוצ'ה | only English comparisons rank | mera-peak, island-peak, lobuche-peak |
| 38 | todo | כמה עולה טיפוס לאלברוס: פירוק מלא של העלויות | "אלברוס" 22 impr at 10.2 and "הר אלברוס" 14 impr at 7.4 with 1 click (GSC 29/11); the Kilimanjaro cost guide showed cost guides rank fast for us; Hebrew answers for the Elbrus cost are old forum posts | elbrus |
| 6 | live | תוכנית אימונים של 12 שבועות לטרק בגובה, במסלולים בישראל (covered by the owner's guide /blog/trek-training-guide, 23 Nov 2026: a 16-week plan, stairs, Israel trails) | no week-by-week Hebrew plan | kilimanjaro, everest-base-camp |
| 39 | todo | כמה עולה טיפוס לקזבק: פירוק מלא של העלויות | "mount kazbek" 77 impr at 9.0 (10.7) (GSC 20/12), new in the table; Hebrew answers for the Kazbek cost are scattered forum tips (a guide fee, gear rental) with no full cost picture; our cost guides rank fast | kazbek |
| 40 | todo | כמה עולה טיפוס ללנין פיק: פירוק מלא של העלויות | "lenin peak" 332 impr at 12.9 (11.5) and "lenin peak expedition" 1 click at 5.5 (GSC 27/12), our biggest non-brand impression count; /blog/lenin-peak-climbing-guide 638 impr at 10.9; a Hebrew search for the Lenin Peak cost returns English operator pages only; our cost guides rank fast | lenin-peak |
| 5 | todo | מחלת גבהים וביטוח מעל 4,000 ו-6,000 מטר: מה חייבים לדעת | no Hebrew source covers insurance at altitude | kilimanjaro, everest-base-camp, mera-peak, aconcagua |
| 17 | todo | הטרק הראשון שלי בחו"ל: איך בוחרים יעד לפי כושר וניסיון | first-trek intent, listicles rank | treks, climbs |
| 20 | todo | מה לשאול חברת טרקים לפני שנרשמים | "חברת טרקים מומלצת" is listicles | treks, climbs |
| 16 | todo | רשימת ציוד לטרק בגובה ולטיפוס לקילימנג'רו | competitors rank with lists | kilimanjaro, everest-base-camp |

## Keyword targets

Maintained by the keyword planner from Google Search Console only (never from a WebSearch position).
One row per query we want to rank for; `GSC` = average position and clicks in the latest weekly email.

| Query | Page that should rank | GSC (date) | Next step |
|-------|-----------------------|------------|-----------|
| קלימנגרו | /expedition/kilimanjaro, /blog/kilimanjaro-climbing-guide | 18.2 (17.7), 1 click, 110 impr (27/12) | the quick-win fix of 20/12 names this spelling in the guide; /blog/kilimanjaro-climbing-guide 10.8, 8 clicks, 457 impr (27/12); watch |
| קילימנג'רו | /expedition/kilimanjaro, /blog/kilimanjaro-climbing-guide | 11.8 (12.9), 1 click, 181 impr (27/12) | quick-win fix seo-fix-kili-guide published 20 Dec 2026, production READY; first click and +63 impr a week later; watch |
| קילימנג'רו טרק | /expedition/kilimanjaro, /blog/kilimanjaro-climbing-guide | 16.0 (17.7), 0 clicks, 29 impr (13/12) | same work as above |
| קילימנגרו | /expedition/kilimanjaro | 12.5 (11.3), 0 clicks, 30 impr (27/12) | same spelling work as above |
| קילימנג'רו גובה | /blog/kilimanjaro-climbing-guide | 9.9 (10.7), 0 clicks, 39 impr (22/11) | not in the 29/11 table; next quick-win fix now that the queue is clear: the guide's first sentence gives the height |
| טיפוס לקילימנג'רו | /expedition/kilimanjaro, /blog/kilimanjaro-climbing-guide | 16.3 (28.3), 0 clicks, 46 impr (06/12) | rising; which URL ranks is not in the email: check in GSC; guide still showed two URLs on 29/11 |
| טיפוס קילימנג'רו | /expedition/kilimanjaro | 3.1, 1 click, 9 impr (06/12) | top 3; watch |
| טיפוס על הקילימנג'רו | /expedition/kilimanjaro | 4.0 (5.8), 0 clicks, 20 impr (22/11) | seo-fix-kili-trip published 29/11 |
| קילימנג'רו טיפוס | /expedition/kilimanjaro | 3.9, 1 click, 10 impr (22/11) | new in the table; seo-fix-kili-trip published 29/11 |
| ויזה לזנזיבר | /blog/tanzania-visa-guide | 8.2 (7.9), 0 clicks, 165 impr (27/12) | guide 6.7, 9 clicks, 805 impr (27/12), our top guide; watch |
| ויזה לזנזיבר האתר הרשמי | /blog/tanzania-visa-guide | 6.8 (6.1), 3 clicks, 81 impr (27/12) | our top non-brand click query this week; watch |
| זנזיבר ויזה | /blog/tanzania-visa-guide | 9.1, 0 clicks, 15 impr (29/11) | new in the table; same page |
| ויזה זנזיבר | /blog/tanzania-visa-guide | 7.3 (7.2), 0 clicks, 31 impr (27/12) | same page; watch |
| ויזה לטנזניה | /blog/tanzania-visa-guide | 6.2 (7.0), 0 clicks, 42 impr (27/12) | rising; watch |
| ויזה לטנזניה לישראלים | /blog/tanzania-visa-guide | 11.0, 0 clicks, 7 impr (15/11) | not in the 22/11 table; watch |
| מטבע טנזניה | /blog/tanzania-currency-money-guide | 6.9, 1 click, 7 impr (22/11) | not in the 29/11 table; "כסף טנזניה" 11.8, 1 click, 4 impr (29/11); Nepal money guide (#35) queued |
| אוורסט | /expedition/everest-base-camp, /blog/everest-base-camp-trek-guide | 11.4 (12.3), 0 clicks, 64 impr (20/12) | /expedition/everest-base-camp 8.3, 4 clicks, 130 impr; guide 7.3, 1 click, 91 impr (20/12); watch |
| אוורסט בייס קמפ | /expedition/everest-base-camp, /blog/everest-base-camp-trek-guide | 5.6 (8.1), 0 clicks, 21 impr (13/12) | rising after seo-fix-ebc; watch |
| טרק האוורסט בייס קמפ | /blog/everest-base-camp-trek-guide | 7.1, 1 click, 11 impr (08/11) | seo-fix-ebc published 29/11 |
| בייס קמפ אוורסט | /blog/everest-base-camp-trek-guide | 6.0, 0 clicks, 11 impr (08/11) | seo-fix-ebc published 29/11 |
| הר אלברוס | /expedition/elbrus, /blog/elbrus-climbing-guide | 7.4, 1 click, 14 impr (29/11) | rising; comparison #15 and cost guide #38 queued |
| אלברוס | /expedition/elbrus, /blog/elbrus-climbing-guide | 9.0 (9.4), 0 clicks, 25 impr (20/12) | quick-win fix seo-fix-elbrus published 16 Dec 2026; give it another week; comparison #15 next in the queue |
| טיפוס הרים | /climbs | 8.1, 2 clicks, 17 impr (20/12) | which URL ranks is not in the email; check in GSC; first-trek guide (#17) |
| מנסלו | /expedition/manaslu, /blog/manaslu-expedition-guide | 8.4 (9.2), 0 clicks, 23 impr (06/12) | strengthen the guide's opening |
| הר לנין | /blog/lenin-peak-climbing-guide, /expedition/lenin-peak | 7.4, 0 clicks, 46 impr (15/11) | not in the 22/11 table; seo-fix-lenin published 29/11 |
| אנאפורנה טרק | /blog/annapurna-circuit-trek-guide | 19.1, 0 clicks, 9 impr (15/11) | not in the 22/11 table (guide: 9.3, 1 click, 89 impr); opening should use "טרק אנאפורנה" |
| סובב אנאפורנה | /blog/annapurna-circuit-trek-guide | 7.8, 1 click, 17 impr (27/12) | first click; watch |
| טרק אנאפורנה | /blog/annapurna-circuit-trek-guide | 13.3 (9.5), 0 clicks, 19 impr (13/12) | new in the table, slipped; give seo-fix-annapurna another week before touching the post again |
| אנאפורנה | /blog/annapurna-circuit-trek-guide, /expedition/annapurna | 9.2 (11.3), 0 clicks, 37 impr (27/12); guide 7.7, 3 clicks, 166 impr | recovered after seo-fix-annapurna (6 Dec 2026); watch |
| ויזה לנפאל | /blog/nepal-visa-guide | 7.2 (6.5), 0 clicks, 28 impr (27/12) | watch |
| איילנד פיק | /blog/island-peak-climbing-guide | 3.2, 1 click, 9 impr (06/12) | top 3; watch |
| מרה פיק | /expedition/mera-peak | 5.0, 1 click, 4 impr (22/11) | superseded by the 06/12 row below |
| טרק לסיני | /blog/sinai-high-mountain-trek-guide | 4.5, 2 clicks, 2 impr (22/11) | "טיול להר הגבוה בסיני" 4.8, 1 click, 5 impr (13/12); guide 7.2, 6 clicks, 109 impr (13/12); Sinai now shows as coming soon (owner, 13 Dec); watch |
| טיפוס לאולימפוס | /blog/olympus-climbing-guide, /expedition/olympus | 7.0, 1 click, 3 impr (27/12) | watch |
| כמה עולה טיפוס לקילימנג'רו | /blog/kilimanjaro-climb-cost-guide | page: 8.6, 2 clicks, 84 impr (06/12; 13.6 on 29/11) | recovering; watch |
| חיסונים לטנזניה | /blog/tanzania-vaccinations-guide | 6.9 (9.3), 0 clicks, 17 impr (29/11) | not in the 13/12 table; guide 6.4, 6 clicks, 324 impr (13/12); Nepal vaccinations guide (#34) now first in the queue |
| חיסונים לזנזיבר | /blog/tanzania-vaccinations-guide | 8.1 (6.7), 0 clicks, 29 impr (27/12); "האם צריך חיסונים לזנזיבר" 7.7, 1 click, 11 impr | guide 6.7, 4 clicks, 342 impr (27/12); quick-win fix seo-fix-zanzibar-vax (opening and excerpt answer Zanzibar, a full Zanzibar section, FAQ, links from the cost and day-trips posts) published 27 Dec 2026, production READY; watch |
| הר קזבק | /blog/kazbek-climbing-guide | 8.8, 1 click, 4 impr (15/11) | watch |
| טרק לקילימנג'רו | /expedition/kilimanjaro | 8.7, 1 click, 6 impr (06/12) | new in the table; watch |
| טרק פסגות הבלקן | /blog/peaks-of-the-balkans-trek-guide, /expedition/peaks-of-balkan | 7.3 (16.3), 0 clicks, 19 impr (06/12) | new in the table, rising; guide 8.3, 3 clicks, 166 impr (06/12) |
| טרק רכס הסקארדוס | /expedition/scardus (teaser), guide #32 when published | 8.3 (8.8), 0 clicks, 20 impr (13/12); 76 impr on 06/12 | new demand; the guide (#32) is written and waits for launch: owner to decide whether to publish it now |
| מרה פיק | /expedition/mera-peak, /blog/mera-peak-climbing-guide | 2.9, 3 clicks, 7 impr (06/12) | top 3; watch |
| balkan mountains | page not in the email: check in GSC (/expedition/peaks-of-balkan or /blog/peaks-of-the-balkans-trek-guide) | 8.9 (7.8), 0 clicks, 300 impr (27/12) | English query on the Hebrew site; find the ranking URL in GSC before touching it |
| mount kazbek | /blog/kazbek-climbing-guide, /expedition/kazbek | 9.0 (10.7), 0 clicks, 77 impr (20/12) | new; which URL ranks is not in the email; Kazbek cost guide (#39) queued |
| lenin peak | /blog/lenin-peak-climbing-guide, /expedition/lenin-peak | 12.9 (11.5), 0 clicks, 332 impr (27/12) | our biggest non-brand impression count; guide 10.9, 2 clicks, 638 impr (27/12); "lenin peak expedition" 5.5, 1 click, 2 impr; Lenin cost guide (#40) queued |
| mera peak | /blog/mera-peak-climbing-guide, /expedition/mera-peak | 14.0, 0 clicks, 39 impr (27/12) | new in the table; first 6,000 m comparison (#8) moved up |
| kilimanjaro climbing itinerary | page not in the email: check in GSC (/expedition/kilimanjaro or /blog/kilimanjaro-climbing-guide) | 15.3, 0 clicks, 121 impr (27/12) | new; English query; find the ranking URL in GSC first |
| climb kilimanjaro machame route | /blog/kilimanjaro-routes-compared, /expedition/kilimanjaro | 17.6, 0 clicks, 63 impr (27/12) | new; English query; which URL ranks is not in the email |
| אקונקגואה | /blog/aconcagua-climbing-guide, /expedition/aconcagua | 9.5, 1 click, 4 impr (27/12) | new; guide 10.3, 0 clicks, 226 impr; strengthen the guide's opening when its turn comes |

## Weekly visibility probe queries

טיפוס לקילימנג'רו · כמה עולה טיפוס לקילימנג'רו · מתי לטפס על הקילימנג'רו · טרק אוורסט בייס קמפ ·
טרק אנאפורנה · טרקים בנפאל · טיפוס הרים מאורגן · טרק מאורגן לחו"ל · אקונקגואה · אלברוס ·
קזבק · טרק אתיופיה · מרה פיק · מחלת גבהים · חברת טרקים מומלצת
