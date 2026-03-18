import { useApiQuery, usePost } from '@/hooks/use-api';
import type { Location } from '@xenith/shared-types';

export function useLocations() {
  return useApiQuery<Location[]>(['locations'], '/locations');
}

export function useLocationsFlat() {
  return useApiQuery<{ id: string; name: string; type: string; parentId: string | null }[]>(
    ['locations', 'flat'],
    '/locations/flat',
  );
}

export function useLocation(id: string) {
  return useApiQuery<Location>(['locations', id], `/locations/${id}`, { enabled: !!id });
}

export function useCreateLocation() {
  return usePost<Location, Partial<Location>>('/locations', [['locations']], {
    success: 'Ubicación creada',
  });
}
