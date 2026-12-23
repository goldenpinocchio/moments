export const MOMENTS_CONFIG = {
  countdownDurations: [1, 3, 5, 10, 15] as const,
  breathPhases: [
    { label: 'Breathe in', seconds: 2.5 },
    { label: 'Hold', seconds: 2.5 },
    { label: 'Breathe out', seconds: 2.5 },
    { label: 'Rest', seconds: 2.5 },
  ] as const,
} as const;
