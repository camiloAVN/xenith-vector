'use client';

import { Check, Moon, Sun } from 'lucide-react';
import { THEMES, useTheme, type ThemeId } from '@/providers/theme-provider';
import { apiPatch } from '@/lib/api-client';

function ThemeCard({ config, selected, onSelect }: {
  config: typeof THEMES[number];
  selected: boolean;
  onSelect: (id: ThemeId) => void;
}) {
  const { bg, surface, accent, text, border } = config.preview;

  return (
    <button
      onClick={() => onSelect(config.id)}
      className={`group relative w-full rounded-2xl border-2 p-1 text-left transition-all duration-200 ${
        selected
          ? 'border-indigo-500 shadow-lg shadow-indigo-500/20'
          : 'border-white/10 hover:border-white/25'
      }`}
    >
      {/* Mini preview */}
      <div
        className="overflow-hidden rounded-xl"
        style={{ background: bg }}
      >
        {/* Mini sidebar + content */}
        <div className="flex h-20">
          {/* Sidebar */}
          <div
            className="flex w-10 flex-col gap-1 p-1.5"
            style={{ background: surface, borderRight: `1px solid ${border}` }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-1.5 rounded-full"
                style={{ background: i === 0 ? `${accent}33` : `${text}15`, width: i === 0 ? '100%' : '70%' }}
              />
            ))}
          </div>
          {/* Content */}
          <div className="flex-1 p-2 space-y-1.5">
            <div className="h-2 w-16 rounded-full" style={{ background: `${text}30` }} />
            <div className="grid grid-cols-2 gap-1">
              <div className="h-6 rounded-lg" style={{ background: surface, border: `1px solid ${border}` }}>
                <div className="m-1 h-1.5 w-8 rounded-full" style={{ background: `${accent}60` }} />
              </div>
              <div className="h-6 rounded-lg" style={{ background: surface, border: `1px solid ${border}` }}>
                <div className="m-1 h-1.5 w-6 rounded-full" style={{ background: `${text}20` }} />
              </div>
            </div>
            <div className="flex gap-1">
              <div className="h-2 w-10 rounded-full" style={{ background: `${accent}80` }} />
              <div className="h-2 w-8 rounded-full" style={{ background: `${text}20` }} />
            </div>
          </div>
        </div>
        {/* Accent bar */}
        <div className="h-1" style={{ background: `linear-gradient(90deg, ${accent}, ${accent}88)` }} />
      </div>

      {/* Info */}
      <div className="mt-2 px-1 pb-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">{config.name}</span>
          {selected && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500">
              <Check size={11} className="text-white" />
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-400">{config.description}</p>
      </div>
    </button>
  );
}

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const darkThemes = THEMES.filter((t) => t.type === 'dark');
  const lightThemes = THEMES.filter((t) => t.type === 'light');

  const handleSelect = (id: ThemeId) => {
    setTheme(id);
    apiPatch('/users/me/theme', { theme: id }).catch(() => {});
  };

  return (
    <div className="space-y-6">
      {/* Dark themes */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Moon size={15} className="text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Temas Oscuros
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {darkThemes.map((t) => (
            <ThemeCard key={t.id} config={t} selected={theme === t.id} onSelect={handleSelect} />
          ))}
        </div>
      </div>

      {/* Light themes */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Sun size={15} className="text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Temas Claros
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {lightThemes.map((t) => (
            <ThemeCard key={t.id} config={t} selected={theme === t.id} onSelect={handleSelect} />
          ))}
        </div>
      </div>

      {/* Current theme badge */}
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <div
          className="h-3 w-3 rounded-full ring-2 ring-white/20"
          style={{ background: THEMES.find((t) => t.id === theme)?.preview.accent }}
        />
        <span className="text-sm text-slate-400">
          Tema activo:{' '}
          <span className="font-medium text-white">
            {THEMES.find((t) => t.id === theme)?.name}
          </span>
        </span>
      </div>
    </div>
  );
}
