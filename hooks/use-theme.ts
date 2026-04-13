import { useThemeStore } from '@/stores/theme-store';
import { lightColors, darkColors, type ThemeColors } from '@/constants/theme';

export type { ThemeColors };

/** Returns the current theme's color palette. Use as: `const C = useTheme()` */
export function useTheme(): ThemeColors {
  const mode = useThemeStore((s) => s.mode);
  return mode === 'dark' ? darkColors : lightColors;
}
