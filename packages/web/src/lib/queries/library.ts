import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../api';

export const libraryKeys = {
  all: ['library'] as const,
  themes: ['library', 'themes'] as const,
  theme: (slug: string) => ['library', 'theme', slug] as const,
  items: (slug: string, category: string, search: string) => ['library', 'theme', slug, 'items', category, search] as const,
};

export const themesQuery = queryOptions({
  queryKey: libraryKeys.themes,
  queryFn: async () => (await unwrap(api.library.listThemes())).themes,
});

export const themeQuery = (slug: string) =>
  queryOptions({
    queryKey: libraryKeys.theme(slug),
    queryFn: () => unwrap(api.library.getTheme({ params: { slug } })),
  });

export const itemsQuery = (slug: string, category: string, search: string) =>
  queryOptions({
    queryKey: libraryKeys.items(slug, category, search),
    queryFn: () =>
      unwrap(api.library.listItems({ params: { slug, category }, query: search ? { search } : {} })),
    placeholderData: (previous) => previous,
  });

/** `ui/claude` → `/library/ui/claude`. */
/** Lets this browser see the user's own themes drawn live on the preview service. Asked for again well before it runs out. */
export const previewLinkQuery = queryOptions({
  queryKey: [...libraryKeys.all, 'preview-link'] as const,
  queryFn: () => unwrap(api.library.previewLink()),
  staleTime: 30 * 60_000,
  refetchInterval: 45 * 60_000,
});

export const themeHref = (slug: string) => `/library/${slug.split('/').map(encodeURIComponent).join('/')}`;
