# Plugin architecture

Plugins supply language features and runtime behavior through a controlled `PluginContext`. The core engine provides registration, token reading, Pratt parsing, AST dispatch, hooks, and execution infrastructure; it does not install a language profile for new `SmartCalEngine` instances.

Application APIs are imported from `smartcal`; plugin authors import the supported extension contracts from `smartcal/plugin`.

## Plugin contract

```typescript
interface SmartCalPlugin {
  readonly name: string;
  install(ctx: PluginContext): void;
}
```

`name` identifies a plugin in the engine's registry. Plugins do not carry version metadata. Use `engine.use(plugin)` to install one; `listPlugins()` returns the installed names. Installation is cumulative: the engine does not provide `unuse()` or plugin rollback, so the contract has no uninstall hook.

## Contribution points

| Namespace | Contributions |
| :--- | :--- |
| `ctx.scanner` | Token handlers, single-character tokens, and two-character tokens. |
| `ctx.parser` | Prefix (`addNud`) and infix/postfix (`addLed`) rules with binding powers. |
| `ctx.ast` | A unified node definition: children, optional variable names, VM evaluation, and JIT generation. |
| `ctx.jit` | Operator generators and runtime helpers. |
| `ctx.vm` | Eager, lazy, and unary operator handlers. |
| `ctx.functions` | Function registration for this engine instance. |
| `ctx.hooks` | Hooks before scanning, after scanning, after parsing, before evaluation, and after evaluation. |

The scanner recognizes only generic whitespace, EOF, registered handlers, and unknown-character errors. Plugins own token identities and lexical rules. Parser handlers receive a controlled context (`peek`, `consume`, `expect`, `parseExpression`) rather than direct access to the scanner.

## Unified AST node definitions

A custom node's traversal and both execution backends are registered together. The same `children` definition supports AST traversal and variable extraction.

```typescript
import type { ASTNode } from 'smartcal/plugin';

ctx.ast.addNodeDefinition({
  type: 'Double',
  children: node => [node.operand as ASTNode],
  evaluateVM: (node, visit, data) => (visit(node.operand as ASTNode, data) as number) * 2,
  generateJIT: (node, compile) => `((${compile(node.operand as ASTNode)}) * 2)`,
});
```

Every registered definition must supply its node type, children, VM handler, and JIT generator. Missing definitions fail explicitly with `ASTTraversalError`, `VMError`, or `JITError`, depending on the operation.

## Lifecycle hooks

Hooks run in registration order. They can transform the source, scanned tokens, parsed AST, input data, or result:

| Hook | Input → output |
| :--- | :--- |
| `beforeScan` | `string → string` |
| `afterScan` | `Token[] → Token[]` |
| `afterParse` | `ASTNode → ASTNode` |
| `beforeEval` | `(DataType, ExecutorOptions) → DataType` |
| `afterEval` | `(EvaluationResult, ExecutorOptions) → EvaluationResult` |

## Extension caching

Plugin contributions are collected by mutable builders. When an engine first evaluates, compiles, or extracts variables, it builds and caches lookup structures for its extensions. Later calls reuse those extension maps; scanning, parsing, AST construction, and evaluation still perform their normal per-expression work.

## Standard profile and isolated engines

`new SmartCalEngine()` starts without language syntax or standard functions. The `globalEngine` used by `SmartCal()`, `compile()`, and other global APIs explicitly composes `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals`, and `formula-resolver`.

`FunctionRegistry` is a compatibility facade for global custom functions. Functions registered on an isolated engine stay on that instance. The standard resolver processes compiled formula values in input key order; see [sub-formulas](/guide/sub-formulas-and-dag) for its ordering limitation.

Use [`usePlugin()`](/api/use-plugin) to install a plugin on the shared global engine. This does not change isolated engines, and installation cannot be undone.
