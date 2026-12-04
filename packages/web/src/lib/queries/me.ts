import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../api';

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: () => unwrap(api.me.get()),
});
