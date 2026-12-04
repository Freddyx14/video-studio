import raw from './catalog.gen.json' with { type: 'json' };
import type { Catalog, Collection } from './types';

/** The built-in library, generated from the open-source repo by `npm run library:build`. */
export const builtinCatalog = raw as unknown as Catalog;

export interface CatalogIndex {
  catalog: Catalog;
  all(): Collection[];
  get(slug: string): Collection | undefined;
}

export function indexCatalog(catalog: Catalog): CatalogIndex {
  const bySlug = new Map(catalog.collections.map((collection) => [collection.slug, collection]));
  return { catalog, all: () => catalog.collections, get: (slug) => bySlug.get(slug) };
}
