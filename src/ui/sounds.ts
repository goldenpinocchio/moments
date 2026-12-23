import { useAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { chimes, cues, type Chime } from './chimes';

function useClip(enabled: boolean) {
  const player = useAudioPlayer(null);
  useEffect(() => {
    if (!enabled) player.pause();
  }, [enabled, player]);
  return (source?: number) => {
    player.pause();
    if (enabled && source !== undefined) {
      player.replace(source);
      player.play();
    }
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
