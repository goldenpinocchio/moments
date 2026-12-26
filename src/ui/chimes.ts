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
  breath: require('../../assets/notifications/breath.mp3'),
  tap: require('../../assets/notifications/tap.mp3'),
  streak: require('../../assets/notifications/steak-continued.mp3'),
  unlock2: require('../../assets/notifications/unlock 2.mp3'),
  unlock: require('../../assets/notifications/unlock.mp3'),
};
