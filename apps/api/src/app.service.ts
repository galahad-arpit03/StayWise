import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DB, type Database } from './db/database.module.js';

export interface Health {
  status: 'ok' | 'error';
  app: 'StayWise';
  database: 'up' | 'down';
}

@Injectable()
export class AppService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async health(): Promise<Health> {
    try {
      await this.db.execute(sql`select 1`);
      return { status: 'ok', app: 'StayWise', database: 'up' };
    } catch {
      return { status: 'error', app: 'StayWise', database: 'down' };
    }
  }
}
