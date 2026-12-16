import { existsSync } from 'node:fs';

// Load apps/api/.env when it exists. On the live server, real environment variables are used instead.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Copy apps/api/.env.example to apps/api/.env and fill it in.`);
  }
  return value;
}
