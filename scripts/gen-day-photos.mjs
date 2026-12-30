/**
 * gen-day-photos.mjs - the photo of each day in a trip page's programme
 * (owner, 30 Dec 2026: "design 5", the day's photo beside its story).
 *
 *   node scripts/gen-day-photos.mjs [slug ...]
 *
 * scripts/day-photos.json says which photo stands on which day:
 *   { "<trip slug>": { "<day>": "<source>[@x,y]" } }     x,y = the point to keep, in %
 * Days of the longer version (safari, southern tribes) are s1, s2, s3 ...
 * A source is one of
 *   gallery/<trip>/<n>      a photo of our own gallery: its thumb is used, no new file
 *   site/<path> app/<path>  a picture already in public/images of this repo / of the app
 *   unsplash/<id>           a free photo (Unsplash licence), kept in <SRC>/site-days
 *   <programme>/<file>      a photo of the trip's PDF programme, in <SRC>/<programme>
 *
 * Writes public/images/days/<hash>.webp and src/website/dayPhotos.json. A file's
 * name comes from its source, so a changed photo always gets a new name: browsers
 * keep the old one for a year. Files no day uses any more are removed.
 * A day without a photo we may show has no row, and its text takes the full width.
 * A day that is only a title does not open on the page (most of the 6000 m trips today):
 * its photo waits in the list and is made once the day gets its story, so run this again
 * after adding day texts.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { stampBuffer } from './lib/copyright-meta.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.env.PROGRAMME_PHOTOS || join(homedir(), 'Downloads/HighAir תכניות - קבצי מקור/photos');
const APP = process.env.WEBAPP_SYNC || join(homedir(), 'Downloads/HighAir-webapp-wt-dests');
const OUT = join(ROOT, 'public/images/days');
const MANIFEST = join(ROOT, 'src/website/dayPhotos.json');
const WIDTH = 900;
const MAX_BYTES = 150 * 1024;

/* Photos we took ourselves carry our copyright; stock photos never do. */
const OURS = /^(olympus|ethiopia|kazbek|manaslu|ebc|elbrus|kilimanjaro|kilimanjaro-kosher)\//;

const plan = JSON.parse(readFileSync(join(ROOT, 'scripts/day-photos.json'), 'utf8'));
const gallery = JSON.parse(readFileSync(join(ROOT, 'src/website/galleryManifest.json'), 'utf8'));
const credits = {};
const creditOf = (key, file) => {
  credits[key] ??= existsSync(join(SRC, key, 'credits.json')) ? JSON.parse(readFileSync(join(SRC, key, 'credits.json'), 'utf8')) : {};
  return credits[key][file];
};

async function fileOf(source) {
  const [kind, ...rest] = source.split('/');
  const path = rest.join('/');
  if (kind === 'site') return join(ROOT, 'public/images', path);
  if (kind === 'app') return join(APP, 'public/images', path);
  if (kind === 'unsplash') {
    const f = join(SRC, 'site-days', `${path}.jpg`);
    if (!existsSync(f)) {
      const r = await fetch(`https://images.unsplash.com/photo-${path}?w=2000&q=85&fm=jpg`);
      if (!r.ok) throw new Error(`${source}: ${r.status}`);
      mkdirSync(dirname(f), { recursive: true });
      writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    }
    return f;
  }
  return join(SRC, kind, path);
}

/* The days that open: same fields as the page asks for (ExpeditionDetail, hasContent) */
const STORY = ['desc', 'distance', 'duration', 'elevationGain', 'elevationLoss', 'accommodation', 'travelTime', 'meals'];
const data = await import(pathToFileURL(join(ROOT, 'src/data/mockData.js')));
const trips = Object.values(data).find(v => Array.isArray(v) && v[0]?.itinerary);
const opens = (slug, day) => {
  const trip = trips.find(t => t.slug === slug);
  if (!trip) throw new Error(`no trip ${slug}`);
  const item = day.startsWith('s')
    ? (trip.safariItinerary || trip.extensionItinerary || [])[Number(day.slice(1)) - 1]
    : trip.itinerary.find(d => String(d.day) === day);
  if (!item) throw new Error(`${slug} has no day ${day}`);
  return STORY.some(f => item[f]);
};

const made = new Map();
async function photo(source) {
  if (source.startsWith('gallery/')) {
    const [, trip, n] = source.split('/');
    const row = gallery[trip]?.find(x => x.src === `/images/gallery/${trip}/${n}.webp`);
    if (!row) throw new Error(`no gallery photo ${source}`);
    return row.thumb || row.src;
  }
  if (made.has(source)) return made.get(source);
  const input = readFileSync(await fileOf(source));
  const name = `${createHash('sha1').update(source).update(input).digest('hex').slice(0, 10)}.webp`;
  const file = join(OUT, name);
  if (!existsSync(file)) {
    /* A busy photo (leaves, gravel) weighs three times a calm one: the quality steps down until it is light */
    let out;
    for (const quality of [76, 68, 60, 52]) {
      out = await sharp(input).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality, effort: 6 }).toBuffer();
      if (out.length < MAX_BYTES) break;
    }
    if (OURS.test(source)) out = stampBuffer(out);
    writeFileSync(file, out);
  }
  made.set(source, `/images/days/${name}`);
  return made.get(source);
}

mkdirSync(OUT, { recursive: true });
const manifest = {};
let waiting = 0;
for (const [slug, days] of Object.entries(plan)) {
  manifest[slug] = {};
  for (const [day, value] of Object.entries(days)) {
    if (!opens(slug, day)) { waiting++; continue; }
    const [source, at] = value.split('@');
    const row = { src: await photo(source) };
    if (at) row.at = at.split(',').map(n => `${n}%`).join(' ');
    const [key, ...file] = source.split('/');
    const credit = creditOf(key, file.join('/'));
    if (credit) row.credit = credit;
    manifest[slug][day] = row;
  }
}
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 1)}\n`);
const used = new Set([...made.values()].map(v => v.split('/').pop()));
for (const f of readdirSync(OUT)) if (!used.has(f)) unlinkSync(join(OUT, f));
console.log(`${Object.keys(manifest).length} trips, ${Object.values(manifest).reduce((n, d) => n + Object.keys(d).length, 0)} days, ${used.size} files, ${waiting} photos wait for their day's story`);
