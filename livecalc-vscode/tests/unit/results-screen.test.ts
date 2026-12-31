import * as fs from 'fs';
import * as path from 'path';
import * as vm from 'vm';
import { beforeEach, describe, expect, it } from 'vitest';
import { ResultsPanel } from '../../src/ui/results-panel';
import { openPanels, Uri } from './vscode-stub';

const SCRIPT = path.resolve(__dirname, '../../media/results/main.js');

/** The ids on the real page, as the extension writes it. */
function idsOnThePage(): Set<string> {
  ResultsPanel.getInstance(Uri.file('/extension') as any).show();
  const html = openPanels[openPanels.length - 1].webview.html;
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
}

/** A page element that remembers its text and swallows everything else. */
function fakeElement(): any {
  return {
    textContent: '', innerHTML: '', className: '', value: '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, appendChild() {}, getContext: () => ({}),
    querySelectorAll: () => [], querySelector: () => null,
  };
}

/** Runs the real screen script against a pretend page with the same ids as the real one. */
function openScreen() {
  const page = new Map<string, any>();
  const ids = idsOnThePage();
  let receive: (event: { data: unknown }) => void = () => {};
  const byId = (id: string) => {
    if (!ids.has(id)) return null;
    if (!page.has(id)) page.set(id, fakeElement());
    return page.get(id);
  };
  class Chart {
    static register() {}
    data: any;
    options: any;
    constructor(_canvas: unknown, public config: any) {
      this.data = config.data;
      this.options = config.options;
    }
    update() {}
    destroy() {}
  }
  vm.runInNewContext(fs.readFileSync(SCRIPT, 'utf8'), {
    acquireVsCodeApi: () => ({ postMessage() {}, getState: () => undefined, setState() {} }),
    document: {
      readyState: 'complete', getElementById: byId, addEventListener() {},
      querySelectorAll: () => [], querySelector: () => null, createElement: fakeElement,
    },
    window: {
      addEventListener: (_: string, listener: typeof receive) => { receive = listener; },
    },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    Chart, console, setTimeout, clearTimeout,
  });
  return {
    show: (statistics: object) =>
      receive({
        data: {
          type: 'setResults',
          results: {
            statistics, distribution: [1, 2, 3], assumptions: [], executionTimeMs: 1,
            metadata: {
              runId: 'run-1', timestamp: '2026-01-01T00:00:00.000Z', modelFile: 'model.mga',
              policyCount: 1, scenarioCount: 3, seed: 1, executionMode: 'local',
            },
          },
        },
      }),
    text: (id: string) => byId(id)?.textContent,
  };
}

const FIGURES = { mean: 100, stdDev: 10, cte95: -5000, p50: 50, p75: 75, p90: 90, p95: 95, p99: 99, min: -6000, max: 120 };

describe('results screen', () => {
  let screen: ReturnType<typeof openScreen>;
  beforeEach(() => {
    screen = openScreen();
    screen.show(FIGURES);
  });

  it('puts each figure in its own box', () => {
    const boxes = ['mean', 'stddev', 'p50', 'p75', 'p90', 'p95', 'p99'];
    expect(boxes.map((box) => screen.text(`stat-${box}`))).toEqual(
      ['£100', '£10', '£50', '£75', '£90', '£95', '£99']
    );
  });

  it('shows a loss with a minus sign', () => {
    expect(screen.text('stat-cte95')).toBe('-£5.0K');
  });

  it('shows a rise as a rise and a fall as a fall', () => {
    screen.show({ ...FIGURES, mean: 110, p95: 76 });
    expect(screen.text('delta-mean')).toBe('▲ +£10 (+10.0%)');
    expect(screen.text('delta-p95')).toBe('▼ -£19 (-20.0%)');
  });
});
