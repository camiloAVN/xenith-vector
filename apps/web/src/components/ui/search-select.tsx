'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, X } from 'lucide-react'

export interface SearchSelectOption {
  id: string
  label: string
  sublabel?: string
}

interface Props {
  value: string
  onChange: (id: string) => void
  options: SearchSelectOption[]
  placeholder?: string
  className?: string
}

export function SearchSelect({ value, onChange, options, placeholder = 'Seleccionar...', className = '' }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selected = options.find((o) => o.id === value)

  const filtered = query.trim()
    ? options.filter(
        (o) =>
          o.label.toLowerCase().includes(query.toLowerCase()) ||
          o.sublabel?.toLowerCase().includes(query.toLowerCase()),
      )
    : options

  // Close on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close()
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  function close() {
    setOpen(false)
    setQuery('')
  }

  function handleFocus() {
    setOpen(true)
    setQuery('')
  }

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value)
    setOpen(true)
  }

  function handleSelect(id: string) {
    onChange(id)
    close()
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange('')
    setQuery('')
    inputRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') close()
    if (e.key === 'Enter' && filtered.length > 0) handleSelect(filtered[0].id)
    if (e.key === 'ArrowDown') setOpen(true)
  }

  const displayValue = open ? query : (selected?.label ?? '')

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onChange={handleInput}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-lg border border-white/10 bg-slate-800 py-1 pl-2 pr-7 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
        />
        <div className="absolute right-1.5 flex items-center gap-0.5">
          {selected && !open && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              className="rounded p-0.5 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X size={11} />
            </button>
          )}
          <ChevronDown
            size={12}
            className={`text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {/* Floating dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-white/10 bg-slate-900 shadow-2xl shadow-black/40 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-slate-500">Sin resultados</div>
          ) : (
            <div className="max-h-48 overflow-y-auto">
              {filtered.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(o.id)}
                  className={`flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-white/5 transition-colors ${
                    o.id === value ? 'bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className={o.id === value ? 'text-indigo-300' : 'text-slate-200'}>
                      {o.label}
                    </div>
                    {o.sublabel && (
                      <div className="text-xs text-slate-500 truncate">{o.sublabel}</div>
                    )}
                  </div>
                  {o.id === value && (
                    <span className="mt-0.5 flex-shrink-0 text-xs text-indigo-400">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
