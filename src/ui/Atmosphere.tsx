import { StayHi } from './StayHi';
import { SceneMotion } from './SceneMotion';
import React from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import A, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Sparkle, Leaf, Flower, Cloud } from 'lucide-react-native';
import { useCycle } from './Panorama';
import type { Banner } from '../domain/banners';

// Accent, shade, light surface, motion motif
const scenes: Record<string, [number, string, string, string, string]> = {
  lily: [require('../../assets/portraits/lily.webp'), '#59ba69', '#237746', '#e2f8ed', 'glint'],
  cloud: [require('../../assets/portraits/cloud.webp'), '#ac81e9', '#6843a6', '#f8e6fd', 'cloud'],
  sol: [require('../../assets/portraits/sol.webp'), '#f1ae47', '#ab5321', '#fff2d1', 'star'],
  hi5fan: [require('../../assets/portraits/hi5fan.webp'), '#e64e39', '#963520', '#fff1cf', 'hands'],
  pebble: [require('../../assets/portraits/pebble.webp'), '#96a4dd', '#505b93', '#ebedfa', 'glint'],
  sprout: [require('../../assets/portraits/sprout.webp'), '#91bf47', '#497627', '#eff8cb', 'leaf'],
  luna: [require('../../assets/portraits/luna.webp'), '#9884f8', '#5041a6', '#eae4ff', 'star'],
  ripple: [require('../../assets/portraits/ripple.webp'), '#49bce4', '#126489', '#d9f6ff', 'rain'],
  fern: [require('../../assets/portraits/fern.webp'), '#70c65b', '#22633c', '#e2f6d4', 'leaf'],
  mochi: [require('../../assets/portraits/mochi.webp'), '#ed94b0', '#a14073', '#ffe3ef', 'petal'],
  ember: [require('../../assets/portraits/ember.webp'), '#f98b56', '#a43c2c', '#ffe4d6', 'fire'],
  bloom: [require('../../assets/portraits/bloom.webp'), '#f48fad', '#a3386c', '#ffe7ed', 'flower'],
  dew: [require('../../assets/portraits/dew.webp'), '#81c575', '#327952', '#e0f7d8', 'glint'],
  wisp: [require('../../assets/portraits/wisp.webp'), '#deb959', '#926019', '#fff2cd', 'seed'],
  taro: [require('../../assets/portraits/taro.webp'), '#a08ade', '#5b4389', '#f2e9ff', 'rain'],
  piko: [require('../../assets/portraits/piko.webp'), '#70b3ea', '#335b95', '#e3f3ff', 'snow'],
  celestial: [require('../../assets/portraits/celestial.webp'), '#ad84df', '#633395', '#fae4ff', 'star'],
  elemental: [require('../../assets/portraits/elemental.webp'), '#9c83ee', '#574199', '#eae0ff', 'fire'],
  garden: [require('../../assets/portraits/garden.webp'), '#7cc455', '#377832', '#e6f8d4', 'flower'],
  pals: [require('../../assets/portraits/pals.webp'), '#59caae', '#16756a', '#d6faf4', 'glint'],
  quiet: [require('../../assets/portraits/quiet.webp'), '#a29bcc', '#545680', '#f0ebff', 'glint'],
  wander: [require('../../assets/portraits/wander.webp'), '#e198a1', '#984676', '#ffe5df', 'seed'],
  cozy: [require('../../assets/portraits/cozy.webp'), '#d89299', '#834265', '#ffe4ec', 'rain'],
  friends: [require('../../assets/portraits/friends.webp'), '#8bc553', '#376c35', '#e3f8d6', 'leaf'],
  above: [require('../../assets/portraits/above.webp'), '#90a9ed', '#465399', '#ecedff', 'snow'],
  golden: [require('../../assets/portraits/golden.webp'), '#f3a349', '#a55116', '#ffefce', 'flower'],
};
export function palette(b: Banner) {
  const [art, accent, deep, background, motif] = scenes[b.id];
  return { art, accent, deep, background, motif };
}
function Drift({
  clock,
  i,
  motif,
  height,
}: {
  clock: SharedValue<number>;
  i: number;
  motif: string;
  height: number;
}) {
  const rain = motif === 'rain',
    rise = motif === 'fire' || motif === 'seed',
    cloud = motif === 'cloud';
  const fixed = cloud || motif === 'glint' || motif === 'star';
  const size = cloud ? 45 + i * 7 : 10 + ((i * 7) % 11);
  const style = useAnimatedStyle(() => {
    const t = (clock.value * (rain ? 5 : 1) + i * 0.38196) % 1;
    const wave = Math.sin(2 * Math.PI * t);
    return {
      opacity: Math.sin(t * Math.PI) * (cloud ? 0.42 : 0.86),
      transform: [
        { translateY: fixed ? wave * 6 : height * (rise ? 1 - t : t) },
        { translateX: rain ? -t * 72 : wave * (cloud ? 62 : 20) },
        { rotate: rain ? '7deg' : fixed ? '0deg' : wave * 50 + 'deg' },
        { scale: fixed ? 0.78 + wave * 0.26 : 1 },
      ],
    };
  });
  const Icon = cloud ? Cloud : motif === 'leaf' ? Leaf : motif === 'flower' ? Flower : Sparkle;
  const color =
    motif === 'leaf' ? '#92cc60' : motif === 'flower' ? '#fff1b6' : motif === 'fire' ? '#ffcf61' : '#fffef1';
  return (
    <A.View
      style={[
        {
          position: 'absolute',
          left: (((i * 37 + 4) % 97) + '%') as `${number}%`,
          top: fixed ? (height * ((i * 23 + 8) % 90)) / 100 : 0,
        },
        style,
      ]}
    >
      {rain || motif === 'snow' || motif === 'petal' ? (
        <View
          style={{
            width: rain ? 2 : 9,
            height: rain ? 23 : motif === 'snow' ? 9 : 15,
            borderRadius: 9,
            backgroundColor: motif === 'petal' ? '#ff98b8' : '#ffffffbb',
          }}
        />
      ) : (
        <Icon size={size} color={color} fill={color} strokeWidth={1} />
      )}
    </A.View>
  );
}
export function Atmosphere({
  banner,
  dark,
  still,
  hour,
  practice,
  subtle,
}: {
  banner: Banner;
  dark: boolean;
  still: boolean;
  hour: number;
  practice: boolean;
  subtle: boolean;
}) {
  const { art, motif, background } = palette(banner);
  const clock = useCycle(still);
  const [height, measure] = React.useState(800);
  const mood =
    hour < 6 || hour >= 20 ? '#6e55bb1e' : hour < 10 ? '#ffca721c' : hour >= 17 ? '#ff867925' : '#fffddd05';
  const wash = dark ? '#16122d' : background;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
    >
      <Image source={art} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: mood }]} />
      <LinearGradient
        style={StyleSheet.absoluteFill}
        locations={[0, 0.17, practice ? 0.5 : 0.35, 0.62, 1]}
        colors={[
          wash + (dark ? 'bb' : '44'),
          wash + (dark ? 'b8' : '8c'),
          wash + (dark ? '73' : '00'),
          wash + (dark ? 'ad' : '73'),
          wash + (dark ? 'e2' : 'b5'),
        ]}
      />
      {subtle && <View style={[StyleSheet.absoluteFill, { backgroundColor: wash + (dark ? '8a' : 'a8') }]} />}
      {motif === 'hands' ? (
        <StayHi phase={clock} height={height} quiet={practice || subtle} />
      ) : !still && <SceneMotion clock={clock} scene={banner.id} quiet={practice || subtle} />}
      {!still && motif !== 'hands' &&
        Array.from({ length: practice ? 4 : motif === 'rain' ? 16 : motif === 'cloud' ? 2 : 8 }, (_, i) => (
          <Drift key={i} clock={clock} i={i} motif={motif} height={height} />
        ))}
    </View>
  );
}
