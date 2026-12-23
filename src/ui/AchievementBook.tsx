import React, { useState } from 'react';
import { Image, View, Pressable, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, LockKeyhole, BookOpen, Star, Sparkles } from 'lucide-react-native';
import { catalog } from '../domain/achievements';
import { Badge } from './Details';
import { XP } from './delight';
import { scenery } from './scenery';
import {
  companions,
  type CompanionId,
} from '../../assets/companions/catalog';

const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const motifs: Record<string, string> = {
  'a-familiar-face': 'lily',
  'making-friends': 'mochi',
  'hello-darkness': 'luna',
  'let-there-be-light': 'sol',
  'night-owl': 'luna',
  'chasing-sunsets': 'golden',
  'tend-the-flame': 'ember',
  'eternal-flame': 'ember',
};
export function AchievementBook({
  won,
  id,
  dark,
  still,
  ink,
  accent,
  deep,
  width,
}: {
  won: ReadonlySet<string>;
  id: CompanionId;
  dark: boolean;
  still: boolean;
  ink: string;
  accent: string;
  deep: string;
  width: number;
}) {
  const [locked, filter] = useState(false);
  const earned = catalog.filter((a) => won.has(a.id));
  const percent = (100 * earned.length) / catalog.length;
  const items = locked ? catalog.filter((a) => !won.has(a.id)) : earned;
  const paper = dark ? '#362d48' : '#fffaf0',
    edge = dark ? '#ffffff40' : '#ffffffdb',
    green = '#39762d';
  const panel = {
    borderRadius: 22,
    backgroundColor: paper,
    borderWidth: 2,
    borderColor: edge,
    shadowColor: '#37233e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  } as const;
  const small = width < 330;
  const text = (value: string, size: number, bold = true, color = ink) => (
    <Text
      style={{
        color,
        fontFamily: bold ? 'Nunito_900Black' : 'Nunito_700Bold',
        fontSize: size,
        lineHeight: Math.ceil(size * 1.2),
      }}
    >
      {value}
    </Text>
  );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: 'center', gap: 3 }}>
        {text('Achievements', small ? 30 : 35)}
        {text('Milestones that celebrate your progress', small ? 13 : 15, false)}
      </View>
      <View style={{ ...row, marginVertical: 4 }}>
        <View style={{ ...panel, ...row, flex: 1, padding: 9, borderRadius: 28 }}>
          <View
            style={{
              backgroundColor: '#ffe4a6',
              borderRadius: 26,
              width: 45,
              height: 45,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BookOpen size={32} color="#92551b" fill="#fff8d6" />
            <Star size={16} color="#de8824" fill="#ffcb38" style={{ position: 'absolute' }} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            {text(earned.length + ' of ' + catalog.length + ' Earned', small ? 16 : 19)}
            <View style={row}>
              <View
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: catalog.length, now: earned.length }}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  height: 11,
                  backgroundColor: dark ? '#221830' : '#dedeca',
                  overflow: 'hidden',
                }}
              >
                <XP percent={percent} accent={accent} deep={deep} still={still} />
              </View>
              {text(Math.round(percent) + '%', 13)}
            </View>
          </View>
        </View>
        <Image
          source={companions[id].expressions.celebrating}
          resizeMode="contain"
          style={{ width: width * 0.21, height: width * 0.21 }}
        />
      </View>
      <View style={{ ...panel, ...row, padding: 4, borderRadius: 30, gap: 2 }}>
        {[false, true].map((isLocked) => {
          const active = locked === isLocked;
          const Icon = isLocked ? LockKeyhole : Check;
          const color = active ? '#23361c' : ink;
          const title = isLocked ? 'Locked' : 'Unlocked';
          return (
            <Pressable
              key={title}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected: active }}
              onPress={() => filter(isLocked)}
              style={{ flex: 1 }}
            >
              <LinearGradient
                colors={active ? ['#e0f78f', '#b2dd68'] : [paper, paper]}
                style={{ ...row, gap: 5, minHeight: 42, borderRadius: 24, justifyContent: 'center' }}
              >
                <Icon color={color} size={17} strokeWidth={3} />
                {text(
                  title + ' (' + (isLocked ? catalog.length - earned.length : earned.length) + ')',
                  small ? 13 : 15,
                  true,
                  color,
                )}
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
      {items.map((a, index) => {
        const secret = locked && a.hidden;
        const friend = a.id.startsWith('companion-') ? (a.id.slice(10) as CompanionId) : undefined;
        const art = friend ?? motifs[a.id] ?? Object.keys(companions)[index % 15];
        const Mark = locked ? LockKeyhole : Check;
        const size = small ? 43 : 54;
        return (
          <View key={a.id} style={{ ...panel, overflow: 'hidden' }}>
            {!secret && (
              <>
                <Image
                  source={scenery[art]}
                  resizeMode="cover"
                  style={{
                    position: 'absolute',
                    width: '63%',
                    height: '100%',
                    right: 0,
                    opacity: dark ? 0.55 : 0.9,
                  }}
                />
                <LinearGradient
                  colors={[paper, paper, paper + '00']}
                  locations={[0, 0.54, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </>
            )}
            <View style={{ ...row, padding: 9 }}>
              {secret ? (
                <View style={{ width: size, alignItems: 'center' }}>
                  <Sparkles color={ink} size={29} />
                </View>
              ) : (
                <Badge id={a.id} size={size} locked={locked} />
              )}
              <View style={{ flex: 1, gap: 2, paddingRight: 4 }}>
                {text(secret ? 'Hidden achievement' : a.title, small ? 15 : 17)}
                {text(secret ? 'Keep practicing to discover it.' : a.hint, 13, false)}
                {!secret && (
                  <View
                    style={{
                      ...row,
                      gap: 4,
                      alignSelf: 'flex-start',
                      backgroundColor: friend ? '#e0f4b6' : '#ffe5aa',
                      borderRadius: 16,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    }}
                  >
                    {!friend && <Star size={12} color="#bc681a" fill="#ffc135" />}
                    {text(
                      friend ? companions[friend].name + ' · Companion' : '+' + a.xp + ' XP',
                      12,
                      true,
                      friend ? '#29531e' : '#7e390d',
                    )}
                  </View>
                )}
              </View>
              <View
                style={{
                  backgroundColor: locked ? '#696179' : green,
                  padding: 5,
                  borderRadius: 18,
                  borderWidth: 2,
                  borderColor: '#fff',
                }}
              >
                <Mark size={15} strokeWidth={3} color="white" />
              </View>
            </View>
          </View>
        );
      })}
      {!items.length &&
        text(locked ? 'Every achievement unlocked!' : 'Your first achievement is waiting.', 16)}
      {text('Badge artwork adapted from Twemoji · CC BY 4.0', 12, false)}
    </View>
  );
}
