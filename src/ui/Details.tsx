import { HiHand } from './StayHi';
import React, { useRef, useEffect, memo } from 'react';
import { View, ScrollView, Text, Pressable, Platform, Image } from 'react-native';
import { SvgXml } from 'react-native-svg';
import images from '../../assets/badges/badges.json';

import { companions, companionIds, type CompanionId } from '../../assets/companions/catalog';

export const Badge = memo(function Badge({
  id,
  locked = false,
  size = 62,
}: {
  id: string;
  locked?: boolean;
  size?: number;
}) {
  const companionId = id.startsWith('companion-') && id.slice(10) in companions ? (id.slice(10) as CompanionId) : undefined;
  const companion = companionId && companions[companionId];
  const collection = id === 'complete-companion-collection';
  if (companion || collection) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: companion ? companion.background : '#fff1ca',
          borderWidth: Math.max(2, size * 0.06),
          borderColor: companion ? companion.accent : '#d49838',
          opacity: locked ? 0.5 : 1,
        }}
      >
        {companion ? (
          <Image source={companion.expressions.happy} resizeMode="contain" style={{ width: size * 0.8, height: size * 0.8 }} />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: size * 0.7, justifyContent: 'center' }}>
            {companionIds.slice(0, 9).map((friend) => (
              <Image key={friend} source={companions[friend].expressions.happy} resizeMode="contain" style={{ width: size * 0.22, height: size * 0.22 }} />
            ))}
          </View>
        )}
        {companionId === 'hi5fan' && (
          <View style={{ position: 'absolute', left: -size * .06, bottom: 0, transform: [{ rotate: '-18deg' }] }}>
            <HiHand size={size * .38} />
          </View>
        )}
      </View>
    );
  }
  const key = id.replace(/^companion-/, '') as keyof typeof images;
  return (
    <View style={{ opacity: locked ? 0.5 : 1, width: size, height: size }}>
      <SvgXml width={size} height={size} xml={images[key]} />
    </View>
  );
});

type WheelProps = {
  list: string[];
  value: string;
  onPick: (s: string) => void;
  ink: string;
  soft: string;
  label: string;
};
function Wheel({ list, value, onPick, ink, soft, label }: WheelProps) {
  const ref = useRef<ScrollView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idx = list.indexOf(value);
  const latest = useRef(onPick);
  latest.current = onPick;
  useEffect(() => {
    ref.current?.scrollTo({ y: idx * 40, animated: false });
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [idx]);
  function select(index: number) {
    const n = Math.max(0, Math.min(list.length - 1, index));
    ref.current?.scrollTo({ y: n * 40, animated: false });
    latest.current(list[n]);
  }
  return (
    <View style={{ flex: 1, height: 120 }}>
      <View
        style={{
          position: 'absolute',
          top: 40,
          height: 40,
          width: '100%',
          backgroundColor: soft,
          borderRadius: 15,
        }}
      />
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={40}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const n = Math.round(e.nativeEvent.contentOffset.y / 40);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            if (n !== idx) select(n);
          }, 150);
        }}
        contentContainerStyle={{ paddingVertical: 40 }}
      >
        {list.map((v, i) => (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityLabel={label + ' ' + v}
            onPress={() => select(i)}
            style={{ height: 40, justifyContent: 'center' }}
          >
            <Text
              style={{
                color: ink,
                textAlign: 'center',
                fontFamily: 'Nunito_900Black',
                fontSize: i === idx ? 22 : 17,
                opacity: i === idx ? 1 : 0.45,
              }}
            >
              {v}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
export function ClockWheel({
  time,
  change,
  ink,
  soft,
}: {
  time: string;
  change: (v: string) => void;
  ink: string;
  soft: string;
}) {
  const [h, m] = time.split(':').map(Number);
  const hour = h % 12 || 12,
    pm = h >= 12;
  const update = (hours: number, minutes: number, after: boolean) =>
    change(String((hours % 12) + (after ? 12 : 0)).padStart(2, '0') + ':' + String(minutes).padStart(2, '0'));
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      <Wheel
        label="Hour"
        list={Array.from({ length: 12 }, (_, i) => String(i + 1))}
        value={String(hour)}
        onPick={(v) => update(+v, m, pm)}
        ink={ink}
        soft={soft}
      />
      <Wheel
        label="Minute"
        list={['00', '15', '30', '45']}
        value={String(m).padStart(2, '0')}
        onPick={(v) => update(hour, +v, pm)}
        ink={ink}
        soft={soft}
      />
      <Wheel
        label="Period"
        list={['AM', 'PM']}
        value={pm ? 'PM' : 'AM'}
        onPick={(v) => update(hour, m, v === 'PM')}
        ink={ink}
        soft={soft}
      />
    </View>
  );
}
