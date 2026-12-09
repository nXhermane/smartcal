# API: `SmartCal()`

Evaluates an expression immediately using the standard language profile installed on `globalEngine`.

## Signature

```typescript
function SmartCal(
  expression: string,
  data?: DataType,
  options?: SmartCalOptions,
): EvaluationResult;
```

```typescript
type EvaluationResult =
  | number
  | string
  | EvaluationResult[]
  | { [key: string]: EvaluationResult };
type DataValue = EvaluationResult | CompiledExpression;
type DataType = Record<string, DataValue>;
type SmartCalOptions = {
  mode?: 'auto' | 'jit' | 'vm';
  strict?: boolean;
};
```

## Parameters

- `expression`: Formula text. An empty or whitespace-only string throws `EmptyExpressionError`.
- `data`: Variable bindings. Values can be numbers, strings, nested arrays, plain objects with supported values, or compiled expressions used by the formula resolver.
- `options.mode`: `auto` by default; selects JIT when `new Function` is available and otherwise selects VM. `jit` forces generated JavaScript; `vm` avoids dynamic code generation.
- `options.strict`: Missing variables and members default to `0` unless `true`, in which case access throws `VariableNotFoundError`.

## Errors

- `ScanError` is thrown for an unrecognized character or an unterminated string.
- `ParseError` is thrown when the parser rejects the expression.
- `VariableNotFoundError` is thrown for missing variables in strict mode.
- `UnsupportedValueError` is thrown when member access returns a value outside the supported recursive value types, in either mode.
- `EmptyExpressionError` is thrown for an empty or whitespace-only expression.
- The standard formula resolver currently depends on data key order and does not reliably detect cycles; see [sub-formulas](/guide/sub-formulas-and-dag). Do not rely on `FormulaResolutionError` as cycle protection.
- `JITError` may be thrown if JIT generation fails; `mode: 'vm'` avoids dynamic code generation.

## Example

```typescript
import SmartCal from 'smartcal';

const total = SmartCal('quantity * price * (1 - discount)', {
  quantity: 5,
  price: 20,
  discount: 0.1,
});
console.log(total); // 90

const values = SmartCal('[items[0], items[1]]', { items: [10, 15] }, { mode: 'vm' });
console.log(values); // [10, 15]

const city = SmartCal('customer.address.city', {
  customer: { address: { city: 'Lyon' } },
});
console.log(city); // 'Lyon'
```
