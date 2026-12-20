import { useCallback, useState } from 'react';
import { applyTheme, readTheme, storeTheme, THEMES } from '../lib/theme.js';

export function useThemePreference() {
  const [theme, setTheme] = useState(readTheme);

  const selectTheme = useCallback((next) => {
    if (!THEMES.some((item) => item.id === next)) {
      return;
    }
    setTheme(next);
    applyTheme(next);
    storeTheme(next);
  }, []);

  return { theme, themes: THEMES, selectTheme };
}