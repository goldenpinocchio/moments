import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkle } from 'lucide-react-native';
import A, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useCycle } from './Panorama';

type Props = {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  accent: string;
  deep: string;
  still: boolean;
  glass?: boolean;
  dark?: boolean;
  compact?: boolean;
  height?: number;
  selected?: boolean;
  stagger?: number;
};
export function GlowButton({
  label,
  onPress,
  children,
  accent,
  deep,
  still,
  glass = false,
  dark = false,
  compact = false,
  height = 54,
  selected,
  stagger = 0,
}: Props) {
  const option = selected !== undefined;
  const clock = useCycle(still);
  const wave = useSharedValue(1);
  const origin = useSharedValue(0);
  const span = useSharedValue(360);
  const shine = useAnimatedStyle(() => {
    const t = (clock.value * 2 + stagger + (glass ? 0.58 : 0)) % 1;
    return {
      opacity: Math.sin(Math.PI * Math.min(1, t * 2)) * 0.62,
      transform: [{ translateX: (span.value + 148) * Math.min(t * 2, 1) - 124 }, { rotate: '22deg' }],
    };
  });
  const rim = useAnimatedStyle(() => ({ opacity: 0.32 + 0.24 * Math.sin(clock.value * 4 * Math.PI) }));
  const flash = useAnimatedStyle(() => ({
    opacity: 1 - wave.value,
    transform: [{ translateX: origin.value }, { scale: wave.value * 6 + 0.1 }],
  }));
  const left = useAnimatedStyle(() => ({
    transform: [{ scale: 0.78 + 0.32 * Math.cos(clock.value * 6 * Math.PI) }],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [{ scale: 0.78 - 0.36 * Math.cos(clock.value * 6 * Math.PI) }],
  }));
  const light = glass ? (dark ? '#ffffff' : deep) : '#fffce2';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={option ? { selected } : undefined}
      onPress={onPress}
      onLayout={(e) => {
        span.value = e.nativeEvent.layout.width;
      }}
      onPressIn={(e) => {
        if (!still) {
          origin.value = e.nativeEvent.locationX;
          wave.value = 0;
          wave.value = withTiming(1, { duration: 490, easing: Easing.out(Easing.quad) });
        }
      }}
      style={({ pressed }) => ({
        borderRadius: 40,
        shadowColor: accent,
        shadowOpacity: pressed ? 0.24 : selected === false ? 0.28 : 0.85,
        shadowOffset: { width: 0, height: 1 },
        shadowRadius: option ? 6 : 10,
        elevation: 3,
        opacity: pressed ? 0.87 : 1,
        transform: [{ scale: pressed && !still ? 0.975 : 1 }],
      })}
    >
      <A.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            inset: option ? -1.5 : -3,
            borderRadius: 44,
            backgroundColor: selected === false ? accent + '66' : accent,
          },
          rim,
        ]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={
          glass
            ? dark
              ? ['#625975', '#393049', '#493759']
              : ['#ffffff', '#fff9ff', '#ede5ff']
            : [accent, deep, deep, accent]
        }
        locations={glass ? [0, 0.65, 1] : [0, 0.56, 0.8, 1]}
        style={{
          height,
          borderRadius: 40,
          borderColor: '#ffffffed',
          borderWidth: 1.8,
          overflow: 'hidden',
          justifyContent: 'center',
        }}
      >
        <LinearGradient
          colors={['#ffffff78', '#ffffff03']}
          style={{ position: 'absolute', top: 1, left: 8, right: 8, height: '42%', borderRadius: 40 }}
        />
        {!still && (
          <>
            <A.View style={[{ position: 'absolute', width: 96, height: 120 }, shine]}>
              <LinearGradient
                colors={['#ffffff00', '#fffdf38a', '#ffffff00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </A.View>
            <A.View
              style={[
                {
                  position: 'absolute',
                  left: -32,
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  borderColor: '#ffffffdd',
                  borderWidth: 1.5,
                  backgroundColor: '#ffffff60',
                },
                flash,
              ]}
            />
          </>
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: compact ? 5 : 9,
            paddingHorizontal: option ? 2 : compact ? 12 : 16,
          }}
        >
          {children}
        </View>
        {selected && (
          <A.View style={[{ position: 'absolute', right: '10%', top: 4 }, right]}>
            <Sparkle size={9} color={light} fill={light} strokeWidth={1} />
          </A.View>
        )}
        {!compact && (
          <>
            <A.View style={[{ position: 'absolute', left: 16, top: 5 }, left]}>
              <Sparkle size={15} color={light} fill={light} strokeWidth={1} />
            </A.View>
            <A.View style={[{ position: 'absolute', right: 16, bottom: 5 }, right]}>
              <Sparkle size={17} color={light} fill={light} strokeWidth={1} />
            </A.View>
            <View
              style={{
                position: 'absolute',
                right: 31,
                bottom: 9,
                width: 3,
                height: 3,
                backgroundColor: light,
                borderRadius: 3,
              }}
            />
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}
