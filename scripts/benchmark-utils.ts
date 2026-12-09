export interface BenchmarkEnvironment {
  runtime: string;
  platform: string;
  osRelease: string;
  architecture: string;
  cpuModel: string;
  logicalCores: number;
  vitestVersion: string;
}

export interface BenchmarkRun {
  benchmarks: Record<string, number>;
}

export interface BenchmarkCapture {
  schemaVersion: 1;
  label: string;
  capturedAt: string;
  environment: BenchmarkEnvironment;
  runs: BenchmarkRun[];
}

export interface BenchmarkComparison {
  name: string;
  baselineHz: number;
  candidateHz: number;
  ratio: number;
  changePercent: number;
}

export function isBenchmarkEnvironment(value: unknown): value is BenchmarkEnvironment {
  if (!isRecord(value)) return false;
  return (
    typeof value.runtime === 'string' &&
    typeof value.platform === 'string' &&
    typeof value.osRelease === 'string' &&
    typeof value.architecture === 'string' &&
    typeof value.cpuModel === 'string' &&
    typeof value.logicalCores === 'number' &&
    typeof value.vitestVersion === 'string'
  );
}

export function formatBenchmarkEnvironmentMarkdown(environment: BenchmarkEnvironment): string {
  const rows: Array<[string, string]> = [
    ['Runtime', environment.runtime],
    ['Operating system', environment.platform],
    ['OS release', environment.osRelease],
    ['Architecture', environment.architecture],
    ['CPU', environment.cpuModel],
    ['Logical cores', String(environment.logicalCores)],
    ['Vitest', environment.vitestVersion],
  ];

  return [
    '## Measurement environment',
    '',
    '| Property | Value |',
    '| :--- | :--- |',
    ...rows.map(([property, value]) => `| ${property} | ${escapeMarkdownCell(value)} |`),
  ].join('\n');
}

function escapeMarkdownCell(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

export class BenchmarkComparisonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BenchmarkComparisonError';
  }
}

export function median(values: readonly number[]): number {
  if (values.length === 0) {
    throw new BenchmarkComparisonError('Cannot calculate a median from an empty sample.');
  }

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const lower = sorted[middle - 1];
  const upper = sorted[middle];

  if (sorted.length % 2 === 1) {
    if (upper === undefined) {
      throw new BenchmarkComparisonError('Invalid benchmark sample.');
    }
    return upper;
  }

  if (lower === undefined || upper === undefined) {
    throw new BenchmarkComparisonError('Invalid benchmark sample.');
  }
  return (lower + upper) / 2;
}

export function extractBenchmarkRates(output: unknown): Record<string, number> {
  if (!isRecord(output) || !Array.isArray(output.files)) {
    throw new BenchmarkComparisonError('Vitest output does not contain a benchmark files list.');
  }

  const benchmarks: Record<string, number> = {};
  for (const file of output.files) {
    if (!isRecord(file) || !Array.isArray(file.groups)) continue;
    for (const group of file.groups) {
      if (!isRecord(group) || typeof group.fullName !== 'string' || !Array.isArray(group.benchmarks)) {
        continue;
      }
      for (const benchmark of group.benchmarks) {
        if (!isRecord(benchmark) || typeof benchmark.name !== 'string') continue;
        if (typeof benchmark.hz !== 'number' || !Number.isFinite(benchmark.hz) || benchmark.hz <= 0) {
          throw new BenchmarkComparisonError(
            `Benchmark "${benchmark.name}" has an invalid throughput value.`,
          );
        }

        const name = `${group.fullName} :: ${benchmark.name}`;
        if (benchmarks[name] !== undefined) {
          throw new BenchmarkComparisonError(`Duplicate benchmark scenario "${name}".`);
        }
        benchmarks[name] = benchmark.hz;
      }
    }
  }

  if (Object.keys(benchmarks).length === 0) {
    throw new BenchmarkComparisonError('Vitest output contains no benchmark results.');
  }
  return benchmarks;
}

export function compareBenchmarkCaptures(
  baseline: BenchmarkCapture,
  candidate: BenchmarkCapture,
): BenchmarkComparison[] {
  validateCapture(baseline);
  validateCapture(candidate);

  const environmentKeys: (keyof BenchmarkEnvironment)[] = [
    'runtime',
    'platform',
    'osRelease',
    'architecture',
    'cpuModel',
    'logicalCores',
    'vitestVersion',
  ];
  for (const key of environmentKeys) {
    if (baseline.environment[key] !== candidate.environment[key]) {
      throw new BenchmarkComparisonError(
        `Cannot compare captures with different ${key}: "${baseline.environment[key]}" vs "${candidate.environment[key]}".`,
      );
    }
  }

  const baselineNames = getBenchmarkNames(baseline.runs[0]);
  const candidateNames = getBenchmarkNames(candidate.runs[0]);
  if (!sameNames(baselineNames, candidateNames)) {
    throw new BenchmarkComparisonError('Cannot compare captures with different benchmark scenarios.');
  }

  for (const run of [...baseline.runs, ...candidate.runs]) {
    if (!sameNames(baselineNames, getBenchmarkNames(run))) {
      throw new BenchmarkComparisonError('Benchmark scenarios changed between capture runs.');
    }
  }

  return baselineNames.map(name => {
    const baselineHz = median(baseline.runs.map(run => run.benchmarks[name] as number));
    const candidateHz = median(candidate.runs.map(run => run.benchmarks[name] as number));
    const ratio = candidateHz / baselineHz;
    return {
      name,
      baselineHz,
      candidateHz,
      ratio,
      changePercent: (ratio - 1) * 100,
    };
  });
}

function validateCapture(capture: BenchmarkCapture): void {
  if (typeof capture !== 'object' || capture === null || typeof capture.environment !== 'object') {
    throw new BenchmarkComparisonError('A capture contains invalid environment metadata.');
  }
  if (capture.schemaVersion !== 1) {
    throw new BenchmarkComparisonError(`Unsupported benchmark capture schema: ${capture.schemaVersion}.`);
  }
  if (capture.environment === null) {
    throw new BenchmarkComparisonError('A capture contains invalid environment metadata.');
  }
  if (
    typeof capture.environment.runtime !== 'string' ||
    typeof capture.environment.platform !== 'string' ||
    typeof capture.environment.osRelease !== 'string' ||
    typeof capture.environment.architecture !== 'string' ||
    typeof capture.environment.cpuModel !== 'string' ||
    typeof capture.environment.logicalCores !== 'number' ||
    typeof capture.environment.vitestVersion !== 'string'
  ) {
    throw new BenchmarkComparisonError('A capture contains invalid environment metadata.');
  }
  if (!Array.isArray(capture.runs) || capture.runs.length < 3) {
    throw new BenchmarkComparisonError('Each capture must contain at least three independent runs.');
  }
  for (const run of capture.runs) {
    if (!isRecord(run) || !isRecord(run.benchmarks) || Object.keys(run.benchmarks).length === 0) {
      throw new BenchmarkComparisonError('A capture contains an invalid benchmark run.');
    }
    for (const [name, hz] of Object.entries(run.benchmarks)) {
      if (typeof hz !== 'number' || !Number.isFinite(hz) || hz <= 0) {
        throw new BenchmarkComparisonError(`Benchmark "${name}" has an invalid throughput value.`);
      }
    }
  }
}

function getBenchmarkNames(run: BenchmarkRun | undefined): string[] {
  if (run === undefined) {
    throw new BenchmarkComparisonError('A capture contains no benchmark runs.');
  }
  return Object.keys(run.benchmarks).sort();
}

function sameNames(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((name, index) => name === right[index]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}