import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const workspaceSource = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Test the workspace source directly so a stale dist/ can never mask a
      // regression or make a just-fixed engine bug look unresolved.
      '@monopoly/config': workspaceSource('./packages/config/src/index.ts'),
      '@monopoly/game-engine': workspaceSource('./packages/game-engine/src/index.ts'),
      '@monopoly/shared': workspaceSource('./packages/shared/src/index.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts', 'tests/**/*.test.ts'],
  },
});
