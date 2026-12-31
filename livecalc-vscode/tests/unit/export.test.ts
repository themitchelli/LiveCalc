import { describe, expect, it } from 'vitest';
import { ResultsExporter } from '../../src/ui/export';
import type { ResultsState } from '../../src/ui/results-state';
import { savedFiles } from './vscode-stub';

const resultsWith = (distribution: number[]) => ({
  statistics: { mean: 2, stdDev: 1, cte95: -10.5, p50: 2, p75: 3, p90: 4, p95: 5, p99: 6, min: -10.5, max: 30 },
  distribution,
  metadata: { runId: 'run-1', timestamp: '2026-01-01T00:00:00.000Z', modelFile: 'model.mga', policyCount: 1, scenarioCount: distribution.length, seed: 1, executionMode: 'local' },
  assumptions: [],
  executionTimeMs: 1,
}) as unknown as ResultsState;

describe('CSV export', () => {
  it.each([3, 25_000])('contains all %i scenarios once, in order', async (count) => {
    const values = Array.from({ length: count }, (_, i) => i * 10 - 10.5);
    const outcome = await ResultsExporter.export(resultsWith(values), 'csv');
    expect(outcome.success).toBe(true);
    const lines = savedFiles[savedFiles.length - 1].split('\n');
    const scenarios = lines.slice(lines.indexOf('scenario_id,npv') + 1);
    expect(scenarios).toEqual(values.map((value, i) => `${i + 1},${value}`));
  });
});
