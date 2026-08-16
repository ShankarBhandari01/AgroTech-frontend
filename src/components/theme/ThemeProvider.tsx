'use client';

import { createContext, useContext, ReactNode, useCallback, useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  toggle: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  toggle: () => {},
  setTheme: () => {},
});

/**
 * Owns the `.dark` class on <html>. The pre-hydration script in layout.tsx applies the correct class
 * before first paint (no flash); this provider just syncs React state to it and persists user choice.
 */
/** The `.dark` class on <html> is the actual state — subscribe to it rather than mirroring it. */
function subscribeToHtmlClass(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Read from the DOM, which the pre-paint script in layout.tsx has already set correctly. The
  // previous version kept a copy in state and adopted it in an effect, so every consumer rendered
  // once with a hardcoded 'light' before being told the truth — and `toggle` read the class anyway,
  // meaning the state was never the source of truth to begin with.
  const theme = useSyncExternalStore<Theme>(
    subscribeToHtmlClass,
    () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
    () => 'light',
  );

  const apply = useCallback((t: Theme) => {
    document.documentElement.classList.toggle('dark', t === 'dark');
    try {
      localStorage.setItem('theme', t);
    } catch {
      /* storage may be unavailable (private mode) — theme still applies for the session */
    }
  }, []);

  const toggle = useCallback(() => {
    apply(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
  }, [apply]);

  return (
    <ThemeContext.Provider value={{ theme, toggle, setTheme: apply }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
