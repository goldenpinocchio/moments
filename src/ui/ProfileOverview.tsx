import { useCardPalette } from './useCardPalette';
import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';

const icons = {
  streak: `<path stroke="#ffab00" d="M24 2v4M8 10l3 4M2 22l4 1M38 13l3-4M42 20l4-1"/>
    <path fill="#ff8924" d="M24 9C12 15 18 22 13 23L10 18C-3 37 14 46 24 46S48 35 35 18L33 24C32 18 24 14 24 9Z"/>
    <path stroke="none" fill="#fff19d" d="M23 44Q13 42 18 32Q21 36 23 24Q39 42 23 44"/> `,
  level: `<rect x="3" y="32" width="12" height="11" rx="3" fill="#30dccc"/>
    <rect x="15" y="26" width="12" height="17" rx="3" fill="#ffcf21"/>
    <rect x="27" y="20" width="12" height="23" rx="3" fill="#ff8014"/>
    <path d="M2 43H42"/><path stroke="#00aaa9" d="M5 27Q16 23 25 14L22 14M25 14L25 17"/>
    <path fill="#ffce24" d="M34 2L37 7L43 8L39 12L40 17L34 15L29 17L30 12L26 8L32 7Z"/>`,
  minutes: `<rect x="16" y="3" width="12" height="6" rx="3" fill="#18cdd2"/>
    <circle cx="22" cy="27" r="17" fill="#ef71ab"/><circle cx="22" cy="27" r="13.5" stroke="none" fill="#fff8e7"/>
    <path d="M22 16v2M11 27h2M21 27l6-6"/>
    <path d="M35 36Q36 26 46 26Q45 34 40 36L47 39Q44 44 35 40Z" stroke="#315e12" fill="#84ca17"/>
    <path fill="#fffbea" d="M28 31C29 24 37 26 36 32C43 31 44 39 38 39C40 46 32 47 30 43C25 48 20 41 24 38C17 34 23 27 28 31Z"/>
    <circle cx="31" cy="36" r="3.5" fill="#ffba00" stroke="none"/>`,
  xp: `<path stroke="#ffae00" d="M6 12l4 3M2 23h5M4 34l5-3M38 15l4-3M41 23h5M39 31l4 3"/>
    <path fill="#ffc023" d="M22 4H36L26 19H37L15 45L21 26H10Z"/>
    <path stroke="#ffeb67" stroke-width="2" d="M15 23L24 7H30"/>`,
};

type Props = {
  streak: number;
  minutes: number;
  level: number;
  xp: number;
  width: number;
  dark: boolean;
  compact: boolean;
};

export function ProfileOverview({ streak, minutes, level, xp, width, dark, compact }: Props) {
  const palette = useCardPalette(dark);
  const color = palette.label;
  const size = compact ? 25 : Math.min(37, width * 0.103);
  const fontSize = Math.min(18, width * 0.049);
  const row = { flexDirection: 'row', alignItems: 'center', gap: 6 } as const;
  function stat(key: keyof typeof icons, value: string, flex: number) {
    return (
      <View style={{ ...row, flex }}>
        <SvgXml
          width={size}
          height={size}
          xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 49 49">
        <g stroke="${palette.label}" fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</g>
      </svg>`}
        />
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          style={{
            flex: 1,
            color,
            fontFamily: 'Nunito_900Black',
            fontSize: key === 'minutes' ? Math.max(12, fontSize * 0.8) : fontSize,
          }}
        >
          {value}
        </Text>
      </View>
    );
  }
  return (
    <LinearGradient
      colors={palette.surface}
      style={{
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#ffffffaa',
        paddingHorizontal: width < 320 ? 9 : 14,
        paddingVertical: compact ? 7 : 12,
        gap: compact ? 3 : 7,
        shadowColor: palette.accent,
        shadowOpacity: 0.36,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 3 },
      }}
    >
      <Text style={{ color, fontFamily: 'Nunito_900Black', fontSize: fontSize * 0.94, marginLeft: 3 }}>
        OVERVIEW
      </Text>
      <View style={row}>
        {stat('streak', streak + '-day streak', 1.65)}
        {stat('level', 'Level ' + level, 1)}
      </View>
      <View style={row}>
        {stat('minutes', minutes + (minutes === 1 ? ' minute' : ' minutes') + ' practiced', 1.65)}
        {stat('xp', xp + ' XP', 1)}
      </View>
    </LinearGradient>
  );
}
