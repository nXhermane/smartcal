import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, release, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BenchmarkComparisonError,
  compareBenchmarkCaptures,
  extractBenchmarkRates,
  type BenchmarkCapture,
  type BenchmarkEnvironment,
} from './benchmark-utils';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const command = process.argv[2];

try {
  if (command === 'capture') {
    captureBenchmarks();
  } else if (command === 'compare') {
    compareCaptures();
  } else if (command === 'save-current') {
    saveCurrentBenchmarks();
  } else {
    throw new BenchmarkComparisonError('Expected command "capture", "compare", or "save-current".');
  }
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unexpected benchmark utility failure.';
  console.error(message);
  process.exitCode = 1;
}

function captureBenchmarks(): void {
  const label = getOption('label') ?? 'candidate';
  const outputPath = resolve(projectRoot, getOption('output') ?? `bench/results/${label}.json`);
  const runCount = Number(getOption('runs') ?? '5');
  if (!Number.isInteger(runCount) || runCount < 3) {
    throw new BenchmarkComparisonError('Use at least three independent runs (--runs=3 or greater).');
  }

  const temporaryDirectory = mkdtempSync(join(tmpdir(), 'smartcal-bench-'));
  try {
    const runs: BenchmarkCapture['runs'] = [];
    for (let index = 0; index < runCount; index++) {
      const vitestOutputPath = join(temporaryDirectory, `run-${index + 1}.json`);
      const result = spawnSync(
        process.execPath,
        ['x', 'vitest', 'bench', 'bench/engine.bench.ts', '--run', `--outputJson=${vitestOutputPath}`],
        { cwd: projectRoot, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
      );
      if (result.error !== undefined || result.status !== 0) {
        throw new BenchmarkComparisonError(
          `Benchmark run ${index + 1}/${runCount} failed.\n${result.stderr}\n${result.stdout}`,
        );
      }

      let output: unknown;
      try {
        output = JSON.parse(readFileSync(vitestOutputPath, 'utf8')) as unknown;
      } catch {
        throw new BenchmarkComparisonError(
          `Benchmark run ${index + 1}/${runCount} did not produce valid Vitest JSON.`,
        );
      }
      runs.push({ benchmarks: extractBenchmarkRates(output) });
      console.log(`Completed benchmark run ${index + 1}/${runCount}.`);
    }

    const capture: BenchmarkCapture = {
      schemaVersion: 1,
      label,
      capturedAt: new Date().toISOString(),
      environment: readEnvironment(),
      runs,
    };
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, `${JSON.stringify(capture, null, 2)}\n`);
    console.log(`Saved ${runCount} benchmark runs to ${outputPath}`);
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

function saveCurrentBenchmarks(): void {
  const outputPath = join(projectRoot, 'bench', 'results', 'current.json');
  const result = spawnSync(
    process.execPath,
    ['x', 'vitest', 'bench', 'bench/engine.bench.ts', '--run', `--outputJson=${outputPath}`],
    { cwd: projectRoot, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
  if (result.error !== undefined || result.status !== 0) {
    throw new BenchmarkComparisonError(
      `Benchmark run failed.\n${result.stderr}\n${result.stdout}`,
    );
  }

  console.log(result.stdout);
  if (result.stderr.length > 0) console.error(result.stderr);
  annotateCurrentBenchmarks();
}

function compareCaptures(): void {
  const baselinePath = resolve(projectRoot, getOption('baseline') ?? 'bench/results/baseline.json');
  const candidatePath = resolve(projectRoot, getOption('candidate') ?? 'bench/results/candidate.json');
  const baseline = readCapture(baselinePath);
  const candidate = readCapture(candidatePath);
  const results = compareBenchmarkCaptures(baseline, candidate);

  console.log(`${baseline.label} → ${candidate.label} (median throughput across independent runs)`);
  console.log(
    `Environment: ${baseline.environment.runtime} | ${baseline.environment.platform} ${baseline.environment.osRelease} | ${baseline.environment.architecture}`,
  );
  console.log(
    `CPU: ${baseline.environment.cpuModel} | ${baseline.environment.logicalCores} logical cores | Vitest ${baseline.environment.vitestVersion}`,
  );
  console.log(`Baseline captured: ${baseline.capturedAt}`);
  console.log(`Candidate captured: ${candidate.capturedAt}`);
  console.table(
    results.map(result => ({
      Benchmark: result.name,
      'Baseline ops/s': result.baselineHz.toFixed(2),
      'Candidate ops/s': result.candidateHz.toFixed(2),
      Change: `${result.changePercent >= 0 ? '+' : ''}${result.changePercent.toFixed(1)}%`,
    })),
  );
}

function annotateCurrentBenchmarks(): void {
  const outputPath = join(projectRoot, 'bench', 'results', 'current.json');
  let output: unknown;
  try {
    output = JSON.parse(readFileSync(outputPath, 'utf8')) as unknown;
  } catch {
    throw new BenchmarkComparisonError(`Could not read Vitest benchmark output: ${outputPath}`);
  }
  if (!isRecord(output)) {
    throw new BenchmarkComparisonError('Vitest benchmark output must be a JSON object.');
  }
  extractBenchmarkRates(output);

  const annotatedOutput = {
    ...output,
    benchmarkCapturedAt: new Date().toISOString(),
    benchmarkEnvironment: readEnvironment(),
  };
  writeFileSync(outputPath, `${JSON.stringify(annotatedOutput, null, 2)}\n`);
  console.log(`Recorded benchmark environment in ${outputPath}`);
}

function readCapture(path: string): BenchmarkCapture {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as BenchmarkCapture;
  } catch {
    throw new BenchmarkComparisonError(`Could not read benchmark capture: ${path}`);
  }
}

function readEnvironment(): BenchmarkEnvironment {
  const packageJsonPath = join(projectRoot, 'node_modules', 'vitest', 'package.json');
  let vitestVersion: string;
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as { version?: unknown };
    if (typeof packageJson.version !== 'string') throw new BenchmarkComparisonError('Unknown Vitest version.');
    vitestVersion = packageJson.version;
  } catch {
    throw new BenchmarkComparisonError(`Could not determine Vitest version from ${packageJsonPath}.`);
  }

  return {
    runtime: process.versions.bun === undefined ? `Node ${process.version}` : `Bun ${process.versions.bun}`,
    platform: process.platform,
    osRelease: release(),
    architecture: process.arch,
    cpuModel: cpus()[0]?.model ?? 'unknown',
    logicalCores: cpus().length,
    vitestVersion,
  };
}

function getOption(name: string): string | undefined {
  const option = `--${name}`;
  const argument = process.argv.slice(3).find(value => value === option || value.startsWith(`${option}=`));
  if (argument === undefined) return undefined;
  if (argument.startsWith(`${option}=`)) return argument.slice(option.length + 1);
  const index = process.argv.indexOf(argument);
  return process.argv[index + 1];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

