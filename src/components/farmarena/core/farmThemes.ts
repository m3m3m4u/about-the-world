import type { Season } from './types';
export interface SeasonTheme {
  season: Season;
  label: string;
  skyColor: string;
  groundColor: string;
  gridColor: string;
  lightColor: string;
  foliagePrimary: string;
  foliageSecondary: string;
}
export const FARM_LANDSCAPE_THEME: SeasonTheme = {
  season: 'spring', label: 'Hof', skyColor: '#dce6ec', groundColor: '#5c7450',
  gridColor: '#f8fafc', lightColor: '#fffdf7', foliagePrimary: '#4d7c42', foliageSecondary: '#659454',
};

/** Legacy name retained for existing render components and saved-game integrations. */
export function getSeasonTheme(_week = 1): SeasonTheme {
  void _week; // Retain compatibility with render callers; week no longer changes the palette.
  return FARM_LANDSCAPE_THEME;
}
