'use client';

import { useState } from 'react';
import { X, Send, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useTask, useUpdateTask, useToggleChecklistItem } from '../hooks/use-tasks';
import { useComments, useCreateComment, useDeleteComment } from '../hooks/use-comments';
import { useAuth } from '@/providers/auth-provider';

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const PRIORITY_LABELS: Record<string, string> = { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta', URGENT: 'Urgente' };

interface Props {
  taskId: string;
  onClose: () => void;
}

export function TaskDetailPanel({ taskId, onClose }: Props) {
  const { user } = useAuth();
  const { data: task } = useTask(taskId);
  const update = useUpdateTask(taskId);
  const toggleItem = useToggleChecklistItem();
  const { data: comments = [] } = useComments(taskId);
  const createComment = useCreateComment(taskId);
  const deleteComment = useDeleteComment(taskId);
  const [newComment, setNewComment] = useState('');
  const [newChecklistItem, setNewChecklistItem] = useState('');

  if (!task) return null;

  async function handleAddChecklistItem() {
    if (!newChecklistItem.trim()) return;
    const items = [...(task!.checklistItems ?? []), { id: Date.now().toString(), text: newChecklistItem, completed: false }];
    await update.mutateAsync({ checklistItems: items });
    setNewChecklistItem('');
  }

  async function handleSendComment() {
    if (!newComment.trim()) return;
    await createComment.mutateAsync(newComment);
    setNewComment('');
  }

  const checklistItems = task.checklistItems ?? [];
  const completed = checklistItems.filter((i) => i.completed).length;
  const progress = checklistItems.length > 0 ? Math.round((completed / checklistItems.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-end bg-black/50">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-slate-900 shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-slate-900 px-4 py-3">
          <h3 className="font-semibold text-white truncate mr-2">{task.title}</h3>
          <button onClick={onClose} className="flex-shrink-0 rounded-xl p-1.5 text-slate-400 hover:bg-white/5"><X size={16} /></button>
        </div>

        <div className="space-y-5 p-4">
          {/* Priority & Due */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Prioridad</label>
              <select
                value={task.priority}
                onChange={(e) => update.mutate({ priority: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-slate-800 px-2 py-1.5 text-sm text-white"
              >
                {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Fecha límite</label>
              <input
                type="date"
                value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                onChange={(e) => update.mutate({ dueDate: e.target.value || undefined })}
                className="w-full rounded-xl border border-white/10 bg-slate-800 px-2 py-1.5 text-sm text-white"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1 block text-xs text-slate-400">Descripción</label>
            <textarea
              defaultValue={task.description ?? ''}
              onBlur={(e) => update.mutate({ description: e.target.value })}
              rows={3}
              className="w-full rounded-xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white"
              placeholder="Añadir descripción..."
            />
          </div>

          {/* Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-slate-400">Checklist ({completed}/{checklistItems.length})</label>
              {checklistItems.length > 0 && (
                <div className="h-1 flex-1 mx-3 rounded-full bg-slate-700">
                  <div className="h-1 rounded-full bg-indigo-500" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
            <div className="space-y-1.5 mb-2">
              {checklistItems.map((item) => (
                <label key={item.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => toggleItem.mutate({ taskId, itemId: item.id })}
                    className="rounded"
                  />
                  <span className={`text-sm ${item.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{item.text}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                placeholder="Agregar item..."
                className="flex-1 rounded-xl border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-white"
              />
              <button onClick={handleAddChecklistItem} className="rounded-xl bg-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-600">+</button>
            </div>
          </div>

          {/* Comments */}
          <div>
            <label className="mb-2 block text-xs text-slate-400">Comentarios ({comments.length})</label>
            <div className="space-y-3 mb-3 max-h-48 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs text-indigo-300">
                    {c.user?.firstName?.[0]}{c.user?.lastName?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-slate-300">{c.user?.firstName}</span>
                      <span className="text-xs text-slate-500">{format(new Date(c.createdAt), 'dd/MM HH:mm')}</span>
                    </div>
                    <p className="text-sm text-slate-200 break-words">{c.content}</p>
                  </div>
                  {c.userId === user?.sub && (
                    <button onClick={() => deleteComment.mutate(c.id)} className="text-slate-600 hover:text-red-400"><Trash2 size={12} /></button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendComment()}
                placeholder="Escribir comentario..."
                className="flex-1 rounded-xl border border-white/10 bg-slate-800 px-3 py-1.5 text-sm text-white"
              />
              <button onClick={handleSendComment} className="rounded-xl bg-indigo-600 p-1.5 text-white hover:bg-indigo-700">
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
