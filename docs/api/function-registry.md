# API: `FunctionRegistry`

Static compatibility facade for registering custom functions on the global engine. It does not provide an implicit fallback for isolated `SmartCalEngine` instances.

## Methods

- `register(name, fn): void` adds or replaces a custom function on the global engine.
- `get(name): MathFn | undefined` returns a custom registration, if present.
- `has(name): boolean` checks for a custom registration.
- `unregister(name): void` removes a custom registration.
- `list(): string[]` returns the names of custom registrations.

Names are matched case-insensitively. These methods inspect custom registrations only; standard functions installed by `coreFunctionsPlugin` are not included in `get()`, `has()`, or `list()`.

```typescript
import { compile, FunctionRegistry } from 'smartcal';

FunctionRegistry.register('hypot', (a, b) =>
  Math.sqrt((a as number) ** 2 + (b as number) ** 2),
);

const expression = compile('hypot(x, y)');
console.log(expression.evaluate({ x: 3, y: 4 })); // 5

FunctionRegistry.has('hypot'); // true
FunctionRegistry.list(); // ['hypot', ...]
FunctionRegistry.unregister('hypot');
```

For a custom engine, register functions through a plugin's `ctx.functions` namespace instead of this global facade. See [functions and extensions](/guide/custom-functions).
