import { useTheme } from '@shopify/restyle';
import type { makeTheme } from './delight';

// Banner colors are six-digit hex. Tint the surfaces while keeping text contrast stable.
function blend(base: string, tint: string, amount: number) {
  const channels = [1, 3, 5].map(i => {
    const from = parseInt(base.slice(i, i + 2), 16);
    const to = parseInt(tint.slice(i, i + 2), 16);
    return Math.round(from + (to - from) * amount).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
}

export function useCardPalette(dark: boolean) {
  const { ink, paper, soft, accent, deep } = useTheme<ReturnType<typeof makeTheme>>().colors;
  const top = blend(paper, soft, dark ? 0.42 : 0.75);
  const bottom = blend(dark ? paper : soft, accent, dark ? 0.22 : 0.32);
  return {
    ink, accent, deep,
    label: blend(ink, dark ? accent : deep, dark ? 0.22 : 0.46),
    surface: [top, bottom] as const,
    frame: [bottom, blend(bottom, accent, 0.48)] as const,
    inset: blend(paper, soft, 0.28),
    track: blend(paper, deep, 0.16),
    bar: [blend(accent, '#ffffff', 0.28), dark ? accent : deep] as const,
  };
}
