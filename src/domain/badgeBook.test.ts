import { expect, test } from 'vitest';
import { catalog } from './achievements';
import { chapters } from './badgeBook';
import { rules } from './companions';
import { banners, bios } from './banners';

test('every badge has exactly one chapter and an accessible section', () => {
  const contents = chapters.flatMap(c => c.badges.map(a => a.id));
  expect(contents.sort()).toEqual(catalog.map(a => a.id).sort());
  expect(new Set(contents).size).toBe(contents.length);
  for (const chapter of chapters) {
    expect(chapter.badges.length).toBeGreaterThan(0);
    for (const section of chapter.sections) expect(chapter.badges.some(a => a.section === section)).toBe(true);
  }
});
test('every companion has a portrait badge, solo banner and bio', () => {
  for (const id of Object.keys(rules) as (keyof typeof rules)[]) {
    const chapter = rules[id][2] === 'code' ? chapters[3] : chapters[0];
    expect(chapter.badges.some(a => a.id === 'companion-' + id)).toBe(true);
    expect(banners.find(b => b.id === id)?.cast).toEqual([id]);
    expect(bios[id]).toBeTruthy();
  }
});
