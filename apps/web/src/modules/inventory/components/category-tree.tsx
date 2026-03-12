'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Category } from '@xenith/shared-types';

interface Props {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

function CategoryNode({
  cat,
  depth,
  selectedId,
  onSelect,
}: {
  cat: Category;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const hasChildren = cat.children && cat.children.length > 0;
  const [open, setOpen] = useState(depth === 0);
  const active = selectedId === cat.id;

  return (
    <div>
      <button
        onClick={() => { onSelect(active ? null : cat.id); if (hasChildren) setOpen((v) => !v); }}
        className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors ${
          active ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
      >
        {hasChildren && (
          <ChevronRight size={13} className={`flex-shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} />
        )}
        {!hasChildren && <span className="w-[13px]" />}
        <span className="flex-1 text-left">{cat.name}</span>
        {cat._count !== undefined && (
          <span className="text-xs text-slate-500">{cat._count.products}</span>
        )}
      </button>
      {open && hasChildren && (
        <div>
          {(cat.children ?? []).map((child) => (
            <CategoryNode key={child.id} cat={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CategoryTree({ categories, selectedId, onSelect }: Props) {
  return (
    <div className="space-y-0.5">
      <button
        onClick={() => onSelect(null)}
        className={`flex w-full items-center rounded-lg px-2 py-1.5 text-sm transition-colors ${
          selectedId === null ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        }`}
      >
        Todas las categorías
      </button>
      {categories.map((cat) => (
        <CategoryNode key={cat.id} cat={cat} depth={0} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}
