<div align="center">
  <picture align="center">
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/smartcal-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/smartcal-logo-light.svg">
    <img alt="SmartCal Logo" src=".github/assets/smartcal-logo-light.svg" width="200" />
  </picture>
</div>

<h1 align="center">SmartCal - Ultra High-Performance Expression Engine</h1>

<p align="center">
  <strong>Evaluate and compile mathematical & logical expressions at over 2.5 million operations per second in JavaScript and TypeScript.</strong>
</p>

<p align="center">
  <a href="#-why-smartcal"><strong>Why SmartCal?</strong></a> ·
  <a href="#-quick-start"><strong>Quick Start</strong></a> ·
  <a href="#-performance"><strong>Performance</strong></a> ·
  <a href="#-architecture"><strong>Architecture</strong></a> ·
  <a href="#-documentation"><strong>Documentation</strong></a> ·
  <a href="#-contributing"><strong>Contributing</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/npm/v/smartcal?style=flat-square&logo=npm&logoColor=white" alt="npm version" />
  <img src="https://img.shields.io/npm/dm/smartcal?style=flat-square&logo=npm&logoColor=white" alt="downloads" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Bun-1.4+-000000?style=flat-square&logo=bun" alt="Bun" />
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Zero-Dependencies-22C55E?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/CSP-Safe-6366F1?style=flat-square" alt="CSP Safe" />
  <img src="https://img.shields.io/badge/License-ISC-EA580C?style=flat-square" alt="License" />
  <img src="https://github.com/nXhermane/smartcal/actions/workflows/ci.yml/badge.svg?style=flat-square" alt="CI" />
</p>

---

## Why SmartCal?

Most mathematical expression evaluators in JavaScript suffer from critical flaws: dangerous `eval()` usage, inefficient parsing pipelines, and absence of true compilation.

**SmartCal v1.1** solves these problems with a cutting-edge compiler architecture:

| Criteria | Traditional Evaluators | SmartCal Engine |
| :--- | :--- | :--- |
| **Security** | `eval()` — injection vulnerabilities, CSP-blocked | **Zero-eval JIT + CSP-Safe VM** |
| **Parsing** | Shunting-Yard — struggles with nested ternaries | **Pratt Parser O(N)** — linear, unambiguous |
| **Performance** | Re-parses text on every evaluation | **Compile once, evaluate at ~2.5M+ ops/s** |
| **Nested Formulas** | Recursive re-parsing, exponential degradation | **Memoized topological DAG resolution** |
| **Environment** | Requires `unsafe-eval` | **100% CSP-Safe mode available** |

---

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) or [Node.js](https://nodejs.org) (>= 18)

### Installation

```bash
bun add smartcal
# or
npm install smartcal
```

### Basic Evaluation

```typescript
import SmartCal from 'smartcal';

// Arithmetic with operator precedence
console.log(SmartCal('2 + 3 * 4'));           // 14
console.log(SmartCal('2 ^ 3 ^ 2'));           // 512 (right-associative)

// With variables
const bmi = SmartCal('weight / (height ^ 2)', { weight: 70, height: 1.75 }); // 22.86

// Ternary expressions
console.log(SmartCal('score >= 80 ? "A" : "B"', { score: 85 })); // "A"

// Array literals return arrays in both JIT and VM modes
console.log(SmartCal('[1, 2, 3]')); // [1, 2, 3]

// Unicode support
console.log(SmartCal('café + quantité', { café: 2.5, quantité: 4 })); // 6.5
```

### High-Performance Precompiled Evaluation

```typescript
import { compile } from 'smartcal';

// Compile once
const taxCalc = compile('income > 50000 ? (income - 50000) * 0.30 + 5000 : income * 0.10');

// Evaluate many times
console.log(taxCalc.evaluate({ income: 75000 })); // 12500
console.log(taxCalc.evaluate({ income: 30000 })); // 3000
```

### Execution Modes

```typescript
const jit = compile('price * quantity', { mode: 'jit' });   // Maximum performance
const vm  = compile('price * quantity', { mode: 'vm' });    // CSP-safe
const auto = compile('price * quantity', { mode: 'auto' }); // Adaptive
```

### Plugin Architecture

The legacy `SmartCal()`, `compile()`, and related global APIs use `globalEngine`, which explicitly composes the standard language plugins. A new `SmartCalEngine` starts empty; install only the syntax and semantics that the instance should support:

```typescript
import {
  SmartCalEngine,
  coreOperatorsPlugin,
  groupingPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(groupingPlugin)
  .use(coreOperatorsPlugin);

engine.evaluate('price * 2', { price: 12 }); // 24
```

Plugins can contribute tokens, Pratt rules, AST traversal, VM evaluation, and JIT generation through `ctx.ast.addNodeDefinition(...)`. See the [plugin architecture guide](./docs/internals/plugins-architecture.md) for the complete contract.

### Strict Mode

By default, a variable absent from `data` silently evaluates to `0`.  
Enable **strict mode** to throw a `VariableNotFoundError` instead:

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

## Performance

Detailed benchmarks are auto-generated and always up-to-date in the documentation:

**[View Live Benchmarks &rarr;](https://nxhermane.github.io/smartcal/internals/benchmarks)**

Quick highlights (JIT Mode):

| Scenario | Throughput | Latency |
| :--- | :--- | :--- |
| **Simple Arithmetic** | **~2.4M ops/s** | ~0.4 µs |
| **Nested Ternaries** | **~1.1M ops/s** | ~0.9 µs |
| **Boolean Logic XXL** | **~900K ops/s** | ~1.1 µs |
| **Polynomial (11 Variables)** | **~280K ops/s** | ~3.5 µs |

> [!TIP]
> Run benchmarks locally: `bun run bench`

---

## Advanced Usage

### Sub-Formulas & DAG (`f_*`)

```typescript
import SmartCal, { compile } from 'smartcal';

const f_subtotal = compile('price * quantity * (1 - discount)');
const f_tax = compile('f_subtotal * taxRate');
const f_total = compile('f_subtotal + f_tax + shipping');

console.log(f_total.evaluate({
  price: 50, quantity: 2, discount: 0.10,
  taxRate: 0.20, shipping: 5,
  f_subtotal, f_tax,
})); // 113
```

### Custom Functions

```typescript
import { FunctionRegistry, compile } from 'smartcal';

FunctionRegistry.register('clamp', (val, min, max) =>
  Math.min(Math.max(val, min), max)
);

const speedLimit = compile('clamp(speed, 0, 130)');
console.log(speedLimit.evaluate({ speed: 150 })); // 130

// Built-in: abs, sqrt, round, floor, ceil, min, max, sin, cos, tan, log, exp
const hypotenuse = compile('sqrt(a ^ 2 + b ^ 2)');
console.log(hypotenuse.evaluate({ a: 3, b: 4 })); // 5
```

---

## Documentation

Full documentation is available at [nxhermane.github.io/smartcal](https://nxhermane.github.io/smartcal) (available in English and French).

### Operator Precedence

| Priority | Operators | Description |
|----------|-----------|-------------|
| 1 | `( )` | Parentheses |
| 2 | `^` | Exponentiation (right-associative) |
| 3 | `*`, `/`, `%` | Multiplicative |
| 4 | `+`, `-` | Additive |
| 5 | `<`, `<=`, `>`, `>=` | Comparison |
| 6 | `==`, `!=` | Equality |
| 7 | `&&` | Logical AND |
| 8 | `\|\|` | Logical OR |
| 9 | `? :` | Ternary (right-associative) |

### API Reference

```typescript
// Direct evaluation
SmartCal(expression: string, data?: DataType, options?: SmartCalOptions): EvaluationResult

// Validate syntax
isValidExpression(expression: string): boolean

// Compile for reuse
compile(expression: string, options?: CompileOptions): CompiledExpression

// extract variables
extractVariables(expression: string): string[]
```

### Error Types

| Error | Description |
|-------|-------------|
| `ScanError` | Unknown character or unclosed string |
| `ParseError` | Invalid token sequence |
| `FormulaResolutionError` | Circular dependency in `f_*` formulas |
| `JITError` | JIT compilation blocked by CSP |
| `VMError` | Undefined operation in VM mode |
| `IncorrectSyntaxError` | Legacy syntax error |
| `InvalidFormulaError` | Empty formula |
| `VariableNotFoundError` | Variable not found in strict mode |
| `PluginRegistrationError` | Conflicting plugin token or AST definition |
| `InvalidRuntimeHelperError` | Invalid or reserved JIT helper identifier |
| `ASTTraversalError` | Missing AST node traversal definition |
| `PluginError` | Base class for plugin configuration errors |

---

## Contribution

Want to help improve SmartCal? See [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup, commit guidelines, and the pull request process.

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
