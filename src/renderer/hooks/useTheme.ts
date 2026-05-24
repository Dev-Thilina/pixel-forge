import { useUIStore } from '@renderer/stores/uiStore';
import { THEMES } from '@renderer/styles/themes';
import type { Theme, ThemeId } from '@renderer/styles/themes';

export function useTheme(): Theme {
  const themeId = useUIStore((s) => s.theme);
  return THEMES[themeId] || THEMES.dark;
}

export function useThemeId(): ThemeId {
  return useUIStore((s) => s.theme);
}

export function useSetTheme(): (id: ThemeId) => void {
  return useUIStore((s) => s.setTheme);
}
