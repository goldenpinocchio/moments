import { test,expect } from 'vitest';
import { validCustomId, nextEdit } from './userId';
test('custom ID format and cooldown',()=>{
 for(const value of ['Ab1','Moon_2','Golden','a'.repeat(24)])expect(validCustomId(value)).toBe(true);
 for(const value of ['ab','___','a b','A/B','a'.repeat(25)])expect(validCustomId(value)).toBe(false);
 expect(nextEdit('2026-12-31T00:00:00Z')).toBe(Date.parse('2027-01-30T00:00:00Z'));
});
