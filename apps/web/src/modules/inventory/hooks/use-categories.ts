import { useApiQuery, usePost, useApiMutation } from '@/hooks/use-api';
import { apiPatch, apiDelete } from '@/lib/api-client';
import type { Category } from '@xenith/shared-types';

export function useCategories() {
  return useApiQuery<Category[]>(['categories'], '/categories');
}

export function useCreateCategory() {
  return usePost<Category, Partial<Category>>('/categories', [['categories']], {
    success: 'Categoría creada',
  });
}

export function useUpdateCategory() {
  return useApiMutation<Category, { id: string; name: string; description?: string; parentId?: string }>(
    ({ id, ...data }) => apiPatch<Category>(`/categories/${id}`, data),
    [['categories']],
    { success: 'Categoría actualizada' },
  );
}

export function useDeleteCategory() {
  return useApiMutation<void, string>(
    (id) => apiDelete(`/categories/${id}`),
    [['categories']],
    { success: 'Categoría eliminada' },
  );
}
