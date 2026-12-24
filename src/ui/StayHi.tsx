import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import A, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

const colors = [
  ['#fff185', '#ffad00', '#fff8d6'],
  ['#bedf85', '#579439', '#fff6ca'],
  ['#ffb590', '#fa5540', '#fff8d6'],
  ['#fffef4', '#ffda93', '#68943a'],
];
type Clock = SharedValue<number>;

export function HiHand({ size, color = 0 }: { size: number; color?: number }) {
  const [light, shade, ink] = colors[color];
  const id = 'palm' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0" stopColor={light} />
          <Stop offset="1" stopColor={shade} />
        </LinearGradient>
      </Defs>
      <Path fill={'url(#' + id + ')'} stroke={light} strokeWidth={1.4}
        d="M17 69L3 39C-1 30 10 25 15 33L26 50L15 22C11 11 24 7 28 17L39 42L34 11C32 0 47 -1 48 10L53 40L56 15C57 4 71 5 70 17L68 49Q68 56 73 51L83 42C92 34 101 45 94 53L78 76Q66 98 45 96Q25 95 17 69Z" />
      <Path d="M35 57V80M52 57V80M35 68H52M64 66V80M64 55V56" stroke={ink} strokeWidth={7} strokeLinecap="round" />
    </Svg>
  );
}

function FallingHand({ phase, height, index, count, banner }: {
  phase: Clock; height: number; index: number; count: number; banner: boolean;
}) {
  const size = Math.min(64, height * (banner ? .22 : .06)) * (1 - (index % 3) * .12);
  const right = index % 2 === 1;
  const inset = (banner ? 4 : 2) + (index * 7 % 11) * (banner ? 2.4 : 1);
  const motion = useAnimatedStyle(() => {
    // Wrap only when the whole palm is beyond the clipped edge.
    const t = (phase.value + (index + .5) / count) % 1;
    const wave = Math.sin(2 * Math.PI * t + index);
    return { transform: [
      { translateY: t * (height + 2 * size) - size * 1.5 },
      { translateX: size * .24 * wave },
      { rotate: (wave * 15 + (right ? 9 : -9)) + 'deg' },
    ] };
  });
  return (
    <A.View style={[{ position: 'absolute', top: 0 }, right ? { right: `${inset}%` as const } : { left: `${inset}%` as const }, motion]}>
      <HiHand size={size} color={(index + Math.floor(index / 4)) % 4} />
    </A.View>
  );
}

export function StayHi({ phase, height, banner = false, quiet = false }: {
  phase: Clock; height: number; banner?: boolean; quiet?: boolean;
}) {
  const count = banner ? 6 : 12;
  const radius = height * (banner ? .55 : .22);
  const turn = useAnimatedStyle(() => ({
    // One ray spacing per loop keeps the rotation seamless.
    transform: [{ rotate: phase.value * 15 + 'deg' }],
  }));
  const pop = useAnimatedStyle(() => {
    const t = Math.max(0, 1 - Math.abs(phase.value - .7) * 7);
    return {
      opacity: Math.min(1, t * 3),
      transform: [{ scale: .55 + .45 * Math.min(1, t * 2) + .15 * Math.sin(t * Math.PI) }, { rotate: '-10deg' }],
    };
  });
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: quiet ? .32 : .9 }]}>
      <View style={{ height: height * (banner ? .52 : .395), overflow: 'hidden' }}>
        <A.View style={[{ position: 'absolute', left: '51%', bottom: -radius, marginLeft: -radius, width: 2 * radius, height: 2 * radius }, turn]}>
          <Svg width={radius * 2} height={radius * 2} viewBox="0 0 200 200">
            {Array.from({ length: 24 }, (_, i) => (
              <Path key={i} d="M97 75L95 10Q100 -6 105 10L103 75Z" fill="#fffde0" opacity={.42} transform={'rotate(' + i * 15 + ' 100 100)'} />
            ))}
          </Svg>
        </A.View>
      </View>
      {Array.from({ length: count }, (_, index) => (
        <FallingHand key={index} {...{ phase, index, height, banner, count }} />
      ))}
      <A.Text style={[{ position: 'absolute', top: '13%', left: banner ? '26%' : '27%',
        fontSize: Math.min(52, height * (banner ? .28 : .06)), fontFamily: 'Nunito_900Black',
        color: '#fff9db', textShadowColor: '#dc592c', textShadowRadius: 3, textShadowOffset: { width: 1, height: 2 } }, pop]}>
        Hi
      </A.Text>
    </View>
  );
}
