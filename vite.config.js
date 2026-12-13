import { defineConfig } from 'vite';
import { resolve, relative } from 'path';
import fs from 'fs';

// Automatically find all .html files in the root and subdirectories (ignoring node_modules, dist, and public)
function getHtmlEntries(dir, entries = {}) {
  for (const file of fs.readdirSync(dir)) {
    if (file === 'node_modules' || file === 'dist' || file === 'public' || file.startsWith('.')) continue;
    const fullPath = resolve(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getHtmlEntries(fullPath, entries);
    } else if (file.endsWith('.html')) {
      // Cross-platform relative path (Windows \ and Linux /)
      const name = relative(__dirname, fullPath)
        .replace(/\\/g, '/')
        .replace(/\.html$/, '');
      entries[name] = fullPath;
    }
  }
  return entries;
}

export default defineConfig({
  base: './', // Keeps asset paths relative for nested folders and GitHub Pages subpaths
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: getHtmlEntries(__dirname),
    },
  },
});
