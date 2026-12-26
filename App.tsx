import { Celebration } from './src/ui/Celebration';
import { FreezeNotice } from './src/ui/FreezeNotice';
import { DayMark, StreakSky, StreakCalendar, PracticeHistory } from './src/ui/PracticeLog';
import { redeemCode } from './src/domain/codes';
import { GlowButton } from './src/ui/GlowButton';
import { Orbit } from './src/ui/RewardMotion';
import { BadgeBook, BookCover } from './src/ui/BadgeBook';
import { Atmosphere, palette } from './src/ui/Atmosphere';
import { Review } from './src/ui/Review';
import { accountReveals } from './src/domain/rewards';
import { Gallery } from './src/ui/Gallery';
import { InteractiveCompanion } from './src/ui/InteractiveCompanion';
import { Panorama } from './src/ui/Panorama';
import { Rewards } from './src/ui/Rewards';
import { currentBanner } from './src/domain/banners';
import { advance, baseline, finishPractice, equip, equipBanner } from './src/domain/rewards';
import { PawPrint, Pencil } from 'lucide-react-native';
import { ClockWheel } from './src/ui/Details';
import { Sun, Moon, MountainSnow, Flame } from 'lucide-react-native';
import { catalog, reconcile as unlock, cooldown } from './src/domain/achievements';
import { digits, emailAuth, normalizeEmail } from './src/auth/email';
import { Box, makeTheme, Mascot, XP, icons, Reveal } from './src/ui/delight';
import { ThemeProvider } from '@shopify/restyle';
import { choices, type Chime } from './src/ui/chimes';
import A, { FadeInDown, FadeIn, SlideInDown } from 'react-native-reanimated';
import { rewardCue } from './src/ui/rewardCue';
import { useSounds, useFinishChime } from './src/ui/sounds';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  Platform,
  type LayoutChangeEvent,
  ScrollView,
  Text,
  View,
  TextInput,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLevelProgress } from './src/domain/progression';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { MOMENTS_CONFIG } from './src/domain/config';
import {
  createInitialState,
  getCountdownRemainingMs,
  getMeditationElapsedMs,
  getTodayKey,
  pauseMeditation,
  refreshStreak,
  resumeMeditation,
  startMeditation,
} from './src/domain/moments';
import { formatDuration, nowIso } from './src/domain/time';
import type { MomentMode, MomentsState, ScreenKey } from './src/domain/types';
import { createMomentsRepository } from './src/data/repositories/createMomentsRepository';

import {
  companions,
  type CompanionId,
  type Expression,
} from './assets/companions/catalog';
import { earned } from './src/domain/companions';
import { LinearGradient as Gradient } from 'expo-linear-gradient';

import { useFonts, Nunito_700Bold, Nunito_900Black } from '@expo-google-fonts/nunito';
type Glyph = keyof typeof icons;
type Page =
  | ScreenKey
  | 'redeem'
  | 'chime'
  | 'intro'
  | 'companions'
  | 'settings'
  | 'reminders'
  | 'edit'
  | 'achievements'
  | 'summary'
  | 'account'
  | 'history'
  | 'streak'
  | 'timezone';
const appearanceKey = 'moments.appearance.v2';
const defaults = {
  appearance: 'light',
  quiet: true,
  enabled: false,
  time: '20:30',
  days: [0, 1, 2, 3, 4],
  lowPower: false,
  sound: true,
  chime: 'Namaste' as Chime,
};
function readPreferences(stored: Record<string, unknown> = {}) {
  const { motion, haptic, ...saved } = stored;
  return {
    ...defaults, ...saved,
    appearance: saved.appearance === 'dark' ? 'dark' : 'light',
    chime: choices.includes(saved.chime as Chime) ? saved.chime as Chime : defaults.chime,
  };
}
const momentsRepository = createMomentsRepository();

const tabs: { key: ScreenKey | 'companions'; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'meditation', label: 'Meditate' },
  { key: 'progress', label: 'Progress' },
  { key: 'companions', label: 'Customize' },
  { key: 'profile', label: 'Profile' },
];

function useTicker() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, []);
}

export default function App() {
  if (
    momentsRepository.mode === 'local' &&
    typeof window !== 'undefined' &&
    (window.location.hostname === '127.0.0.1' || process.env.EXPO_PUBLIC_MOMENTS_REVIEW === '1') &&
    new URLSearchParams(window.location.search).get('review') === '1'
  )
    return <Review />;
  return <PracticeApp />;
}
function PracticeApp() {
  const [fonts, fontError] = useFonts({ Nunito_700Bold, Nunito_900Black });
  const [syncWarning, setSyncWarning] = useState('');
  const [accountId, setAccountId] = useState<string>();
  const linked = !!accountId;
  const [signup, create] = useState(true);
  const [phoneMember, setPhoneMember] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, markSent] = useState(false);
  const [busy, wait] = useState(false);
  const saves = useRef(Promise.resolve());
  const [prefs, save] = useState(defaults);
  const sound = useSounds(prefs.sound);
  // Let Continue play independently of the incoming streak or unlock cue.
  const continueSound = useSounds(prefs.sound);
  const breathCue = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playFinish = useFinishChime(prefs.sound);
  const [countIn, setCountIn] = useState(0);
  const [draft, setDraft] = useState(defaults);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [page, go] = useState<Page>('intro');
  const [accountNotice, setAccountNotice] = useState('');
  const [notice, announce] = useState('');
  const [name, edit] = useState('');
  const [mode, setMode] = useState<MomentMode>('countdown');
  const [showBanners, showGallery] = useState(false);
  const [error, warn] = useState('');
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (viewport && !viewport.content.includes('viewport-fit=')) viewport.content += ', viewport-fit=cover';
  }, []);
  const settingsOrigin = useRef<Page>('profile');
  const streakOrigin = useRef<Page>('home');
  const usableHeight = height - insets.top - insets.bottom;
  const compactHome = usableHeight < 735;
  const sceneBounds = useRef({ top: 0, bottom: Infinity });
  const [sceneVisible, setSceneVisible] = useState(true);
  const [homeSceneHeight, measureHomeScene] = useState(180);
  function trackScene({ nativeEvent: { layout: { y, height } } }: LayoutChangeEvent) {
    sceneBounds.current = { top: y, bottom: y + height };
    if (page === 'home') measureHomeScene(Math.floor(height));
    setSceneVisible(true);
  }
  const dark = prefs.appearance === 'dark';
  const [state, setState] = useState<MomentsState>(() => createInitialState());
  const hasFart = state.achievements.some(a => a.id === 'fart-chime');
  const finishChime = prefs.chime === 'Fart' && !hasFart ? defaults.chime : prefs.chime;

  const [isHydrated, setIsHydrated] = useState(false);
  const [selectedCountdown, setSelectedCountdown] = useState<number>(5);
  const [breathPhaseIndex, setBreathPhaseIndex] = useState(0);
  const [breathRunning, setBreathRunning] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const still = reduceMotion || prefs.lowPower;
  const scroll = useRef<ScrollView>(null);
  const breathScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduceMotion(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!breathRunning || still) {
      breathScale.setValue(1);
      return;
    }
    const breathe = Animated.timing(breathScale, {
      toValue: breathPhaseIndex < 2 ? 1.18 : 0.94,
      duration: MOMENTS_CONFIG.breathPhases[breathPhaseIndex].seconds * 1_000,
      useNativeDriver: true,
    });
    breathe.start();
    return () => breathe.stop();
  }, [breathRunning, breathPhaseIndex, breathScale, still]);
  const breathTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useTicker();

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(appearanceKey)
      .then((stored) => {
        if (!stored || !mounted) return;
        const data = JSON.parse(stored);
        save(readPreferences(data));
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setPreferencesLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (preferencesLoaded) void AsyncStorage.setItem(appearanceKey, JSON.stringify(prefs)).catch(() => {});
  }, [prefs, preferencesLoaded]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const loaded = await momentsRepository.load();
      const user = await emailAuth.current();
      const member = !!user && !user.is_anonymous;
      if (cancelled) return;
      setAccountId(member ? user.id : undefined);
      setPhoneMember(!!user?.phone && !user.email);
      if (loaded.preferences) save(readPreferences(loaded.preferences));
      unlock(loaded);
      setState(loaded);
      go(
        loaded.receipt
          ? 'summary'
          : loaded.activeSessionId
            ? 'meditation'
            : loaded.welcomed || loaded.xp || loaded.userName !== 'Guest'
              ? 'home'
              : 'intro',
      );
      setIsHydrated(true);
    })().catch(() => {
      if (!cancelled) warn('Could not open your saved progress. Reconnect and reopen Moments.');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated || !preferencesLoaded) return;
    const persist = () => {
      saves.current = saves.current
        .then(() => momentsRepository.save({ ...state, preferences: prefs, currentTimeIso: nowIso() }))
        .then(() => setSyncWarning(''))
        .catch(e => setSyncWarning(e instanceof Error ? e.message : 'Sync pending.'));
    };
    persist();
    const retry = setInterval(() => { if (syncWarning) persist(); }, 30000);
    if (typeof window !== 'undefined') window.addEventListener('online', persist);
    return () => {
      clearInterval(retry);
      if (typeof window !== 'undefined') window.removeEventListener('online', persist);
    };
  }, [isHydrated, preferencesLoaded, state, prefs, syncWarning]);

  useEffect(() => {
    return () => {
      if (breathTimer.current) clearTimeout(breathTimer.current);
      if (breathCue.current) clearTimeout(breathCue.current);
    };
  }, []);

  const activeSession = useMemo(
    () => state.meditationSessions.find((session) => session.id === state.activeSessionId),
    [state.activeSessionId, state.meditationSessions],
  );
  const todayKey = getTodayKey(state);
  useEffect(() => {
    if (!isHydrated) return;
    setState((previous) => {
      const next = { ...previous };
      refreshStreak(next);
      return next.currentStreak === previous.currentStreak && next.frozenDates === previous.frozenDates
        ? previous : next;
    });
  }, [isHydrated, todayKey]);
  const todayActivity = state.dayActivities.find((item) => item.dateKey === todayKey);
  const weekDates = useMemo(() => {
    const today = new Date(todayKey + 'T12:00:00Z');
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - (6 - index));
      return date.toISOString().slice(0, 10);
    });
  }, [todayKey]);
  const level = getLevelProgress(state.xp);
  const ring = useRef(new Animated.Value(0.69)).current;
  const moving = activeSession?.state === 'active';
  useEffect(() => {
    if (still) {
      ring.setValue(1);
      return;
    }
    const expand = (toValue: number, duration: number) =>
      Animated.timing(ring, { toValue, duration, useNativeDriver: true });
    if (breathRunning) {
      const a = expand(breathPhaseIndex < 2 ? 1 : 0.69, MOMENTS_CONFIG.breathPhases[breathPhaseIndex].seconds * 1000);
      a.start();
      return () => a.stop();
    }
    if (!moving) {
      if (!activeSession) ring.setValue(0.69);
      return;
    }
    const loop = Animated.loop(Animated.sequence([expand(1, 4000), expand(0.69, 5000)]), {
      resetBeforeIteration: false,
    });
    loop.start();
    return () => loop.stop();
  }, [moving, breathRunning, breathPhaseIndex, still, ring, !!activeSession]);
  function apply(next: MomentsState) {
    const old = next.achievements.length;
    unlock(next);
    if (accountReveals(state, next).receipt) {
      sound('unlock');
      setState(next);
      go('summary');
      return;
    }
    if (next.achievements.length > old) {
      announce(next.achievements[0].title + '  ·  +' + (next.xp - state.xp) + ' XP');
      sound('unlock');
    }
    setState(next);
  }
  function appearance(value: string) {
    save({ ...prefs, appearance: value });
    apply({
      ...state,
      badgeMode: value,
      usedDark: state.usedDark || value === 'dark',
      restoredLight: state.restoredLight || (dark && value === 'light'),
    });
  }
  const resendSeconds = emailAuth.remaining();
  function openEmail(make: boolean) {
    if (busy) return;
    create(make);
    setCode('');
    setEmail('');
    markSent(false);
    setScreen('account');
  }
  async function submitEmail(resend = false) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      const address = normalizeEmail(email);
      await saves.current;
      if (!sent || resend) {
        await emailAuth.send(address, signup);
        setEmail(address);
        setCode('');
        markSent(true);
        return;
      }
      const prior = await emailAuth.current();
      if (!signup && prior?.is_anonymous) {
        // Keep progress reachable on this device when switching away from a guest session.
        const guestKey = 'moments-state-v1';
        if (!await AsyncStorage.getItem(guestKey))
          await AsyncStorage.setItem(guestKey, JSON.stringify({ ...state, preferences: prefs }));
      }
      const account = await emailAuth.verify(address, code);
      const loaded = account.linked ? state : await momentsRepository.load(
        account.id, account.fresh ? { ...state, preferences: prefs } : undefined,
      );
      setAccountNotice(signup && !account.fresh && !account.linked
        ? 'Signed in to your existing account. Your guest progress is separate on this device.' : '');
      if (!account.linked) save(readPreferences(loaded.preferences));
      const next = { ...loaded, welcomed: true };
      unlock(next);
      setState(next);
      setAccountId(account.id);
      setPhoneMember(false);
      setEmail('');
      setCode('');
      markSent(false);
      setSyncWarning('');
      go(next.receipt ? 'summary' : next.activeSessionId ? 'meditation' : 'home');
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      wait(false);
    }
  }

  function setScreen(p: Page) {
    if (busy) return;
    if (p === 'reminders' || p === 'edit' || p === 'timezone') settingsOrigin.current = page;
    if (p === 'streak') streakOrigin.current = page;
    if (page === 'account' && p !== 'account') { setCode(''); setEmail(''); markSent(false); }
    if (page === 'chime') playFinish();
    if (breathTimer.current) {
      clearTimeout(breathTimer.current);
      breathTimer.current = null;
      setBreathRunning(false);
      setBreathPhaseIndex(0);
    }
    warn('');

    if (p !== 'profile') announce('');
    if (p === 'edit') edit(state.userName);
    if (p === 'timezone') edit(state.timeZone);
    if (p === 'reminders') {
      const [hour, minute] = prefs.time.split(':');
      setDraft({ ...prefs, time: hour + ':' + String(Math.floor(+minute / 15) * 15).padStart(2, '0') });
    }
    if (p === 'companions') {
      showGallery(false);
    }
    if (p === 'home' && !state.welcomed) setState({ ...state, welcomed: true });
    go(p);
  }
  function complete(breath: boolean) {
    const next = finishPractice(state, breath);
    if (!next.receipt) return;
    if (breath) {
      breathCue.current = setTimeout(() => {
        breathCue.current = null;
        sound('breath');
      }, 500);
    } else if (next.totalMinutes > state.totalMinutes) {
      if (autoFinishCountdown) playFinish(finishChime);
      else sound('tap');
    }
    setState(next);
    go('summary');
  }
  function structuredCopy(s: MomentsState): MomentsState {
    return JSON.parse(JSON.stringify(s));
  }
  function runBreathCheckIn() {
    if (breathTimer.current) return;
    const phases = MOMENTS_CONFIG.breathPhases;
    function step(index: number) {
      if (index < 0) {
        setCountIn(-index);
        breathTimer.current = setTimeout(() => step(index + 1), 1000);
      } else if (index < phases.length) {
        setCountIn(0);
        setBreathRunning(true);
        setBreathPhaseIndex(index);
        breathTimer.current = setTimeout(() => step(index + 1), phases[index].seconds * 1000);
      } else {
        breathTimer.current = null;
        setBreathRunning(false);
        setBreathPhaseIndex(0);
        complete(true);
      }
    }
    step(-3);
  }

  function beginMeditation(mode: MomentMode) {
    setState((current) => {
      const next = structuredCopy(current);
      next.sessionStart = baseline(current);
      startMeditation(next, mode, mode === 'countdown' ? selectedCountdown : undefined);
      unlock(next);
      return { ...next, activeScreen: 'meditation', currentTimeIso: nowIso() };
    });
  }

  function pauseOrResume() {
    if (!activeSession) return;
    setState((current) => {
      const next = structuredCopy(current);
      const session = next.meditationSessions.find((item) => item.id === current.activeSessionId);
      if (!session) return current;
      if (session.state === 'active') pauseMeditation(next, session.id);
      else if (session.state === 'paused') resumeMeditation(next, session.id);
      return { ...next, currentTimeIso: nowIso() };
    });
  }

  const elapsed = activeSession ? getMeditationElapsedMs(activeSession) : 0;
  const remaining = activeSession ? getCountdownRemainingMs(activeSession) : 0;
  const autoFinishCountdown =
    activeSession?.mode === 'countdown' && remaining === 0 && activeSession.state !== 'completed';

  useEffect(() => {
    if (autoFinishCountdown && isHydrated) complete(false);
  }, [autoFinishCountdown]);

  const available = useMemo(() => earned(state), [state]);
  const selected = state.companion && available.includes(state.companion) ? state.companion : 'lily';
  const id = selected;
  // Preview the unlocked banner while the reward screen is open.
  const stage = page === 'summary' ? state.receipt?.stages[state.receipt.index] : undefined;
  const celebrating = stage?.kind === 'streak' || (stage?.kind === 'complete' &&
    state.receipt && (state.receipt.breath || state.receipt.afterMinutes > state.receipt.beforeMinutes));
  const preview = stage?.kind === 'collection' ? stage.id : undefined;
  const banner = currentBanner(preview ?? state.bannerId, available);
  const { accent, deep, background } = page === 'streak'
    ? { accent: '#b178ff', deep: '#692ca4', background: '#f0dcff' }
    : palette(banner);
  const ink = dark ? '#fffaff' : '#291638',
    paper = dark ? '#27223e' : '#fffdfb',
    card = dark ? '#37314df5' : '#ffffffed',
    soft = dark ? deep : background,
    peach = dark ? '#48405b' : background + 'ed';
  const theme = useMemo(() => makeTheme(ink, paper, soft, accent, deep), [ink, paper, soft, accent, deep]);
  const w = width <= 480 ? width : 420,
    unit = Math.min(1.09, w / 390, height / 800),
    hero = Math.round(207 * unit);
  const time = new Intl.DateTimeFormat('en-GB', {
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: state.timeZone,
  }).format(new Date());
  const due =
    prefs.enabled &&
    time === prefs.time &&
    prefs.days.includes((new Date(todayKey + 'T12:00Z').getUTCDay() + 6) % 7);
  useEffect(() => {
    if (due && !prefs.quiet && prefs.sound && !activeSession && page !== 'breath') sound('tap');
  }, [due]);
  if (!isHydrated || !preferencesLoaded || (!fonts && !fontError))
    return error ? <Text accessibilityRole="alert" style={{ padding: 32 }}>{error}</Text>
      : <ActivityIndicator style={{ flex: 1 }} />;
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
  } as const;
  const center = { alignItems: 'center', justifyContent: 'center' } as const;
  const shadow = {
    shadowColor: deep,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    shadowOpacity: 0.13,
    elevation: 3,
  };
  const box = { borderRadius: 24, padding: 16, gap: 9, backgroundColor: card, ...shadow };
  const txt = (value: React.ReactNode, size = 16, heavy = true, color = ink, left = false) => (
    <Text
      style={{
        fontFamily: heavy ? 'Nunito_900Black' : 'Nunito_700Bold',
        color,
        fontSize: size,
        lineHeight: Math.ceil(size * 1.19),
        ...(color === ink && size >= 20
          ? {
              textShadowColor: dark ? '#1f153e' : '#ffffffdd',
              textShadowRadius: 7,
              textShadowOffset: { width: 0, height: 1 },
            }
          : {}),
        textAlign: left ? 'left' : 'center',
      }}
    >
      {value}
    </Text>
  );
  const icon = (name: Glyph, size = 25, color = ink) => {
    const GlyphIcon = icons[name];
    return (
      <GlyphIcon
        size={size}
        strokeWidth={2.25}
        color={color}
        fill={['star', 'notifications', 'play', 'stop', 'pause', 'flame'].includes(name) ? color : 'none'}
      />
    );
  };
  const jump = (p: Page) => () => {
    sound('tap');
    setScreen(p);
  };
  function round(g: Glyph, label: string, act: () => void, raised = false) {
    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={act}
        style={[
          center,
          { width: 44, height: 44, borderRadius: 24 },
          raised && { backgroundColor: card, ...shadow },
        ]}
      >
        {icon(g, raised ? 21 : 28)}
      </Pressable>
    );
  }
  function btn(
    label: string,
    act: () => void,
    g?: Glyph,
    secondary = false,
    small = false,
    cue: 'tap' | 'manual' = 'tap',
  ) {
    const breath = g === 'cloudy-outline' && label === 'Take a breath';
    const glass = secondary && !breath;
    const buttonHeight = page === 'account' ? 56 : Math.max(48, Math.round(56 * unit));
    const color = glass ? ink : 'white';
    return (
      <GlowButton
        label={label}
        still={still}
        dark={dark}
        glass={glass}
        compact={small}
        height={small ? 44 : buttonHeight}
        accent={breath ? '#69dfaa' : accent}
        deep={breath ? '#14795d' : deep}
        onPress={() => {
          if (cue === 'tap') sound('tap');
          act();
        }}
      >
        {g && icon(g, small ? 20 : 25, color)}
        {txt(label, small || w < 365 ? 18 : 22, true, color)}
      </GlowButton>
    );
  }
  function timerOption(label: string, selected: boolean, onPress: () => void, index: number) {
    return (
      <View key={label} style={{ flex: 1 }}>
        <GlowButton
          label={label}
          selected={selected}
          onPress={onPress}
          stagger={index * 0.075}
          accent={accent}
          deep={deep}
          still={still}
          dark={dark}
          glass={!selected}
          compact
          height={45}
        >
          {txt(label, w < 350 ? 15 : 17, true, selected ? 'white' : ink)}
        </GlowButton>
      </View>
    );
  }
  function avatar(who: CompanionId, n: number, pose: Expression = 'happy') {
    return (
      <Image
        accessibilityLabel={companions[who].name}
        source={companions[who].expressions[pose]}
        resizeMode="contain"
        style={{ width: n, height: n }}
      />
    );
  }
  function leaves(n: number) {
    return (
      <View style={{ width: n, height: n }}>
        {(n < 32 ? [-52, 52] : [-58, -10, 53]).map((a, i) => (
          <Gradient
            key={a}
            colors={['#ddeb91', '#83a246', '#59752a']}
            style={{
              position: 'absolute',
              width: n * 0.68,
              height: n * 0.68,
              left: n * (n < 32 ? -0.11 + i * 0.53 : -0.13 + i * 0.29),
              bottom: n * (n < 32 ? 0.12 : i === 1 ? 0.28 : 0.08),
              borderRadius: n,
              transform: [{ rotate: a + 'deg' }, { scaleX: n < 32 ? 0.59 : 0.44 }],
            }}
          />
        ))}
      </View>
    );
  }
  function flower() {
    return (
      <View style={{ width: 44, height: 44, ...center }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Gradient
            key={i}
            colors={['#fffef8', '#efcfac']}
            style={{
              position: 'absolute',
              width: 16,
              height: 20,
              borderRadius: 10,
              transform: [{ rotate: i * 72 + 'deg' }, { translateY: -12 }],
            }}
          />
        ))}
        <Gradient colors={['#ffdf83', '#e79837']} style={{ width: 15, height: 15, borderRadius: 10 }} />
      </View>
    );
  }
  function playfulAvatar(who: CompanionId, size: number, playArea: number) {
    return (
      <InteractiveCompanion id={who} size={size} playArea={playArea} still={still} paused={!sceneVisible} />
    );
  }
  function scene(
    kind: 'solo' | 'trio' | 'portrait' | 'halo' | 'party' | 'duo' | 'mini',
    h: number,
    pose: Expression = 'happy',
  ) {
    const trio = kind === 'trio',
      portrait = kind === 'portrait',
      halo = kind === 'halo',
      party = kind === 'party';
    return (
      <View onLayout={halo ? undefined : trackScene} style={{ height: h, marginHorizontal: -20, overflow: 'hidden', ...center }}>
        {(halo || party || id === 'sol' || id === 'cloud') &&
          [1, 0.82, 0.64].map((scale) => (
            <Animated.View
              key={scale}
              style={{
                position: 'absolute',
                transform: [{ scale: halo ? ring : 1 }],
                height: h * scale,
                width: h * scale,
                borderRadius: h,
                backgroundColor: party ? '#e5b4ef50' : accent + (halo ? '66' : '38'),
              }}
            />
          ))}
        {!halo &&
          [false, true].map((right) => (
            <View
              key={String(right)}
              style={{
                position: 'absolute',
                bottom: 0,
                [right ? 'right' : 'left']: 0,
                width: w * 0.35,
                height: h,
                transform: [{ scaleX: right ? -1 : 1 }],
              }}
            >
              {[0, 1, 2].map((i) => (
                <Gradient
                  key={i}
                  colors={[
                    dark ? '#857399' : party ? '#fff6fe' : portrait ? '#ffede4' : background,
                    dark ? paper : party ? '#e8c6f3' : portrait ? '#f9dfd3' : accent + '90',
                  ]}
                  style={{
                    position: 'absolute',
                    width: h * 0.55,
                    height: h * 0.55,
                    left: i * w * 0.12 - h * 0.28,
                    bottom: h * (0.12 - 0.055 * i),
                    borderRadius: h,
                  }}
                />
              ))}
              {!party && (id === 'lily' || trio || portrait) && (
                <View style={{ position: 'absolute', bottom: 14, left: portrait ? 42 : 6 }}>
                  {leaves(trio || portrait ? 49 : 88)}
                </View>
              )}
            </View>
          ))}
        {!portrait && !halo && (
          <Gradient
            colors={[party ? '#ffedff' : soft, party ? '#efd3f2' : paper, paper]}
            style={{
              position: 'absolute',
              width: w * 1.12,
              borderRadius: w,
              height: h * 0.52,
              bottom: -h * 0.25,
              transform: [{ scaleX: 1.1 }],
            }}
          />
        )}
        {kind === 'solo' &&
          id === 'lily' &&
          [false, true].map((r) => (
            <View
              key={String(r)}
              style={{ position: 'absolute', [r ? 'right' : 'left']: 30, bottom: h * 0.14 }}
            >
              {flower()}
            </View>
          ))}
        {party && (
          <View style={{ position: 'absolute', right: 46, top: 10, transform: [{ rotate: '16deg' }] }}>
            {icon('star', 64, '#ffc957')}
          </View>
        )}
        {halo && <Orbit size={h} still={still} />}
        {trio || kind === 'duo' ? (
          <View style={{ ...row, gap: 0 }}>
            <View style={{ marginRight: -h * 0.25 }}>{playfulAvatar('cloud', h * 0.94, h)}</View>
            <View style={{ zIndex: 2, top: 8 }}>{playfulAvatar('lily', h * 1.04, h + 16)}</View>
            {trio && <View style={{ marginLeft: -h * 0.24 }}>{playfulAvatar('sol', h * 0.96, h)}</View>}
          </View>
        ) : portrait ? (
          <View
            style={{
              ...center,
              width: h - 12,
              height: h - 12,
              borderRadius: h,
              backgroundColor: soft,
              borderColor: card,
              borderWidth: 7,
              ...shadow,
            }}
          >
            {playfulAvatar(id, h * 0.88, h)}
            <View style={{ position: 'absolute', right: -8, bottom: 2 }}>
              {round('pencil', 'Choose companion', jump('companions'), true)}
            </View>
          </View>
        ) : kind === 'solo' ? (
          playfulAvatar(id, h * 1.04, h)
        ) : (
          <Animated.View style={{ transform: [{ scale: halo ? breathScale : 1 }] }}>
            <Mascot party={party} still={still || halo}>
              {avatar(id, h * (halo ? 0.63 : 1.04), pose)}
            </Mascot>
          </Animated.View>
        )}
      </View>
    );
  }
  function header(back?: Page, right?: Page) {
    return (
      <View style={{ ...row, height: 46 }}>
        <View style={{ width: 44 }}>
          {page === 'home' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="View streak" onPress={jump('streak')}
              style={{ ...row, justifyContent: 'flex-start', gap: 2, height: 44 }}>
              <Flame size={24} color="#f16a28" fill="#ffbd36" />
              {txt(state.currentStreak, 18)}
            </Pressable>
          ) : back && round('chevron-back', 'Back', jump(back), true)}
        </View>
        <View style={{ ...row, gap: 4 }}>
          {['home', 'profile', 'progress', 'streak', 'meditation', 'summary'].includes(page) && leaves(29)}
          {txt('Moments', w < 360 ? 24 : 30)}
        </View>
        <View style={{ width: 44 }}>
          {right &&
            round(
              right === 'settings' ? 'settings-outline' : 'notifications-outline',
              right === 'settings' ? 'Settings' : 'Reminders',
              jump(right),
            )}
        </View>
      </View>
    );
  }
  function meter(big = false) {
    return (
      <View style={{ gap: 6 }}>
        <View style={row}>
          {txt('Level ' + level.level, big ? 28 : 19)}
          {txt(
            level.isMaxLevel
              ? 'Max level'
              : Math.floor(level.xpIntoLevel) +
                  '/' +
                  Math.ceil(level.nextLevelXp - level.currentLevelXp) +
                  ' XP',
            15,
            false,
          )}
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(level.progressPercent) }}
          style={{
            height: big ? 21 : 15,
            backgroundColor: dark ? '#312840' : '#ecdfd3',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          <XP percent={level.progressPercent} still={still} accent={accent} deep={deep} />
        </View>
      </View>
    );
  }
  const stats = state.lifetimeStats;
  function totals(full = false) {
    return (
      <View style={row}>
        {[full ? stats.meditationMinutes : todayActivity?.meditationMinutes ?? 0, stats.meditationSessions, stats.checkIns].map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              ...center,
              gap: 2,
              paddingVertical: full ? 13 : 0,
              borderRadius: full ? 22 : 0,
              backgroundColor: full ? [soft, peach, dark ? card : '#ebeff5'][i] : undefined,
              borderLeftWidth: !full && i ? 1 : 0,
              borderColor: '#b3968845',
            }}
          >
            {full &&
              (i === 1
                ? avatar(id, 28, 'meditating')
                : icon((['time-outline', 'flower-outline', 'cloudy-outline'] as const)[i], 28))}
            {txt(v, full ? 23 : 21)}
            {txt((full ? ['minutes', 'sessions', 'breaths'] : ['minutes today', 'sessions', 'total breaths'])[i], full ? 15 : w < 380 ? 11 : 13, false)}
          </View>
        ))}
      </View>
    );
  }
  function line(g: Glyph, label: string, act: () => void, value?: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={act}
        style={{
          ...row,
          paddingHorizontal: 17,
          minHeight: page === 'settings' ? 47 : 49,
          borderBottomWidth: 1,
          borderColor: '#b3836024',
          backgroundColor: card,
        }}
      >
        {icon(g, 23)}
        <View style={{ flex: 1 }}>{txt(label, 17, true, ink, true)}</View>
        {value && txt(value, 14, false)}
        {icon('chevron-forward', 18)}
      </Pressable>
    );
  }
  function group(title: string, children: React.ReactNode) {
    return (
      <View style={{ ...shadow, borderRadius: 20, backgroundColor: soft }}>
        <View style={{ paddingHorizontal: 18, paddingVertical: 7 }}>{txt(title, 16, true, ink, true)}</View>
        <View style={{ borderRadius: 19, overflow: 'hidden' }}>{children}</View>
      </View>
    );
  }
  function heading(title: string, bell = false) {
    const height = page === 'settings' ? 56 : 78;
    return (
      <View style={{ ...row, height }}>
        {txt(title, 31)}
        <View style={{ ...center, flex: 1, height, overflow: 'hidden' }}>
          <Gradient
            colors={[soft, accent]}
            style={{ position: 'absolute', width: 155, height: 107, borderRadius: 85, bottom: -64 }}
          />
          {bell ? (
            <View style={{ zIndex: 2, transform: [{ rotate: '15deg' }] }}>
              {icon('notifications', 59, '#efb056')}
            </View>
          ) : (
            <View style={row}>
              {flower()}
              {flower()}
            </View>
          )}
        </View>
      </View>
    );
  }
  const input = {
    ...box,
    fontFamily: 'Nunito_700Bold',
    fontSize: 19,
    color: ink,
    textAlign: 'center',
  } as const;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const recent = state.activityRecords.filter((a) => a.activityType === 'meditation');
  const currentHour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: state.timeZone, hourCycle: 'h23', hour: '2-digit' }).format(
      new Date(),
    ),
  );
  const startBreath = () => {
    go('breath');
    runBreathCheckIn();
  };
  function landscape(zoom: number) {
    const natural = banner.cast.length === 1 ? Math.min((w - 40) * zoom, hero * 2.85) : w;
    const size = page === 'home' ? Math.min(natural, homeSceneHeight * 3) : natural;
    const home = page === 'home';
    return (
      <View onLayout={home || page === 'meditation' ? undefined : trackScene}
        style={{ alignItems: 'center', marginHorizontal: home ? 0 : -20, overflow: home ? 'visible' : 'hidden' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={companions[id].name + ' · ' + banner.name + ' · Change banner'}
          onPress={() => {
            setScreen('companions');
            showGallery(true);
          }}
          style={{ position: 'absolute', inset: 0 }}
        />
        <Panorama banner={banner} visitor={id} width={size} still={still} transparent
          playArea={home ? homeSceneHeight : size / 3} paused={!sceneVisible} />
      </View>
    );
  }
  const active = page === 'meditation' && activeSession;
  const timerHint = (date?: string) => cooldown(date) ? txt(cooldown(date), compactHome ? 12 : 14, false) : null;
  const won = new Set(state.achievements.map((a) => a.id));
  const unlocked = catalog.filter((a) => won.has(a.id));
  const milestone = [5, 10, 15, 20, 25, 35, 40, 50, 60, 90, 99].find((n) => n > level.level) ?? 99;
  function render() {
    switch (page) {
      case 'intro':
        return (
          <>
            {txt('Moments', 49)}
            {txt('Find your companion', 21, false)}
            {scene('solo', hero * 1.29)}
            {txt('Make time\nfor you', 43)}
            {btn('Continue as Guest', () => setScreen('home'))}
            {btn('Create account', () => openEmail(true), 'person-outline', true, true)}
          </>
        );
      case 'account':
        return (
          <>
            {header(state.welcomed || linked ? 'settings' : 'intro')}
            {scene('duo', hero * 0.73)}
            {txt(sent ? 'Check your email' : phoneMember ? 'Link email' : signup ? 'Create account' : 'Sign in', 30)}
            {txt(sent ? 'Enter the six-digit code sent to ' + email
              : phoneMember ? 'Verify an email address to keep using this account.'
              : signup ? 'Save your progress and take your companions with you wherever you go.'
              : 'Open your saved account. Guest progress stays separate.', 17, false)}
            {sent ? (
              <TextInput key="otp" accessibilityLabel="Six-digit verification code"
                style={{ ...input, fontSize: 26, letterSpacing: 10 }}
                placeholder="······" placeholderTextColor={ink + '88'}
                keyboardType="number-pad" inputMode="numeric" autoComplete="one-time-code"
                textContentType="oneTimeCode" autoFocus editable={!busy}
                value={code} onChangeText={v => setCode(v.replace(/\D/g, '').slice(0, digits))}
                onSubmitEditing={() => submitEmail()} />
            ) : (
              <TextInput key="email" accessibilityLabel="Your email address" style={input}
                placeholderTextColor={ink + '88'} placeholder="Your email address"
                autoComplete="email" textContentType="emailAddress" autoCapitalize="none"
                keyboardType="email-address" inputMode="email" autoCorrect={false} returnKeyType="send"
                editable={!busy} value={email} onChangeText={v => { setEmail(v); warn(''); }}
                onSubmitEditing={() => submitEmail()} />
            )}
            {!!error && <View accessibilityRole="alert" accessibilityLiveRegion="assertive">{txt(error, 15)}</View>}
            {busy ? <ActivityIndicator accessibilityLabel="Please wait" /> :
              btn(sent ? 'Verify & continue' : 'Send verification code', () => submitEmail())}
            {!sent && txt("No password needed. We'll email you a secure sign-in code.", 15, false)}
            {resendSeconds > 0 && txt('Resend code in ' + resendSeconds + 's', 15, false)}
            {sent && !resendSeconds && !busy && btn('Resend code', () => submitEmail(true), undefined, true, true)}
            {sent && btn('Change email address', () => {
              if (busy) return;
              setCode('');
              warn('');
              markSent(false);
            }, undefined, true, true)}
            {!linked && btn('Continue as Guest', () => setScreen('home'), undefined, true, true)}
            {!sent && !linked && (
              <Pressable accessibilityRole="button" onPress={() => openEmail(!signup)} style={{ padding: 10 }}>
                {txt(signup ? 'Already have an account? Sign in' : 'New to Moments? Create account', 16)}
              </Pressable>
            )}
          </>
        );
      case 'home':
        return (
          <>
            {header(undefined, 'reminders')}
            {!!accountNotice && <View accessibilityLiveRegion="polite">{txt(accountNotice, 15)}</View>}
            {txt('Good ' + (currentHour < 12 ? 'morning' : currentHour < 18 ? 'afternoon' : 'evening'), compactHome ? 28 : 34)}
            {!!state.userName.trim() && (state.nicknameUpdated || state.userName !== 'Guest') && (
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', color: ink,
                fontFamily: 'Nunito_900Black', fontSize: compactHome ? 22 : 28, marginTop: -12 }}>
                {state.userName}
              </Text>
            )}
            {txt(
              currentHour < 12
                ? 'A fresh start, one breath at a time.'
                : currentHour < 18
                  ? 'Take a moment for yourself.'
                  : 'Unwind, breathe and recharge.',
              16,
              false,
            )}
            <View
              onLayout={trackScene}
              style={{ flexGrow: 1, flexBasis: 0, minHeight: usableHeight < 610 ? 50 : 82,
                justifyContent: 'center', overflow: 'hidden', marginHorizontal: -20 }}
            >
              {landscape(1.53)}
            </View>
            <View style={{ gap: 5 }}>
              {btn('Take a breath', startBreath, 'cloudy-outline', true)}
              {timerHint(state.rewardCooldowns.checkInLastAwardedAt)}
            </View>
            <View style={{ gap: 5 }}>
              {btn('Start meditation', () => setScreen('meditation'), 'play')}
              {timerHint(state.rewardCooldowns.meditationLastAwardedAt)}
            </View>
            <Pressable accessibilityRole="button" onPress={jump('progress')} style={{ ...box, padding: compactHome ? 10 : 16 }}>
              <View style={row}>
                {icon('ribbon', 42, dark ? accent : deep)}
                <View style={{ flex: 1 }}>{meter()}</View>
              </View>
              {totals()}
            </Pressable>
          </>
        );
      case 'profile':
        return (
          <>
            {header(undefined, 'settings')}
            {landscape(1.48)}
            <View style={{ gap: 5, alignItems: 'center', marginTop: -9 }}>
              <View style={{ ...row, ...center, gap: 6, paddingLeft: w > 350 ? 42 : 0 }}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ color: ink, fontFamily: 'Nunito_900Black', fontSize: 29, maxWidth: w - 150 }}
                >
                  {state.userName}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit Nickname"
                  hitSlop={4}
                  onPress={jump('edit')}
                  style={({ pressed }) => ({
                    ...shadow,
                    ...center,
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: pressed ? soft : card,
                  })}
                >
                  <Pencil color={ink} size={18} strokeWidth={2.6} />
                </Pressable>
              </View>
              <View
                style={{
                  ...shadow,
                  borderRadius: 22,
                  paddingVertical: 4,
                  paddingHorizontal: 25,
                  backgroundColor: soft,
                }}
              >
                {txt('Level ' + level.level, 18)}
              </View>
            </View>
            <View style={{ gap: 3, paddingHorizontal: 16 }}>
              <View style={{ alignSelf: 'flex-end' }}>
                {txt(
                  level.isMaxLevel
                    ? 'Max level'
                    : Math.floor(level.xpIntoLevel) +
                        '/' +
                        Math.ceil(level.nextLevelXp - level.currentLevelXp) +
                        ' XP',
                  14,
                )}
              </View>
              <View style={{ borderRadius: 20, height: 15, backgroundColor: dark ? card : '#ebddd2' }}>
                <XP percent={level.progressPercent} still={still} accent={accent} deep={deep} />
              </View>
            </View>
            <View style={{ ...row, gap: 6 }}>
              {[stats.meditationMinutes, stats.meditationSessions, state.currentStreak].map((n, i) => (
                <Pressable
                  disabled={i !== 2}
                  accessibilityRole={i === 2 ? 'button' : undefined}
                  accessibilityLabel={i === 2 ? 'View streak' : undefined}
                  onPress={jump('streak')}
                  key={i}
                  style={{
                    ...shadow,
                    ...center,
                    borderWidth: 1,
                    borderColor: '#ffffff66',
                    flex: 1,
                    gap: 2,
                    backgroundColor: i === 2 && !dark ? '#ffecd7' : peach,
                    paddingVertical: 9,
                    borderRadius: 18,
                  }}
                >
                  {i === 2 ? (
                    <Flame fill="#ffb656" color="#ed8843" size={26} />
                  ) : (
                    icon(i === 0 ? 'flower-outline' : 'calendar-outline', 23)
                  )}
                  <View>
                    {txt(n, 21)}
                    {txt(['minutes', 'sessions', 'day streak'][i], 13)}
                  </View>
                </Pressable>
              ))}
            </View>
            <View style={{ ...box, padding: 12 }}>
              <View style={row}>
                <MountainSnow color={ink} size={32} />
                <View style={{ flex: 1 }}>
                  {txt('Next Milestone', 16, true, ink, true)}
                  {txt(
                    level.isMaxLevel ? 'All levels reached' : 'Reach Level ' + milestone,
                    14,
                    false,
                    ink,
                    true,
                  )}
                </View>
                <View style={{ backgroundColor: soft, borderRadius: 15, padding: 7 }}>
                  {txt(level.level + ' / ' + milestone + ' levels', 12)}
                </View>
              </View>
              <View style={{ borderRadius: 20, height: 14, backgroundColor: dark ? paper : '#ebddd2' }}>
                <XP percent={(100 * level.level) / milestone} still={still} accent={accent} deep={deep} />
              </View>
            </View>
            <BookCover count={unlocked.length} open={jump('achievements')} />
            {notice && txt(notice, 15)}
          </>
        );
      case 'companions':
        return (
          <>
            <View style={{ ...row, height: 44, justifyContent: 'center' }}>
              {leaves(25)}
              {txt('Moments', 25)}
            </View>
            <Gallery
              onLayout={trackScene}
              paused={!sceneVisible}
              width={w - 40}
              selected={selected}
              owned={available}
              equipped={banner}
              still={still}
              ink={ink}
              card={card}
              soft={soft}
              startBanners={showBanners}
              onBanner={(b) => {
                const next = equipBanner(state, b);
                if (next !== state) {
                  setState(next);
                  sound('tap');
                }
              }}
              onEquip={(c) => {
                const next = accountReveals(state, equip(state, c), true);
                setState(next);
                sound(next.receipt ? 'unlock' : 'tap');
                if (next.receipt) go('summary');
              }}
              scrollTop={() => scroll.current?.scrollTo({ y: 0, animated: !still })}
            />
          </>
        );
      case 'achievements':
        return (
          <A.View entering={still ? undefined : SlideInDown.duration(360)}>
            <BadgeBook scrollTop={() => scroll.current?.scrollTo({ y: 0, animated: false })} won={won} back={jump('profile')} dark={dark} width={w - 40} />
          </A.View>
        );
      case 'edit':
      case 'timezone':
        return (
          <>
            {header(settingsOrigin.current)}
            {page === 'edit' ? (
              <View onLayout={trackScene} style={{ ...row, ...center, gap: 12, alignItems: 'flex-end' }}>
                {leaves(38)}
                <View
                  style={{
                    ...shadow,
                    ...center,
                    backgroundColor: soft + '99',
                    width: hero * 0.89,
                    height: hero * 0.89,
                    borderRadius: hero,
                    borderWidth: 7,
                    borderColor: card,
                  }}
                >
                  {playfulAvatar(id, hero * 0.76, hero * 0.89)}
                </View>
                {leaves(38)}
              </View>
            ) : (
              scene('portrait', hero)
            )}
            {txt(page === 'edit' ? 'Edit Nickname' : 'Time zone', 30)}
            {txt(
              page === 'edit'
                ? 'Choose a nickname for your\nMoments journey.'
                : 'Region/City (for example, America/New_York)',
              18,
              false,
            )}
            <TextInput
              accessibilityLabel={page === 'edit' ? 'Nickname' : 'Time zone'}
              style={
                page === 'edit'
                  ? {
                      ...input,
                      borderRadius: 32,
                      marginHorizontal: 6,
                      paddingVertical: 13,
                      fontSize: 21,
                      backgroundColor: card,
                    }
                  : input
              }
              selectTextOnFocus={page === 'edit'}
              value={name}
              maxLength={page === 'edit' ? 24 : 60}
              onChangeText={edit}
            />
            {error && txt(error)}
            {btn(
              'Save',
              () => {
                const value = name.trim();
                if (!value) return warn('Please enter a value.');
                const next = { ...state };
                if (page === 'edit') {
                  if (value !== state.userName) {
                    next.userName = value;
                    next.nicknameUpdated = true;
                    next.nicknameChanges = (state.nicknameChanges ?? 0) + 1;
                  }
                } else {
                  try {
                    new Intl.DateTimeFormat('en', { timeZone: value });
                    next.timeZone = value;
                  } catch {
                    return warn('Please check the time zone.');
                  }
                }
                unlock(next);
                accountReveals(state, next);
                setState(next);
                if (next.receipt) {
                  sound('unlock');
                  go('summary');
                } else {
                  sound('tap');
                  setScreen(settingsOrigin.current);
                }
              },
              'checkmark',
              false,
              false,
              'manual',
            )}
          </>
        );
      case 'progress':
        return (
          <>
            {header()}
            {landscape(1.15)}
            <View style={{ ...box, backgroundColor: soft }}>{meter(true)}</View>
            <Pressable style={{ ...box, backgroundColor: peach }} accessibilityRole="button" accessibilityLabel="View streak" onPress={jump('streak')}>
              <View style={row}>
                {icon('flame', 29, '#f09252')}
                <View style={{ flex: 1 }}>
                  {txt(state.currentStreak + '-day streak', 21, true, ink, true)}
                </View>
                {icon('chevron-forward', 18)}
              </View>
              <View style={row}>
                {weekDates.map((d) => {
                  const checked = state.streakDates.includes(d);
                  return (
                    <View key={d} style={{ ...center, gap: 6 }}>
                      {txt(days[(new Date(d + 'T12:00Z').getUTCDay() + 6) % 7], 13)}
                      <View
                        style={{
                          ...center,
                          borderRadius: 18,
                          width: 29,
                          height: 29,
                          backgroundColor: checked ? '#ffb44d55' : card,
                        }}
                      >
                        <DayMark state={state} date={d} size={27} />
                      </View>
                    </View>
                  );
                })}
              </View>
            </Pressable>
            {totals(true)}
            {txt('Recent session', 21, true, ink, true)}
            <View style={{ ...shadow, borderRadius: 19, overflow: 'hidden' }}>
              {line(
                'flower-outline',
                'Practice history',
                jump('history'),
                recent.length ? recent[0].validatedDurationMinutes + ' min' : undefined,
              )}
            </View>
          </>
        );
      case 'streak':
        return (
          <>
            {header(streakOrigin.current)}
            <StreakCalendar state={state} today={todayKey} ink={ink} card={card} dark={dark} />
          </>
        );
      case 'history':
        return (
          <>
            {header('progress')}
            {txt('Practice history', 30)}
            <PracticeHistory state={state} today={todayKey} ink={ink} card={card} dark={dark} />
          </>
        );
      case 'breath':
        return (
          <A.View
            entering={still ? undefined : FadeInDown.duration(370)}
            style={{ flexGrow: 1, justifyContent: 'space-evenly', gap: 12 }}
          >
            {header('home')}
            {scene('halo', Math.min(w - 12, hero * 1.78), 'meditating')}
            <A.View
              accessibilityLiveRegion="polite"
              key={countIn}
              entering={still ? undefined : FadeIn.duration(170)}
            >
              {countIn ? (
                <>
                  {txt(String(countIn), 64)}
                  {txt('Get ready', 20, false)}
                </>
              ) : (
                <>
                  {txt(MOMENTS_CONFIG.breathPhases[breathPhaseIndex].label, 40)}
                  {txt(breathPhaseIndex + 1 + ' of 4', 22, false)}
                  <View style={{ ...row, ...center }}>
                    {MOMENTS_CONFIG.breathPhases.map((a, i) => (
                      <View
                        key={a.label}
                        style={{
                          height: 15,
                          width: 15,
                          borderRadius: 9,
                          backgroundColor: i === breathPhaseIndex ? deep : accent + '66',
                        }}
                      />
                    ))}
                  </View>
                </>
              )}
            </A.View>
          </A.View>
        );
      case 'chime':
        return (
          <>
            {header('meditation')}
            {txt('Finish chime', 32)}
            {landscape(1.1)}
            {txt(
              prefs.sound
                ? 'Tap a sound to listen and save it.'
                : 'Sound is off in Settings. Your choice will still be saved.',
              16,
              false,
            )}
            {group(
              'At the end of your countdown',
              choices.filter(name => name !== 'Fart' || hasFart).map((name) => (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityLabel={name}
                  aria-checked={finishChime === name}
                  onPress={() => {
                    save({ ...prefs, chime: name });
                    playFinish(name);
                  }}
                  style={{
                    ...row,
                    backgroundColor: card,
                    padding: 15,
                    borderBottomWidth: 1,
                    borderColor: soft,
                  }}
                >
                  {icon('volume-medium-outline', 22)}
                  <View style={{ flex: 1 }}>{txt(name, 17, true, ink, true)}</View>
                  {finishChime === name && icon('checkmark', 23, dark ? ink : deep)}
                </Pressable>
              )),
            )}
            {btn('Done', () => setScreen('meditation'), 'checkmark')}
          </>
        );
      case 'meditation':
        if (activeSession)
          return (
            <>
              {txt(
                formatDuration(
                  activeSession.mode === 'countdown' ? Math.ceil(remaining / 1000) * 1000 : elapsed,
                ),
                72,
              )}
              {scene('halo', Math.min(w - 12, hero * 1.75), 'meditating')}
              {btn(
                activeSession.state === 'paused' ? 'Resume' : 'Pause',
                pauseOrResume,
                activeSession.state === 'paused' ? 'play' : 'pause',
              )}
              {btn('End', () => complete(false), 'stop', true)}
            </>
          );
        return (
          <>
            {header()}
            {txt('Choose a time and setting.', 17, false)}
            <View style={{ ...box, ...row, borderRadius: 30, padding: 6 }}>
              {(['countdown', 'countup'] as const).map((m, index) =>
                timerOption(m === 'countup' ? 'Count up' : 'Countdown', mode === m, () => setMode(m), index),
              )}
            </View>
            {mode === 'countdown' && (
              <View style={{ ...row, gap: w < 350 ? 6 : 9 }}>
                {MOMENTS_CONFIG.countdownDurations.map((n, index) =>
                  timerOption(n + 'm', selectedCountdown === n, () => setSelectedCountdown(n), index + 2),
                )}
              </View>
            )}
            <View onLayout={trackScene} style={{ flexGrow: 1, justifyContent: 'center' }}>{landscape(1.25)}</View>
            <View style={{ backgroundColor: peach, borderRadius: 48 }}>
              {txt(formatDuration(mode === 'countdown' ? selectedCountdown * 60000 : 0), 54)}
            </View>
            <View style={{ ...shadow, borderRadius: 22, overflow: 'hidden' }}>
              {line(
                'volume-medium-outline',
                'Finish chime',
                jump('chime'),
                prefs.sound ? finishChime : 'Muted',
              )}
            </View>
            {btn('Start meditation', () => beginMeditation(mode), 'flower-outline')}
          </>
        );
      case 'summary': {
        const r = state.receipt;
        if (!r) return btn('Home', jump('home'));
        const onNext = (use = false) => {
          if (breathCue.current) {
            clearTimeout(breathCue.current);
            breathCue.current = null;
          }
          if (!use) continueSound('tap');
          playFinish();
          const next = advance(state, r.index, use);
          setState(next);
          if (!next.receipt)
            go(
              r.source.startsWith('gallery-')
                ? 'companions'
                : r.source.startsWith('profile-')
                  ? 'profile'
                  : 'home',
            );
          else sound(rewardCue(next.receipt));
        };
        if (celebrating) return (
          <Celebration key={r.source + '-' + r.index} state={state} id={id}
            logo={leaves(29)} width={w} height={Math.min(920,usableHeight)}
            ink={ink} dark={dark} still={still} onNext={() => onNext()} />
        );
        return (
          <Rewards
            key={r.source + '-' + r.index}
            banner={banner}
            receipt={r}
            id={id}
            still={still}
            width={w}
            ink={ink}
            dark={dark}
            accent={accent}
            deep={deep}
            onNext={onNext}
          />
        );
      }
      case 'social':
        return (
          <>
            {header()}
            {scene('duo', hero)}
            {txt('Practice together', 39)}
            {txt('Coming later', 21, false)}
            {btn('Home', () => setScreen('home'), 'home-outline')}
          </>
        );
      case 'redeem': {
        const submit = () => {
          const result = redeemCode(state, giftCode);
          if (!result.next) return setGiftMessage(result.message);
          setGiftCode('');
          if (result.message) {
            setGiftMessage(result.message);
            sound('unlock');
          }
          apply(result.next);
        };
        return (
          <>
            {header('settings')}
            {heading('Enter Code')}
            {scene('solo', hero * 0.9)}
            {txt('Enter a special code to discover a hidden reward.', 17, false)}
            <TextInput accessibilityLabel="Reward code" style={input} placeholder="Enter code"
              placeholderTextColor={ink + '99'} value={giftCode} autoCapitalize="characters"
              autoCorrect={false} maxLength={64} returnKeyType="done" onSubmitEditing={submit}
              onChangeText={v => { setGiftCode(v); setGiftMessage(''); }} />
            {!!giftMessage && <View accessibilityLiveRegion="polite">{txt(giftMessage, 16)}</View>}
            {btn('Redeem', submit, 'checkmark')}
          </>
        );
      }
      case 'settings':
        return (
          <>
            {header('profile')}
            {heading('Settings')}
            {group(
              'Account',
              <>
                {linked ? (
                  <View style={{ ...row, padding: 14, backgroundColor: card }}>
                    {icon('person-outline', 23)}
                    <View style={{ flex: 1 }}>
                      {txt('Account ID', 17, true, ink, true)}
                      <Text selectable style={{ color: ink, fontFamily: 'Nunito_700Bold', fontSize: 13 }}>
                        {accountId}
                      </Text>
                    </View>
                  </View>
                ) : line('person-outline', 'Create account', () => openEmail(true))}
                {phoneMember && line('person-outline', 'Link email', () => openEmail(true))}
                {line('pencil', 'Edit Nickname', jump('edit'))}
                {line('globe-outline', 'Time zone', jump('timezone'))}
              </>,
            )}
            {group(
              'Preferences',
              <>
                {line('calendar-outline', 'Reminders', jump('reminders'))}
                <View style={{ ...row, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: card,
                  borderBottomWidth: 1, borderColor: '#b3836024', flexWrap: 'wrap' }}>
                  {txt('Appearance', 17, true, ink, true)}
                  <View style={{ ...row, gap: 2, borderRadius: 24, padding: 3, backgroundColor: soft }}>
                    {(['light', 'dark'] as const).map((mode) => (
                      <Pressable key={mode} accessibilityRole="button" accessibilityLabel={mode + ' mode'}
                        accessibilityState={{ selected: prefs.appearance === mode }}
                        onPress={() => appearance(mode)}
                        style={{ ...row, gap: 4, paddingHorizontal: 9, minHeight: 40, borderRadius: 22,
                          backgroundColor: prefs.appearance === mode ? card : 'transparent' }}>
                        {mode === 'light' ? <Sun size={16} color={ink} /> : <Moon size={16} color={ink} />}
                        {txt(mode === 'light' ? 'Light' : 'Dark', 15)}
                      </Pressable>
                    ))}
                  </View>
                </View>
                <View style={{ ...row, padding: 14, backgroundColor: card }}>
                  <View style={{ flex: 1 }}>
                    {txt('Low Power Mode', 17, true, ink, true)}
                    {txt('Pause animations across Moments.', 13, false, ink, true)}
                  </View>
                  <Switch
                    accessibilityLabel="Low Power Mode"
                    value={prefs.lowPower}
                    trackColor={{ true: deep }}
                    onValueChange={(lowPower) => save({ ...prefs, lowPower })}
                  />
                </View>
                {line(
                  'volume-high-outline',
                  'Sound',
                  () => save({ ...prefs, sound: !prefs.sound }),
                  prefs.sound ? 'On' : 'Off',
                )}
              </>,
            )}
            <View style={{ ...shadow, borderRadius: 20, backgroundColor: soft }}>
              <View style={{ borderRadius: 20, overflow: 'hidden' }}>
                {line('star', 'Enter Code', () => {
                  setGiftCode('');
                  setGiftMessage('');
                  go('redeem');
                })}
              </View>
            </View>
            {syncWarning && txt(syncWarning, 14, false)}
            {line('people-outline', 'Practice together', jump('social'))}
            {linked ? (
              line('log-out-outline', 'Sign out', async () => {
                try {
                  await saves.current;
                  await emailAuth.signOut();
                  setAccountId(undefined);
                  setAccountNotice('');
                  setPhoneMember(false);
                  const guest = await momentsRepository.load();
                  save(readPreferences(guest.preferences));
                  setState(guest);
                  go('intro');
                } catch {
                  warn('Unable to sign out. Try again.');
                }
              })
            ) : (
              line('log-out-outline', 'Return to welcome screen', jump('intro'))
            )}
            {!!error && txt(error)}
          </>
        );
      case 'reminders':
        return (
          <>
            {header(settingsOrigin.current)}
            {heading('Reminders', true)}
            <View style={{ ...box, ...row }}>
              {icon('notifications-outline')}
              {txt('Daily reminder', 18)}
              <Switch
                accessibilityLabel="Daily reminder"
                trackColor={{ true: accent }}
                value={draft.enabled}
                onValueChange={(enabled) => setDraft({ ...draft, enabled })}
              />
            </View>
            <View style={{ ...box, ...row }}>
              {icon('time-outline')}
              {txt('Time', 17)}
              <View style={{ flex: 1 }}>
                <ClockWheel
                  time={draft.time}
                  change={(time) => setDraft((d) => ({ ...d, time }))}
                  ink={ink}
                  soft={soft}
                />
              </View>
            </View>
            {txt('Weekdays', 18, true, ink, true)}
            <View style={{ ...row, gap: 4 }}>
              {days.map((d, i) => {
                const on = draft.days.includes(i);
                return (
                  <Pressable
                    key={d}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        days: on ? draft.days.filter((n) => n !== i) : [...draft.days, i],
                      })
                    }
                    style={{
                      flex: 1,
                      borderRadius: 13,
                      paddingVertical: 13,
                      backgroundColor: on ? deep : card,
                    }}
                  >
                    {txt(d, 14, true, on ? 'white' : ink)}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ ...box, ...row }}>
              {icon('moon-outline')}
              <View style={{ flex: 1 }}>
                {txt('Quiet reminder', 18, true, ink, true)}
                {txt('Show a gentle in-app reminder without sound.', 15, false, ink, true)}
              </View>
              <Switch
                accessibilityLabel="Quiet reminder"
                trackColor={{ true: accent }}
                value={draft.quiet}
                onValueChange={(quiet) => setDraft({ ...draft, quiet })}
              />
            </View>
            {txt('Reminders appear while Moments is open.', 15, false)}
            {error && txt(error)}
            {btn(
              'Save',
              () => {
                if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time) || (draft.enabled && !draft.days.length))
                  return warn('Choose at least one day.');
                save(draft);
                setScreen('settings');
              },
              'checkmark',
            )}
          </>
        );
    }
  }
  const hide = active || ['summary', 'intro', 'account'].includes(page);
  const tab =
    page === 'breath' || page === 'chime'
      ? 'meditation'
      : page === 'social'
        ? 'home'
        : page === 'streak' ? streakOrigin.current
        : page === 'history'
          ? 'progress'
          : tabs.some((t) => t.key === page)
            ? page
            : 'profile';
  return (
    <ThemeProvider theme={theme}>
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: width > w ? '#ece5dd' : paper, alignItems: 'center' }}>
        <ExpoStatusBar style={dark ? 'light' : 'dark'} />
        <Gradient
          colors={dark ? [paper, '#30283f'] : [background, paper]}
          style={{
            width: w,
            flex: 1,
            maxHeight: width > w ? 920 : undefined,
            marginVertical: 'auto',
            overflow: 'hidden',
            borderRadius: width > w ? 32 : 0,
            ...shadow,
          }}
        >
          {celebrating ? <>
            <Image source={palette(stage?.kind === 'streak' ? currentBanner('cloud', ['cloud']) : banner).art}
              resizeMode="cover" style={{ position:'absolute', width:'100%', height:'100%' }}/>
            <Gradient colors={dark ? ['#201834aa','#21172bc9','#26193499'] : stage?.kind === 'streak'
              ? ['#be9afa66','#ffe6ba99','#caa4ff66'] : ['#ffffff30','#fffce6aa','#ffffff20']}
              style={{position:'absolute',inset:0}}/>
          </> : page === 'streak' ? <StreakSky dark={dark} /> : <Atmosphere
            banner={banner}
            still={still}
            dark={dark}
            hour={currentHour}
            practice={!!active || page === 'breath'}
            subtle={
              !preview && ![
                'home',
                'profile',
                'edit',
                'progress',
                'meditation',
                'chime',
                'breath',
                'achievements',
                'companions',
              ].includes(page)
            }
          />}
          {due && !hide && (
            <Pressable onPress={jump('meditation')} style={{ backgroundColor: soft, padding: 9 }}>
              {txt('Time for a mindful moment  ›')}
            </Pressable>
          )}
          <ScrollView
            automaticallyAdjustKeyboardInsets
            style={{ marginTop: insets.top }}
            ref={scroll}
            onScroll={Platform.OS !== 'web' ? ({ nativeEvent: e }) => {
              const { top, bottom } = sceneBounds.current;
              setSceneVisible(e.contentOffset.y < bottom && e.contentOffset.y + e.layoutMeasurement.height > top);
            } : undefined}
            key={page === 'summary' ? page + state.receipt?.index : page}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: page === 'streak' ? 13 : 20,
              paddingTop: page === 'streak' ? 6 : page === 'home' ? 8 : 16,
              paddingBottom: hide ? 16 + insets.bottom : page === 'edit' ? Math.round(hero * 0.53) : page === 'home' ? 10 : 16,
              gap: page === 'streak' ? (usableHeight < 640 ? 5 : 9) : page === 'profile' || page === 'settings' ? 8 : page === 'companions' ? 5 : 12,
              justifyContent: hide
                ? 'space-evenly'
                : page === 'companions' || page === 'achievements' || page === 'history' || page === 'streak'
                  ? 'flex-start'
                  : 'space-between',
            }}
          >
            {render()}
          </ScrollView>
          {!hide && (
            <Box
              backgroundColor="paper"
              paddingVertical="s"
              paddingHorizontal="m"
              borderRadius="round"
              style={{
                ...row,
                gap: 1,
                paddingHorizontal: 6,
                paddingBottom: Math.max(8, insets.bottom),
                borderTopWidth: 1,
                borderColor: '#c7865228',
                borderRadius: 24,
              }}
            >
              {tabs.map((t, i) => (
                <Pressable
                  key={t.key}
                  accessibilityRole="tab"
                  accessibilityLabel={t.label}
                  aria-selected={t.key === tab}
                  onPress={() => setScreen(t.key)}
                  style={{
                    ...center,
                    flex: t.key === 'companions' ? 1.53 : 1,
                    paddingVertical: 6,
                    backgroundColor: t.key === tab ? (dark ? deep : accent + '55') : 'transparent',
                    borderRadius: 22,
                  }}
                >
                  {t.key === 'companions' ? (
                    <PawPrint size={24} color={t.key === tab && !dark ? deep : ink} />
                  ) : (
                    icon(
                      (
                        [
                          'home-outline',
                          'flower-outline',
                          'stats-chart',
                          'people-outline',
                          'person-outline',
                        ] as const
                      )[i],
                      26,
                      t.key === tab && !dark ? deep : ink,
                    )
                  )}
                  {txt(t.label, w < 355 ? 10 : 12)}
                </Pressable>
              ))}
            </Box>
          )}
          {isHydrated && (
            <FreezeNotice key={linked ? 'account' : 'guest'} grants={state.freezeGrants} deferred={!!celebrating}
              inventory={state.streakFreezeInventory} top={insets.top + 10} dark={dark} still={still} />
          )}
        </Gradient>
      </SafeAreaView>
    </ThemeProvider>
  );
}
