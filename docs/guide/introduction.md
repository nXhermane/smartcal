# Introduction

SmartCal is a TypeScript expression engine for evaluating formula strings. The public `SmartCal()` and `compile()` APIs use a standard language profile; custom `SmartCalEngine` instances start empty and gain syntax and behavior only through installed plugins.

## The evaluation pipeline

```mermaid
flowchart LR
    S["Formula source"] --> T["Plugin-provided tokenizers"]
    T --> P["Generic Pratt parser"]
    P --> A["Extensible AST"]
    A --> J["JIT: generated JavaScript"]
    A --> V["VM: no dynamic code generation"]
    J --> R["Scalar, array, or nested object result"]
    V --> R
```

`compile()` scans and parses once, then returns an evaluator that can be reused with different data. `SmartCal()` is convenient for one-off evaluations because it performs the full pipeline on each call.

## Choose an execution mode

- `auto` (default) checks whether `new Function` is available and selects JIT or VM.
- `jit` creates a JavaScript function with `new Function`; a browser Content Security Policy may require `unsafe-eval`.
- `vm` evaluates without dynamic code generation and is intended for runtimes that prohibit it.

The VM is not a sandbox for custom functions or plugin code. Only use callbacks you trust, regardless of the execution mode.

## Standard language and custom engines

The global APIs install plugins for numbers and strings, identifiers, grouping, operators, conditionals, function calls, standard math functions, arrays, member access, and formula resolution. See [Built-in plugins](/guide/built-in-plugins) for a feature-by-feature catalog and [Syntax and operators](/guide/syntax-and-operators) for the supported expression language.

`new SmartCalEngine()` installs none of these. This lets applications compose a smaller language or add custom syntax without hidden defaults. See the [plugin architecture](/internals/plugins-architecture) for the extension contract.

The package has no production dependencies and publishes ESM and CommonJS entry points. Evaluation results include numbers, strings, nested arrays, and recursively nested plain objects.
