export const THEMES = [
  { id: 'apple', label: 'Яблоко' },
  { id: 'zhurnal', label: 'Журнал' },
  { id: 'lampa', label: 'Ночная лампа' },
];

const DEFAULT_THEME = 'apple';

export const THEME_STORAGE_KEY = 'timeline-theme';

export function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'uchastok') {
      localStorage.setItem(THEME_STORAGE_KEY, DEFAULT_THEME);
      return DEFAULT_THEME;
    }
    return THEMES.some((theme) => theme.id === saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

export function storeTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Закрытый режим браузера: тема живёт до перезагрузки вкладки.
  }
}
