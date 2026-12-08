import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const env = { ...loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), ''), ...process.env };
const site = env.SITE_URL || 'https://farelghozali.dev';
const rawBase = env.BASE_PATH !== undefined ? env.BASE_PATH : '/';
const base = rawBase === '' ? '/' : rawBase;

export default defineConfig({
  site,
  base,
});
