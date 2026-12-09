# Architecture & Design of SmartCal

SmartCal is a high-performance mathematical and formula evaluation engine designed around a **modular, zero-overhead plugin architecture** while maintaining **ultra-fast JIT compilation (~4M+ ops/s)** and a **CSP-safe Stack VM mode**.

---

## 1. Core Principles

1. **Bare-Bones Core**: The engine core provides the Pratt parser infrastructure, the lexical scanning loop, and the execution strategy pipeline. It is intentionally lean.
2. **Zero-Cost Abstraction**: You only pay for what you use. If no lifecycle hooks or dynamic tokens are registered, the engine falls back to direct V8-optimized streaming fast-paths.
3. **Pluggable Everything**: Custom operators, prefix rules, AST transformations, functions, VM visitors, and JIT code generators are contributed via plugins.
4. **Strict Isolation**: Plugins can be installed on specific `SmartCalEngine` instances without polluting global state.
5. **Total Backward Compatibility**: The legacy `SmartCal(expr, data, options)` API operates through a pre-configured `globalEngine` bundle without breaking changes.

---

## 2. High-Level Pipeline

When an expression is evaluated or compiled, it passes through sequential pipeline phases:

```
Source Expression (string)
         │
         ▼
 ┌──────────────┐
 │  beforeScan  │  ◄── [Plugin Lifecycle Hook: source rewriting, macro expansion]
 └──────┬───────┘
        ▼
 ┌──────────────┐
 │   Scanner    │  ◄── [Plugin Extensions: custom tokens, single/two-char ops]
 └──────┬───────┘
        ▼
 ┌──────────────┐
 │  afterScan   │  ◄── [Plugin Lifecycle Hook: token filtering & transforms]
 └──────┬───────┘
        ▼
 ┌──────────────┐
 │ Pratt Parser │  ◄── [Plugin Extensions: NUD prefix & LED infix binding rules]
 └──────┬───────┘
        ▼
 ┌──────────────┐
 │  afterParse  │  ◄── [Plugin Lifecycle Hook: AST validation, type-checking]
 └──────┬───────┘
        ▼
 ┌──────────────┐
 │  beforeEval  │  ◄── [Plugin Lifecycle Hook: data resolution, defaults]
 └──────┬───────┘
        ▼
 ┌──────────────────────────────┐
 │ Execution: JIT or CSP-safe VM│  ◄── [Plugin CodeGen / Lazy Short-Circuit Visitors]
 └──────────────┬───────────────┘
                ▼
 ┌──────────────┐
 │  afterEval   │  ◄── [Plugin Lifecycle Hook: post-processing, rounding, units]
 └──────┬───────┘
        ▼
  Result (number | string)
```

---

## 3. The SmartCalEngine

The `SmartCalEngine` is the stateful container holding:
- Builders for Scanner, Parser, JIT, and VM extensions.
- An instance-scoped `InstanceFunctionRegistry`.
- An ordered list of `LifecycleHooks`.
- A dirty-flag cache (`_ensureCache()`) avoiding redundant builds.

### Usage Example
```typescript
import { SmartCalEngine, coreOperatorsPlugin, coreFunctionsPlugin } from 'smartcal';

const engine = new SmartCalEngine()
  .use(coreOperatorsPlugin)
  .use(coreFunctionsPlugin);

const result = engine.evaluate('max(10, 20) * factor', { factor: 1.5 });
// => 30
```

---

## 4. Plugin API: `PluginContext`

A plugin implements the `SmartCalPlugin` interface and receives a `PluginContext` in its `install(ctx)` method:

```typescript
export interface SmartCalPlugin {
  /** Unique identifier used to deduplicate installed plugins. */
  readonly name: string;
  install(ctx: PluginContext): void;
  uninstall?(ctx: PluginContext): void;
}
```

The `PluginContext` exposes targeted builders for each layer:

| Namespace | Key Capabilities |
|---|---|
| `ctx.scanner` | `addTokenHandler`, `addTwoCharOp`, `addSingleCharOp` |
| `ctx.parser` | `addNud` (prefix), `addLed` (infix/postfix), `addPrecedence` |
| `ctx.jit` | `addBinaryOp`, `addUnaryOp`, `addNodeCodegen`, `addRuntimeHelper` |
| `ctx.vm` | `addBinaryOp`, `addUnaryOp`, `addLazyBinaryOp` (short-circuit), `addNodeVisitor` |
| `ctx.functions`| `register`, `registerMany` |
| `ctx.hooks` | `beforeScan`, `afterScan`, `afterParse`, `beforeEval`, `afterEval` |
| `ctx.ast` | `addChildrenExtractor` (for custom node traversal) |

---

## 5. Execution Modes

### JIT Mode (`mode: 'jit'`)
Transforms the validated AST into pure JavaScript code wrapped in a strict closure:
```javascript
"use strict"; return (d) => (((d["price"]??0)*(1-(d["discount"]??0))));
```
Executed via `new Function` with TurboFan V8 optimization, achieving **4M+ ops/second**.

### CSP-safe VM Mode (`mode: 'vm'`)
When running in strict CSP environments (Cloudflare Workers, Manifest V3, banking/enterprise apps) where `eval()` and `new Function()` are prohibited, the recursive visitor Stack VM walks the AST safely without any dynamic code generation.

### Auto Mode (`mode: 'auto'`)
Automatically detects if `new Function()` is permitted via `isJITAvailable()`. Uses JIT if available; silently falls back to VM otherwise.
