import { MODULE_CATALOG, type ModuleCatalogItem } from '@xenith/shared-types';

export function hasModule(modules: string[], slug: string): boolean {
  return modules.includes(slug);
}

export function getActiveModules(modules: string[]): ModuleCatalogItem[] {
  return MODULE_CATALOG.filter((m) => modules.includes(m.slug));
}

export function canActivateModule(activeModules: string[], slug: string): boolean {
  const item = MODULE_CATALOG.find((m) => m.slug === slug);
  if (!item) return false;
  return item.dependencies.every((dep) => activeModules.includes(dep));
}
