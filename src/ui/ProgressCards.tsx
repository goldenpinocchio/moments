import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { ChevronRight, Clock, Leaf, Sparkles, Wind } from 'lucide-react-native';
import { getLevelProgress } from '../domain/progression';
import type { MomentsState } from '../domain/types';
import { DayMark } from './PracticeLog';
import { XP } from './delight';

const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } as const;
const edge = { borderWidth: 2, borderColor: '#ffffffcc', borderRadius: 23 };
const glow = (shadowColor: string, shadowRadius = 10) => ({
  shadowColor,
  shadowRadius,
  shadowOpacity: 0.65,
  shadowOffset: { width: 0, height: 3 },
  elevation: 5,
});
const flame = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 44">
  <defs><linearGradient id="fire" x2="0" y2="1"><stop stop-color="#ff6c06"/><stop offset="1" stop-color="#ffdf47"/></linearGradient></defs>
  <path fill="url(#fire)" stroke="#ff840c" stroke-width="2" d="M20 5C11 9 18 23 10 20L8 14C-7 41 26 49 32 32Q35 25 28 17Q27 25 24 19Q20 13 20 5Z"/>
  <path d="M10 28q2-5 5 0m6 0q2-5 5 0m-11 3q3 4 6 0" fill="none" stroke="#472040" stroke-width="2" stroke-linecap="round"/>
  <path d="M29 10l3-8m2 12 7-6m-4 11 9-2" stroke="#ffab12" stroke-width="3" stroke-linecap="round"/></svg>`;

function Sprig({ right = false, flower = false }: { right?: boolean; flower?: boolean }) {
  const size = flower ? 53 : 29;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 1,
        ...(right ? { right: 0 } : { left: 0 }),
        transform: [{ scaleX: right ? -1 : 1 }],
      }}
    >
      <SvgXml
        width={size}
        height={size}
        xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
      <defs><linearGradient id="green" x2=".4" y2="1"><stop stop-color="#ddff56"/><stop offset="1" stop-color="#45af2a"/></linearGradient>
      <radialGradient id="pink"><stop stop-color="#fff9eb"/><stop offset="1" stop-color="#ff93ba"/></radialGradient></defs>
      <g fill="url(#green)"><path d="M28 53Q6 33 12 4Q29 11 28 53M28 54Q24 27 37 21Q44 37 28 54M29 55Q3 58 3 27Q18 28 29 55M28 55Q43 35 58 51Q52 60 28 55"/></g>
      ${flower ? `<g fill="url(#pink)">${[0, 72, 144, 216, 288].map((a) => '<ellipse cx="28" cy="34" rx="5.6" ry="8" transform="rotate(' + a + ' 28 42)"/>').join('')}</g><circle cx="28" cy="42" r="4" fill="#ffc42a"/>` : '<path fill="#fff584" d="M45 7l3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/>'}
    </svg>`}
      />
    </View>
  );
}

type Props = {
  state: MomentsState;
  today: string;
  dark: boolean;
  width: number;
  still: boolean;
  onStreak: () => void;
};
export function ProgressCards({ state, today, dark, width, still, onStreak }: Props) {
  const level = getLevelProgress(state.xp);
  const ink = dark ? '#fff9ff' : '#35153e';
  const small = width < 320;
  const text = (value: string | number, size: number) => (
    <Text
      adjustsFontSizeToFit
      numberOfLines={1}
      style={{ fontSize: size, fontFamily: 'Nunito_900Black', color: ink, textAlign: 'center' }}
    >
      {value}
    </Text>
  );
  const monday = new Date(today + 'T00:00Z');
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const mint: [string, string, string] = dark
    ? ['#314e57', '#372e52', '#2b5260']
    : ['#d7fff0ef', '#c2f4eee8', '#abefdfe8'];
  const panel = {
    ...edge,
    ...glow('#4adac2'),
    paddingHorizontal: small ? 14 : 22,
    paddingVertical: 10,
    gap: 6,
  };
  const stats = state.lifetimeStats;
  return (
    <>
      <LinearGradient colors={mint} style={panel}>
        <View style={row}>
          <View style={{ ...row, gap: 4 }}>
            {text('Level ' + level.level, small ? 21 : 25)}
            <Leaf size={20} color="#75bd46" fill="#ace54c" />
            <Sparkles color="#ffbd18" fill="#ffe955" size={17} />
          </View>
          {text(
            level.isMaxLevel
              ? 'Max level'
              : level.xpIntoLevel + '/' + (level.nextLevelXp - level.currentLevelXp) + ' XP',
            15,
          )}
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(level.progressPercent) }}
          style={{
            ...edge,
            ...glow('#ffed94'),
            height: 20,
            backgroundColor: dark ? '#2a213a' : '#eee3d6',
            marginHorizontal: 4,
          }}
        >
          <XP percent={level.progressPercent} still={still} accent="#b5ee74" deep="#22a566" />
        </View>
        <Sprig />
        <Sprig right />
      </LinearGradient>
      <Pressable accessibilityRole="button" accessibilityLabel="View streak" onPress={onStreak}>
        <LinearGradient colors={mint} style={panel}>
          <View style={row}>
            <View style={{ ...row, gap: 5 }}>
              <SvgXml xml={flame} width={42} height={38} />
              {text(state.currentStreak + '-day streak', 22)}
            </View>
            <ChevronRight color={ink} />
          </View>
          <View style={row}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => {
              const date = new Date(monday.getTime() + i * 86400000).toISOString().slice(0, 10);
              const size = small ? 27 : 31;
              return (
                <View key={date} style={{ alignItems: 'center', gap: 4 }}>
                  {text(label, small ? 12 : 14)}
                  <View
                    style={{
                      width: size,
                      height: size,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: state.streakDates.includes(date)
                        ? '#ffe49c'
                        : dark
                          ? '#ffffff33'
                          : '#ffffffed',
                    }}
                  >
                    <DayMark state={state} date={date} size={size - 2} />
                  </View>
                </View>
              );
            })}
          </View>
          <Sprig />
          <Sprig right />
        </LinearGradient>
      </Pressable>
      <LinearGradient
        colors={dark ? ['#387882', '#31536d'] : ['#b0f6ff', '#76e6f3']}
        style={{ ...edge, ...glow('#3dcde1'), borderColor: '#aaf6ff', padding: small ? 9 : 13 }}
      >
        <View
          style={{
            ...edge,
            backgroundColor: dark ? '#322e50' : '#f7f9f2',
            paddingHorizontal: small ? 12 : 17,
            paddingBottom: 11,
          }}
        >
          <View style={{ ...row, alignSelf: 'center', marginTop: -10, marginBottom: 5 }}>
            <View style={{ width: 29, height: 29, transform: [{ rotate: '-50deg' }] }}>
              <Sprig />
            </View>
            <LinearGradient
              colors={dark ? ['#604673', '#423256'] : ['#fffef9', '#fff0c8']}
              style={{ ...glow('#64c8b9'), paddingHorizontal: 23, borderRadius: 22, paddingVertical: 2 }}
            >
              {text('All-time', 21)}
            </LinearGradient>
            <View style={{ width: 29, height: 29, transform: [{ rotate: '50deg' }] }}>
              <Sprig right />
            </View>
          </View>
          <View style={{ ...row, gap: 5 }}>
            {[stats.meditationMinutes, stats.meditationSessions, stats.checkIns].map((n, i) => (
              <LinearGradient
                key={i}
                colors={dark ? ['#295779', '#294550'] : ['#aff4ff', '#dafbed', '#a3ecf4']}
                style={{
                  ...edge,
                  ...glow('#48c6cf', 7),
                  borderRadius: 18,
                  alignItems: 'center',
                  flex: 1,
                  paddingVertical: 7,
                }}
              >
                <View
                  style={{
                    position: 'absolute',
                    top: 4,
                    left: 6,
                    width: 19,
                    height: 6,
                    borderRadius: 10,
                    backgroundColor: '#ffffff88',
                    transform: [{ rotate: '-34deg' }],
                  }}
                />
                {i === 0 ? (
                  <Clock color={ink} size={25} strokeWidth={2.8} />
                ) : i === 2 ? (
                  <Wind color={ink} size={25} strokeWidth={2.8} />
                ) : (
                  <SvgXml
                    width={39}
                    height={25}
                    xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 28">
                  <path d="M22 26Q6 15 22 2Q38 15 22 26M16 10L8 6Q5 22 22 26Q39 22 36 6L28 10M8 15H2Q5 28 22 26Q39 28 42 15H36" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/></svg>`}
                  />
                )}
                {text(n, 22)}
                {text(['minutes', 'sessions', 'breaths'][i], small ? 12 : 14)}
              </LinearGradient>
            ))}
          </View>
        </View>
        <Sprig flower />
        <Sprig flower right />
      </LinearGradient>
    </>
  );
}
