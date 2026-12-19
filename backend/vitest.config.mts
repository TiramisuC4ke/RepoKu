import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Tes memakai database MySQL terpisah (default: repoku_test). Isinya dihapus setiap tes.
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'mysql://root:@127.0.0.1:3306/repoku_test';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    setupFiles: ['tests/setup.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 120_000,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      BCRYPT_ROUNDS: '4',
      TOKEN_EXPIRATION_MINUTES: '480',
      NODE_ENV: 'test',
    },
  },
});
