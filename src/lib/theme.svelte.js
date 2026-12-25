export const THEME_STORAGE_KEY = 'premiumprotrader-theme';

/** @typedef {'light' | 'dark'} Theme */

let currentTheme = $state('dark');

/** @param {unknown} value @returns {value is Theme} */
function isTheme(value) {
  return value === 'light' || value === 'dark';
}

export function getSavedTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(savedTheme) ? savedTheme : 'dark';
  } catch (error) {
    console.error('Unable to read the saved theme preference.', error);
    return 'dark';
  }
}

/** @param {Theme} theme */
function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.appTheme = theme;
  root.classList.toggle('dark', theme === 'dark');
}

/**
 * @param {string} pathname
 * @param {Theme} [theme]
 * @returns {Theme}
 */
export function applyThemeForPath(pathname, theme = getSavedTheme()) {
  const isThemedPage =
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/');
  if (isThemedPage) {
    applyTheme(theme);
  } else {
    document.documentElement.classList.remove('dark');
    delete document.documentElement.dataset.appTheme;
  }

  return theme;
}

/** @param {Theme} theme */
export function setSavedTheme(theme) {
  if (!isTheme(theme)) {
    throw new TypeError(`Unsupported theme: ${theme}`);
  }

  currentTheme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.error('Unable to save the theme preference.', error);
  }

  applyTheme(theme);
}

export const themePreference = {
  get current() {
    return currentTheme;
  },
  syncFromDocument() {
    const theme = document.documentElement.getAttribute('data-app-theme');
    currentTheme = isTheme(theme) ? theme : getSavedTheme();
  },
  toggle() {
    setSavedTheme(currentTheme === 'dark' ? 'light' : 'dark');
  }
};
