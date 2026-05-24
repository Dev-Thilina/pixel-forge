/**
 * Theme definitions for the pixel art editor.
 * Each theme provides a complete color palette for the entire UI.
 */
export interface ThemeColors {
  bgPrimary: string;
  bgSecondary: string;
  bgTertiary: string;
  bgCanvas: string;
  bgHover: string;
  bgActive: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  borderActive: string;
  accent: string;
  accentHover: string;
  accentMuted: string;
  accentText: string;
  danger: string;
  success: string;
  warning: string;
  shadow: string;
  scrollbarThumb: string;
  scrollbarThumbHover: string;
  bgPanel: string;
  bgCard: string;
  bgInput: string;
  borderCard: string;
  starterBg: string;
  starterHeroBg: string;
  surfacePanel: string;
  surfaceGlow: string;
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
}

export type ThemeId = 'dark' | 'light' | 'nord' | 'dracula';

export const THEMES: Record<ThemeId, Theme> = {
  dark: {
    id: 'dark',
    name: 'Dark',
    colors: {
      bgPrimary: '#1e1e1e',
      bgSecondary: '#252526',
      bgTertiary: '#2d2d2d',
      bgCanvas: '#1a1a1a',
      bgHover: '#3c3c3c',
      bgActive: '#2a3d5a',
      textPrimary: '#cccccc',
      textSecondary: '#999999',
      textMuted: '#888888',
      border: '#3c3c3c',
      borderLight: '#555555',
      borderActive: '#4a9eff',
      accent: '#007acc',
      accentHover: '#0997f0',
      accentMuted: '#094771',
      accentText: '#ffffff',
      danger: '#d32f2f',
      success: '#2ecc71',
      warning: '#f39c12',
      shadow: 'rgba(0,0,0,0.4)',
      scrollbarThumb: '#424242',
      scrollbarThumbHover: '#555555',
      bgPanel: '#252526',
      bgCard: '#2d2d2d',
      bgInput: '#1e1e1e',
      borderCard: '#3c3c3c',
      starterBg: 'radial-gradient(circle at 20% 18%, rgba(0, 122, 204, 0.15), transparent 25%), radial-gradient(circle at 80% 14%, rgba(243, 156, 18, 0.1), transparent 22%), linear-gradient(145deg, #151515, #222222)',
      starterHeroBg: '#1e1e1e',
      surfacePanel: 'linear-gradient(180deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02))',
      surfaceGlow: 'radial-gradient(circle at top, rgba(0, 122, 204, 0.12), transparent 44%)',
    },
  },
  light: {
    id: 'light',
    name: 'Light',
    colors: {
      bgPrimary: '#fbfbfb',
      bgSecondary: '#f0f0f0',
      bgTertiary: '#e5e5e5',
      bgCanvas: '#e0e0e0',
      bgHover: '#e0e0e0',
      bgActive: '#cde0f5',
      textPrimary: '#1f1f1f',
      textSecondary: '#555555',
      textMuted: '#7a7a7a',
      border: '#d3d3d3',
      borderLight: '#bebebe',
      borderActive: '#007acc',
      accent: '#007acc',
      accentHover: '#005999',
      accentMuted: '#cde0f5',
      accentText: '#ffffff',
      danger: '#d32f2f',
      success: '#27ae60',
      warning: '#e67e22',
      shadow: 'rgba(0,0,0,0.08)',
      scrollbarThumb: '#c4c4c4',
      scrollbarThumbHover: '#a8a8a8',
      bgPanel: '#ffffff',
      bgCard: '#f5f5f5',
      bgInput: '#ffffff',
      borderCard: '#e5e5e5',
      starterBg: 'radial-gradient(circle at 20% 18%, rgba(0, 122, 204, 0.08), transparent 28%), radial-gradient(circle at 80% 14%, rgba(230, 126, 34, 0.06), transparent 24%), linear-gradient(145deg, #fbfbfb, #f0f0f0)',
      starterHeroBg: '#ffffff',
      surfacePanel: 'linear-gradient(180deg, #ffffff, #fafafa)',
      surfaceGlow: 'radial-gradient(circle at top, rgba(0, 122, 204, 0.05), transparent 44%)',
    },
  },
  nord: {
    id: 'nord',
    name: 'Nord',
    colors: {
      bgPrimary: '#2e3440',
      bgSecondary: '#3b4252',
      bgTertiary: '#434c5e',
      bgCanvas: '#242933',
      bgHover: '#4c566a',
      bgActive: '#3b4252',
      textPrimary: '#eceff4',
      textSecondary: '#d8dee9',
      textMuted: '#81a1c1',
      border: '#4c566a',
      borderLight: '#616e88',
      borderActive: '#88c0d0',
      accent: '#88c0d0',
      accentHover: '#8fbcbb',
      accentMuted: '#434c5e',
      accentText: '#2e3440',
      danger: '#bf616a',
      success: '#a3be8c',
      warning: '#ebcb8b',
      shadow: 'rgba(0,0,0,0.5)',
      scrollbarThumb: '#4c566a',
      scrollbarThumbHover: '#616e88',
      bgPanel: '#2e3440',
      bgCard: '#3b4252',
      bgInput: '#242933',
      borderCard: '#434c5e',
      starterBg: 'radial-gradient(circle at 20% 18%, rgba(136, 192, 208, 0.15), transparent 25%), radial-gradient(circle at 80% 14%, rgba(163, 190, 140, 0.1), transparent 22%), linear-gradient(145deg, #242933, #2e3440)',
      starterHeroBg: '#2e3440',
      surfacePanel: 'linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.01))',
      surfaceGlow: 'radial-gradient(circle at top, rgba(136, 192, 208, 0.12), transparent 44%)',
    },
  },
  dracula: {
    id: 'dracula',
    name: 'Dracula',
    colors: {
      bgPrimary: '#282a36',
      bgSecondary: '#2d2f3f',
      bgTertiary: '#363850',
      bgCanvas: '#21222c',
      bgHover: '#44475a',
      bgActive: '#3a3c52',
      textPrimary: '#f8f8f2',
      textSecondary: '#d0d0c8',
      textMuted: '#6272a4',
      border: '#44475a',
      borderLight: '#565a7a',
      borderActive: '#bd93f9',
      accent: '#bd93f9',
      accentHover: '#caa9fa',
      accentMuted: '#363850',
      accentText: '#f8f8f2',
      danger: '#ff5555',
      success: '#50fa7b',
      warning: '#f1fa8c',
      shadow: 'rgba(0,0,0,0.5)',
      scrollbarThumb: '#44475a',
      scrollbarThumbHover: '#565a7a',
      bgPanel: '#282a36',
      bgCard: '#1e1f29',
      bgInput: '#21222c',
      borderCard: '#44475a',
      starterBg: 'radial-gradient(circle at 20% 18%, rgba(189, 147, 249, 0.15), transparent 25%), radial-gradient(circle at 80% 14%, rgba(80, 250, 123, 0.1), transparent 22%), linear-gradient(145deg, #1e1f29, #282a36)',
      starterHeroBg: '#282a36',
      surfacePanel: 'linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.01))',
      surfaceGlow: 'radial-gradient(circle at top, rgba(189, 147, 249, 0.12), transparent 44%)',
    },
  },
};
