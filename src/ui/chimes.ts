export const chimes = {
  Namaste: require('../../assets/chimes/Namaste.mp3'),
  Nature: require('../../assets/chimes/Nature.mp3'),
  Ocean: require('../../assets/chimes/Ocean.mp3'),
  Fart: require('../../assets/chimes/Fart.mp3'),
  Piano: require('../../assets/chimes/Piano.mp3'),
};
export type Chime = keyof typeof chimes;
export const choices = Object.keys(chimes) as Chime[];

export const cues = {
  tap: require('../../assets/notifications/tap.mp3'),
  unlock: require('../../assets/notifications/unlock.mp3'),
};
