import type { Mark } from '@contentskills/api-schema';
import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../api';

/** The notes on a project, and whether a chat is waiting for them right now. */
export const marksQuery = (name: string) =>
  queryOptions({
    queryKey: ['projects', 'one', name, 'marks'] as const,
    queryFn: () => unwrap(api.marks.list({ params: { name } })),
    // Quick while a sent note is on its way or being worked on; otherwise now and then, since the agent answers from elsewhere.
    refetchInterval: (query) => (query.state.data?.marks.some((mark) => mark.status === 'in-progress' && mark.sentAt !== null) ? 2500 : 5000),
  });

/** Puts notes the API just answered with into the list on screen. An older answer still on its way is dropped, so it cannot undo them. */
export async function rememberMarks(queryClient: QueryClient, name: string, fresh: Mark[], listening?: boolean): Promise<void> {
  const { queryKey } = marksQuery(name);
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, (old) => {
    if (!old) return old;
    const known = new Set(old.marks.map((mark) => mark.id));
    return {
      marks: [...old.marks.map((mark) => fresh.find((next) => next.id === mark.id) ?? mark), ...fresh.filter((mark) => !known.has(mark.id))],
      listening: listening ?? old.listening,
    };
  });
}
