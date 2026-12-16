import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Load every variable from .env (not just VITE_-prefixed) into the test process.
    env: loadEnv(mode, process.cwd(), ''),
  },
}));
