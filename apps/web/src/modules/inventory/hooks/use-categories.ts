import { useApiQuery, usePost } from '@/hooks/use-api';
import type { Category } from '@xenith/shared-types';

export function useCategories() {
  return useApiQuery<Category[]>(['categories'], '/categories');
}

export function useCreateCategory() {
  return usePost<Category, Partial<Category>>('/categories', [['categories']], {
    success: 'Categoría creada',
  });
}
