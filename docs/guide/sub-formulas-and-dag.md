# Sub-formulas (`f_*`)

Since version `1.2.0`, `formulaResolverPlugin` resolves a `CompiledExpression` under any data key; the key does not need the `f_` prefix. `f_*` remains a naming convention, not a requirement. The global API installs this plugin, while isolated engines do not.

```typescript
import { compile, ConditionResult } from 'smartcal';

const baseTotal = compile('items * unitPrice');
const f_discount = compile('isPremium ? 0.15 : (baseTotal > 100 ? 0.1 : 0)');
const f_shipping = compile('baseTotal > 200 ? 0 : 10');
const f_grandTotal = compile('baseTotal * (1 - f_discount) + f_shipping');

const result = f_grandTotal.evaluate({
  items: 3,
  unitPrice: 40,
  isPremium: ConditionResult.True,
  baseTotal,
  f_discount,
  f_shipping,
});

console.log(result); // 112
```

## Resolution order and limitations

The resolver runs from the engine's `beforeEval` hook and processes data keys in JavaScript property order. Each compiled expression receives primitive values and compiled expressions already resolved earlier in that object. The resolver does not inspect formula dependencies or topologically sort them, so list a dependency before the formula that uses it.

```typescript
import SmartCal, { compile } from 'smartcal';

const f_subtotal = compile('price * quantity');
const f_tax = compile('f_subtotal * 0.2');

const tax = SmartCal('f_tax', {
  price: 50,
  quantity: 2,
  f_subtotal, // dependency first
  f_tax,
});

console.log(tax); // 20
```

Resolved values are cached only for the current resolver call; later top-level evaluations recalculate the compiled formulas. The current implementation does not reliably detect circular references, so do not rely on `FormulaResolutionError` as cycle protection. A forward reference can instead be evaluated with a missing value (defaulting to `0`, or raising `VariableNotFoundError` in strict mode).
