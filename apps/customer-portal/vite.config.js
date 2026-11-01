import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';
import { resolve, dirname } from 'path';

// Resolve paths relative to this config file so they work regardless of
// which directory Vite is invoked from (app dir or monorepo root).
const __dirname = dirname(fileURLToPath(import.meta.url));
const packagesDir = resolve(__dirname, '../../packages');

export default defineConfig({
  base: './',
  build: {
    minify: 'esbuild',
    sourcemap: false,
  },
  resolve: {
    alias: {
      // Map workspace packages to their source so Vite can resolve them
      // whether the dev server is started from the app dir or the monorepo root.
      '@sasya/firebase-client': resolve(packagesDir, 'firebase-client/index.js'),
    },
  },
});
