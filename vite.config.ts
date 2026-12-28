/// <reference types="vitest" />

import { defineConfig } from 'vite';
import analog from '@analogjs/platform';
import mongoSnapshot from './src/generated/mongo-snapshot.json';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // GitHub Pages project-site is served under /<repo-name>/; custom domain serves at root.
  // Set BASE_PATH=/petruschka-analog/ for branch previews, '/' for the petruschka.ch deployment.
  base: process.env['BASE_PATH'] ?? '/',
  build: {
    target: ['es2020'],
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['@angular/core', '@angular/common', '@angular/platform-browser'],
          dialog: ['@angular/cdk/dialog'],
        },
      },
    },
    chunkSizeWarningLimit: 600, // Increase warning limit to 600kB
    minify: mode === 'production' ? 'esbuild' : false,
    // Use esbuild instead of terser for faster builds and SSR compatibility
  },
  resolve: {
    mainFields: ['module'],
  },
  plugins: [
    analog({
      // Static deployment to GitHub Pages: dist/analog/public is the site.
      // MongoDB data is baked in via src/generated/mongo-snapshot.json
      // (`npm run data` runs before the build in CI).
      prerender: {
        routes: async () => [
          '/',
          ...(mongoSnapshot.gigs ?? []).map((g: any) => `/gig/${g.id}`),
          ...(mongoSnapshot.pastEvents ?? []).map((e: any) => `/history/${e.id}`),
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
    include: ['**/*.spec.ts'],
    reporters: ['default'],
  },
  define: {
    'ngDevMode': mode === 'production' ? 'false' : 'true',
    'import.meta.vitest': mode !== 'production',
  },
}));
