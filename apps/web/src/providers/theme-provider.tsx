'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeId = 'cyber-blue' | 'obsidian' | 'arctic' | 'cloud';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  type: 'dark' | 'light';
  description: string;
  preview: {
    bg: string;
    surface: string;
    accent: string;
    text: string;
    border: string;
  };
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'cyber-blue',
    name: 'Cyber Blue',
    type: 'dark',
    description: 'Oscuro futurista con azul eléctrico',
    preview: { bg: '#020617', surface: '#0f172a', accent: '#6366f1', text: '#f8fafc', border: 'rgba(255,255,255,0.1)' },
  },
  {
    id: 'obsidian',
    name: 'Obsidian Cyan',
    type: 'dark',
    description: 'Oscuro profundo con cian neón',
    preview: { bg: '#020a14', surface: '#071525', accent: '#06b6d4', text: '#ecfeff', border: 'rgba(6,182,212,0.2)' },
  },
  {
    id: 'arctic',
    name: 'Arctic Day',
    type: 'light',
    description: 'Claro moderno con azul vibrante',
    preview: { bg: '#f0f4f8', surface: '#ffffff', accent: '#3b82f6', text: '#0f172a', border: 'rgba(15,23,42,0.1)' },
  },
  {
    id: 'cloud',
    name: 'Cloud Pro',
    type: 'light',
    description: 'Claro profesional con índigo elegante',
    preview: { bg: '#f8fafc', surface: '#ffffff', accent: '#6366f1', text: '#1e293b', border: 'rgba(30,41,59,0.1)' },
  },
];

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  themeConfig: ThemeConfig;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'cyber-blue',
  setTheme: () => {},
  themeConfig: THEMES[0],
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('cyber-blue');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('xenith-theme') as ThemeId | null;
      const valid = stored && THEMES.some((t) => t.id === stored) ? stored : 'cyber-blue';
      setThemeState(valid);
      document.documentElement.setAttribute('data-theme', valid);
    } catch {
      document.documentElement.setAttribute('data-theme', 'cyber-blue');
    }
  }, []);

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('xenith-theme', newTheme);
    } catch {
      // ignore
    }
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const themeConfig = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themeConfig }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
