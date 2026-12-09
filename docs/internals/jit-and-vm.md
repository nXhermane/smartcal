# JIT and VM execution

`compile()` scans and parses an expression, then prepares one execution mode. Reusing the returned `CompiledExpression` avoids repeating the scan and parse; throughput still depends on expression complexity, runtime, and hardware.

## JIT mode

With `mode: 'jit'`, registered AST definitions generate JavaScript source. SmartCal constructs the evaluator with `new Function`; it does not directly emit machine code or V8 bytecode. A browser Content Security Policy that blocks dynamic code generation may require `unsafe-eval`, and compilation then throws `JITError`.

## VM mode

With `mode: 'vm'`, the interpreter recursively dispatches AST nodes to the registered VM handlers. It does not construct executable source or call `new Function`. The VM avoids dynamic code generation, but it does not sandbox custom plugin code or functions invoked by an expression.

## Automatic mode

`mode: 'auto'` is the default. `createExecutor()` calls `isJITAvailable()` and selects JIT when the runtime probe permits `new Function`; otherwise, it selects VM. It does not promise to retry in VM if JIT generation later fails.

| Mode | Execution path | Dynamic code generation | Typical reason to choose it |
| :--- | :--- | :--- | :--- |
| `jit` | Generated JavaScript function | Yes, via `new Function` | The runtime permits code generation. |
| `vm` | Registered AST visitors | No | The runtime prohibits dynamic code generation. |
| `auto` | JIT if available, otherwise VM | Depends on probe | Use the default runtime-aware choice. |

All modes support the same standard expression profile when its plugins are installed. Array literals return actual arrays in both JIT and VM. See [benchmarks](/internals/benchmarks) for measurement methodology; no single throughput figure applies to every formula or environment.
