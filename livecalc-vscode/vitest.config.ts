import * as path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { vscode: path.resolve(__dirname, 'tests/unit/vscode-stub.ts') } },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
