/* Which trip pages link their "רשימת ציוד מפורטת" line (what is included) to the gear article
   (owner, 29 Nov 2026). Its own tiny module: the trip page must not carry the articles' data.
   Kosher Kilimanjaro packs the same list as Kilimanjaro, as in the app. */
export const GEAR_ARTICLE_FOR_TRIP = {
  kilimanjaro: 'kilimanjaro-gear-list',
  'kilimanjaro-kosher': 'kilimanjaro-gear-list',
  'everest-base-camp': 'everest-base-camp-gear-list',
  aconcagua: 'aconcagua-gear-list',
};
export const GEAR_LINE = /^רשימת ציוד מפורטת/;
