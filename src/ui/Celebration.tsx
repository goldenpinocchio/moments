import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Award, Check, Clock, Flower2, Sparkle, Star, Wind } from 'lucide-react-native';
import { companions, type CompanionId } from '../../assets/companions/catalog';
import { MOMENTS_CONFIG } from '../domain/config';
import { getMeditationElapsedMs } from '../domain/moments';
import { getLevelProgress } from '../domain/progression';
import type { MomentsState } from '../domain/types';
import { DayMark } from './PracticeLog';
import { GlowButton } from './GlowButton';
import { Pop } from './RewardMotion';

const flame = `
<svg xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="firelight" x1=".4" x2=".65" y2="1"><stop stop-color="#ffa024"/><stop offset=".5" stop-color="#ff7215"/><stop offset="1" stop-color="#ff4904"/></linearGradient>
<radialGradient id="honey" cx=".43" cy=".25" r=".77"><stop stop-color="#fff798"/><stop offset=".65" stop-color="#ffdc40"/><stop offset="1" stop-color="#ffab08"/></radialGradient>
<linearGradient id="dim" x2=".25" y2="1"><stop stop-color="#c6aeef"/><stop offset="1" stop-color="#9b80cc"/></linearGradient>
<path id="outline" d="M95 12C85 43 123 54 144 79C184 124 153 185 100 185C49 185 16 133 46 92C49 88 51 89 52 95C58 116 82 105 73 84C59 52 65 27 89 10Q97 4 95 12Z"/>
</defs>
<use xlink:href="#outline" fill="url(#dim)" stroke="#fdf4ff" stroke-width="5"/>
<g id="lit">
<use xlink:href="#outline" fill="url(#firelight)" stroke="#fff8d6" stroke-width="5"/>
<path d="M97 65 C107 89 146 104 142 136C139 159 121 172 99 172C73 172 52 152 55 125C74 138 96 122 87 101Q80 82 97 65Z" fill="url(#honey)"/>
<path d="M114 151Q125 146 128 135" fill="none" stroke="#fff9ae" stroke-width="11" stroke-linecap="round"/>
<path d="M79 42Q75 50 78 61" fill="none" stroke="#ffe7ab" stroke-width="6" stroke-linecap="round" opacity=".8"/>
<g id="rays" stroke="#ff9122" fill="none" stroke-width="9" stroke-linecap="round">
<path d="M127 30l7-17M145 44l14-12M160 62l17-4"/>
</g></g></svg>`;
const dim = flame.replace(/outline/g, 'unlitOutline').replace(/<g id="lit"[\s\S]*/, '</svg>');
const row = { flexDirection: 'row', alignItems: 'center' } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const fill = StyleSheet.absoluteFill;
const type = (fontSize: number, color: string) => ({
  fontFamily: 'Nunito_900Black',
  fontSize,
  color,
  textAlign: 'center' as const,
  lineHeight: Math.ceil(fontSize * 1.23),
});
type Props = {
  state: MomentsState;
  id: CompanionId;
  still: boolean;
  dark: boolean;
  ink: string;
  width: number;
  height: number;
  logo: React.ReactNode;
  onNext: () => void;
};

export function Celebration({ state, id, still, dark, ink, width, height, logo, onNext }: Props) {
  const r = state.receipt!;
  const stage = r.stages[r.index];
  const streak = stage.kind === 'streak' ? stage : undefined;
  const size = Math.max(0.65, Math.min(width / 390, height / 820, 1.1));
  const timer = useMemo(() => new Animated.Value(still ? 4000 : 0), [still]);
  const [time, setTime] = useState(still ? 4000 : 0);
  useEffect(() => {
    if (still) {
      setTime(4000);
      return;
    }
    const animation = Animated.timing(timer, {
      toValue: 4000,
      duration: 4000,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    // Follow the animation clock, including when a browser tab is suspended.
    let last = 0;
    const listener = timer.addListener(({ value }) => {
      if (value < 1770 || (streak && value < 3200) || (value - last < 40 && value < 4000)) return;
      last = value;
      setTime(value);
    });
    animation.start();
    return () => {
      timer.removeListener(listener);
      animation.stop();
    };
  }, [timer, still, !!streak]);
  const tween = (inputRange: number[], outputRange: number[]) =>
    timer.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const reveal = (t: number, dy = 20) => ({
    opacity: tween([t, t + 200], [0, 1]),
    transform: [
      { translateY: tween([t, t + 320, t + 480], [dy, -2, 0]) },
      { scale: tween([t, t + 310, t + 490], [0.8, 1.035, 1]) },
    ],
  });
  const counter = (t: number) => 1 - (1 - Math.min(1, Math.max(0, (time - t) / 930))) ** 3;
  const art = Math.round((streak ? 216 : 232) * size);
  const shadow = {
    shadowColor: '#613960',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  };
  const panel = {
    ...shadow,
    backgroundColor: dark ? '#36294ff5' : '#fffdf9f5',
    borderRadius: 24 * size,
    padding: 16 * size,
    borderWidth: 2,
    borderColor: dark ? '#ffffff55' : 'white',
  };
  const gold = dark ? '#ffc34b' : '#88420d';
  const heading = streak ? 'day streak!' : r.breath ? 'A breath for you!' : 'Meditation complete!';
  function results() {
    const gain = r.afterXP - r.beforeXP;
    const minutes = r.afterMinutes - r.beforeMinutes;
    const session = state.meditationSessions.find((m) => m.id === r.source);
    const seconds = r.breath
      ? MOMENTS_CONFIG.breathPhases.reduce((v, p) => v + p.seconds, 0)
      : session?.completedAt
        ? Math.min(
            (session.durationMinutes ?? Infinity) * 60,
            Math.floor(getMeditationElapsedMs(session, Date.parse(session.completedAt)) / 1000),
          )
        : minutes * 60;
    const shown = Math.floor(seconds * counter(1900));
    const count = r.breath ? state.lifetimeStats.checkIns : state.lifetimeStats.meditationSessions;
    const progress = getLevelProgress(r.beforeXP + Math.round(gain * counter(2830)));
    const cards = [
      {
        label: 'XP earned',
        value: '+' + Math.round(gain * counter(1770)),
        color: gold,
        base: '#ffe499',
        night: '#634122',
        icon: <Star size={40 * size} color="#ed910a" fill="#ffdd57" />,
      },
      {
        label: 'Time',
        value: Math.floor(shown / 60) + ':' + String(shown % 60).padStart(2, '0'),
        color: dark ? '#bce6ff' : '#195887',
        base: '#d6efff',
        night: '#204269',
        icon: <Clock size={38 * size} color="#278cd7" fill="#edfaff" />,
      },
      {
        label: r.breath ? 'Breaths' : 'Sessions',
        value: Math.max(0, count - (time < 2690 ? 1 : 0)),
        color: dark ? '#c6ffdd' : '#1d6240',
        base: '#d2f6d6',
        night: '#245240',
        icon: r.breath ? (
          <Wind size={38 * size} color="#39ae78" />
        ) : (
          <Flower2 size={38 * size} color="#179655" fill="#b9ee84" />
        ),
      },
    ];
    return (
      <>
        <Animated.View style={reveal(1030)}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={type(30 * size, ink)}>
            {heading}
          </Text>
          <View style={{ ...row, justifyContent: 'center', gap: 6, marginTop: 7 }}>
            <Check
              size={18}
              strokeWidth={4}
              color="white"
              style={{ backgroundColor: '#239961', borderRadius: 10 }}
            />
            <Text style={type(16 * size, ink)}>
              {!gain
                ? 'Practice saved. XP is on cooldown.'
                : r.breath
                  ? 'A moment to pause.'
                  : minutes === 1
                    ? 'One minute just for you.'
                    : minutes + ' minutes just for you.'}
            </Text>
          </View>
        </Animated.View>
        <View style={{ ...row, gap: 8 }}>
          {cards.map((c, i) => (
            <Animated.View key={c.label} style={{ flex: 1, ...reveal(1490 + 390 * i) }}>
              <LinearGradient
                colors={dark ? ['#40365a', c.night] : ['#fffefb', c.base]}
                style={{ ...panel, ...center, padding: 3, height: 137 * size, gap: 4 * size }}
              >
                <Pop still={still} delay={2610 + i * 25} distance={40}>
                  {c.icon}
                </Pop>
                <Text numberOfLines={1} adjustsFontSizeToFit style={type(27 * size, c.color)}>
                  {c.value}
                </Text>
                <Text style={type(Math.max(12, 14 * size), c.color)}>{c.label}</Text>
              </LinearGradient>
            </Animated.View>
          ))}
        </View>
        <Animated.View style={{ ...panel, ...row, gap: 8, ...reveal(2520) }}>
          <Award size={47 * size} color="#25915c" fill="#ffecac" />
          <View style={{ flex: 1, gap: 9 * size }}>
            <View style={{ ...row, justifyContent: 'space-between' }}>
              <Text style={type(19 * size, ink)}>Level {progress.level}</Text>
              <Text style={type(15 * size, ink)}>
                {progress.isMaxLevel
                  ? 'Max level'
                  : progress.xpIntoLevel + ' / ' + (progress.nextLevelXp - progress.currentLevelXp) + ' XP'}
              </Text>
            </View>
            <View
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                height: 15 * size,
                backgroundColor: '#dac4b380',
              }}
            >
              <LinearGradient
                colors={['#89ed9c', '#1b9e5c']}
                style={{
                  height: '100%',
                  borderRadius: 16,
                  width: (progress.progressPercent + '%') as `${number}%`,
                }}
              />
            </View>
          </View>
        </Animated.View>
      </>
    );
  }
  function week({ day, count }: NonNullable<typeof streak>) {
    const today = new Date(day + 'T00:00:00Z');
    const index = today.getUTCDay();
    const diameter = Math.min((width - 76) / 7 - 4, 42);
    const numberSize = Math.min(110, (width - 54) / String(count).length) * size;
    return (
      <>
        <View>
          <View style={{ ...center, height: numberSize * 1.08 }}>
            {[count - 1, count].map((n, i) => (
              <Animated.Text
                key={n}
                aria-hidden={i === 0}
                style={{
                  ...type(numberSize, '#ff7015'),
                  position: 'absolute',
                  textShadowColor: '#fffde4',
                  textShadowRadius: 4,
                  textShadowOffset: { width: 0, height: 3 },
                  opacity: i ? tween([1190, 1560], [0, 1]) : tween([0, 350, 1190, 1560], [0, 1, 1, 0]),
                  transform: [
                    { translateY: tween([1190, 1600], [i ? 48 : 0, i ? 0 : -48]) },
                    { scale: tween([1190, 1600, 1930], [i ? 0.73 : 1, i ? 1.15 : 0.73, 1]) },
                  ],
                }}
              >
                {n}
              </Animated.Text>
            ))}
          </View>
          <Animated.Text style={{ ...type(36 * size, ink), ...reveal(1560) }}>{heading}</Animated.Text>
        </View>
        <Animated.View style={{ ...panel, ...row, paddingHorizontal: 8, ...reveal(1800) }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => {
            const key = new Date(today.getTime() + (i - index) * 86400000).toISOString().slice(0, 10);
            const practiced = state.streakDates.includes(key);
            const frozen = state.frozenDates.includes(key);
            const current = i === index;
            const joined =
              practiced &&
              i > 0 &&
              state.streakDates.includes(
                new Date(today.getTime() + (i - index - 1) * 86400000).toISOString().slice(0, 10),
              );
            return (
              // Each connector extends left, so the previous day's portrait must paint above it.
              <View key={key} style={{ flex: 1, zIndex: 7 - i, alignItems: 'center', gap: 9 * size }}>
                <Text style={type(14 * size, current ? (dark ? '#ffc569' : '#ae4307') : ink)}>{label}</Text>
                {joined && (
                  <Animated.View
                    style={{
                      position: 'absolute',
                      left: '-50%',
                      width: '100%',
                      bottom: diameter * 0.24,
                      height: diameter * 0.52,
                      backgroundColor: '#ffcc65',
                      opacity: tween([current ? 2340 : 1980, current ? 2770 : 2220], [0, 1]),
                    }}
                  />
                )}
                <Animated.View
                  style={{
                    ...center,
                    width: diameter,
                    height: diameter,
                    borderRadius: 24,
                    backgroundColor: practiced ? '#fff3c9' : frozen ? '#d5eeff' : '#b799d730',
                    borderColor: practiced ? '#ffb22c' : 'transparent',
                    borderWidth: 2,
                    ...reveal(current ? 2640 : 1870 + i * 60, current ? -62 : 12),
                  }}
                >
                  <DayMark state={state} date={key} size={diameter - 4} />
                  {current && (
                    <Animated.View
                      style={{
                        position: 'absolute',
                        right: -4,
                        bottom: -3,
                        backgroundColor: '#239961',
                        borderRadius: 10,
                        borderWidth: 2,
                        borderColor: 'white',
                        ...reveal(2940, 0),
                      }}
                    >
                      <Check size={13} color="white" strokeWidth={4} />
                    </Animated.View>
                  )}
                </Animated.View>
              </View>
            );
          })}
        </Animated.View>
        <Animated.Text style={{ ...type(19 * size, ink), ...reveal(2870) }}>
          One moment at a time.{'\n'}
          {count === 1 ? 'Your streak starts today.' : 'You’ve shown up for ' + count + ' days.'}
        </Animated.Text>
      </>
    );
  }
  const jump = streak ? 890 : 450;
  const faces = companions[id].expressions;
  return (
    <Animated.View
      style={{ flexGrow: 1, justifyContent: 'space-between', gap: 10, opacity: tween([0, 270], [0, 1]) }}
    >
      <View style={{ ...row, justifyContent: 'center', height: 42, gap: 4 }}>
        {logo}
        <Text style={type(26 * size, ink)}>Moments</Text>
      </View>
      <View style={{ ...center, height: art }}>
        {!streak && (
          <Animated.View
            style={{
              position: 'absolute',
              bottom: 0,
              width: art,
              height: art * 0.15,
              borderRadius: 100,
              transformOrigin: 'center',
              backgroundColor: '#fff7ba55',
              borderWidth: 2,
              borderColor: '#fffde978',
              transform: [
                { scaleX: tween([jump, jump + 330, jump + 680, jump + 1200], [1, 0.6, 1.22, 1]) },
                { scaleY: 0.65 },
              ],
            }}
          />
        )}
        <Animated.View
          style={{
            transform: [
              {
                translateY: tween(
                  [jump, jump + 170, jump + 330, jump + 490, jump + 680, jump + 850, jump + 1100],
                  [0, -28, -36, -28, 0, -7, 0],
                ),
              },
              {
                rotate: tween([jump, jump + 180, jump + 490, jump + 700], [0, -10, 10, 0]).interpolate({
                  inputRange: [-10, 10],
                  outputRange: ['-10deg', '10deg'],
                }),
              },
              {
                scale: tween(
                  [jump - 200, jump, jump + 340, jump + 680, jump + 870, jump + 1110],
                  [1, 0.86, 1.13, 0.94, 1.05, 1],
                ),
              },
            ],
          }}
        >
          <Pop still={still} delay={streak ? 850 : 600} distance={art * 0.76}>
            <View style={{ width: art, height: art }}>
              {streak ? (
                <>
                  <SvgXml xml={dim} width={art} height={art} />
                  <Animated.View style={{ ...fill, opacity: tween([790, 1030], [0, 1]) }}>
                    <SvgXml xml={flame} width={art} height={art} />
                  </Animated.View>
                </>
              ) : (
                <>
                  <Animated.Image
                    resizeMode="contain"
                    style={{ ...fill, width: art, height: art, opacity: tween([255, 300], [1, 0]) }}
                    source={faces.meditating}
                  />
                  {(['happy', 'celebrating'] as const).map((face, i) => (
                    <Animated.Image
                      key={face}
                      source={faces[face]}
                      resizeMode="contain"
                      style={{
                        ...fill,
                        width: art,
                        height: art,
                        opacity: i ? tween([560, 650], [0, 1]) : tween([200, 290, 620, 670], [0, 1, 1, 0]),
                      }}
                    />
                  ))}
                </>
              )}
            </View>
          </Pop>
        </Animated.View>
        {streak && (
          <Animated.View
            style={{
              position: 'absolute',
              opacity: tween([210, 350, 850, 1050], [0, 1, 1, 0]),
              transform: [
                { translateX: tween([210, 490, 680, 820, 980], [-width * 0.36, 80, 45, -35, 0]) },
                { translateY: tween([210, 490, 680, 820, 980], [90, -25, -85, -60, 0]) },
              ],
            }}
          >
            <Sparkle size={31} fill="#ffcd35" color="white" />
          </Animated.View>
        )}
        {[
          [-0.6, -0.3],
          [0.53, -0.27],
          [-0.64, 0.21],
          [0.58, 0.29],
          [-0.18, -0.51],
          [0.67, 0.03],
        ].map(([x, y], i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              marginLeft: x * art * 2,
              marginTop: y * art * 2,
              ...reveal(830 + i * 90),
            }}
          >
            <Sparkle size={i % 2 ? 14 : 19} color="#fffbea" fill={i % 2 ? '#ffd744' : '#fffbea'} />
          </Animated.View>
        ))}
      </View>
      {streak ? week(streak) : results()}
      <Animated.View
        pointerEvents={time < 3200 ? 'none' : 'auto'}
        accessibilityElementsHidden={time < 3200}
        style={reveal(3100)}
      >
        <GlowButton
          label="Continue"
          onPress={() => {
            if (time >= 3200) onNext();
          }}
          still={still}
          height={Math.max(46, 54 * size)}
          accent={streak ? '#bc92fa' : '#59ba69'}
          deep={streak ? '#61409f' : '#237746'}
        >
          <Text style={type(21, 'white')}>Continue</Text>
        </GlowButton>
      </Animated.View>
    </Animated.View>
  );
}
