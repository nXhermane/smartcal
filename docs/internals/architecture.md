# Engine architecture

SmartCal separates a mechanical evaluation core from the language profile installed by plugins. The global APIs use a standard profile; a new `SmartCalEngine` starts without language syntax or standard functions.

```mermaid
flowchart LR
    API["Global APIs"] --> G["globalEngine"] --> P["Standard plugins"]
    E["New engine"] --> EMPTY["No plugins"]
    P --> CORE["Generic core"]
    EMPTY --> CORE
```

The evaluation pipeline is independent of the selected profile:

```mermaid
flowchart LR
    S["Source"] --> X["Scanner"] --> R["Pratt parser"] --> A["Extensible AST"]
    A --> J["JIT"]
    A --> V["VM"]
```

## Engine responsibilities

`SmartCalEngine` owns extension builders, an instance-scoped function registry, lifecycle hooks, and cached extension lookup structures. Its public methods include:

- `evaluate(expression, data, options)`: scans, parses, and evaluates one expression.
- `compile(expression, options)`: scans and parses once, then returns a reusable `CompiledExpression`.
- `extractVariables(expression)`: parses with the installed extensions and traverses AST definitions.
- `isValidExpression(expression)`: attempts scanning and parsing, returning `false` on failure.

The engine caches extension maps after initial use. This does not eliminate per-expression scanning, parsing, AST construction, or evaluation work.

## Pipeline and hooks

The evaluation path is `beforeScan` → scanner → `afterScan` → Pratt parser → `afterParse` → `beforeEval` → executor → `afterEval`. Hooks run in registration order and may transform source text, tokens, ASTs, data, or results.

The scanner handles whitespace, source traversal, EOF, registered token handlers, and generic scan errors. Plugins provide language tokenizers and token identities. The Pratt parser stores plugin-provided prefix/infix handlers and binding powers. AST definitions provide child traversal, VM evaluation, and JIT generation for each node type.

## Execution and result types

JIT mode generates JavaScript source and constructs a function with `new Function`. VM mode walks registered node handlers without dynamic code generation. Both modes return an `EvaluationResult`: a number, string, nested array, or recursively nested plain object.

`auto` chooses JIT when the runtime probe allows `new Function`; otherwise it selects VM. JIT generation errors are surfaced as `JITError`; automatic mode does not promise a fallback after an error during compilation.

## Standard profile

`globalEngine` explicitly composes `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals`, and `formula-resolver`. `FunctionRegistry` forwards legacy global custom-function registrations to this engine.

The formula resolver processes compiled expressions in data-key order, not a dependency-graph sort. Place each prerequisite before the compiled formula that uses it; circular dependencies are not reliably detected. See [sub-formulas](/guide/sub-formulas-and-dag) and the [plugin architecture](/internals/plugins-architecture) for details.
