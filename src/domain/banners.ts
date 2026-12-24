import type { CompanionId } from '../../assets/companions/catalog';
export type Banner = { id: string; name: string; cast: CompanionId[] };
export const banners: Banner[] = [
  { id: 'lily', name: 'Peaceful Pond', cast: ['lily'] },
  { id: 'cloud', name: 'Above the Clouds', cast: ['cloud'] },
  { id: 'sol', name: 'Morning Glow', cast: ['sol'] },
  { id: 'pebble', name: 'Still Waters', cast: ['pebble'] },
  { id: 'sprout', name: 'New Beginnings', cast: ['sprout'] },
  { id: 'luna', name: 'Midnight Dreams', cast: ['luna'] },
  { id: 'ripple', name: 'Gentle Current', cast: ['ripple'] },
  { id: 'fern', name: 'Enchanted Forest', cast: ['fern'] },
  { id: 'mochi', name: 'Cherry Blossom', cast: ['mochi'] },
  { id: 'ember', name: 'Cozy Campfire', cast: ['ember'] },
  { id: 'bloom', name: 'Fields of Joy', cast: ['bloom'] },
  { id: 'dew', name: 'Morning Dew', cast: ['dew'] },
  { id: 'wisp', name: 'Wherever the Wind Goes', cast: ['wisp'] },
  { id: 'taro', name: 'Rainy Afternoon', cast: ['taro'] },
  { id: 'piko', name: 'Mountain Serenity', cast: ['piko'] },
  { id: "hi5fan", name: "Stay Hi", cast: ["hi5fan"] },
  { id: 'celestial', name: 'Celestial Harmony', cast: ['sol', 'luna'] },
  { id: 'elemental', name: 'Elemental Balance', cast: ['ripple', 'ember'] },
  { id: 'garden', name: 'Little Garden', cast: ['sprout', 'bloom'] },
  { id: 'pals', name: 'Pond Pals', cast: ['lily', 'ripple'] },
  { id: 'quiet', name: 'Quiet Company', cast: ['pebble', 'dew'] },
  { id: 'wander', name: 'Sky Wanderers', cast: ['cloud', 'wisp'] },
  { id: 'cozy', name: 'Cozy Companions', cast: ['mochi', 'taro'] },
  { id: 'friends', name: 'Forest Friends', cast: ['fern', 'sprout'] },
  { id: 'above', name: 'Above the Mountains', cast: ['piko', 'cloud'] },
  { id: 'golden', name: 'Golden Hour', cast: ['sol', 'bloom'] },
];
export const bios = {
  hi5fan: "A sunrise regular who greets every little win with a high five.",
  lily: 'A patient listener who saves you a spot by the water.',
  cloud: 'A gentle daydreamer who helps busy thoughts drift by.',
  sol: 'An early riser who always finds a little sunshine.',
  pebble: 'A steady friend who feels at home in the quiet.',
  sprout: 'A curious little bud who celebrates every small step.',
  luna: 'A soft-spoken stargazer who keeps you company at night.',
  ripple: 'A playful drop who takes life one breath at a time.',
  fern: 'A woodland explorer with a favorite shady hideaway.',
  mochi: 'A shy bunny who loves naps under the blossoms.',
  ember: 'A tiny spark who keeps the fire warm for you.',
  bloom: 'A sunny friend who sees wildflowers everywhere.',
  dew: 'A slow adventurer who always stops to admire the view.',
  wisp: 'A wandering seed who follows the gentlest breeze.',
  taro: 'A cozy cat who purrs along with the rain.',
  piko: 'A quiet climber who knows when to take a rest.',
};
export function canUse(b: Banner, owned: readonly CompanionId[]) {
  return b.cast.every((id) => owned.includes(id));
}
export function currentBanner(id: string | undefined, owned: readonly CompanionId[]) {
  return banners.find((b) => b.id === id && canUse(b, owned)) ?? banners[0];
}
