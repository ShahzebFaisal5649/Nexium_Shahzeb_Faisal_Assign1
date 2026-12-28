export function isDark() {
  const set = document.documentElement.dataset.theme
  return set ? set === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** 'system' removes the choice so the device setting applies again. */
export function setTheme(theme: 'light' | 'dark' | 'system') {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  try {
    if (theme === 'system') localStorage.removeItem('quotegen:theme')
    else localStorage.setItem('quotegen:theme', theme)
  } catch {}
  window.dispatchEvent(new Event('quotegen:theme'))
}

export const flipTheme = () => setTheme(isDark() ? 'light' : 'dark')
