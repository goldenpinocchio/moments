import Svg, { Ellipse } from 'react-native-svg';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import A, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkle } from 'lucide-react-native';

type Effect = 'water' | 'mist' | 'meteor' | 'light' | 'firefly' | 'petals' | 'snow' | 'ember' | 'ray';
const events: Record<string, Effect[]> = {
  lily: ['water', 'firefly'],
  cloud: ['mist', 'light'],
  sol: ['ray', 'light'],
  pebble: ['water', 'mist'],
  sprout: ['firefly', 'ray'],
  luna: ['meteor', 'light'],
  ripple: ['water', 'mist'],
  fern: ['firefly', 'light'],
  mochi: ['petals', 'mist'],
  ember: ['ember', 'firefly'],
  bloom: ['petals', 'ray'],
  dew: ['water', 'light'],
  wisp: ['mist', 'firefly'],
  taro: ['light', 'mist'],
  piko: ['snow', 'ray'],
  celestial: ['meteor', 'ray'],
  elemental: ['ember', 'water'],
  garden: ['firefly', 'petals'],
  pals: ['water', 'light'],
  quiet: ['mist', 'water'],
  wander: ['mist', 'meteor'],
  cozy: ['light', 'ember'],
  friends: ['ray', 'firefly'],
  above: ['mist', 'snow'],
  golden: ['ray', 'petals'],
};
const counts = { water: 3, mist: 2, meteor: 1, light: 4, firefly: 6, petals: 6, snow: 7, ember: 5, ray: 2 };
type Clock = SharedValue<number>;
function Detail({ kind, i, clock }: { kind: Effect; i: number; clock: Clock }) {
  const drift = useAnimatedStyle(() => {
    const t = (clock.value + i * 0.382) % 1;
    const wave = Math.sin(t * Math.PI * 2),
      pulse = Math.sin(t * Math.PI);
    if (kind === 'meteor') {
      const p = Math.min(1, Math.max(0, (t - 0.57) * 7));
      return {
        opacity: Math.sin(p * Math.PI),
        transform: [{ translateX: -310 * p }, { translateY: 102 * p }, { rotate: '-18deg' }],
      };
    }
    if (kind === 'water')
      return {
        opacity: Math.sin(Math.PI * ((t * 2) % 1)) * 0.75,
        transform: [{ scale: 0.25 + 1.2 * ((t * 2) % 1) }],
      };
    if (kind === 'mist' || kind === 'ray')
      return {
        opacity: 0.55 + 0.28 * wave,
        transform: [{ translateX: wave * (i ? 38 : 60) }, { rotate: kind === 'ray' ? '-26deg' : '0deg' }],
      };
    const falls = kind === 'snow' || kind === 'petals',
      up = kind === 'ember';
    return {
      opacity: pulse * (0.76 + 0.24 * Math.cos(t * 6 * Math.PI)),
      transform: [
        { translateX: wave * (falls ? 32 : 15) },
        { translateY: falls ? t * 420 : up ? -t * 185 : wave * 17 },
        { rotate: (falls ? t * 360 : wave * 14) + 'deg' },
        { scale: 0.55 + pulse * 0.65 },
      ],
    };
  });
  const x = (((i * 41 + 6) % 94) + '%') as `${number}%`;
  const y = (((i * 17 + 9) % 48) + '%') as `${number}%`;
  if (kind === 'meteor')
    return (
      <A.View style={[{ position: 'absolute', top: '5%', right: -70, width: 110 }, drift]}>
        <LinearGradient
          colors={['#fffaf0', '#ffda8644', '#ffffff00']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: 2 }}
        />
        <Sparkle size={16} color="#fff9cf" fill="#fff" style={{ position: 'absolute', top: -7, left: -7 }} />
      </A.View>
    );
  if (kind === 'water')
    return (
      <A.View
        style={[
          {
            position: 'absolute',
            top: i === 0 ? '40%' : i === 1 ? '45%' : '37%',
            left: i === 0 ? '3%' : i === 1 ? '40%' : '75%',
            width: 87,
            height: 13,
          },
          drift,
        ]}
      >
        <Svg width={87} height={13}>
          <Ellipse cx="43" cy="6" rx="42" ry="5" fill="none" stroke="#e4ffff" strokeWidth="1.2" />
        </Svg>
      </A.View>
    );
  if (kind === 'ray' || kind === 'mist')
    return (
      <A.View
        style={[
          {
            position: 'absolute',
            left: i ? '63%' : '-11%',
            top: kind === 'ray' ? '-12%' : i ? '23%' : '15%',
          },
          drift,
        ]}
      >
        {kind === 'ray' ? (
          <LinearGradient
            colors={['#fffde900', '#fffaca60', '#fffde900']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ width: 85, height: 480 }}
          />
        ) : (
          <View style={{ width: 134, height: 25, backgroundColor: '#fffaff66', borderRadius: 80 }}>
            <View
              style={{
                position: 'absolute',
                left: 40,
                bottom: 0,
                width: 61,
                height: 47,
                backgroundColor: '#fffaff77',
                borderRadius: 50,
              }}
            />
          </View>
        )}
      </A.View>
    );
  const ember = kind === 'ember';
  return (
    <A.View style={[{ position: 'absolute', top: ember ? '49%' : y, left: x }, drift]}>
      {kind === 'petals' ? (
        <View
          style={{
            width: 10,
            height: 16,
            backgroundColor: '#ffc5dd',
            borderRadius: 9,
            borderBottomLeftRadius: 1,
            borderColor: '#fff6fb',
            borderWidth: 1,
          }}
        />
      ) : kind === 'light' ? (
        <Sparkle fill="#fff9d3" color="#fff" size={12 + i * 2} />
      ) : (
        <View style={{ padding: 5, borderRadius: 20, backgroundColor: ember ? '#ff8a493b' : '#fffab62b' }}>
          <View
            style={{
              height: 6,
              width: 6,
              borderRadius: 4,
              backgroundColor: ember ? '#ffcf71' : kind === 'snow' ? 'white' : '#fffdb2',
              shadowColor: '#ffe16e',
              shadowOpacity: 1,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 0 },
            }}
          />
        </View>
      )}
    </A.View>
  );
}
export function SceneMotion({ scene, clock, quiet }: { scene: string; clock: Clock; quiet: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: quiet ? 0.33 : 1, overflow: 'hidden' }]}
    >
      {events[scene]?.map((kind) =>
        Array.from({ length: counts[kind] }, (_, i) => (
          <Detail key={kind + i} kind={kind} clock={clock} i={i} />
        )),
      )}
    </View>
  );
}
