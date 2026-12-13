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
        const base = ctx.server ? '/' : REPO_BASE;

        // Automatically add type="module" to local <script src="..."> tags so Vite bundles them
        html = html.replace(
          /<script\b(?![^>]*\btype\s*=)(?=[^>]*\bsrc\s*=\s*["'](?!https?:|\/\/)[^"']+["'])[^>]*>/gi,
          (match) => match.replace('<script', '<script type="module"')
        );

        const script = `
<script>
(function() {
  const BASE = ${JSON.stringify(base)};
  const CURRENT_DIR = new URL('.', window.location.href).href;

  function toRootUrl(url) {
    if (typeof url !== 'string') return url;
    // If Three.js already converted a relative path into a full URL inside the current subfolder, strip the subfolder
    if (url.startsWith(CURRENT_DIR)) {
      url = url.slice(CURRENT_DIR.length);
    }
    if (/^(https?:|data:|blob:|\\/)/.test(url) || url.startsWith(BASE)) return url;
    if (/\\.html($|\\?|#)/i.test(url)) return url;
    return BASE + url.replace(/^\\.\\//, '');
  }

  // 1. Intercept fetch() for BOTH string URLs and Request objects (used by Three.js r187+ FileLoader / FBXLoader)
  const origFetch = window.fetch;
  window.fetch = function(input, init) {
    if (typeof input === 'string') {
      input = toRootUrl(input);
    } else if (input instanceof URL) {
      input = toRootUrl(input.href);
    } else if (input instanceof Request) {
      const fixedUrl = toRootUrl(input.url);
      if (fixedUrl !== input.url) {
        input = new Request(fixedUrl, input);
      }
    }
    return origFetch.call(this, input, init);
  };

  // 2. Intercept XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (typeof url === 'string') url = toRootUrl(url);
    return origOpen.call(this, method, url, ...rest);
  };

  // 3. Intercept <img> src (used by Three.js TextureLoader / ImageLoader)
  const origImgSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    set(url) {
      origImgSrc.set.call(this, toRootUrl(url));
    },
    get() {
      return origImgSrc.get.call(this);
    }
  });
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
