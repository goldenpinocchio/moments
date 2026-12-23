import React, { useEffect } from 'react';
import { createBox, createTheme } from '@shopify/restyle';
import Motion, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  cancelAnimation,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  House,
  Flower2,
  ChartNoAxesColumn,
  UserRound,
  Settings,
  Bell,
  ChevronLeft,
  ChevronRight,
  Check,
  CircleCheck,
  Wind,
  Calendar,
  Clock,
  Flame,
  Earth,
  Contrast,
  Lock,
  LockOpen,
  LogOut,
  Moon,
  Pause,
  Pencil,
  Users,
  Smartphone,
  Play,
  Award,
  Star,
  Square,
  Volume2,
  Footprints,
  Leaf,
  Eye,
} from 'lucide-react-native';
export const icons = {
  'home-outline': House,
  'flower-outline': Flower2,
  flower: Flower2,
  'stats-chart': ChartNoAxesColumn,
  'person-outline': UserRound,
  'settings-outline': Settings,
  'notifications-outline': Bell,
  notifications: Bell,
  'chevron-back': ChevronLeft,
  'chevron-forward': ChevronRight,
  checkmark: Check,
  'checkmark-circle': CircleCheck,
  'cloudy-outline': Wind,
  'calendar-outline': Calendar,
  'time-outline': Clock,
  flame: Flame,
  'flame-outline': Flame,
  'globe-outline': Earth,
  'contrast-outline': Contrast,
  'lock-closed-outline': Lock,
  'lock-open-outline': LockOpen,
  'log-out-outline': LogOut,
  'moon-outline': Moon,
  pause: Pause,
  pencil: Pencil,
  'people-outline': Users,
  'phone-portrait-outline': Smartphone,
  play: Play,
  ribbon: Award,
  star: Star,
  stop: Square,
  'volume-high-outline': Volume2,
  'volume-medium-outline': Volume2,
  'walk-outline': Footprints,
  leaf: Leaf,
  eye: Eye,
};
export function makeTheme(ink: string, paper: string, soft: string, accent: string, deep: string) {
  return createTheme({
    colors: { ink, paper, soft, accent, deep },
    spacing: { s: 8, m: 16 },
    borderRadii: { round: 24 },
    breakpoints: { phone: 0 },
  });
}
export const Box = createBox<ReturnType<typeof makeTheme>>();
export function Mascot({
  still,
  party,
  children,
}: {
  still: boolean;
  party: boolean;
  children: React.ReactNode;
}) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = still
      ? 0
      : party
        ? withSequence(
            withTiming(-18, { duration: 230 }),
            withTiming(0, { duration: 240 }),
            withTiming(-7, { duration: 160 }),
            withTiming(0, { duration: 160 }),
          )
        : withRepeat(withTiming(-5, { duration: 1900 }), -1, true);
    return () => cancelAnimation(y);
  }, [still, party, y]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: (party ? y.value * 0.35 : 0) + 'deg' }],
  }));
  return <Motion.View style={style}>{children}</Motion.View>;
}
export function XP({
  percent,
  still,
  accent,
  deep,
}: {
  percent: number;
  still: boolean;
  accent: string;
  deep: string;
}) {
  const fill = useSharedValue(still ? percent : 0);
  useEffect(() => {
    fill.value = still ? percent : withTiming(percent, { duration: 720 });
  }, [percent, still, fill]);
  const style = useAnimatedStyle(() => ({ width: (fill.value + '%') as `${number}%`, height: '100%' }));
  return (
    <Motion.View style={style}>
      <LinearGradient colors={[accent, deep]} style={{ height: '100%', borderRadius: 20 }} />
    </Motion.View>
  );
}
export function Reveal({ still, children }: { still: boolean; children: React.ReactNode }) {
  return <Motion.View entering={still ? undefined : FadeInDown.duration(220)}>{children}</Motion.View>;
}
