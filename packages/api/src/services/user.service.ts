import type { User } from '@contentskills/api-schema';
import { iso, type Db } from '@contentskills/db';
import type { UserRow } from '@contentskills/db';

export interface UserService {
  /**
   * Returns the user's row, copying it from the token the first time they are
   * seen. With auth and database in one Supabase project a trigger has already
   * made the row; with separate projects this is what makes it.
   */
  ensure(identity: { userId: string; email: string | null }): Promise<User>;
  update(userId: string, changes: { displayName: string | null }): Promise<User | null>;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  displayName: row.display_name,
  createdAt: iso(row.created_at),
});

export function makeUserService(db: Db): UserService {
  return {
    async ensure(identity) {
      const row = await db
        .insertInto('users')
        .values({ id: identity.userId, email: identity.email })
        // An API key carries no email, so never overwrite a known one with null.
        .onConflict((conflict) =>
          conflict.column('id').doUpdateSet((eb) => ({ email: eb.fn.coalesce(eb.ref('excluded.email'), eb.ref('users.email')) })),
        )
        .returningAll()
        .executeTakeFirstOrThrow();
      return toUser(row);
    },
    async update(userId, changes) {
      const row = await db
        .updateTable('users')
        .set({ display_name: changes.displayName })
        .where('id', '=', userId)
        .returningAll()
        .executeTakeFirst();
      return row ? toUser(row) : null;
    },
  };
}
