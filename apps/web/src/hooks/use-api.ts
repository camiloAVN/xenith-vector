import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';

export function useApiQuery<T>(
  queryKey: unknown[],
  path: string,
  options?: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<T>({
    queryKey,
    queryFn: () => apiGet<T>(path),
    ...options,
  });
}

export function useApiMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  invalidateKeys?: unknown[][],
) {
  const qc = useQueryClient();
  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: () => {
      invalidateKeys?.forEach((key) => qc.invalidateQueries({ queryKey: key }));
    },
  });
}

export function usePost<TData = unknown, TBody = unknown>(
  path: string,
  invalidateKeys?: unknown[][],
) {
  return useApiMutation<TData, TBody>((body) => apiPost<TData>(path, body as object), invalidateKeys);
}

export function usePatch<TData = unknown, TBody = unknown>(
  pathFn: (vars: TBody & { id: string }) => string,
  invalidateKeys?: unknown[][],
) {
  return useApiMutation<TData, TBody & { id: string }>(
    (vars) => apiPatch<TData>(pathFn(vars), vars as object),
    invalidateKeys,
  );
}

export { apiDelete };
