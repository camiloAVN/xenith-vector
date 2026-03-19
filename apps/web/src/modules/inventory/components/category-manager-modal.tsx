'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, X, Check, FolderOpen } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '../hooks/use-categories';
import type { Category } from '@xenith/shared-types';

type FlatCat = Category & { depth: number };

function flattenTree(cats: Category[], depth = 0): FlatCat[] {
  return cats.flatMap((c) => [
    { ...c, depth },
    ...flattenTree(c.children ?? [], depth + 1),
  ]);
}

interface FormState {
  name: string;
  description: string;
  parentId: string;
}

const EMPTY_FORM: FormState = { name: '', description: '', parentId: '' };

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CategoryManagerModal({ open, onClose }: Props) {
  const { data: categories } = useCategories();
  const createCat = useCreateCategory();
  const updateCat = useUpdateCategory();
  const deleteCat = useDeleteCategory();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const flat = flattenTree(categories ?? []);

  // All categories as flat list for parent selector (excluding current editing branch)
  function flatForParent(excludeId?: string): FlatCat[] {
    if (!excludeId) return flat;
    // exclude the category being edited and all its descendants
    const excluded = new Set<string>();
    function markExcluded(id: string) {
      excluded.add(id);
      flat.filter((c) => c.parentId === id).forEach((c) => markExcluded(c.id));
    }
    markExcluded(excludeId);
    return flat.filter((c) => !excluded.has(c.id));
  }

  function f(key: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  function startEdit(cat: FlatCat) {
    setEditingId(cat.id);
    setForm({ name: cat.name, description: cat.description ?? '', parentId: cat.parentId ?? '' });
    setConfirmDeleteId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      parentId: form.parentId || undefined,
    };
    if (editingId) {
      await updateCat.mutateAsync({ id: editingId, ...payload });
      setEditingId(null);
    } else {
      await createCat.mutateAsync(payload);
    }
    setForm(EMPTY_FORM);
  }

  async function handleDelete(id: string) {
    await deleteCat.mutateAsync(id);
    setConfirmDeleteId(null);
    if (editingId === id) cancelEdit();
  }

  const parentOptions = flatForParent(editingId ?? undefined);
  const isEditing = editingId !== null;
  const isBusy = createCat.isPending || updateCat.isPending || deleteCat.isPending;

  return (
    <Modal open={open} onClose={onClose} title="Gestionar Categorías" size="md">
      <div className="flex flex-col gap-4">

        {/* Category list */}
        <div className="rounded-xl border border-white/10 overflow-hidden">
          {flat.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-slate-500">
              <FolderOpen size={28} className="opacity-40" />
              <span className="text-sm">Sin categorías aún</span>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {flat.map((cat) => (
                <div
                  key={cat.id}
                  style={{ paddingLeft: `${12 + cat.depth * 20}px` }}
                  className={`group flex items-center gap-2 py-2 pr-2 transition-colors ${
                    editingId === cat.id ? 'bg-indigo-500/10' : 'hover:bg-white/3'
                  }`}
                >
                  {/* Indent indicator */}
                  {cat.depth > 0 && (
                    <span className="flex-shrink-0 text-slate-600">└</span>
                  )}

                  {/* Name + count */}
                  <span className={`flex-1 text-sm truncate ${editingId === cat.id ? 'text-indigo-300' : 'text-slate-200'}`}>
                    {cat.name}
                  </span>
                  <span className="flex-shrink-0 text-xs text-slate-600">
                    {cat._count?.products ?? 0} prod.
                  </span>

                  {/* Actions */}
                  {confirmDeleteId === cat.id ? (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <span className="text-xs text-red-400 mr-1">¿Eliminar?</span>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        disabled={isBusy}
                        className="rounded p-1 text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                        title="Confirmar"
                      >
                        <Check size={13} />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded p-1 text-slate-500 hover:bg-white/5"
                        title="Cancelar"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEdit(cat)}
                        className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-indigo-400 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => { setConfirmDeleteId(cat.id); setEditingId(null); }}
                        className="rounded p-1 text-slate-500 hover:bg-white/5 hover:text-red-400 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create / Edit form */}
        <div className="rounded-xl border border-white/10 bg-white/3 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">
              {isEditing ? `Editando: ${form.name || '…'}` : 'Nueva categoría'}
            </span>
            {isEditing && (
              <button onClick={cancelEdit} className="text-xs text-slate-500 hover:text-slate-300">
                Cancelar edición
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Nombre *</label>
                <input
                  required
                  value={form.name}
                  onChange={f('name')}
                  placeholder="Ej. Iluminación"
                  className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Categoría padre</label>
                <select
                  value={form.parentId}
                  onChange={f('parentId')}
                  className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
                >
                  <option value="">Sin padre (raíz)</option>
                  {parentOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {'  '.repeat(c.depth)}{c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Descripción</label>
                <input
                  value={form.description}
                  onChange={f('description')}
                  placeholder="Opcional"
                  className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              {isEditing && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/5"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={isBusy || !form.name.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Plus size={13} />
                {isEditing ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </div>
          </form>
        </div>

      </div>
    </Modal>
  );
}
