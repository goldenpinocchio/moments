import { Badge } from './Details';
import { useCardPalette } from './useCardPalette';
import { Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Flower2, Sparkles, Trophy, Wind, Zap } from 'lucide-react-native';
import { companions } from '../../assets/companions/catalog';
import type { Milestone } from '../domain/milestones';
import { Reveal, XP } from './delight';

type Props = {
  goal: Milestone;
  celebrating: boolean;
  compact: boolean;
  dark: boolean;
  still: boolean;
  onPractice: () => void;
};

export function MilestoneCard({ goal, celebrating, compact, dark, still, onPractice }: Props) {
  const palette = useCardPalette(dark);
  const { ink } = palette;
  const labelColor = palette.label;
  const size = compact ? 45 : 56;
  const Icon = celebrating ? Trophy : goal.metric === 'breaths' ? Wind : goal.metric === 'level' ? Zap : Flower2;
  const name = goal.companion && companions[goal.companion].name;
  const title = celebrating && name ? name + ' unlocked!' : goal.title;
  const detail = celebrating ? 'Milestone reached!' : goal.detail;
  const reward = goal.badge && (goal.companion ? goal.badge.title + ' · ' : '') + '+' + goal.badge.xp + ' XP';
  const percent = celebrating ? 100 : goal.percent;
  const action = goal.metric === 'breaths' ? 'Take a breath' : 'Choose a meditation';
  return (
    <Pressable accessibilityRole="button" disabled={celebrating} onPress={onPractice}
      accessibilityLabel={title + '. ' + detail + (reward ? '. ' + reward : '') + (celebrating ? '' : '. ' + action)}
      style={({ pressed }) => ({ opacity: pressed ? 0.83 : 1 })}>
      <LinearGradient colors={palette.surface}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ borderRadius: 23, borderWidth: 2, borderColor: dark ? palette.accent : '#ffffff',
          paddingHorizontal: 12, paddingVertical: compact ? 6 : 10, gap: 7, shadowColor: palette.accent,
          shadowOffset: { width: 0, height: 3 }, shadowRadius: 7, shadowOpacity: 0.23, elevation: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LinearGradient colors={['#fffbee', '#ffe4a4']}
            style={{ width: size, height: size, borderRadius: size, borderWidth: 2, borderColor: 'white',
              alignItems: 'center', justifyContent: 'center' }}>
            {goal.companion ? (
              <Image source={companions[goal.companion].expressions[celebrating ? 'celebrating' : 'happy']}
                resizeMode="contain" style={{ width: size - 3, height: size - 3 }} />
            ) : goal.badge ? <Badge id={goal.badge.id} size={size} /> : <Icon size={size * 0.55} color="#813679" />}
            <Sparkles size={16} color="#e6970e" fill="#ffe67c" style={{ position: 'absolute', top: -3, right: -5 }} />
          </LinearGradient>
          <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Text style={{ color: labelColor, fontFamily: 'Nunito_900Black', fontSize: 11, letterSpacing: 1 }}>
              {celebrating ? 'WELL DONE!' : 'NEXT MILESTONE'}
            </Text>
            <Reveal key={goal.id + celebrating} still={still}>
              <Text numberOfLines={2} adjustsFontSizeToFit style={{ color: ink, fontFamily: 'Nunito_900Black', fontSize: compact ? 17 : 19 }}>
                {title}
              </Text>
              <Text style={{ color: ink, fontFamily: 'Nunito_700Bold', fontSize: 13 }}>{detail}</Text>
              {reward && <Text style={{color: labelColor, fontFamily:'Nunito_900Black', fontSize:12}}>{reward}</Text>}
            </Reveal>
          </View>
          {!celebrating && <ChevronRight size={20} color={labelColor} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 11, borderRadius: 12, backgroundColor: palette.track }}>
            <XP percent={percent} still={still} accent={celebrating ? '#ffd969' : palette.bar[0]} deep={celebrating ? '#ea9421' : palette.bar[1]} />
          </View>
          {!celebrating && goal.metric !== 'level' &&
            <Text style={{ color: labelColor, fontFamily: 'Nunito_900Black', fontSize: 12 }}>{goal.current} / {goal.target}</Text>}
        </View>
      </LinearGradient>
    </Pressable>
  );
}
