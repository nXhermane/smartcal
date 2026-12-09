# API: `isValidExpression()`

Attempts to scan and parse an expression with the standard global profile. It does not evaluate the expression and returns `false` rather than throwing if scanning or parsing fails.

## Signature

```typescript
function isValidExpression(expression: string): boolean;
```

An empty or whitespace-only expression returns `false`. The result only reflects whether the currently installed global scanner and parser accept the text; it does not validate variable data, function availability at runtime, or evaluation results.

## Example

```typescript
import { isValidExpression } from 'smartcal';

isValidExpression('10 + 20'); // true
isValidExpression('age >= 18 ? "adult" : "minor"'); // true
isValidExpression('price *'); // false
isValidExpression(''); // false
```
