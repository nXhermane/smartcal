# Engine Architecture

SmartCal is built around an evaluation pipeline orchestrated by the central `SmartCalEngine` class. This page provides a high-level overview of the engine, the compilation stages, and data flow.

```mermaid
flowchart TB
    Source["Expression Source (string)"] --> beforeScan["Hook: beforeScan"]
    beforeScan --> Scanner["Zero-Allocation Scanner"]
    Scanner --> afterScan["Hook: afterScan"]
    afterScan --> PrattParser["Pratt Parser (NUD / LED)"]
    PrattParser --> afterParse["Hook: afterParse"]
    afterParse --> beforeEval["Hook: beforeEval (Data Resolution)"]
    beforeEval --> Strategy{"Execution Strategy"}
    Strategy -->|JIT Mode| JIT["JIT Compiler (TurboFan / V8)"]
    Strategy -->|VM Mode| VM["Fast VM (CSP-Safe Interpreter)"]
    JIT --> afterEval["Hook: afterEval"]
    VM --> afterEval
    afterEval --> Result["Final Result (number | string)"]
```

---

## 1. Engine Core: `SmartCalEngine`

In SmartCal, `SmartCalEngine` is the stateful container managing configuration and execution state:
- **Instance Isolation**: Every engine owns its private function registry (`InstanceFunctionRegistry`) and extension builders, eliminating global pollution or cross-tenant leaks.
- **Cache & Invalidation**: Extensions added via `.use(plugin)` are compiled into frozen lookup tables upon the first evaluation run (`_ensureCache()`), guaranteeing zero abstraction penalty on hot paths.
- **Two Primary Execution APIs**:
  - `engine.evaluate(expr, data, options)`: complete evaluation pass from source parsing to execution.
  - `engine.compile(expr, options)`: parses and compiles once into a reusable `CompiledExpression` for high-throughput calls.

---

## 2. The 5-Stage Evaluation Pipeline

Every formula sequentially travels through these stages:

1. **Source Pre-Processing (`beforeScan`)**: Raw source can be transformed or normalized (macros, variable aliases).
2. **Lexical Scanning**: Traverses characters via an allocation-free memory cursor (`charCodeAt`), generating a clean `Token` stream.
3. **Syntax Parsing (Pratt Parser)**: Converts tokens into an Abstract Syntax Tree (`ASTNode`) via binding power rules (NUD for prefixes, LED for infixes).
4. **Data Preparation (`beforeEval`)**: Input values are normalized. Nested dependent formulas (`f_*`) are resolved in topological order.
5. **Compilation & Execution**:
   - In **JIT mode**: AST translates into strict JS and compiles with V8 (`new Function`).
   - In **Fast VM mode**: AST is directly walked recursively without any `eval()` calls.
6. **Result Post-Processing (`afterEval`)**: Final output values can be transformed (rounding, units, metrics).

---

## 3. Official Bundled Plugins

To deliver a modular codebase while keeping a turnkey out-of-the-box experience, standard features are organized into official plugins:

| Plugin | Responsibility |
| :--- | :--- |
| `coreOperatorsPlugin` | Arithmetic (`+`, `-`, `*`, `/`, `%`, `^`), relational (`==`, `<`, `>`...), and logical operators (`&&`, `\|\|`). |
| `coreFunctionsPlugin` | Standard math functions registry (`min`, `max`, `abs`, `round`, `floor`, `ceil`, `sqrt`, `log`...). |
| `memberAccessPlugin` | Property and bracket indexing (`data.user.age`, `items[0]`). |
| `arrayLiteralsPlugin` | Array literal expressions (`[1, 2, 3]`). |
| `formulaResolverPlugin` | Dynamic sub-formula resolution (`f_*`) with cycle detection. |

> To learn how builders, registration, and hooks work under the hood, visit the [Internal Plugin Architecture](/en/internals/plugins-architecture) documentation.

A `SmartCalEngine` created without plugins does not enable arithmetic operators; install `coreOperatorsPlugin` to use them. The legacy `SmartCal()` API remains preconfigured with this plugin.

---

## 4. Backward Compatibility & Global Engine

To maintain drop-in compatibility with v1.x projects, the legacy `SmartCal(expr, data)` entry point is backed by a pre-configured global engine:

```typescript
import { SmartCalEngine } from './engine';
import { arrayLiteralsPlugin } from './plugins/array-literals';
import { coreFunctionsPlugin } from './plugins/core-functions';
import { coreOperatorsPlugin } from './plugins/core-operators';
import { formulaResolverPlugin } from './plugins/formula-resolver';
import { memberAccessPlugin } from './plugins/member-access';

export const globalEngine = new SmartCalEngine()
  .use(coreOperatorsPlugin)
  .use(coreFunctionsPlugin)
  .use(memberAccessPlugin)
  .use(arrayLiteralsPlugin)
  .use(formulaResolverPlugin);
```

This guarantees standard users get maximum optimization without boilerplate, while power users can assemble customized engines for specialized use cases.
