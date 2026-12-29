/** Builds the web app into website/app, which GitHub Pages serves at /StayWise/app/. */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = '/StayWise/app';
const root = fileURLToPath(new URL('..', import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'staywise-web-'));
const target = join(root, 'website/app');

execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], {
  cwd: join(root, 'apps/mobile'),
  stdio: 'inherit',
  env: { ...process.env, STAYWISE_WEB_BASE: BASE },
});

// website/404.html sends a refreshed or shared deep link here as ?__p=/path. Put the real address back first.
const restore = `<script>(function(){var p=new URLSearchParams(location.search).get('__p');if(p&&p[0]==='/'&&p[1]!=='/')history.replaceState(null,'','${BASE}'+p)})()</script>`;
const index = join(out, 'index.html');
const html = readFileSync(index, 'utf8');
if (!html.includes('<head>')) throw new Error('index.html has no <head>');
writeFileSync(index, html.replace('<head>', `<head>${restore}`));

rmSync(target, { recursive: true, force: true });
cpSync(out, target, { recursive: true });
rmSync(out, { recursive: true, force: true });
console.log('Web app written to website/app');
