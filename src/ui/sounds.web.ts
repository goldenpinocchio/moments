import { Asset } from 'expo-asset';
import { useEffect, useRef } from 'react';
import { chimes, cues, type Chime } from './chimes';

function useClip(enabled: boolean) {
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(
    () => () => {
      audio.current?.pause();
    },
    [enabled],
  );
  return (source?: number) => {
    audio.current?.pause();
    if (!enabled || source === undefined || typeof Audio === 'undefined') return;
    const player = (audio.current ??= new Audio());
    const uri = Asset.fromModule(source).uri;
    if (player.getAttribute('src') !== uri) player.src = uri;
    else player.currentTime = 0;
    void player.play().catch(() => {});
  };
}
export function useSounds(enabled: boolean) {
  const play = useClip(enabled);
  return (key: keyof typeof cues) => play(cues[key]);
}
export function useFinishChime(enabled: boolean) {
  const play = useClip(enabled);
  return (name?: Chime) => play(name ? chimes[name] : undefined);
}
