'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/auth-provider';
import { canViewModule } from '@/lib/module-loader';

interface ModuleGateProps {
  moduleSlug: string;
  children: React.ReactNode;
}

export function ModuleGate({ moduleSlug, children }: ModuleGateProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const allowed =
    !isLoading &&
    user !== null &&
    canViewModule(user.modules, user.modulePermissions ?? {}, moduleSlug);

  useEffect(() => {
    if (!isLoading && user !== null && !allowed) {
      router.replace('/upgrade');
    }
  }, [isLoading, user, allowed, router]);

  if (isLoading || !allowed) return null;
  return <>{children}</>;
}
