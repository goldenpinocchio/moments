import Svg, { Ellipse } from 'react-native-svg';
import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Sparkle, Star } from 'lucide-react-native';
import A, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  cancelAnimation,
  type SharedValue,
} from 'react-native-reanimated';
import { useCycle } from './Panorama';

function Ray({ i, progress, distance }: { i: number; progress: SharedValue<number>; distance: number }) {
  const style = useAnimatedStyle(() => {
    const t = progress.value,
      angle = (i * Math.PI) / 6;
    const radius = distance * (0.61 + 0.48 * t) * (i % 2 ? 0.86 : 1);
    return {
      opacity: Math.sin(t * Math.PI),
      transform: [
        { translateX: radius * Math.cos(angle) },
        { translateY: radius * (distance > 110 ? 0.57 : 0.38) * Math.sin(angle) - t * 5 },
        { rotate: t * 115 + 'deg' },
        { scale: 0.4 + Math.sin(t * Math.PI) },
      ],
    };
  });
  const Shape = i % 2 ? Star : Sparkle;
  return (
    <A.View style={[{ position: 'absolute', left: '50%', top: '50%', marginLeft: -7, marginTop: -7 }, style]}>
      <Shape
        color="#fff5bc"
        fill={['#ffb14a', '#ff9ec3', '#ffdc57'][i % 3]}
        size={distance > 110 ? 15 : 10}
      />
    </A.View>
  );
}
export function Pop({
  still,
  children,
  distance = 70,
  delay = 0,
}: {
  still: boolean;
  children: React.ReactNode;
  distance?: number;
  delay?: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    if (!still)
      p.value = withDelay(delay, withTiming(1, { duration: 1140, easing: Easing.out(Easing.quad) }));
    return () => cancelAnimation(p);
  }, [still, delay, p]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.17 * Math.sin(p.value * Math.PI * 2) * Math.pow(1 - p.value, 2) }],
  }));
  return (
    <A.View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      {children}
      {!still && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: 12 }, (_, i) => (
            <Ray key={i} progress={p} distance={distance} i={i} />
          ))}
        </View>
      )}
    </A.View>
  );
}
export function Orbit({ size, still }: { size: number; still: boolean }) {
  const phase = useCycle(still);
  const star = useAnimatedStyle(() => {
    const a = phase.value * Math.PI * 2;
    return {
      transform: [
        { translateX: Math.cos(a) * size * 0.41 },
        { translateY: Math.sin(a) * size * 0.08 },
        { rotate: a + 'rad' },
      ],
    };
  });
  const circle = useAnimatedStyle(() => ({
    opacity: 0.72 + 0.26 * Math.cos(phase.value * Math.PI * 4),
    transform: [{ scale: 1 + 0.05 * Math.sin(phase.value * Math.PI * 2) }],
  }));
  if (still) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        top: size * 0.09,
      }}
    >
      <A.View
        style={[
          {
            width: size * 0.82,
            height: size * 0.16,
          },
          circle,
        ]}
      >
        <Svg width={size * 0.82} height={size * 0.16} viewBox="0 0 260 50">
          {[9, 5, 2].map((w, i) => (
            <Ellipse
              key={w}
              cx="130"
              cy="25"
              rx="125"
              ry="20"
              stroke={i === 2 ? '#fffde9' : '#ffce6e'}
              opacity={[0.21, 0.4, 1][i]}
              strokeWidth={w}
              fill="none"
            />
          ))}
        </Svg>
      </A.View>
      <A.View style={[{ position: 'absolute' }, star]}>
        <Sparkle color="white" fill="#ffdc87" size={21} />
      </A.View>
    </View>
  );
}
