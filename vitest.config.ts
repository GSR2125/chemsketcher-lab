import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      'jsdom/lib/jsdom/living/generated/utils': path.resolve(__dirname, 'src/lib/emptyModule.ts'),
      'canvas': path.resolve(__dirname, 'src/lib/emptyModule.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/feasibility/**/*.test.ts'],
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
