<div align="center">
  <picture align="center">
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/smartcal-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/smartcal-logo-light.svg">
    <img alt="SmartCal Logo" src=".github/assets/smartcal-logo-light.svg" width="200" />
  </picture>
</div>

<h1 align="center">SmartCal - TypeScript Expression Engine</h1>

<p align="center">
  <strong>Evaluate formula strings with reusable compilation, JIT execution, or a CSP-compatible VM.</strong>
</p>

<p align="center"><a href="README.fr.md">Lire le README en français</a></p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> ·
  <a href="#execution-modes"><strong>Execution modes</strong></a> ·
  <a href="#plugins"><strong>Plugins</strong></a> ·
  <a href="#benchmarks"><strong>Benchmarks</strong></a> ·
  <a href="https://nxhermane.github.io/smartcal/"><strong>Documentation</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/npm/v/smartcal?style=flat-square&logo=npm&logoColor=white" alt="npm version" />
  <img src="https://img.shields.io/npm/dm/smartcal?style=flat-square&logo=npm&logoColor=white" alt="downloads" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/No-Runtime_Dependencies-22C55E?style=flat-square" alt="No runtime dependencies" />
  <img src="https://img.shields.io/badge/VM-CSP_Compatible-6366F1?style=flat-square" alt="CSP-compatible VM mode" />
  <img src="https://img.shields.io/badge/License-MIT-EA580C?style=flat-square" alt="MIT License" />
  <img src="https://github.com/nXhermane/smartcal/actions/workflows/ci.yml/badge.svg?style=flat-square" alt="CI" />
</p>

---

## What SmartCal provides

SmartCal is a TypeScript expression engine for evaluating formula strings without evaluating arbitrary JavaScript source. Its global API uses a standard language profile assembled from plugins; `SmartCalEngine` instances start empty so applications can choose which syntax and behavior to install.

- `compile()` parses an expression once and returns a reusable evaluator.
- JIT mode generates a JavaScript function with `new Function`; it may require `unsafe-eval` in browser Content Security Policies.
- VM mode evaluates the expression without dynamic code generation and is suitable for environments that prohibit it.
- The package has no production dependencies and publishes ESM and CommonJS entry points.

User-provided plugins and registered functions are executable trusted code. Choose VM mode for environments that disallow dynamic code generation; do not treat custom callbacks as sandboxed.

---

## Quick Start

### Install

```bash
bun add smartcal
# or
npm install smartcal
```

### Evaluate an expression

```typescript
import SmartCal from 'smartcal';

// Arithmetic and operator precedence
console.log(SmartCal('2 + 3 * 4'));           // 14
console.log(SmartCal('2 ^ 3 ^ 2'));           // 512 (right-associative)

// With variables
const bmi = SmartCal('weight / (height ^ 2)', { weight: 70, height: 1.75 }); // 22.86

// Ternary expressions
console.log(SmartCal('score >= 80 ? "A" : "B"', { score: 85 })); // "A"

// Array literals return actual arrays in both execution modes
console.log(SmartCal('[1, 2, 3]')); // [1, 2, 3]

// Unicode support
console.log(SmartCal('café + quantité', { café: 2.5, quantité: 4 })); // 6.5

// Recursive object input and member access
console.log(SmartCal('customer.address.city', {
  customer: { address: { city: 'Lyon' } },
})); // 'Lyon'
```

### Compile once, evaluate repeatedly

```typescript
import { compile } from 'smartcal';

// Compile once
const taxCalc = compile('income > 50000 ? (income - 50000) * 0.30 + 5000 : income * 0.10');

// Evaluate many times
console.log(taxCalc.evaluate({ income: 75000 })); // 12500
console.log(taxCalc.evaluate({ income: 30000 })); // 3000
```

## Execution modes

```typescript
const jit = compile('price * quantity', { mode: 'jit' });   // Uses generated JavaScript
const vm = compile('price * quantity', { mode: 'vm' });     // No dynamic code generation
const auto = compile('price * quantity', { mode: 'auto' }); // Default: selects based on runtime availability
```

`auto` checks whether `new Function` is available and selects JIT or VM. Forced JIT mode throws `JITError` if dynamic code generation is blocked.

## Plugins

The global `SmartCal()`, `compile()`, and related APIs use `globalEngine`, which explicitly composes the standard language plugins. A new `SmartCalEngine` starts empty; install only the syntax and semantics that the instance should support:

```typescript
import {
  SmartCalEngine,
  coreOperatorsPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(coreOperatorsPlugin);

engine.evaluate('price * 2', { price: 12 }); // 24
```

Plugins can contribute tokens, Pratt rules, AST traversal, VM evaluation, and JIT generation through `ctx.ast.addNodeDefinition(...)`. Plugin authors import the supported `SmartCalPlugin` contract from `smartcal/plugin`. Add `groupingPlugin`, `functionCallsPlugin`, `coreFunctionsPlugin`, `arrayLiteralsPlugin`, or `memberAccessPlugin` when your expressions need those features. See the [built-in plugin catalog](https://nxhermane.github.io/smartcal/guide/built-in-plugins), the [plugin architecture guide](./docs/internals/plugins-architecture.md), and the [`usePlugin()` API](https://nxhermane.github.io/smartcal/api/use-plugin) for global installation.

### Strict Mode

By default, a variable or member absent from `data` silently evaluates to `0`.
Enable **strict mode** to throw a `VariableNotFoundError` instead. A present member with a value outside the supported recursive types throws `UnsupportedValueError` in either mode:

```typescript
import SmartCal, { compile, VariableNotFoundError } from 'smartcal';

// SmartCal()
try {
  SmartCal('price + tax', { price: 100 }, { strict: true });
} catch (e) {
  if (e instanceof VariableNotFoundError) {
    console.error(`Missing variable: "${e.variable}"`); // "tax"
  }
}

// compile()
const expr = compile('price + tax', { strict: true });
expr.evaluate({ price: 100, tax: 5 }); // 105
expr.evaluate({ price: 100 });          // throws VariableNotFoundError("tax")
```

> **`extractVariables`** lets you validate data before evaluation:
> ```typescript
> import { extractVariables } from 'smartcal';
>
> const needed = extractVariables('price * (1 - discount)');
> // ['price', 'discount']
>
> const missing = needed.filter(v => !(v in data));
> if (missing.length) console.warn(`Missing: ${missing.join(', ')}`);
> ```


### Expression Validation

```typescript
import { isValidExpression } from 'smartcal';

isValidExpression('price * (1 - discount)'); // true
isValidExpression('price * ');               // false
```

---

## Benchmarks

Throughput varies with expression complexity, execution mode, runtime, and hardware. SmartCal reports formula evaluations per second, not individual arithmetic operations; the published figures are measurements, not performance guarantees.

See the [benchmark methodology and latest generated results](https://nxhermane.github.io/smartcal/internals/benchmarks). Run `bun run bench` for a local Vitest benchmark, or use `bun run bench:capture` and `bun run bench:compare` for repeated, environment-checked baseline/candidate comparisons.

---

## Advanced Usage

### Sub-formulas (`f_*`)

Since `1.2.0`, the global resolver accepts compiled expressions under any data key, including `baseTotal` (the `f_*` prefix is optional). It processes keys in data order, so add each dependency before the formula that references it; circular references are not reliably detected.

```typescript
import { compile, ConditionResult } from 'smartcal';

const baseTotal = compile('items * unitPrice');
const f_discount = compile('isPremium ? 0.15 : (baseTotal > 100 ? 0.1 : 0)');
const f_shipping = compile('baseTotal > 200 ? 0 : 10');
const f_grandTotal = compile('baseTotal * (1 - f_discount) + f_shipping');

console.log(f_grandTotal.evaluate({
  items: 3,
  unitPrice: 40,
  isPremium: ConditionResult.True,
  baseTotal,
  f_discount,
  f_shipping,
})); // 112
```

### Custom Functions

```typescript
import { FunctionRegistry, compile } from 'smartcal';

FunctionRegistry.register('clamp', (value, min, max) =>
  Math.min(Math.max(value as number, min as number), max as number),
);

const speedLimit = compile('clamp(speed, 0, 130)');
console.log(speedLimit.evaluate({ speed: 150 })); // 130

// Standard profile functions include abs, min, max, sqrt, sin, cos, tan, log, pow, exp, and more.
const hypotenuse = compile('sqrt(a ^ 2 + b ^ 2)');
console.log(hypotenuse.evaluate({ a: 3, b: 4 })); // 5
```

---

## Documentation and contributing

- [Full documentation](https://nxhermane.github.io/smartcal/) (English by default; French is available at `/fr/`)
- [Changelog](CHANGELOG.md)
- [Contributing guide](CONTRIBUTING.md)

---

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/smartcal-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/smartcal-logo-light.svg">
    <img alt="SmartCal Logo" src=".github/assets/smartcal-logo-light.svg" width="64" />
  </picture>
  <br />
  <em>SmartCal - Evaluate. Compile. Accelerate.</em>
</div>
