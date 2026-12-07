import type { Database } from '@walletwiz/db/client';

/** The database, or a transaction on it. */
export type DatabaseSession = Pick<
  Database,
  'select' | 'selectDistinctOn' | 'insert' | 'update' | 'delete' | '$count'
>;
