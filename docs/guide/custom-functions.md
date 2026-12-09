# Functions and extensions

Function-call syntax and function implementations are separate plugins. The global API installs both `functionCallsPlugin` and `coreFunctionsPlugin`; a new `SmartCalEngine` installs neither unless you add them.

## Standard math functions

`coreFunctionsPlugin` registers these functions in the standard profile:

`abs`, `min`, `max`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan`, `log`, `pow`, `log2`, `log10`, `sign`, `trunc`, `exp`, `hypot`.

```typescript
import SmartCal from 'smartcal';

SmartCal('sqrt(a ^ 2 + b ^ 2)', { a: 3, b: 4 }); // 5
```

## Register a global custom function

`FunctionRegistry` is the compatibility facade for functions used by the global APIs. Its static `get()`, `has()`, and `list()` methods inspect custom registrations only; standard functions are installed on `globalEngine` by `coreFunctionsPlugin`.

```typescript
import { compile, FunctionRegistry } from 'smartcal';

FunctionRegistry.register('clamp', (value, min, max) =>
  Math.min(Math.max(value as number, min as number), max as number),
);

const clampSpeed = compile('clamp(speed, 0, 130)');
clampSpeed.evaluate({ speed: 150 }); // 130

FunctionRegistry.has('clamp'); // true
FunctionRegistry.get('clamp');
FunctionRegistry.list(); // custom function names
FunctionRegistry.unregister('clamp');
```

The registry has no `listAll()` or `clearCustom()` method. Registering a function makes it available to subsequent calls through the global engine; it does not add that function to isolated `SmartCalEngine` instances.

## Register a function on a custom engine

For an isolated engine, register the function from a plugin and install function-call syntax as well. The `SmartCalPlugin` contract is imported from `smartcal/plugin`:

```typescript
import {
  SmartCalEngine,
  functionCallsPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';
import type { SmartCalPlugin } from 'smartcal/plugin';

const domainFunctions: SmartCalPlugin = {
  name: 'domain-functions',
  install(ctx) {
    ctx.functions.register('clamp', (value, min, max) =>
      Math.min(Math.max(value as number, min as number), max as number),
    );
  },
};

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(functionCallsPlugin)
  .use(domainFunctions);

engine.evaluate('clamp(speed, 0, 130)', { speed: 150 }); // 130
```

For a complete list of standard plugins and their responsibilities, see [built-in plugins](/guide/built-in-plugins). To install a plugin on the shared global engine, see the [`usePlugin()` API](/api/use-plugin).
