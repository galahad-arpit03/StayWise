import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { requireEnv } from '../env.js';
import * as schema from './schema.js';

export const DB = Symbol('DB');
export const SQL_CLIENT = Symbol('SQL_CLIENT');
export type Database = PostgresJsDatabase<typeof schema>;

@Global()
@Module({
  providers: [
    {
      provide: SQL_CLIENT,
      // prepare: false keeps this working through Supabase's connection pooler.
      useFactory: () => postgres(requireEnv('DATABASE_URL'), { prepare: false }),
    },
    {
      provide: DB,
      inject: [SQL_CLIENT],
      useFactory: (client: postgres.Sql): Database => drizzle(client, { schema }),
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(SQL_CLIENT) private readonly client: postgres.Sql) {}

  async onApplicationShutdown(): Promise<void> {
    await this.client.end({ timeout: 5 });
  }
}
