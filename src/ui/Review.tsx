// Isolated visual fixture. Never mounts the app repository or awards real progress.
import React, { useState, useRef } from 'react';
import { View, ScrollView, Text, Pressable, useWindowDimensions, Linking } from 'react-native';
import { useFonts, Nunito_700Bold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { useReducedMotion } from 'react-native-reanimated';
import { Rewards } from './Rewards';
import { Panorama } from './Panorama';
import { banners } from '../domain/banners';
import {
  companions,
  type CompanionId,
} from '../../assets/companions/catalog';
import type { Receipt } from '../domain/rewards';
import { getLevelFromXp } from '../domain/progression';
const example: Receipt = {
  source: 'review',
  beforeXP: 183,
  afterXP: 260,
  beforeMinutes: 4,
  afterMinutes: 5,
  breath: false,
  index: 0,
  stages: [
    { kind: 'complete' },
    { kind: 'level', before: getLevelFromXp(183), after: getLevelFromXp(260), xp: 260 },
    { kind: 'friend', id: 'sol' },
    { kind: 'friend', id: 'luna' },
    { kind: 'badges', ids: ['a-familiar-face'], bonus: 22 },
  ],
};
export function Review() {
  const [fonts, error] = useFonts({ Nunito_700Bold, Nunito_900Black });
  const width = Math.min(420, useWindowDimensions().width);
  const scroll = useRef<ScrollView>(null);
  const [index, set] = useState(-1);
  const [focus, choose] = useState(0);
  const [id, equip] = useState<CompanionId>('lily');
  const [paused, pause] = useState(false);
  const still = useReducedMotion() || paused;
  const ink = '#531331';
  const b = banners[focus];
  const label = (s: string, n = 15) => (
    <Text style={{ fontFamily: 'Nunito_900Black', textAlign: 'center', fontSize: n, color: ink }}>{s}</Text>
  );
  const control = (title: string, act: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={act}
      style={{ backgroundColor: '#f2e5fc', borderRadius: 20, paddingVertical: 9, paddingHorizontal: 12 }}
    >
      {label(title, 14)}
    </Pressable>
  );
  const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', gap: 5 } as const;
  if (!fonts && !error) return null;
  return (
    <View style={{ flex: 1, backgroundColor: '#eee6de', alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width,
          maxHeight: 920,
          flex: 1,
          backgroundColor: index < 0 ? '#fff7ee' : '#faebfc',
          borderRadius: 24,
          overflow: 'hidden',
        }}
      >
        <View style={{ ...row, padding: 8, backgroundColor: '#fff8f0' }}>
          {control('Banners', () => set(-1))}
          {control('Rewards', () => {
            equip('lily');
            set(0);
          })}
          {control(paused ? 'Play' : 'Pause', () => pause(!paused))}
        </View>
        {label('Preview only · Sample rewards · Nothing saved', 13)}
        <ScrollView ref={scroll} key={index} contentContainerStyle={{ padding: 20, gap: 12, flexGrow: 1 }}>
          {index < 0 ? (
            <>
              {label('Companion Banners', 28)}
              <View style={{ borderRadius: 24, overflow: 'hidden' }}>
                <Panorama key={b.id} banner={b} width={width - 40} still={still} />
              </View>
              {label(b.name, 22)}
              {label(b.cast.map((c) => companions[c].name).join(' + '))}
              <View style={row}>
                {control('‹ Previous', () => choose((focus + 24) % 25))}
                {label(focus + 1 + ' / 25')}
                {control('Next ›', () => choose((focus + 1) % 25))}
              </View>
              {['Individual', 'Special duos'].map((name, i) => (
                <View key={name} style={{ gap: 6 }}>
                  {label(name, 19)}
                  {banners.map((item, n) =>
                    item.cast.length !== i + 1 ? null : (
                      <Pressable
                        accessibilityRole="button"
                        key={item.id}
                        onPress={() => {
                          choose(n);
                          scroll.current?.scrollTo({ y: 0, animated: !still });
                        }}
                        style={{
                          ...row,
                          justifyContent: 'flex-start',
                          backgroundColor: n === focus ? '#e6efca' : '#fff0e6',
                          borderRadius: 15,
                          overflow: 'hidden',
                        }}
                      >
                        <Panorama banner={item} width={105} still />
                        {label(item.name, 13)}
                      </Pressable>
                    ),
                  )}
                </View>
              ))}
            </>
          ) : (
            <Rewards
              receipt={{ ...example, index }}
              id={id}
              still={still}
              width={width}
              dark={false}
              ink={ink}
              accent={companions[id].accent}
              deep="#617935"
              onNext={(use) => {
                const stage = example.stages[index];
                if (use && stage.kind === 'friend') equip(stage.id);
                set(index + 1 === example.stages.length ? -1 : index + 1);
              }}
            />
          )}
        </ScrollView>
      </View>
    </View>
  );
}
