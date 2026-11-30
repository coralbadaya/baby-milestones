import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteDevApiPlugin } from './scripts/vite-dev-api.mjs';

// https://vite.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), viteDevApiPlugin(env)],
    // The prerender reads the manifest to preload each page's own chunk
    // (scripts/prerender-seo.mjs), then deletes it from dist.
    // The server build (dist-ssr, plan P1-13) only renders HTML; it doesn't need public/.
    build: { manifest: !isSsrBuild, copyPublicDir: !isSsrBuild },
    server: {
      port: 5173,
      strictPort: true,
      watch: {
        ignored: ['**/personal/**'],
      },
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.js', 'src/**/*.it.test.js'],
      env: {
        VITE_SUPABASE_URL: env.VITE_SUPABASE_URL || env.SUPABASE_URL || '',
        VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || '',
        SUPABASE_SECRET_KEY: env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '',
        SUPABASE_IT: env.SUPABASE_IT || '',
        SUPABASE_TEST_USER_EMAIL: env.SUPABASE_TEST_USER_EMAIL || '',
        SUPABASE_TEST_USER_PASSWORD: env.SUPABASE_TEST_USER_PASSWORD || '',
        SUPABASE_TEST_ADMIN_EMAIL: env.SUPABASE_TEST_ADMIN_EMAIL || '',
        SUPABASE_TEST_ADMIN_PASSWORD: env.SUPABASE_TEST_ADMIN_PASSWORD || '',
      },
    },
  };
});
