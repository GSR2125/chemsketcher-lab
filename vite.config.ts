import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/**
 * ketcher-core@3.21.0 contains a single runtime require('raphael') inside
 * dist/application/render/raphael-ext.modern.js. Rewrite it at build time to
 * an ES import so Rollup/Vite bundles Raphael cleanly for browser/Electron ESM
 * without modifying or forking Ketcher.
 */
function ketcherRaphaelEsmPlugin(): Plugin {
  return {
    name: 'ketcher-raphael-esm',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('ketcher-core') && id.includes('raphael-ext') && code.includes("require('raphael')")) {
        return {
          code: `import __cslRaphael from 'raphael';\n${code.replace("require('raphael')", '__cslRaphael')}`,
          map: null,
        };
      }
      return null;
    },
  };
}

export default defineConfig({
  root: 'src',
  base: './',
  plugins: [ketcherRaphaelEsmPlugin(), react()],
  publicDir: path.resolve(__dirname, 'public'),
  resolve: {
    alias: {
      // paper@0.12.18 (transitive dep of ketcher-core) has an undeclared optional
      // require('jsdom/lib/jsdom/living/generated/utils') in its node code path.
      // Redirecting to an empty module keeps the browser/Electron renderer build clean.
      'jsdom/lib/jsdom/living/generated/utils': path.resolve(__dirname, 'src/lib/emptyModule.ts'),
      'canvas': path.resolve(__dirname, 'src/lib/emptyModule.ts'),
      'events': 'events',
    },
  },
  define: {
    'process.env': {},
    global: 'globalThis',
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      output: {
        manualChunks: {
          ketcher: ['ketcher-react', 'ketcher-core', 'ketcher-standalone'],
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ['@rdkit/rdkit'],
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
