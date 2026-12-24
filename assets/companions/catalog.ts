import type { ImageSourcePropType } from 'react-native';

export const companionIds = ['lily', 'cloud', 'sol', 'pebble', 'sprout', 'luna', 'ripple', 'fern', 'mochi', 'ember', 'bloom', 'dew', 'wisp', 'taro', 'piko', 'hi5fan'] as const;
export type CompanionId = typeof companionIds[number];
export type Expression = 'happy' | 'meditating' | 'sleeping' | 'celebrating' | 'comforting' | 'surprised';
export type Motion = 'none' | 'idle' | 'breathe' | 'sleep' | 'celebrate' | 'greet' | 'float' | 'comfort';
export type Companion = { name: string; accent: string; background: string; expressions: Record<Expression, ImageSourcePropType> };

export const companions: Record<CompanionId, Companion> = {
  lily: {
    name: 'Lily', accent: '#A4BC72', background: '#EDF1D8',
    expressions: {
      happy: require('./assets/lily/happy.png'),
      meditating: require('./assets/lily/meditating.png'),
      sleeping: require('./assets/lily/sleeping.png'),
      celebrating: require('./assets/lily/celebrating.png'),
      comforting: require('./assets/lily/comforting.png'),
      surprised: require('./assets/lily/surprised.png'),
    },
  },
  cloud: {
    name: 'Cloud', accent: '#BCA0D6', background: '#EFE3F5',
    expressions: {
      happy: require('./assets/cloud/happy.png'),
      meditating: require('./assets/cloud/meditating.png'),
      sleeping: require('./assets/cloud/sleeping.png'),
      celebrating: require('./assets/cloud/celebrating.png'),
      comforting: require('./assets/cloud/comforting.png'),
      surprised: require('./assets/cloud/surprised.png'),
    },
  },
  sol: {
    name: 'Sol', accent: '#EBA761', background: '#FEEAD4',
    expressions: {
      happy: require('./assets/sol/happy.png'),
      meditating: require('./assets/sol/meditating.png'),
      sleeping: require('./assets/sol/sleeping.png'),
      celebrating: require('./assets/sol/celebrating.png'),
      comforting: require('./assets/sol/comforting.png'),
      surprised: require('./assets/sol/surprised.png'),
    },
  },
  pebble: {
    name: 'Pebble', accent: '#889BBF', background: '#E5E9F2',
    expressions: {
      happy: require('./assets/pebble/happy.png'),
      meditating: require('./assets/pebble/meditating.png'),
      sleeping: require('./assets/pebble/sleeping.png'),
      celebrating: require('./assets/pebble/celebrating.png'),
      comforting: require('./assets/pebble/comforting.png'),
      surprised: require('./assets/pebble/surprised.png'),
    },
  },
  sprout: {
    name: 'Sprout', accent: '#ADBD72', background: '#EDF1D8',
    expressions: {
      happy: require('./assets/sprout/happy.png'),
      meditating: require('./assets/sprout/meditating.png'),
      sleeping: require('./assets/sprout/sleeping.png'),
      celebrating: require('./assets/sprout/celebrating.png'),
      comforting: require('./assets/sprout/comforting.png'),
      surprised: require('./assets/sprout/surprised.png'),
    },
  },
  luna: {
    name: 'Luna', accent: '#A49ACB', background: '#EDE5F5',
    expressions: {
      happy: require('./assets/luna/happy.png'),
      meditating: require('./assets/luna/meditating.png'),
      sleeping: require('./assets/luna/sleeping.png'),
      celebrating: require('./assets/luna/celebrating.png'),
      comforting: require('./assets/luna/comforting.png'),
      surprised: require('./assets/luna/surprised.png'),
    },
  },
  ripple: {
    name: 'Ripple', accent: '#75BFCB', background: '#E2F2EF',
    expressions: {
      happy: require('./assets/ripple/happy.png'),
      meditating: require('./assets/ripple/meditating.png'),
      sleeping: require('./assets/ripple/sleeping.png'),
      celebrating: require('./assets/ripple/celebrating.png'),
      comforting: require('./assets/ripple/comforting.png'),
      surprised: require('./assets/ripple/surprised.png'),
    },
  },
  fern: {
    name: 'Fern', accent: '#8FA865', background: '#EDF2DE',
    expressions: {
      happy: require('./assets/fern/happy.png'),
      meditating: require('./assets/fern/meditating.png'),
      sleeping: require('./assets/fern/sleeping.png'),
      celebrating: require('./assets/fern/celebrating.png'),
      comforting: require('./assets/fern/comforting.png'),
      surprised: require('./assets/fern/surprised.png'),
    },
  },
  mochi: {
    name: 'Mochi', accent: '#E4A2AE', background: '#FBE3E7',
    expressions: {
      happy: require('./assets/mochi/happy.png'),
      meditating: require('./assets/mochi/meditating.png'),
      sleeping: require('./assets/mochi/sleeping.png'),
      celebrating: require('./assets/mochi/celebrating.png'),
      comforting: require('./assets/mochi/comforting.png'),
      surprised: require('./assets/mochi/surprised.png'),
    },
  },
  ember: {
    name: 'Ember', accent: '#E89472', background: '#FCE6DA',
    expressions: {
      happy: require('./assets/ember/happy.png'),
      meditating: require('./assets/ember/meditating.png'),
      sleeping: require('./assets/ember/sleeping.png'),
      celebrating: require('./assets/ember/celebrating.png'),
      comforting: require('./assets/ember/comforting.png'),
      surprised: require('./assets/ember/surprised.png'),
    },
  },
  bloom: {
    name: 'Bloom', accent: '#E294AB', background: '#FBE2E8',
    expressions: {
      happy: require('./assets/bloom/happy.png'),
      meditating: require('./assets/bloom/meditating.png'),
      sleeping: require('./assets/bloom/sleeping.png'),
      celebrating: require('./assets/bloom/celebrating.png'),
      comforting: require('./assets/bloom/comforting.png'),
      surprised: require('./assets/bloom/surprised.png'),
    },
  },
  dew: {
    name: 'Dew', accent: '#B2C579', background: '#EEF2DE',
    expressions: {
      happy: require('./assets/dew/happy.png'),
      meditating: require('./assets/dew/meditating.png'),
      sleeping: require('./assets/dew/sleeping.png'),
      celebrating: require('./assets/dew/celebrating.png'),
      comforting: require('./assets/dew/comforting.png'),
      surprised: require('./assets/dew/surprised.png'),
    },
  },
  wisp: {
    name: 'Wisp', accent: '#D5BE98', background: '#FAEBD5',
    expressions: {
      happy: require('./assets/wisp/happy.png'),
      meditating: require('./assets/wisp/meditating.png'),
      sleeping: require('./assets/wisp/sleeping.png'),
      celebrating: require('./assets/wisp/celebrating.png'),
      comforting: require('./assets/wisp/comforting.png'),
      surprised: require('./assets/wisp/surprised.png'),
    },
  },
  taro: {
    name: 'Taro', accent: '#B19ACB', background: '#F0E4F5',
    expressions: {
      happy: require('./assets/taro/happy.png'),
      meditating: require('./assets/taro/meditating.png'),
      sleeping: require('./assets/taro/sleeping.png'),
      celebrating: require('./assets/taro/celebrating.png'),
      comforting: require('./assets/taro/comforting.png'),
      surprised: require('./assets/taro/surprised.png'),
    },
  },
  piko: {
    name: 'Piko', accent: '#E5A188', background: '#FBE5DB',
    expressions: {
      happy: require('./assets/piko/happy.png'),
      meditating: require('./assets/piko/meditating.png'),
      sleeping: require('./assets/piko/sleeping.png'),
      celebrating: require('./assets/piko/celebrating.png'),
      comforting: require('./assets/piko/comforting.png'),
      surprised: require('./assets/piko/surprised.png'),
    },
  },
  hi5fan: {
    name: "Hi5Fan", accent: "#e64e39", background: "#fff1cf",
    expressions: {
      happy: require('./assets/hi5fan/happy.png'),
      meditating: require('./assets/hi5fan/meditating.png'),
      sleeping: require('./assets/hi5fan/sleeping.png'),
      celebrating: require('./assets/hi5fan/celebrating.png'),
      comforting: require('./assets/hi5fan/comforting.png'),
      surprised: require('./assets/hi5fan/surprised.png'),
    },
  },
};

export const expressionForMotion: Record<Motion, Expression> = {
  none: 'happy', idle: 'happy', breathe: 'meditating', sleep: 'sleeping',
  celebrate: 'celebrating', greet: 'happy', float: 'happy', comfort: 'comforting',
};

export const floatingCompanions: ReadonlySet<CompanionId> = new Set(['cloud', 'sol', 'luna', 'wisp']);

export function resolveCompanionId(value: unknown): CompanionId {
  if (value === 'moss') return 'lily';
  if (value === 'drift') return 'cloud';
  return typeof value === 'string' && (companionIds as readonly string[]).includes(value) ? value as CompanionId : 'lily';
}
