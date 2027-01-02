/* No trip has one of our own team along (owner, 31 Dec 2026): local guides lead all of them, and no page may promise otherwise. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
describe('nobody is promised an escort from our team', () => {
  for (const f of ['src/data/mockData.js', 'src/data/trips/base.json', 'src/data/trips/de.json', 'src/data/trips/es.json']) it(f, () => {
    expect(readFileSync(f, 'utf8')).not.toMatch(/one of our own team|our own team travels/);
  });
});
