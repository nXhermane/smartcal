# Metrics & Benchmarks

> [!NOTE]
> These results are auto-generated from the latest `bun run bench:save` run.

<!-- bench-content-start -->
<!-- This section is auto-generated. Do not edit manually. -->

<!-- @include: ../../internals/benchmarks.generated.md -->

<!-- bench-content-end -->

---

## Benchmark Reproducibility

Measure on the same machine, with the same Bun and Vitest versions, and no other heavy tasks running. Captures contain five independent runs by default; comparison uses median throughput and rejects mismatched environments or scenarios. Capture the reference version and candidate version in the same environment:

```bash
# On the reference version
bun run bench:capture -- --label=baseline --output=/tmp/smartcal-baseline.json

# On the candidate version, keeping the reference capture unchanged
bun run bench:capture -- --label=candidate --output=/tmp/smartcal-candidate.json

# Compare medians
bun run bench:compare -- --baseline=/tmp/smartcal-baseline.json --candidate=/tmp/smartcal-candidate.json
```

Each capture requires at least three runs and records the runtime, operating system, architecture, CPU model, logical core count, and Vitest version. `bun run bench:save` remains for generating documentation tables; use the capture workflow to compare code changes.
