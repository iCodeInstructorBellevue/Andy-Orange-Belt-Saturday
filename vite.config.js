import { defineConfig } from 'vite';

export default defineConfig({
  // Ensures relative paths for GitHub Pages subpaths
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Bundles everything cleanly into static files
    rollupOptions: {
      input: './index.html',
    },
  },
});