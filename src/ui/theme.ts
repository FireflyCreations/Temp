import { Platform } from 'react-native';

export const colors = {
  bg: '#140f1a',
  panel: '#211a2b',
  panelEdge: '#3a2f48',
  parchment: '#f3e3c3',
  parchmentDark: '#d9c39a',
  ink: '#2b1d12',
  inkSoft: '#5c4632',
  text: '#f6ead6',
  textDim: '#b9a78f',
  brass: '#e0a943',
  rust: '#c2532f',
  hp: '#d9463b',
  block: '#5aa4d6',
  energy: '#f2c14e',
  heatCold: '#4a6a8a',
  heatHot: '#ff8a2a',
  heatRed: '#ff3b2f',
  attack: '#b8432f',
  skill: '#3f7a6a',
  power: '#7a4fa3',
  curse: '#4a4048',
  scrip: '#9fd27a',
};

export const typeColor = { attack: colors.attack, skill: colors.skill, power: colors.power, curse: colors.curse } as const;

export const rarityColor = {
  starter: '#8a7a66',
  crew: '#d9705a',
  common: '#9aa3ad',
  uncommon: '#4fa3d9',
  rare: '#e0a943',
  curse: '#5a4a55',
} as const;

/** A serif face gives the frontier, wanted-poster feel. */
export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
