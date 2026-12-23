export const IDEA_JAR = [
  'Notice one sound you usually ignore.',
  'Let your thoughts arrive without needing to solve them.',
  'Pay attention to where your breath feels strongest.',
  'Think about one thing you are grateful exists today.',
  'Relax your jaw and drop your shoulders for one breath.',
  'Name one thing that feels steady right now.',
];

export function randomIdea(seed = Date.now()) {
  return IDEA_JAR[Math.abs(seed) % IDEA_JAR.length];
}
