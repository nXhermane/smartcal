# Internal Plugin Architecture

SmartCal is engineered around a modular architecture where engine extensions (custom operators, AST node codegen/visitors, and lifecycle hooks) are registered via plugins.

This document describes the **internal mechanics** of the plugin system inside the engine.

---

## 1. The `SmartCalPlugin` Contract

A plugin is a stateless object implementing the `SmartCalPlugin` interface:

```typescript
export interface SmartCalPlugin {
  /** Unique identifier used to deduplicate installed plugins. */
  readonly name: string;
  install(ctx: PluginContext): void;
  uninstall?(ctx: PluginContext): void;
}
```

- **`name`**: Unique identifier used by `PluginRegistry` for deduplication when calling `engine.use(plugin)`. The registry does not track plugin versions.
- **`install(ctx)`**: Called exactly once during installation. The engine injects a `PluginContext` instance allowing the plugin to register its contributions.

---

## 2. Internal Builders & `BoundPluginContext`

Instead of exposing engine internals directly, `SmartCalEngine` utilizes dedicated builders:

```
SmartCalEngine
  ├── _scannerBuilder  (ScannerExtensionsBuilder)
  ├── _parserBuilder   (ParserExtensionsBuilder)
  ├── _jitBuilder      (JITExtensionsBuilder)
  ├── _vmBuilder       (VMExtensionsBuilder)
  ├── _astBuilder      (ASTExtensionsBuilder)
  ├── _registry        (InstanceFunctionRegistry)
  └── _hooks           (LifecycleHooks)
```

When a plugin is registered via `engine.use(plugin)`, the engine instantiates a `BoundPluginContext` that routes each builder method to the appropriate internal target:

```typescript
// BoundPluginContext routing excerpt
export class BoundPluginContext implements PluginContext {
  constructor(private readonly engine: SmartCalEngine) {}

  readonly scanner = {
    addTokenHandler: (h) => this.engine._scannerBuilder.addTokenHandler(h),
    addTwoCharOp: (c1, c2, k) => this.engine._scannerBuilder.addTwoCharOp(c1, c2, k),
    addSingleCharOp: (c, k) => this.engine._scannerBuilder.addSingleCharOp(c, k),
  };

  readonly parser = {
    addNud: (k, h) => this.engine._parserBuilder.addNud(k, h),
    addLed: (k, bp, h) => this.engine._parserBuilder.addLed(k, bp, h),
    addPrecedence: (k, bp) => this.engine._parserBuilder.addPrecedence(k, bp),
  };

  readonly jit = {
    addBinaryOp: (op, g) => this.engine._jitBuilder.addBinaryOp(op, g),
    addUnaryOp: (op, g) => this.engine._jitBuilder.addUnaryOp(op, g),
    addNodeCodegen: (t, g) => this.engine._jitBuilder.addNodeCodegen(t, g),
    addRuntimeHelper: (id, p) => this.engine._jitBuilder.addRuntimeHelper(id, p),
  };

  readonly vm = {
    addBinaryOp: (op, h) => this.engine._vmBuilder.addBinaryOp(op, h),
    addUnaryOp: (op, h) => this.engine._vmBuilder.addUnaryOp(op, h),
    addLazyBinaryOp: (op, h) => this.engine._vmBuilder.addLazyBinaryOp(op, h),
    addNodeVisitor: (t, v) => this.engine._vmBuilder.addNodeVisitor(t, v),
  };

  readonly functions = {
    register: (name, fn) => this.engine._registry.register(name, fn),
    registerMany: (fns) => this.engine._registry.registerMany(fns),
  };

  readonly hooks = {
    beforeScan: (h) => this.engine._hooks.addBeforeScan(h),
    afterScan: (h) => this.engine._hooks.addAfterScan(h),
    afterParse: (h) => this.engine._hooks.addAfterParse(h),
    beforeEval: (h) => this.engine._hooks.addBeforeEval(h),
    afterEval: (h) => this.engine._hooks.addAfterEval(h),
  };
}
```

---

## 3. Extension Caching & Invalidation (`_ensureCache`)

To combine high extensibility with zero runtime penalty, registering plugins does not impact subsequent hot evaluation paths:

1. **Construction Phase (Mutable)**: Calling `.use(plugin)` adds rules to internal builders and sets the internal flag `_cacheValid = false`.
2. **Freeze Phase (Immutable)**: As soon as `.evaluate()` or `.compile()` is invoked, the private `_ensureCache()` method compiles the builders into frozen, read-only lookup structures (`ScannerExtensions`, `ParserExtensions`, `JITExtensions`, `VMExtensions`) and marks `_cacheValid = true`.
3. **Repeated Evaluations**: Subsequent evaluations reuse these compiled structures directly without any dynamic lookup overhead or allocations.

---

## 4. Lifecycle Hooks Pipeline (`LifecycleHooks`)

Lifecycle hooks allow plugins to intercept and transform execution data at every critical engine phase:

```mermaid
flowchart LR
  A["Source"] -->|beforeScan| B["Scanner"]
  B -->|afterScan| C["Pratt Parser"]
  C -->|afterParse| D["AST"]
  D -->|beforeEval| E["Executor (JIT/VM)"]
  E -->|afterEval| F["Result"]
```

| Hook | Signature | Typical Responsibility |
| :--- | :--- | :--- |
| **`beforeScan`** | `(source: string) => string` | Source string rewrite (macros, variable aliases). |
| **`afterScan`** | `(tokens: Token[]) => Token[]` | Token stream filtering or sentinel injection. |
| **`afterParse`** | `(ast: ASTNode) => ASTNode` | Static analysis, type validation, AST rewriting. |
| **`beforeEval`** | `(data: DataType, options: ExecutorOptions) => DataType` | Data preparation (e.g., flattening `f_*` sub-formulas via `formulaResolverPlugin`). |
| **`afterEval`** | `(result: number \| string, options: ExecutorOptions) => number \| string` | Result post-processing (rounding, units, metrics). |

---

## 5. Dual Target Rule: JIT + VM

Any plugin contributing an evaluation rule must register handlers for both execution backends:

```typescript
// Floor division operator // example
export const floorDivPlugin: SmartCalPlugin = {
  name: 'floor-div',
  install(ctx) {
    // 1. Grammar (Scanner + Pratt Parser)
    const FloorDivToken = 1000;
    ctx.scanner.addTwoCharOp('/'.charCodeAt(0), '/'.charCodeAt(0), FloorDivToken);
    ctx.parser.addLed(FloorDivToken, 30, (op, left, parseExpr) => ({
      type: 'Binary',
      op: '//',
      left,
      right: parseExpr(30),
    }));

    // 2. JIT Code Generator (for TurboFan / V8 execution)
    ctx.jit.addBinaryOp('//', (l, r) => `Math.floor((${l})/(${r}))`);

    // 3. VM Visitor (for CSP-safe execution without eval)
    ctx.vm.addBinaryOp('//', (l, r) => Math.floor((l as number) / (r as number)));
  },
};
```

If a mode is left unregistered, formulas will fail whenever evaluated under that execution mode.
