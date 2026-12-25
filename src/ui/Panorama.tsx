import { InteractiveCompanion } from './InteractiveCompanion';
import { StayHi } from './StayHi';
import Svg, { Ellipse } from 'react-native-svg';
import React, { memo, useEffect } from 'react';
import { Image, View } from 'react-native';
import A, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';
import { Cloud, Flower, Leaf, Sparkle, Flame } from 'lucide-react-native';
import {
  companions,
  type CompanionId,
} from '../../assets/companions/catalog';
import { type Banner } from '../domain/banners';
import { scenery } from './scenery';

type Clock = SharedValue<number>;
export function useCycle(still: boolean) {
  const phase = useSharedValue(0);
  useEffect(() => {
    phase.value = 0;
    if (!still) phase.value = withRepeat(withTiming(1, { duration: 8000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(phase);
  }, [still, phase]);
  return phase;
}
// Per-companion lift, tilt and tempo for the eight-second scene loop.
const gestures: Record<CompanionId, [number, number, number]> = {
  lily: [0.085, 4, 2],
  cloud: [0.048, 6, 1],
  sol: [0.067, 12, 2],
  hi5fan: [0.067, 12, 2],
  pebble: [0.025, 4, 1],
  sprout: [0.053, 9, 2],
  luna: [0.035, 7, 1],
  ripple: [0.08, 5, 3],
  fern: [0.038, 12, 1],
  mochi: [0.086, 7, 3],
  ember: [0.07, 8, 3],
  bloom: [0.048, 11, 2],
  dew: [0.023, 4, 1],
  wisp: [0.055, 9, 1],
  taro: [0.029, 6, 1],
  piko: [0.041, 3, 2],
};
function Character({
  id,
  scene,
  phase,
  n,
  celebrate,
  reveal,
}: {
  id: CompanionId;
  scene: string;
  phase: Clock;
  n: number;
  celebrate: boolean;
  reveal: boolean;
}) {
  const [lift, tilt, beats] = gestures[id];
  const show = useSharedValue(reveal ? 0 : 1);
  useEffect(() => {
    show.value = reveal ? withDelay(520, withTiming(1, { duration: 480 })) : 1;
    return () => cancelAnimation(show);
  }, [show, reveal]);
  const mystery = useAnimatedStyle(() => ({ opacity: 1 - show.value }));
  const sleepy = scene === 'cozy' || id === 'taro';
  const style = useAnimatedStyle(() => {
    const a = phase.value * Math.PI * 2,
      wave = Math.sin(a),
      float = ['cloud', 'wisp', 'luna', 'ripple'].includes(id);
    const jump = celebrate || id === 'lily' || id === 'mochi' || id === 'hi5fan';
    const pulse = Math.max(0, Math.sin(a * beats)) ** 6;
    const dy = jump ? -pulse * lift * (celebrate ? 1 : 0.52) : float ? 0.042 * wave : 0;
    const stretch = id === 'taro' ? Math.max(0, wave) ** 6 : 0;
    return {
      transform: [
        { translateX: n * (id === 'dew' ? 0.118 : float ? 0.03 : 0.008) * wave },
        { translateY: n * (dy + (id === 'dew' ? 0.026 * Math.sin(a * 2) : 0)) },
        { scale: 0.82 + 0.18 * show.value },
        {
          rotate: celebrate
            ? tilt * Math.sin(a * beats) + 'deg'
            : (['fern', 'bloom', 'sprout', 'wisp'].includes(id) ? 5 * wave : 1.4 * wave) + 'deg',
        },
        { scaleY: 1 + 0.028 * Math.sin(a * 2) - stretch * 0.085 },
        { scaleX: 1 + stretch * 0.09 },
      ],
    };
  });
  const blink = useAnimatedStyle(() => ({
    opacity: Math.abs(Math.sin(phase.value * Math.PI * 2 - 1.45)) < 0.082 ? 1 : 0,
  }));
  const ear = useAnimatedStyle(() => ({
    transform: [{ rotate: Math.max(0, Math.sin(phase.value * Math.PI * 4)) ** 10 * 13 + 'deg' }],
  }));
  const art = companions[id].expressions;
  const pose = celebrate ? art.celebrating : sleepy ? art.sleeping : art.happy;
  const img = (src: number | typeof art.happy) => (
    <Image source={src} resizeMode="contain" style={{ width: n, height: n }} />
  );
  return (
    <A.View pointerEvents="none" style={[{ width: n, height: n }, style]}>
      {id === 'mochi' ? (
        <>
          <A.View style={[{ height: n * 0.24, overflow: 'hidden' }, ear]}>{img(pose)}</A.View>
          <View style={{ height: n * 0.76, overflow: 'hidden' }}>
            <View style={{ marginTop: -n * 0.24 }}>{img(pose)}</View>
          </View>
        </>
      ) : (
        img(pose)
      )}
      {id === 'hi5fan' && !celebrate && !sleepy && (
        <A.View style={[{ position: 'absolute' }, blink]}>{img(art.meditating)}</A.View>
      )}
      {reveal && (
        <A.View style={[{ position: 'absolute' }, mystery]}>
          <Image source={pose} resizeMode="contain" style={{ width: n, height: n, tintColor: '#543073' }} />
          <View style={{ position: 'absolute', alignSelf: 'center', top: n * 0.39 }}>
            <Sparkle size={n * 0.23} color="#fff9d9" fill="#fff9d9" />
          </View>
        </A.View>
      )}
      {!celebrate && !sleepy && (id === 'lily' || id === 'sol' || id === 'cloud') && (
        <A.View
          style={[
            {
              position: 'absolute',
              overflow: 'hidden',
              left: n * (id === 'cloud' ? 0.52 : id === 'sol' ? 0.55 : 0.22),
              top: n * (id === 'cloud' ? 0.42 : 0.328),
              width: n * (id === 'cloud' ? 0.17 : id === 'sol' ? 0.15 : 0.56),
              height: n * 0.166,
            },
            blink,
          ]}
        >
          <View
            style={{
              marginTop: -n * (id === 'cloud' ? 0.42 : 0.328),
              marginLeft: -n * (id === 'cloud' ? 0.52 : id === 'sol' ? 0.55 : 0.22),
            }}
          >
            {img(art.meditating)}
          </View>
        </A.View>
      )}
    </A.View>
  );
}
const effects: Record<string, string[]> = {
  lily: ['ring', 'glint'],
  cloud: ['cloud'],
  sol: ['ray', 'flower'],
  hi5fan: [],
  pebble: ['glint'],
  sprout: ['leaf'],
  luna: ['star'],
  ripple: ['flow', 'ring'],
  fern: ['leaf', 'beam'],
  mochi: ['petal'],
  ember: ['fire', 'spark'],
  bloom: ['flower'],
  dew: ['glint'],
  wisp: ['seed'],
  taro: ['rain'],
  piko: ['snow'],
  celestial: ['night', 'star'],
  elemental: ['ring', 'fire', 'spark'],
  garden: ['flower', 'leaf'],
  pals: ['ring'],
  quiet: ['glint'],
  wander: ['cloud', 'seed'],
  cozy: ['rain'],
  friends: ['leaf', 'beam'],
  above: ['snow', 'cloud'],
  golden: ['ray', 'flower'],
};
function Ambient({ kind, i, h, phase }: { kind: string; i: number; h: number; phase: Clock }) {
  const fall = ['flow', 'rain', 'snow', 'petal', 'spark', 'seed'].includes(kind);
  const isRing = kind === 'ring',
    large = kind === 'night' || kind === 'ray' || kind === 'beam';
  const motion = useAnimatedStyle(() => {
    const t = (phase.value * (kind === 'rain' ? 5 : kind === 'flow' ? 4 : 1) + i * 0.377) % 1;
    const wave = Math.sin(t * Math.PI * 2),
      pulse = (1 - Math.cos(t * Math.PI * 2)) / 2;
    const y =
      kind === 'flow'
        ? 0.32 + t * 0.32
        : kind === 'spark'
          ? 0.8 - t * 0.35
          : kind === 'seed'
            ? 0.75 - t * 0.52
            : t;
    const x =
      kind === 'cloud'
        ? 0.19 * wave
        : kind === 'seed'
          ? 0.89 * t
          : kind === 'rain'
            ? -0.09 * t
            : fall
              ? 0.038 * wave
              : kind === 'beam'
                ? 0.34 * wave
                : 0;
    return {
      opacity: isRing
        ? 1 - t
        : kind === 'night'
          ? 0.85 * pulse
          : fall
            ? Math.sin(Math.PI * t)
            : kind === 'fire'
              ? 0.87 + 0.12 * Math.sin(12 * t * Math.PI)
              : 0.27 + 0.65 * pulse,
      transform: [
        { translateX: x * h },
        { translateY: fall ? y * h : 0 },
        {
          rotate:
            (kind === 'leaf' ? wave * 15 : kind === 'petal' ? 360 * t : kind === 'beam' ? -18 : 0) + 'deg',
        },
        {
          scale: isRing
            ? 0.55 + t
            : kind === 'flower'
              ? 0.6 + pulse * 0.47
              : kind === 'fire'
                ? 1 + 0.15 * Math.sin(24 * Math.PI * t)
                : 1,
        },
      ],
    };
  });
  const left = isRing
    ? 1
    : large
      ? 0
      : kind === 'fire'
        ? 2.08
        : kind === 'flow'
          ? 2.13 + i * 0.087
          : kind === 'spark'
            ? 2.05 + i * 0.063
            : kind === 'seed'
              ? (i * 0.61) % 2.2
              : (0.12 + i * 1.615) % 2.87;
  const top = isRing
    ? 0.749
    : fall || large
      ? 0
      : kind === 'fire'
        ? 0.49
        : ['flower', 'leaf'].includes(kind)
          ? 0.71 + (i % 3) * 0.05
          : kind === 'cloud'
            ? 0.12 + 0.14 * i
            : ((i * 0.31) % 0.62) + 0.05;
  const color = kind === 'petal' ? '#ffaacb' : kind === 'spark' ? '#fff197' : '#fffade';
  return (
    <A.View style={[{ position: 'absolute', left: left * h, top: top * h }, motion]}>
      {isRing ? (
        <Svg width={h} height={h * 0.12} viewBox="0 0 100 12">
          <Ellipse cx="50" cy="6" rx="49" ry="5" stroke="#ffffffbd" strokeWidth="0.9" fill="none" />
        </Svg>
      ) : kind === 'night' ? (
        <Image source={scenery.luna} style={{ width: 3 * h, height: h }} />
      ) : kind === 'beam' ? (
        <View
          style={{
            width: h * 0.42,
            height: h * 1.5,
            backgroundColor: '#fffedc52',
            marginLeft: h * 0.7,
            marginTop: -h * 0.2,
          }}
        />
      ) : kind === 'ray' ? (
        <View
          style={{
            width: h,
            height: h,
            borderRadius: h,
            marginLeft: h,
            borderColor: '#ffffbe80',
            borderWidth: h * 0.045,
            borderStyle: 'dashed',
          }}
        />
      ) : kind === 'cloud' ? (
        <Cloud fill="#fffaff" color="#fffaff" size={h * 0.32} />
      ) : kind === 'leaf' ? (
        <Leaf fill="#97c353" color="#bce578" size={h * 0.19} />
      ) : kind === 'flower' ? (
        <Flower fill={i % 2 ? '#ffaec0' : '#fff4e4'} color="#fff6d3" size={h * 0.155} />
      ) : kind === 'fire' ? (
        <Flame fill="#fff2a7" color="#ffad37" size={h * 0.3} />
      ) : ['rain', 'flow', 'snow', 'petal'].includes(kind) ? (
        <View
          style={{
            borderRadius: 10,
            backgroundColor: color,
            width: h * (kind === 'rain' ? 0.009 : kind === 'petal' ? 0.074 : 0.034),
            height: h * (kind === 'flow' ? 0.14 : kind === 'rain' ? 0.1 : 0.04),
          }}
        />
      ) : (
        <Sparkle color={color} fill={color} size={h * (kind === 'star' ? 0.1 : 0.068)} />
      )}
    </A.View>
  );
}
export const Panorama = memo(function Panorama({
  banner: b,
  width,
  still,
  celebrate = false,
  reveal = false,
  backdrop = false,
  transparent = false,
  playArea,
  paused = false,
  visitor,
}: {
  banner: Banner;
  width: number;
  still: boolean;
  celebrate?: boolean;
  reveal?: boolean;
  backdrop?: boolean;
  transparent?: boolean;
  playArea?: number;
  paused?: boolean;
  visitor?: CompanionId;
}) {
  // Solo scenes host the active companion. Keep both friends in special duos.
  const cast = !visitor
    ? b.cast
    : b.cast.length === 1
      ? [visitor]
      : b.cast.includes(visitor)
        ? b.cast
        : [b.cast[0], visitor, b.cast[1]];
  const interactive = playArea !== undefined;
  const phase = useCycle(still || paused),
    h = width / 3,
    n = h * (celebrate ? 0.9 : 0.94);
  return (
    <View pointerEvents={interactive ? 'box-none' : 'none'}
      style={{ width, height: h, overflow: interactive ? 'visible' : 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {!transparent && (
        <Image source={scenery[b.id]} style={{ position: 'absolute', width, height: h }} resizeMode="cover" />
      )}
      {!transparent && b.id === 'hi5fan' && <StayHi phase={phase} height={h} banner />}
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {!still &&
          effects[b.id]
            .filter((kind) => !transparent || kind !== 'night')
            .map((k) =>
              Array.from(
                {
                  length: ['ray', 'fire', 'night', 'beam'].includes(k)
                    ? 1
                    : k === 'rain' || k === 'snow'
                      ? 13
                      : k === 'cloud' || k === 'ring'
                        ? 2
                        : 5,
                },
                (_, i) => <Ambient key={k + i} kind={k} phase={phase} i={i} h={h} />,
              ),
            )}
      </View>
      {!backdrop && (
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: h * 0.07 }}>
          {cast.map((id) => interactive ? (
            <InteractiveCompanion key={id} id={id} still={still} playArea={playArea} paused={paused}
              size={cast.length === 3 && id !== visitor ? n * 0.77 : n} />
          ) : (
            <Character
              key={id}
              reveal={reveal && !still}
              scene={b.id}
              id={id}
              phase={phase}
              n={cast.length === 3 && id !== (visitor ?? 'lily') ? n * 0.77 : n}
              celebrate={celebrate || (!visitor && b.cast.length === 3 && id === 'lily')}
            />
          ))}
        </View>
      )}
    </View>
  );
});
