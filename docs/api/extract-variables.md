# API: `extractVariables()`

Parses an expression with the standard global profile and returns the variable names referenced by its AST. The standard identifier plugin excludes names beginning with `f_`, which are conventionally used for compiled sub-formulas.

## Signature

```typescript
function extractVariables(expression: string): string[];
```

The order follows the AST traversal; a variable name is returned once. Plugin-defined nodes can provide their own variable names and child nodes through their AST definition.

## Errors

Unlike `SmartCal()` and `compile()`, this helper does not wrap parser errors:

- `ScanError` for an unrecognized character or unterminated string.
- `ParseError` for invalid syntax.

## Example

```typescript
import { extractVariables } from 'smartcal';

extractVariables('price + tax'); // ['price', 'tax']
extractVariables('f_total + price'); // ['price']
extractVariables('(price * 2) + tax'); // ['price', 'tax']
```