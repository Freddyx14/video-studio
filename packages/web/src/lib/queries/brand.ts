import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';

export const brandKeys = { studio: ['brand', 'studio'] as const };

/** The Brand Studio's three boards. The agent writes the workspace from elsewhere, so the page keeps itself current. */
export const studioQuery = queryOptions({
  queryKey: brandKeys.studio,
  queryFn: () => unwrap(api.brand.studioData()),
  refetchInterval: 15_000,
  // The links to slides and clips are good for an hour.
  staleTime: 10_000,
});
