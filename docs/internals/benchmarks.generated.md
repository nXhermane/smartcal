## Measurement environment

| Property | Value |
| :--- | :--- |
| Runtime | Bun 1.4.5 |
| Operating system | linux |
| OS release | 6.8.0-90-generic |
| Architecture | x64 |
| CPU | Intel(R) Core(TM) i5-6200U CPU @ 2.30GHz |
| Logical cores | 4 |
| Vitest | 4.1.11 |

Captured at: 2026-12-09T13:34:20.475Z


## 1. Cold Evaluation [Direct SmartCal()]

| Scenario | Throughput | Latency | Median |
| :--- | :--- | :--- | :--- |
| Simple Arithmetic | **146.1K ops/s** | 7 µs | 5 µs |
| Polynomial 11 Variables | **28.9K ops/s** | 35 µs | 26 µs |
| XXL Monster Formula (26 Variables) | **20.4K ops/s** | 49 µs | 39 µs |
| Deep Nested Ternary Decision Tree | **63.8K ops/s** | 16 µs | 12 µs |
| Boolean Logic XXL | **63.8K ops/s** | 16 µs | 12 µs |
| Cascading DAG (8 Nested f_* Formulas) | **55.6K ops/s** | 18 µs | 14 µs |


## 2. Hot Precompiled Evaluation [JIT Mode]

| Scenario | Throughput | Latency | Median |
| :--- | :--- | :--- | :--- |
| Simple Arithmetic [JIT] | **7.6M ops/s** | 132 ns | 96 ns |
| Polynomial 11 Variables [JIT] | **1.2M ops/s** | 811 ns | 663 ns |
| XXL Monster Formula 26 Vars [JIT] | **207.7K ops/s** | 5 µs | 3 µs |
| Deep Ternary Tree [JIT] | **4.2M ops/s** | 237 ns | 190 ns |
| Boolean Logic XXL [JIT] | **2.3M ops/s** | 443 ns | 338 ns |


## 3. Hot Precompiled Evaluation [Fast VM Mode]

| Scenario | Throughput | Latency | Median |
| :--- | :--- | :--- | :--- |
| Simple Arithmetic [VM] | **1.6M ops/s** | 643 ns | 477 ns |
| Polynomial 11 Variables [VM] | **196.9K ops/s** | 5 µs | 4 µs |
| XXL Monster Formula 26 Vars [VM] | **96.7K ops/s** | 10 µs | 7 µs |
| Deep Ternary Tree [VM] | **697.6K ops/s** | 1 µs | 956 ns |
| Boolean Logic XXL [VM] | **524.8K ops/s** | 2 µs | 1 µs |


## 4. Lexing & Parsing Throughput

| Scenario | Throughput | Latency | Median |
| :--- | :--- | :--- | :--- |
| Scanner (XXL Formula) | **44.1K ops/s** | 23 µs | 17 µs |
| Pratt Parser AST Generation (XXL Formula) | **38.2K ops/s** | 26 µs | 21 µs |
| Full Compilation Phase: compile(polyFormula) | **32.5K ops/s** | 31 µs | 25 µs |
| Validation Phase: isValidExpression(deepTernary) | **106.4K ops/s** | 9 µs | 8 µs |
