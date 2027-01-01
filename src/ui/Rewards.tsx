import { matchingChime } from './chimes';
import { GlowButton } from './GlowButton';
import { Pop } from './RewardMotion';
import React, { useState, useEffect } from 'react';
import { palette } from './Atmosphere';
import { scenery } from './scenery';
import { View, Text, Image, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import A, { useAnimatedStyle, FadeInDown, ZoomIn, type SharedValue } from 'react-native-reanimated';
import { Clock, Wind, Star, Sparkle, Check } from 'lucide-react-native';
import {
  companions,
  type CompanionId,
} from '../../assets/companions/catalog';
import { getLevelProgress } from '../domain/progression';
import { catalog } from '../domain/achievements';
import { banners, bios, type Banner } from '../domain/banners';
import type { Receipt } from '../domain/rewards';
import { Badge } from './Details';
import { Panorama, useCycle } from './Panorama';
import { XP } from './delight';
function useCount(from: number, to: number, still: boolean, delay = 0) {
  const [v, update] = useState(still ? to : from);
  useEffect(() => {
    if (still || from === to) {
      update(to);
      return;
    }
    const start = Date.now() + delay;
    const t = setInterval(() => {
      const p = Math.min(1, Math.max(0, (Date.now() - start) / 950));
      update(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
      if (p === 1) clearInterval(t);
    }, 40);
    return () => clearInterval(t);
  }, [from, to, delay, still]);
  return v;
}
function Dust({ i, phase, burst }: { i: number; phase: SharedValue<number>; burst: boolean }) {
  const style = useAnimatedStyle(() => {
    const p = (phase.value * 2 + (burst ? (i % 4) * 0.028 : i * 0.23)) % 1;
    return {
      opacity: Math.sin(p * Math.PI),
      transform: [
        { translateY: burst ? 220 * p : -55 * p },
        { translateX: 16 * Math.sin(i + p * 6.28) },
        { rotate: p * 300 + 'deg' },
      ],
    };
  });
  return (
    <A.View
      style={[
        {
          position: 'absolute',
          top: burst ? 20 : 30 + ((i * 71) % 375),
          left: (6 + ((i * 37) % 86) + '%') as `${number}%`,
        },
        style,
      ]}
    >
      <Sparkle size={10 + (i % 5) * 3} fill={['#ffd681', '#fa9fac', '#acde83'][i % 3]} color="#fff5cb" />
    </A.View>
  );
}
type Props = {
  banner?: Banner;
  receipt: Receipt;
  id: CompanionId;
  still: boolean;
  dark: boolean;
  ink: string;
  accent: string;
  deep: string;
  width: number;
  onNext: (use: boolean) => void;
};
export function Rewards({ banner, receipt: r, id, still, dark, ink, accent, deep, width, onNext }: Props) {
  const stage = r.stages[r.index];
  const { height } = useWindowDimensions();
  const compact = stage.kind === 'collection' && (height < 720 || width < 360 || stage.duos.length > 0);
  const previewHeight = Math.min((width - 68) / 3, height * (compact ? 0.14 : 0.19));
  const reveal = stage.kind === 'friend' || stage.kind === 'collection';
  const subject = reveal ? stage.id : id;
  const b = banner && !reveal ? banner : banners.find((b) => b.id === subject)!;
  const phase = useCycle(still);
  const complete = stage.kind === 'complete',
    level = stage.kind === 'level';
  const gain = r.afterXP - r.beforeXP,
    mins = r.afterMinutes - r.beforeMinutes;
  const valid = r.breath || mins > 0;
  const xp = useCount(0, gain, still || !complete),
    total = useCount(r.beforeXP, r.afterXP, still || !complete, 750);
  const duration = useCount(r.beforeMinutes, r.afterMinutes, still || !complete, 750);
  const number = useCount(level ? stage.before : 0, level ? stage.after : 0, still, 380);
  const progress = getLevelProgress(level ? stage.xp : total);
  const label = (s: React.ReactNode, size = 18, heavy = true, color = ink) => (
    <Text
      style={{
        textAlign: 'center',
        fontSize: size,
        color,
        fontFamily: heavy ? 'Nunito_900Black' : 'Nunito_700Bold',
        lineHeight: Math.ceil(size * 1.15),
      }}
    >
      {s}
    </Text>
  );
  const card = {
    borderRadius: 22,
    backgroundColor: dark ? '#524366ec' : '#fff9f1ed',
    padding: 14,
    gap: 7,
    shadowColor: '#782956',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  };
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
  } as const;
  const button = (title: string, use: boolean, primary = true) => (
    <GlowButton
      label={title}
      onPress={() => onNext(use)}
      glass={!primary}
      still={still}
      dark={dark}
      accent={accent}
      deep={deep}
    >
      {label(title, 21, true, primary ? 'white' : ink)}
    </GlowButton>
  );
  return (
    <A.View
      entering={still ? undefined : FadeInDown.duration(360)}
      style={{ gap: compact ? 6 : 16, flexGrow: 1, justifyContent: 'space-evenly' }}
    >
      {!still && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, width: '100%', height: 500 }}>
          {Array.from({ length: level ? 24 : 12 }, (_, i) => (
            <Dust i={i} key={i} phase={phase} burst={level} />
          ))}
        </View>
      )}
      {!compact && label('Moments', 26)}
      {stage.kind === 'friend' && label('New Companion Unlocked!', 30)}
      {level && label('Level up!', 39)}
      {stage.kind === 'badges' &&
        label(stage.ids.length === 1 ? 'Badge unlocked!' : 'Badges unlocked!', 31)}
      {stage.kind !== 'badges' && stage.kind !== 'collection' && (
        <A.View
          entering={still ? undefined : ZoomIn.duration(470)}
          style={{ marginHorizontal: -20, overflow: 'hidden', alignItems: 'center', borderRadius: 36 }}
        >
          <Panorama
            width={b.cast.length > 1 ? width - 40 : width * 1.6}
            banner={b}
            visitor={subject}
            still={still}
            celebrate={!complete || valid}
            reveal={stage.kind === 'friend'}
          />
        </A.View>
      )}
      {complete && (
        <>
          {valid && (
            <View
              style={{
                alignSelf: 'center',
                backgroundColor: '#499f50',
                borderRadius: 30,
                padding: 7,
                borderWidth: 2,
                borderColor: 'white',
                shadowColor: '#95e854',
                shadowOpacity: 1,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 0 },
              }}
            >
              <Check size={26} color="white" strokeWidth={3} />
            </View>
          )}
          {label(r.breath ? 'A breath for you!' : valid ? 'Meditation complete!' : 'Session ended', 30)}
          {valid ? (
            <View style={card}>
              <View style={row}>
                <Star size={28} color="#eda042" fill="#ffce62" />
                <Pop still={still || !gain} delay={640}>
                  <LinearGradient
                    colors={dark ? ['#795224', '#61385a'] : ['#fff5c0', '#ffdd93']}
                    style={{
                      borderRadius: 18,
                      paddingHorizontal: 11,
                      paddingVertical: 4,
                      shadowColor: '#ffc653',
                      shadowOffset: { width: 0, height: 0 },
                      shadowRadius: 10,
                      shadowOpacity: 0.76,
                    }}
                  >
                    {label('+' + xp + ' XP', 21, true, dark ? '#ffefba' : '#7a3e0e')}
                  </LinearGradient>
                </Pop>
                {label(total.toLocaleString() + ' total', 16, false)}
              </View>
              <View style={row}>
                {r.breath ? <Wind color={ink} /> : <Clock color={ink} />}
                {label(r.breath ? '1 guided breath' : '+' + mins + ' min', 21)}
                {!r.breath && label(duration.toLocaleString() + ' total', 16, false)}
              </View>
              {gain === 0 && label('Practice saved. XP is on cooldown.', 14, false)}
            </View>
          ) : (
            label('Meditate for at least one active minute to log a session.', 17, false)
          )}
        </>
      )}
      {level && (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <Pop still={still} distance={135} delay={480}>
            <LinearGradient
              colors={['#9a62bf', '#782951']}
              style={{
                width: 113,
                height: 113,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 41,
                borderWidth: 6,
                borderColor: '#ffcc66',
              }}
            >
              {label('Level', 17, true, 'white')}
              {label(number, 48, true, 'white')}
            </LinearGradient>
          </Pop>
          {label('You reached Level ' + stage.after + '!', 23)}
        </View>
      )}
      {(level || (complete && valid)) && (
        <View style={card}>
          <View style={row}>
            {label('Level ' + progress.level, 18)}
            {label(
              progress.isMaxLevel
                ? 'Max level'
                : Math.floor(progress.xpIntoLevel) +
                    ' / ' +
                    Math.ceil(progress.nextLevelXp - progress.currentLevelXp) +
                    ' XP',
              15,
              false,
            )}
          </View>
          <View style={{ height: 18, borderRadius: 18, backgroundColor: '#ddc9c66b' }}>
            <XP still={still || complete} percent={progress.progressPercent} accent={accent} deep={deep} />
          </View>
        </View>
      )}
      {stage.kind === 'friend' && (
        <>
          <Pop still={still} distance={107} delay={740}>
            {label(companions[stage.id].name, 38)}
          </Pop>
          <View style={card}>
            {label(bios[stage.id], 18, false)}
          </View>
          {button('Equip ' + companions[stage.id].name + ' Now', true)}
        </>
      )}
      {stage.kind === 'collection' && (
        <>
          {label('Banner unlocked!', compact ? 25 : 29)}
          <View style={{ ...card, alignItems: 'center', gap: compact ? 5 : 12, padding: compact ? 9 : 14 }}>
            <Image source={scenery[b.id]} resizeMode="cover" style={{ width: '100%', height: previewHeight, borderRadius: 16 }} />
            {label(b.name, 23)}
            {(stage.id==='lily'||matchingChime(stage.id)) && (
              <View style={{ backgroundColor: dark ? '#45325d' : '#ffefc5', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 5 }}>
                {label('♫  ' + (stage.id==='lily'?'Namaste':companions[stage.id].name) + ' chime unlocked!', 16)}
              </View>
            )}
            <View style={{ ...row, justifyContent: 'center' }}>
              {[palette(b).deep, palette(b).accent, palette(b).background].map((color, i) => (
                <View key={i} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color,
                  borderColor: '#ffffffaa', borderWidth: 2 }} />
              ))}
            </View>
            {stage.duos.map((name) => (
              <View key={name}>{label('New duo · ' + name, 16)}</View>
            ))}
          </View>
          <Pop still={still} distance={45} delay={330}>
            <View style={{ ...card, ...row, justifyContent: 'center' }}>
              <Badge id={'companion-' + stage.id} size={compact ? 52 : 78} />
              <View style={{ flexShrink: 1 }}>
                {label(companions[stage.id].name + ' badge', compact ? 18 : 21)}
                {label('Added to your Badge Book', compact ? 13 : 15, false)}
              </View>
            </View>
          </Pop>
          {button('Equip Banner Now', true)}
        </>
      )}
      {stage.kind === 'badges' && (
        <>
          {stage.ids.map((key) => {
            const a = catalog.find((x) => x.id === key);
            return a ? (
              <View key={key} style={{ ...card, ...row }}>
                <Pop still={still} distance={50} delay={340}>
                  <Badge id={key} size={70} />
                </Pop>
                <View style={{ flex: 1, gap: 4 }}>
                  {label(a.title, 19)}
                  {label(a.hint, 15, false)}
                </View>
                {label('+' + a.xp, 17)}
              </View>
            ) : null;
          })}
          {label('+' + stage.bonus + ' XP included in your total', 17)}
        </>
      )}
      {button('Continue', false, stage.kind !== 'friend' && stage.kind !== 'collection')}
      {r.stages.length > 1 && (
        <View
          accessibilityLabel={'Reward ' + (r.index + 1) + ' of ' + r.stages.length}
          style={{ ...row, justifyContent: 'center' }}
        >
          {r.stages.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === r.index ? 23 : 9,
                height: 9,
                borderRadius: 8,
                backgroundColor: i === r.index ? ink : accent,
              }}
            />
          ))}
        </View>
      )}
    </A.View>
  );
}
