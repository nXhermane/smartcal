# API: `compile()`

Scans and parses an expression, prepares the selected executor once, and returns a reusable `CompiledExpression`.

## Signature

```typescript
function compile(expression: string, options?: CompileOptions): CompiledExpression;
```

`CompileOptions` supports `mode?: 'auto' | 'jit' | 'vm'` and `strict?: boolean`. The default mode is `auto`; see [execution modes](/internals/jit-and-vm) for how it selects JIT or VM.

## Returned value

```typescript
interface CompiledExpression {
  readonly type: 'CompiledExpression';
  evaluate<T extends DataType>(data: T): EvaluationResult;
  toString(): string;
}
```

- `evaluate(data)` runs the prepared executor with the supplied variable bindings. Its result can be a number, string, nested array, or recursively nested plain object.
- `toString()` returns the original formula text.

`compile()` avoids rescanning and reparsing on repeated evaluation. It does not guarantee a fixed throughput: performance depends on the expression, selected mode, runtime, and hardware. JIT mode generates a JavaScript function; it does not expose V8 bytecode.

An empty or whitespace-only expression throws `EmptyExpressionError`; scan and parse failures propagate as `ScanError` and `ParseError`. Evaluation can throw `VariableNotFoundError` in strict mode or `UnsupportedValueError` when a member access returns a value outside the supported recursive types; see [error handling](/api/errors).

```typescript
import { compile } from 'smartcal';

const taxFormula = compile('income * taxRate - taxCredit');

for (const employee of employees) {
  employee.tax = taxFormula.evaluate(employee);
}
```
