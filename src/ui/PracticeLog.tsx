import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Flower2, Snowflake, Wind } from 'lucide-react-native';
import { companions } from '../../assets/companions/catalog';
import { dateKeyFor } from '../domain/time';
import type { MomentsState } from '../domain/types';

type Props = { state: MomentsState; ink: string; card: string; dark: boolean; today: string };
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const panel = { padding: 16, borderRadius: 24, gap: 12 };
const type = (color: string, fontSize = 15, bold = true) => ({
  fontFamily: bold ? 'Nunito_900Black' : 'Nunito_700Bold', color, fontSize,
});

export function DayMark({ state, date, size = 29 }: { state: MomentsState; date: string; size?: number }) {
  const companion = companions[state.streakCompanions[date]];
  if (companion) return <Image source={companion.expressions.happy} accessibilityLabel={companion.name}
    resizeMode="contain" style={{ width: size, height: size }} />;
  if (state.streakDates.includes(date)) return <Check color="#228453" size={Math.min(20, size)} />;
  if (state.frozenDates.includes(date)) return <Snowflake color="#288dcc" size={Math.min(20, size)} />;
  return null;
}

function Clouds({ top = false, stars = true }: { top?: boolean; stars?: boolean }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0,
    ...(top ? { top: 0 } : { bottom: 0 }), height: 44 }}>
    <SvgXml width="100%" height="100%" xml={`<svg viewBox="0 0 360 44" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <path fill="white" opacity=".36" transform="${top ? 'translate(0 44) scale(1 -1)' : 'translate(0 0)'}"
        d="M0 44V10Q19 6 29 26Q43 17 53 33Q69 29 82 44M360 44V3Q338 3 330 22Q314 17 307 33Q292 29 278 44"/>
      <g opacity="${stars ? 1 : 0}" transform="${top ? 'translate(0 -4)' : 'translate(0 22)'}">
      <path fill="#ffcd62" stroke="white" d="M109 5q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8M292 7q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6"/>
      <path fill="white" d="M84 12l3 4-3 4-3-4zM264 18l2 3-2 3-2-3zM134 16l2 3-2 3-2-3z"/>
      </g>
    </svg>`} />
  </View>;
}

export function StreakSky({ dark }: { dark: boolean }) {
  return <LinearGradient colors={dark ? ['#452573','#281d46'] : ['#dab5ff','#eacfff','#f7ddff']}
    style={{ position: 'absolute', inset: 0 }}>
    <Clouds top stars={false} /><Clouds stars={false} />
  </LinearGradient>;
}

const fire = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs><linearGradient id="heat" x2="0" y2="1"><stop stop-color="#fff687"/><stop offset="1" stop-color="#ffa000"/></linearGradient></defs>
  <ellipse cx="43" cy="93" rx="35" ry="5" fill="#f68830" opacity=".25"/>
  <path d="M43 10C16 22 51 48 25 48Q17 47 18 35C-6 65 20 94 44 91C78 90 83 56 62 38Q44 21 43 10Z" fill="url(#heat)" stroke="#ff6200" stroke-width="8" stroke-linejoin="round"/>
  <path d="M51 75Q60 72 61 64" fill="none" stroke="#ffedb6" stroke-width="8" stroke-linecap="round"/>
  <path d="M67 13l3-9M78 21l8-7M84 32l10-3" stroke="#ff9020" stroke-width="6" stroke-linecap="round"/>
</svg>`;

function Twinkle({ delay }: { delay: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(pulse, { toValue: 1, duration: 430, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 680, useNativeDriver: true, isInteraction: false }),
      Animated.delay(2200 - delay),
    ]));
    loop.start();
    return () => loop.stop();
  }, [delay, pulse]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -5, right: 3, opacity: pulse,
      transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.2] }) }] }}>
      <SvgXml width={13} height={13} xml={'<svg viewBox="0 0 16 16"><path fill="white" stroke="#ffbb29" d="M8 0Q9 7 16 8Q9 9 8 16Q7 9 0 8Q7 7 8 0"/></svg>'} />
    </Animated.View>
  );
}

export function StreakCalendar({ state, ink, dark, today, still }: Props & { still: boolean }) {
  const { width, height } = useWindowDimensions();
  const small = width < 360 || height < 650;
  const scale = Math.min(1.1, width / 390, height / 730);
  const surface = { overflow: 'hidden' as const, borderRadius: 25, borderWidth: 1.5, borderColor: '#ffffff99',
    shadowColor: '#7426b5', shadowOpacity: 0.2, shadowRadius: 5, shadowOffset: {width: 0,height: 3},
    paddingHorizontal: small ? 9 : 15, paddingVertical: small ? 5 : 10 };
  const [offset, setOffset] = useState(0);
  const month = new Date(today.slice(0,7) + '-01T12:00Z');
  month.setUTCMonth(month.getUTCMonth() + offset);
  const prefix = month.toISOString().slice(0,7);
  const start = month.getUTCDay();
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth()+1, 0)).getUTCDate();
  const orange = dark ? '#ffc36b' : '#b44d19';
  const blue = dark ? '#96dbff' : '#1969a1';
  const weeks = Math.ceil((start + length) / 7);
  const key = (day: number) => prefix + '-' + String(day).padStart(2,'0');
  const dates = new Set(state.streakDates);
  const practiced = [...dates].filter(date => date.startsWith(prefix + '-')).length;
  return <>
    <LinearGradient colors={dark ? ['#643549','#422940'] : ['#fff1e8','#ffdecb']}
      style={{ ...surface, ...row, justifyContent: 'center' }}>
      <Clouds stars={false} />
      <SvgXml xml={fire} width={88*scale} height={88*scale} />
      <View style={{ ...row, flexShrink: 1, alignItems: 'baseline' }}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={{ ...type(orange, 62*scale), flexShrink: 1 }}>{state.currentStreak}</Text>
        <Text style={type(ink, 28*scale)}>day streak</Text>
      </View>
    </LinearGradient>
    <LinearGradient colors={dark ? ['#483462','#322345','#49345f'] : ['#e4caff','#fff2ff','#fbeaff','#efd9ff']}
      style={{ ...surface, flexGrow: 1, paddingTop: small ? 6 : 16, paddingBottom: small ? 6 : 20 }}>
      <Clouds top stars={!small} /><Clouds stars={!small} />
      <View style={row}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={type(ink, 24*scale)}>
            {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </Text>
          <Text accessibilityLiveRegion="polite" style={type(ink, 15*scale)}>
            {practiced} {practiced === 1 ? 'day' : 'days'} practiced
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setOffset(offset-1)} style={{ ...center, width: 40, height: 40 }}>
          <ChevronLeft color={ink} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" disabled={!offset} onPress={() => setOffset(offset+1)} style={{ ...center, opacity: offset ? 1 : 0.3, width: 40, height: 40 }}>
          <ChevronRight color={ink} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', marginTop: small ? 4 : 10 }}>
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day =>
          <Text key={day} style={{ ...type(ink, 16*scale), textAlign: 'center', flex: 1 }}>{day}</Text>)}
      </View>
      {Array.from({length: weeks}, (_, week) =>
        <View key={week} style={{ flexDirection: 'row', flex: 1, minHeight: small ? 23 : 29, alignItems: 'center' }}>
          {Array.from({length: 7}, (_, col) => {
            const day = week*7 + col - start + 1;
            if (day < 1 || day > length) return <View key={col} style={{flex: 1}} />;
            const date = key(day);
            const active = dates.has(date);
            const frozen = state.frozenDates.includes(date);
            const left = active && col > 0 && dates.has(key(day-1)) ? 0 : 20;
            const right = active && col < 6 && dates.has(key(day+1)) ? 0 : 20;
            const friend = state.streakCompanions[date];
            return <LinearGradient key={col} colors={active ? ['#ffdc63','#ffac36','#ff8925','#ffbf3d'] : frozen ? ['#e1faff','#97d4ff'] : ['transparent','transparent']}
              style={{flex: 1, height: '92%', maxHeight: 34, borderTopLeftRadius: left, borderBottomLeftRadius: left,
                borderTopRightRadius: right, borderBottomRightRadius: right,
                ...(active && { borderColor: '#ffe892', borderTopWidth: 2, borderBottomWidth: 2,
                  borderLeftWidth: left ? 2 : 0, borderRightWidth: right ? 2 : 0 }) }}>
              {active && <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: left ? 7 : 0,
                right: right ? 7 : 0, height: 3, borderRadius: 2, backgroundColor: '#ffffff69' }} />}
              {active && !still && (left || day % 3 === 0) ? <Twinkle delay={(day * 743) % 2100} /> : null}
              <View style={{ ...center, flex: 1, flexDirection: 'row', borderRadius: 20,
                borderWidth: date === today ? 2 : 0, borderColor: '#cb5200' }}>
                {frozen ? <Snowflake size={14*scale} color="#0669b1" /> :
                  active && friend && <DayMark date={date} state={state} size={(small ? 11 : 14)*scale} />}
                <Text style={type(active || frozen ? '#301537' : ink, (active && friend ? 15 : 17)*scale)}>{day}</Text>
              </View>
            </LinearGradient>;
          })}
        </View>)}
    </LinearGradient>
    <LinearGradient colors={dark ? ['#37335a','#1d3954'] : ['#f4f3ff','#d4e6ff']} style={surface}>
      <View style={row}>
        <Text style={{ ...type(ink, 21*scale), flex: 1 }}>Streak freezes</Text>
        {[0,1,2].map(i => <View key={i} style={{padding: 4, borderRadius: 20, backgroundColor: '#94daff55',
          borderWidth: 1, borderColor: '#ffffffbb', opacity: i < state.streakFreezeInventory ? 1 : 0.35}}>
          <Snowflake size={19*scale} color={blue} />
        </View>)}
        <Text style={type(blue, 21*scale)}>{state.streakFreezeInventory}/3</Text>
      </View>
      <Text style={type(ink, 14*scale, false)}>Earn 1 per level, every 5 meditations, or on your 3rd meditation day each week (Sun–Sat).</Text>
    </LinearGradient>
  </>;
}

export function groupDays(state: MomentsState) {
  const groups = new Map<string, MomentsState['activityRecords']>();
  const dates = new Map([...state.meditationSessions, ...state.breathAttempts].map(a => [a.id,a.dateKey]));
  for (const activity of state.activityRecords) {
    const key = dates.get(activity.sourceId) ?? dateKeyFor(new Date(activity.completedAt), state.timeZone);
    const entries = groups.get(key) ?? [];
    entries.push(activity);
    groups.set(key, entries);
  }
  return [...groups].sort(([a],[b]) => b.localeCompare(a));
}

export function PracticeHistory({ state, ink, card, dark, today }: Props) {
  const groups = useMemo(() => groupDays(state), [state]);
  const [open, setOpen] = useState<string[]>([]);
  const green = dark ? '#93ecc0' : '#217450';
  return <>
    {!groups.length && <Text style={{ ...type(ink, 16), textAlign: 'center' }}>Your first breath or meditation will appear here.</Text>}
    {groups.map(([date, entries]) => {
      const expanded = open.includes(date);
      const minutes = entries.reduce((n,a) => n + (a.validatedDurationMinutes ?? 0),0);
      const xp = entries.reduce((n,a) => n + a.xpAwarded,0);
      const title = date === today ? 'Today' : new Date(date+'T12:00Z').toLocaleDateString('en-US',
        { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
      return <View key={date} style={{ ...panel, backgroundColor: card }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() =>
          setOpen(expanded ? open.filter(d => d !== date) : [...open,date])}>
          <View style={row}>
            <DayMark state={state} date={date} size={34} />
            <Text style={{ ...type(ink, 17), flex: 1 }}>{title}</Text>
            <ChevronDown size={20} color={ink} style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }} />
          </View>
          <View style={{ ...row, marginTop: 8, justifyContent: 'space-between' }}>
            <Text style={type(ink,14,false)}>{minutes} min · {entries.length} {entries.length === 1 ? 'practice' : 'practices'}</Text>
            <Text style={type(green,15)}>+{xp} XP</Text>
          </View>
        </Pressable>
        {expanded && entries.map(a => <View key={a.id} style={{ ...row, borderTopWidth: 1, borderColor: ink+'25', paddingTop: 10 }}>
          {a.activityType === 'meditation' ? <Flower2 color={green} /> : <Wind color={green} />}
          <View style={{ flex: 1 }}>
            <Text style={type(ink)}>{a.activityType === 'meditation' ? a.validatedDurationMinutes + ' min meditation' : 'Guided breath'}</Text>
            <Text style={type(ink,13,false)}>{new Date(a.completedAt).toLocaleTimeString(undefined,{ timeZone: state.timeZone, hour:'numeric', minute:'2-digit' })}</Text>
          </View>
          <Text style={type(green,14)}>+{a.xpAwarded} XP</Text>
        </View>)}
      </View>;
    })}
  </>;
}
