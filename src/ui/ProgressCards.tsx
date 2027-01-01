import { useCardPalette } from './useCardPalette';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { ChevronLeft, ChevronRight, Clock, Timer, Leaf, Sparkles, Wind } from 'lucide-react-native';
import { getLevelProgress } from '../domain/progression';
import type { MomentsState } from '../domain/types';
import { DayMark, groupDays } from './PracticeLog';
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

function Sprig({ right = false, flower = false, size = flower ? 53 : 29 }: { right?: boolean; flower?: boolean; size?: number }) {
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

function Lotus({ ink }: { ink: string }) {
  return (
    <SvgXml
                    width={39}
                    height={25}
                    xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 28">
                  <path d="M22 26Q6 15 22 2Q38 15 22 26M16 10L8 6Q5 22 22 26Q39 22 36 6L28 10M8 15H2Q5 28 22 26Q39 28 42 15H36" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/></svg>`}
                  />
  );
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function weekDates(today: string, offset = 0) {
  const sunday = new Date(today + 'T00:00Z');
  sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay() + offset * 7);
  return weekdays.map((_, i) => new Date(sunday.getTime() + i * 86400000).toISOString().slice(0, 10));
}

function WeeklyPractice({ minutes, dark, width, dates, offset, change }: {
  dates: string[]; offset: number; change: (value: number) => void;
  minutes: number[]; dark: boolean; width: number }) {
  const palette = useCardPalette(dark);
  const { ink } = palette;
  const step = Math.max(1, Math.ceil(Math.max(...minutes) / 6));
  const axis = step >= 17 ? 51 : 41;
  const plotHeight = 90;
  const compact = width < 335;
  const label = (value: string, fontSize: number) => (
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: ink, fontSize, fontFamily: 'Nunito_900Black' }}>
      {value}
    </Text>
  );
  return (
    <LinearGradient colors={palette.surface}
      style={{ ...edge, ...glow(palette.accent), padding: 12, paddingBottom: 13 }}>
      <View style={row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week"
          style={{ padding: 9 }} onPress={() => change(offset - 1)}>
          <ChevronLeft color={ink} size={24} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          {label('Weekly Practice', compact ? 17 : 20)}
          {label(weekRange(dates), 13)}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week"
          disabled={offset === 0} accessibilityState={{ disabled: offset === 0 }}
          style={{ padding: 9, opacity: offset === 0 ? 0.3 : 1 }} onPress={() => change(offset + 1)}>
          <ChevronRight color={ink} size={24} />
        </Pressable>
      </View>
      <View style={{ marginLeft: axis, marginTop: 8, height: plotHeight + 21, borderRadius: 12,
        backgroundColor: dark ? '#ffffff12' : '#ffffff70' }}>
        {Array.from({ length: 7 }, (_, i) => (
          <View key={i} style={{ position: 'absolute', bottom: i * plotHeight / 6, left: 0, right: 0,
            height: 1, backgroundColor: dark ? '#ffffff38' : palette.deep + '33' }}>
            <View style={{ position: 'absolute', right: '100%', width: axis, top: -7, paddingRight: 5, alignItems: 'flex-end' }}>
              {label(i * step + ' min', 10)}
            </View>
          </View>
        ))}
        <View style={{ ...row, alignItems: 'flex-end', height: '100%' }}>
          {minutes.map((value, i) => (
            <View key={i} accessible accessibilityLabel={weekdays[i] + ', ' + value + ' minutes'}
              style={{ flex: 1, alignItems: 'center' }}>
              {value > 0 && <>
                <LinearGradient colors={palette.surface}
                  style={{ borderRadius: 12, maxWidth: '98%', paddingHorizontal: 3, paddingVertical: 1, marginBottom: 2 }}>
                  {label(String(value) + (compact || value >= 100 ? '' : ' min'), 10)}
                </LinearGradient>
                <LinearGradient colors={palette.bar}
                  style={{ width: '82%', height: plotHeight * value / (6 * step), borderRadius: 6 }} />
              </>}
              <View style={{ position: 'absolute', top: '100%', paddingTop: 3 }}>
                {label(weekdays[i], compact ? 10 : 12)}
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={{ height: 16 }} />
      <Sprig flower size={30} />
      <Sprig flower right size={30} />
    </LinearGradient>
  );
}

type Props = {
  state: MomentsState;
  today: string;
  dark: boolean;
  width: number;
  still: boolean;
  onStreak: () => void;
  onHistory: () => void;
  onDetails: () => void;
};
export function ProgressCards({ state, today, dark, width, still, onStreak, onHistory, onDetails }: Props) {
  const level = getLevelProgress(state.xp);
  // A fractional threshold is reached at the next whole XP point.
  const target = Math.ceil(level.nextLevelXp);
  const lifetimePercent = level.isMaxLevel ? 100 : 100 * level.currentXp / target;
  const total = level.currentXp.toLocaleString('en-US');
  const xpLabel = level.isMaxLevel
    ? total + ' XP · Max level'
    : total + ' / ' + target.toLocaleString('en-US') + ' XP';
  const palette = useCardPalette(dark);
  const { ink } = palette;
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
  const dates = weekDates(today);
  const panel = {
    ...edge,
    ...glow(palette.accent),
    paddingHorizontal: small ? 14 : 22,
    paddingVertical: 10,
    gap: 6,
  };
  const stats = state.lifetimeStats;
  return (
    <>
      <LinearGradient colors={palette.surface} style={panel}>
        <View style={row}>
          <View style={{ ...row, gap: 4 }}>
            {text('Level ' + level.level, small ? 21 : 25)}
            <Leaf size={20} color="#75bd46" fill="#ace54c" />
            <Sparkles color="#ffbd18" fill="#ffe955" size={17} />
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit
            style={{ flexShrink: 1, marginLeft: 6, fontSize: 15, fontFamily: 'Nunito_900Black', color: ink, textAlign: 'right' }}>
            {xpLabel}
          </Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={level.isMaxLevel ? 'Lifetime XP' : 'Lifetime XP toward Level ' + (level.level + 1)}
          accessibilityValue={{ min: 0, max: target, now: level.currentXp, text: xpLabel }}
          style={{
            ...edge,
            ...glow(palette.accent),
            height: 20,
            backgroundColor: palette.track,
            marginHorizontal: 4,
          }}
        >
          <XP percent={lifetimePercent} still={still} accent={palette.bar[0]} deep={palette.bar[1]} />
        </View>
        <Sprig />
        <Sprig right />
      </LinearGradient>
      <Pressable accessibilityRole="button" accessibilityLabel="View streak" onPress={onStreak}>
        <LinearGradient colors={palette.surface} style={panel}>
          <View style={row}>
            <View style={{ ...row, gap: 5 }}>
              <SvgXml xml={flame} width={42} height={38} />
              {text(state.currentStreak + '-day streak', 22)}
            </View>
            <ChevronRight color={ink} />
          </View>
          <View style={row}>
            {weekdays.map((label, i) => {
              const date = dates[i];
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
      <Pressable accessibilityRole="button" accessibilityHint="View weekly and monthly practice details"
        onPress={onDetails} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
        <LinearGradient
          colors={palette.frame}
          style={{ ...edge, ...glow(palette.accent), padding: small ? 9 : 13 }}
        >
          <View
            style={{
              ...edge,
              backgroundColor: palette.inset,
              paddingHorizontal: small ? 12 : 17,
              paddingBottom: 11,
            }}
          >
            <ChevronRight color={ink} size={22} style={{ position: 'absolute', right: 9, top: 1 }} />
            <View style={{ ...row, alignSelf: 'center', marginTop: -10, marginBottom: 5 }}>
              <View style={{ width: 29, height: 29, transform: [{ rotate: '-50deg' }] }}>
                <Sprig />
              </View>
              <LinearGradient
                colors={palette.surface}
                style={{ ...glow(palette.accent), paddingHorizontal: 23, borderRadius: 22, paddingVertical: 2 }}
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
                  colors={palette.surface}
                  style={{
                    ...edge,
                    ...glow(palette.accent, 7),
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
                    <Lotus ink={ink} />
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
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Practice History" onPress={onHistory}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
        <LinearGradient colors={palette.surface}
          style={{ ...row, ...edge, ...glow(palette.accent), borderRadius: 18, paddingHorizontal: 22, minHeight: 54 }}>
          <View style={{ ...row, gap: 7 }}>
            <Lotus ink={ink} />
            {text('Practice History', small ? 17 : 20)}
          </View>
          <ChevronRight color={ink} size={22} />
          <Sprig />
          <Sprig right />
        </LinearGradient>
      </Pressable>
    </>
  );
}

const months = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function weekRange(dates: string[]) {
  const format = (date: string) => months[Number(date.slice(5, 7)) - 1].slice(0, 3) + ' ' + Number(date.slice(8));
  return format(dates[0]) + ' – ' + format(dates[6]) + ', ' + dates[6].slice(0, 4);
}

function practiceTotals(state: MomentsState, year: string, selectedMonth: number, dates: string[]) {
  // Older saves can contain daily summaries without individual practice records.
  const days = new Map(state.dayActivities.map(day => [day.dateKey, {
    minutes: day.meditationMinutes,
    sessions: day.meditationCount,
    breaths: day.checkInCount ?? day.breathCount,
  }]));
  for (const [date, entries] of groupDays(state)) {
    const total = { minutes: 0, sessions: 0, breaths: 0 };
    for (const entry of entries) {
      if (entry.activityType === 'meditation') {
        total.sessions++;
        total.minutes += entry.validatedDurationMinutes ?? 0;
      } else total.breaths++;
    }
    days.set(date, total);
  }

  const weekly = dates.map(date => days.get(date)?.minutes ?? 0);
  const monthly = months.map(() => 0);
  const month = year + '-' + String(selectedMonth + 1).padStart(2, '0');
  let breaths = 0;
  let sessions = 0;
  for (const [date, day] of days) {
    if (date.slice(0, 4) !== year) continue;
    monthly[Number(date.slice(5, 7)) - 1] += day.minutes;
    if (date.slice(0, 7) === month) {
      breaths += day.breaths;
      sessions += day.sessions;
    }
  }
  const minutes = monthly[selectedMonth];
  const average = sessions ? Number((minutes / sessions).toFixed(1)) : 0;
  return { weekly, monthly, year, minutes, breaths, sessions, average };
}

export function PracticeDetails({ state, today, dark, width }: Pick<Props, 'state' | 'today' | 'dark' | 'width'>) {
  const palette = useCardPalette(dark);
  const [offset, change] = React.useState(0);
  const [selection, selectMonth] = React.useState<number>();
  const selectedMonth = selection ?? Number(today.slice(5, 7)) - 1;
  const year = today.slice(0, 4);
  const dates = React.useMemo(() => weekDates(today, offset), [today, offset]);
  const totals = React.useMemo(() => practiceTotals(state, year, selectedMonth, dates),
    [state, year, selectedMonth, dates]);
  const maxMinutes = Math.max(1, ...totals.monthly);
  const small = width < 330;
  const panel = { ...edge, ...glow(palette.accent, 6), padding: small ? 8 : 11 };
  const bold = { color: palette.ink, fontFamily: 'Nunito_900Black' };
  const icon = { color: palette.ink, size: small ? 23 : 30, strokeWidth: 2.6 };

  function stat(symbol: React.ReactNode, value: string | number, caption: string) {
    return (
      <LinearGradient colors={palette.surface}
        style={{ ...panel, ...row, flex: 1, borderRadius: 17, paddingVertical: 6 }}>
        <View style={{ position: 'absolute', left: 7, top: 6, width: 14, height: 5,
          backgroundColor: '#ffffff88', borderRadius: 6, transform: [{ rotate: '-35deg' }] }} />
        <View style={{ width: small ? 33 : 46, alignItems: 'center' }}>{symbol}</View>
        <View style={{ flex: 1, borderLeftWidth: 1.5, borderColor: palette.accent,
          paddingLeft: small ? 6 : 10, marginLeft: 4 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...bold, fontSize: small ? 16 : 21, lineHeight: 23 }}>{value}</Text>
          {[caption, 'in ' + months[selectedMonth]].map(line => (
            <Text key={line} numberOfLines={1} adjustsFontSizeToFit
              style={{ color: palette.ink, fontFamily: 'Nunito_700Bold', fontSize: small ? 11 : 12, lineHeight: 14, height: 14 }}>
              {line}
            </Text>
          ))}
        </View>
      </LinearGradient>
    );
  }

  return (
    <>
      <WeeklyPractice dates={dates} offset={offset} change={change} minutes={totals.weekly} dark={dark} width={width} />
      <View style={{ flexDirection: 'row', gap: 7 }}>
        {stat(<Wind {...icon} />, totals.breaths, 'breaths')}
        {stat(<Clock {...icon} />, totals.minutes, 'minutes')}
      </View>
      <View style={{ flexDirection: 'row', gap: 7 }}>
        {stat(<Lotus ink={palette.ink} />, totals.sessions, 'sessions')}
        {stat(<Timer {...icon} />, totals.average + (small ? 'm' : ' min'), small ? 'avg. session' : 'average session')}
      </View>
      <LinearGradient colors={palette.surface} style={{ ...panel, gap: 6, paddingBottom: 15 }}>
        <View style={row}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{ ...bold, fontSize: small ? 15 : 18, flex: 1 }}>
            Meditation minutes by month
          </Text>
          <Text style={{ ...bold, color: palette.label, fontSize: 12 }}>{totals.year}</Text>
        </View>
        <View style={{ backgroundColor: palette.inset, borderRadius: 14, padding: 8, gap: 1 }}>
          {months.map((name, index) => {
            const value = totals.monthly[index];
            return (
              <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: index === selectedMonth }}
                onPress={() => selectMonth(index)}
                style={{ ...row, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 8,
                  backgroundColor: index === selectedMonth ? (dark ? '#ffffff30' : '#00000012') : 'transparent' }}
                accessibilityLabel={name + ', ' + value + ' minutes'}>
                <Text style={{ ...bold, fontSize: small ? 12 : 13, lineHeight: 16, width: small ? 74 : 84 }}>{name}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...bold, fontSize: 12, lineHeight: 16, width: 62 }}>{value} min</Text>
                <View style={{ flex: 1, height: 9, backgroundColor: palette.track, borderRadius: 8 }}>
                  <LinearGradient colors={palette.bar} style={{ width: (100 * value / maxMinutes + '%') as `${number}%`,
                    height: '100%', borderRadius: 8 }} />
                </View>
              </Pressable>
            );
          })}
        </View>
        <Sprig flower size={30} />
        <Sprig flower right size={30} />
      </LinearGradient>
    </>
  );
}
