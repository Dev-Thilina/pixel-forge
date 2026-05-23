import { create } from 'zustand';
import type { Color, RGBA } from '@shared/types';
import { rgbaToColor } from '@shared/color';

interface ColorState {
  primaryColor: Color;
  secondaryColor: Color;
  palette: RGBA[];
  recentColors: RGBA[];
  shadingRange: { start: number; end: number } | null;

  setPrimaryColor: (color: Partial<Color> | RGBA) => void;
  setSecondaryColor: (color: Partial<Color> | RGBA) => void;
  swapColors: () => void;
  addToPalette: (color: RGBA) => void;
  removeFromPalette: (index: number) => void;
  setPalette: (palette: RGBA[]) => void;
  setRecentColors: (colors: RGBA[]) => void;
  addRecentColor: (color: RGBA) => void;
  setShadingRange: (start: number, end: number) => void;
  clearShadingRange: () => void;
}

const DEFAULT_COLOR = rgbaToColor(0, 0, 0, 255);
const DEFAULT_SECONDARY = rgbaToColor(255, 255, 255, 255);
const DEFAULT_PALETTE: RGBA[] = [
  { r: 0, g: 0, b: 0, a: 255 },
  { r: 255, g: 255, b: 255, a: 255 },
  { r: 128, g: 128, b: 128, a: 255 },
  { r: 192, g: 192, b: 192, a: 255 },
  { r: 255, g: 0, b: 0, a: 255 },
  { r: 255, g: 128, b: 0, a: 255 },
  { r: 255, g: 255, b: 0, a: 255 },
  { r: 128, g: 255, b: 0, a: 255 },
  { r: 0, g: 255, b: 0, a: 255 },
  { r: 0, g: 255, b: 128, a: 255 },
  { r: 0, g: 255, b: 255, a: 255 },
  { r: 0, g: 128, b: 255, a: 255 },
  { r: 0, g: 0, b: 255, a: 255 },
  { r: 128, g: 0, b: 255, a: 255 },
  { r: 255, g: 0, b: 255, a: 255 },
  { r: 255, g: 0, b: 128, a: 255 },
];

export const useColorStore = create<ColorState>((set, get) => ({
  primaryColor: DEFAULT_COLOR,
  secondaryColor: DEFAULT_SECONDARY,
  palette: DEFAULT_PALETTE.map(c => ({ ...c })),
  recentColors: [],
  shadingRange: null,

  setPrimaryColor: (color) => {
    if ('r' in color && 'g' in color && 'b' in color) {
      const c = color as RGBA;
      set({ primaryColor: rgbaToColor(c.r, c.g, c.b, c.a ?? 255) });
    }
  },
  setSecondaryColor: (color) => {
    if ('r' in color && 'g' in color && 'b' in color) {
      const c = color as RGBA;
      set({ secondaryColor: rgbaToColor(c.r, c.g, c.b, c.a ?? 255) });
    }
  },
  swapColors: () => {
    const { primaryColor, secondaryColor } = get();
    set({ primaryColor: secondaryColor, secondaryColor: primaryColor });
  },
  addToPalette: (color) => {
    const { palette } = get();
    // Don't add duplicates
    const exists = palette.some(c => c.r === color.r && c.g === color.g && c.b === color.b && c.a === color.a);
    if (!exists) {
      set({ palette: [...palette, { ...color }] });
    }
  },
  removeFromPalette: (index) => {
    const { palette } = get();
    set({ palette: palette.filter((_, i) => i !== index) });
  },
  setPalette: (palette) => set({ palette }),
  setRecentColors: (colors) => set({ recentColors: colors.slice(0, 20) }),
  addRecentColor: (color) => {
    const { recentColors } = get();
    const filtered = recentColors.filter(c => !(c.r === color.r && c.g === color.g && c.b === color.b && c.a === color.a));
    set({ recentColors: [{ ...color }, ...filtered].slice(0, 20) });
  },
  setShadingRange: (start, end) => set({ shadingRange: { start, end } }),
  clearShadingRange: () => set({ shadingRange: null }),
}));
