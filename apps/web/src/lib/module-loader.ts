import { MODULE_CATALOG, type ModuleCatalogItem } from '@xenith/shared-types';

export function hasModule(modules: string[], slug: string): boolean {
  return modules.includes(slug);
}

/**
 * Returns true if the module is active for the tenant AND the user has view permission.
 * If no entry exists in modulePermissions for this module, defaults to allowed.
 */
export function canViewModule(
  modules: string[],
  modulePermissions: Record<string, { view: boolean; edit: boolean }>,
  slug: string,
): boolean {
  if (!modules.includes(slug)) return false;
  if (!(slug in modulePermissions)) return true;
  return modulePermissions[slug].view !== false;
}

/**
 * Returns true if the user has edit permission for the module.
 * If no entry exists in modulePermissions, defaults to allowed.
 */
export function canEditModule(
  modulePermissions: Record<string, { view: boolean; edit: boolean }>,
  slug: string,
): boolean {
  if (!(slug in modulePermissions)) return true;
  return modulePermissions[slug].edit !== false;
}

export function getActiveModules(modules: string[]): ModuleCatalogItem[] {
  return MODULE_CATALOG.filter((m) => modules.includes(m.slug));
}

export function canActivateModule(activeModules: string[], slug: string): boolean {
  const item = MODULE_CATALOG.find((m) => m.slug === slug);
  if (!item) return false;
  return item.dependencies.every((dep) => activeModules.includes(dep));
}
