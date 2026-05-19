import { useQuery, useMutation, useQueryClient, type UseQueryOptions } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';

export interface MutationMessages {
  success?: string;
  successDesc?: string;
  error?: string;
}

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
  messages?: MutationMessages,
) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: () => {
      invalidateKeys?.forEach((key) => qc.invalidateQueries({ queryKey: key }));
      if (messages?.success) {
        toast.success(messages.success, messages.successDesc ? { description: messages.successDesc } : undefined);
      }
    },
    onError: (err) => {
      toast.error(messages?.error ?? 'Ocurrió un error', { description: err.message });
    },
  });
}

export function usePost<TData = unknown, TBody = unknown>(
  path: string,
  invalidateKeys?: unknown[][],
  messages?: MutationMessages,
) {
  return useApiMutation<TData, TBody>(
    (body) => apiPost<TData>(path, body as object),
    invalidateKeys,
    messages,
  );
}

export function usePatch<TData = unknown, TBody = unknown>(
  pathFn: (vars: TBody & { id: string }) => string,
  invalidateKeys?: unknown[][],
  messages?: MutationMessages,
) {
  return useApiMutation<TData, TBody & { id: string }>(
    (vars) => {
      const { id, ...body } = vars as { id: string } & Record<string, unknown>;
      return apiPatch<TData>(pathFn(vars), body);
    },
    invalidateKeys,
    messages,
  );
}

export { apiDelete };
