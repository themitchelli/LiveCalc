import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ConfigValidator } from '../../src/config/config-validator';
import { DataCache } from '../../src/data/cache';
import type { LiveCalcConfig } from '../../src/types';

describe('data cache', () => {
  let folder: string;
  beforeEach(() => { folder = fs.mkdtempSync(path.join(os.tmpdir(), 'livecalc-')); });
  afterEach(() => { fs.rmSync(folder, { recursive: true, force: true }); });

  it('keeps an unchanged file and drops a changed one', () => {
    const file = path.join(folder, 'policies.csv');
    fs.writeFileSync(file, 'old');
    const cache = new DataCache();
    cache.set(file, 'old data', 'old');
    expect(cache.get(file)).toBe('old data');

    fs.writeFileSync(file, 'new');
    const later = new Date(Date.now() + 60_000);
    fs.utimesSync(file, later, later);
    expect(cache.get(file)).toBeUndefined();
    cache.dispose();
  });
});

describe('scenario count', () => {
  const problemsWith = (count: number) =>
    new ConfigValidator()
      .validate({ scenarios: { count, seed: 1 } } as unknown as LiveCalcConfig)
      .filter((problem) => problem.path === 'scenarios.count');

  it('rejects zero scenarios and accepts one', () => {
    expect(problemsWith(0)).toHaveLength(1);
    expect(problemsWith(1)).toHaveLength(0);
  });
});
