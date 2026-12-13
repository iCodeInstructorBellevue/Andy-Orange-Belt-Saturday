import { defineConfig } from 'vite';
import { resolve, relative } from 'path';
import fs from 'fs';

const REPO_BASE = '/Andy-Orange-Belt-Saturday/';

// 1. Automatically find all .html files across root and nested folders
function getHtmlEntries(dir, entries = {}) {
  for (const file of fs.readdirSync(dir)) {
    if (file === 'node_modules' || file === 'dist' || file === 'public' || file.startsWith('.')) continue;
    const fullPath = resolve(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getHtmlEntries(fullPath, entries);
    } else if (file.endsWith('.html')) {
      const name = relative(__dirname, fullPath)
        .replace(/\\/g, '/')
        .replace(/\.html$/, '');
      entries[name] = fullPath;
    }
  }
  return entries;
}

// 2. Vite plugin to inject a global root-path resolver into every HTML <head>
function resolveAssetsToRootPlugin() {
  return {
    name: 'resolve-assets-to-root',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        // Use '/' in local dev server, and '/Andy-Orange-Belt-Saturday/' in production build
        const base = ctx.server ? '/' : REPO_BASE;

        const script = `
<script>
(function() {
  const BASE = ${JSON.stringify(base)};
  function toRootUrl(url) {
    if (typeof url !== 'string') return url;
    // Leave external links, data/blob URLs, and already-rooted paths untouched
    if (/^(https?:|data:|blob:|\\/)/.test(url) || url.startsWith(BASE)) return url;
    // Do not rewrite navigation to other .html pages
    if (/\\.html($|\\?|#)/i.test(url)) return url;
    return BASE + url.replace(/^\\.\\//, '');
  }

  // Intercept fetch() (used by shaders, JSON, etc.)
  const origFetch = window.fetch;
  window.fetch = function(input, init) {
    if (typeof input === 'string') input = toRootUrl(input);
    return origFetch.call(this, input, init);
  };

  // Intercept XMLHttpRequest (used internally by Three.js FileLoader, FBXLoader, TextureLoader, etc.)
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (typeof url === 'string') url = toRootUrl(url);
    return origOpen.call(this, method, url, ...rest);
  };
})();
</script>`;

        return html.replace(/<head>/i, `<head>\n${script}`);
      },
    },
  };
}

export default defineConfig({
  base: REPO_BASE,
  plugins: [resolveAssetsToRootPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: getHtmlEntries(__dirname),
    },
  },
});
