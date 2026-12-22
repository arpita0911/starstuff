// Integration tests: real migrations on a local embedded PostgreSQL 17 (127.0.0.1 only), the real
// initial-v1 bank, and the production Edge handlers with a pg-backed RPC port.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['tests/integration/global-setup.ts'],
    testTimeout: 120_000,
    hookTimeout: 300_000,
    fileParallelism: false,
  },
});
