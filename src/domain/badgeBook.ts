import { catalog } from './achievements';

export const chapters = [
  { title: 'Companions', note: 'Collect friends and celebrate your bond.', scene: 'fern', color: '#37652e', tint: '#e2f3bd', sections: ['companions', 'milestones'] },
  { title: 'Mindful Moments', note: 'Meditations, breaths and mindful timing.', scene: 'ripple', color: '#7542a2', tint: '#efdbff', sections: ['practice', 'timing'] },
  { title: 'Growth & Consistency', note: 'Practice days, streaks and levels.', scene: 'piko', color: '#985115', tint: '#ffe2a1', sections: ['growth'] },
  { title:'Personal Touches & Collection', note:'Make Moments yours and fill your book.', scene:'celestial',color:'#914723',tint:'#ffeacb',sections:['personal'] },
  { title: 'Little Wonders', note: 'Discover secrets and seasonal surprises.', scene: 'luna', color: '#353173', tint: '#d7daff', sections: ['wonders'] },
].map(chapter => ({
  ...chapter,
  badges: catalog.filter(badge => chapter.sections.includes(badge.section)),
}));
