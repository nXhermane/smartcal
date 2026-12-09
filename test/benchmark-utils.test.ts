import { describe, expect, it } from 'vitest';
import {
  type BenchmarkCapture,
  BenchmarkComparisonError,
  compareBenchmarkCaptures,
  extractBenchmarkRates,
  formatBenchmarkEnvironmentMarkdown,
  median,
} from '../scripts/benchmark-utils';

const environment = {
  runtime: 'Bun 1.2.0',
  platform: 'linux',
  osRelease: '6.1.0',
  architecture: 'x64',
  cpuModel: 'Example CPU',
  logicalCores: 8,
  vitestVersion: '4.1.11',
};

function capture(label: string, runs: [number, number][]): BenchmarkCapture {
  return {
    schemaVersion: 1,
    label,
    capturedAt: '2026-12-09T00:00:00.000Z',
    environment,
    runs: runs.map(([simple, complex]) => ({
      benchmarks: {
        'Evaluation > Simple': simple,
        'Evaluation > Complex': complex,
      },
    })),
  };
}

describe('benchmark comparison utilities', () => {
  it('renders the environment metadata with generated benchmark results', () => {
    const markdown = formatBenchmarkEnvironmentMarkdown(environment);

    expect(markdown).toContain('| Operating system | linux |');
    expect(markdown).toContain('| OS release | 6.1.0 |');
    expect(markdown).toContain('| CPU | Example CPU |');
    expect(markdown).toContain('| Logical cores | 8 |');
    expect(markdown).toContain('| Vitest | 4.1.11 |');
  });

  it('calculates medians for odd and even sample counts', () => {
    expect(median([9, 1, 5])).toBe(5);
    expect(median([8, 2, 4, 6])).toBe(5);
  });

  it('extracts throughput from Vitest benchmark output', () => {
    expect(
      extractBenchmarkRates({
        files: [
          {
            groups: [
              {
                fullName: 'bench/example.bench.ts > Evaluation',
                benchmarks: [{ name: 'Simple', hz: 1250 }],
              },
            ],
          },
        ],
      }),
    ).toEqual({ 'bench/example.bench.ts > Evaluation :: Simple': 1250 });
  });

  it('compares per-benchmark median throughput across repeated runs', () => {
    const comparison = compareBenchmarkCaptures(
      capture('baseline', [
        [100, 40],
        [120, 60],
        [110, 50],
      ]),
      capture('candidate', [
        [110, 50],
        [130, 70],
        [120, 60],
      ]),
    );

    expect(
      comparison.map(({ name, baselineHz, candidateHz, ratio }) => ({
        name,
        baselineHz,
        candidateHz,
        ratio,
      })),
    ).toEqual([
      {
        name: 'Evaluation > Complex',
        baselineHz: 50,
        candidateHz: 60,
        ratio: 1.2,
      },
      {
        name: 'Evaluation > Simple',
        baselineHz: 110,
        candidateHz: 120,
        ratio: 120 / 110,
      },
    ]);
    expect(comparison[0]?.changePercent).toBeCloseTo(20);
    expect(comparison[1]?.changePercent).toBeCloseTo((120 / 110 - 1) * 100);
  });

  it('rejects captures made in different environments', () => {
    const candidate = capture('candidate', [
      [110, 50],
      [110, 50],
      [110, 50],
    ]);
    candidate.environment = { ...environment, architecture: 'arm64' };

    expect(() =>
      compareBenchmarkCaptures(
        capture('baseline', [
          [100, 40],
          [100, 40],
          [100, 40],
        ]),
        candidate,
      ),
    ).toThrow(BenchmarkComparisonError);
  });

  it('rejects captures with different benchmark scenarios', () => {
    const candidate = capture('candidate', [
      [110, 50],
      [110, 50],
      [110, 50],
    ]);
    const firstRun = candidate.runs[0];
    if (firstRun !== undefined) firstRun.benchmarks = { 'Evaluation > New': 1 };

    expect(() =>
      compareBenchmarkCaptures(
        capture('baseline', [
          [100, 40],
          [100, 40],
          [100, 40],
        ]),
        candidate,
      ),
    ).toThrow(BenchmarkComparisonError);
  });
});
