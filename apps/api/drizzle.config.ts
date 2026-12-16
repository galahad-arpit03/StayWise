import { defineConfig } from 'drizzle-kit';
import './src/env.js';

// Migrations go into supabase/migrations so the Supabase CLI can apply them
// locally (`supabase migration up`) and to the cloud project (`supabase db push`).
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: '../../supabase/migrations',
  migrations: { prefix: 'supabase' },
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
