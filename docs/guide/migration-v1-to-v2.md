# Migrate from v1 to v2

> This guide describes the prepared v2 API contract. It is not a release announcement: confirm the published npm version and release notes before upgrading. The latest v1 behavior referenced here is the `1.2.0` release.

Version 2 removes deprecated compatibility errors and uncontracted implementation exports, separates plugin-author imports, and makes recursive plain-object values consistent across JIT and VM. The standard global APIs keep their standard plugin profile; a new `SmartCalEngine` remains empty.

## What changes

| Area | v1 (`1.2.0`) | v2 migration target |
| :--- | :--- | :--- |
| Empty formula | `InvalidFormulaError` | `EmptyExpressionError` with code `EMPTY_EXPRESSION` |
| Syntax failures | `IncorrectSyntaxError` wrapped scan and parse failures | `ScanError` and `ParseError` propagate directly with diagnostics |
| Missing variable | `FormulaVariableNotFoundError` could be imported | `VariableNotFoundError` in strict mode |
| Execution failures | `FormulaInterpreterError` hid the specific category | `JITError` or `VMError` for built-in backend failures; arbitrary plugin exceptions remain unchanged |
| Plugin imports | Plugin contracts and implementation classes were mixed into the root entry | Import application APIs from `smartcal` and extension contracts from `smartcal/plugin` |
| Nested objects | Not represented by the public type; JIT could return an object property while VM converted it to `0` | Recursive plain objects and arrays are part of `DataType` and `EvaluationResult`; JIT and VM preserve the same supported values |
| Plugin removal | `uninstall?` could appear in the interface without engine support | The contract is install-only; there is no `unuse()`, rollback, or uninstall hook |

## Update error handling

Replace the deprecated wrappers and branch on the stable code or specialized class:

```typescript
import SmartCal, {
  EmptyExpressionError,
  ParseError,
  ScanError,
  SmartCalError,
} from 'smartcal';

try {
  SmartCal('');
} catch (error) {
  if (error instanceof EmptyExpressionError) {
    console.log(error.code); // 'EMPTY_EXPRESSION'
  } else if (error instanceof SmartCalError) {
    console.log(error.code);
  }
}

try {
  SmartCal('1 @ 2');
} catch (error) {
  if (error instanceof ScanError) console.log(error.pos);
}

try {
  SmartCal('1 + * 2');
} catch (error) {
  if (error instanceof ParseError) console.log(error.token.value);
}
```

Use `VariableNotFoundError` for missing values in strict mode and `UnsupportedValueError` when a present member contains a value outside the supported recursive types. `FormulaInterpreterError` has no single replacement: handle `JITError` or `VMError` when you need to distinguish those built-in backend failures. Do not assume exceptions raised by user callbacks or plugin hooks are converted to `SmartCalError`.

## Move plugin imports

Application-facing APIs and standard plugins stay at the package root. Move plugin author contracts to the dedicated subpath:

```typescript
import { SmartCalEngine, usePlugin } from 'smartcal';
import type { PluginContext, SmartCalPlugin } from 'smartcal/plugin';
```

The root entry no longer promises implementation classes such as `Scanner`, `Parser`, `JITCompiler`, or `VMInterpreter`. Plugin authors should implement features through `PluginContext` contributions rather than importing those internals. Remove any `uninstall` property from plugin objects; install into an isolated engine with `engine.use(plugin)` or into the shared global profile with [`usePlugin()`](/api/use-plugin).

## Use recursive object values

`DataType` values can now contain numbers, strings, arrays, plain objects, and compiled expressions at the top level. `EvaluationResult` supports numbers, strings, arrays, and recursively nested plain objects:

```typescript
import { compile } from 'smartcal';

const city = compile('customer.address.city');
console.log(city.evaluate({ customer: { address: { city: 'Lyon' } } })); // 'Lyon'

const address = compile('customer.address');
console.log(address.evaluate({ customer: { address: { city: 'Lyon' } } }));
// { city: 'Lyon' }
```

Missing members still return `0` unless strict mode is enabled, which throws `VariableNotFoundError`. A present member with an unsupported value throws `UnsupportedValueError` in either mode. Use only the value shapes described by the public types.

## Behavior that remains unchanged

- Since `1.2.0`, the standard formula resolver accepts compiled expressions under any key, including `baseTotal`; the `f_` prefix is optional. It processes keys in data order, so put dependencies first. Cycle detection is not reliable.
- String escape sequences are not decoded by the current string literal plugin.
- Non-ASCII identifier handling is permissive and is not full Unicode identifier validation.
- `new SmartCalEngine()` starts without a language profile; the global `SmartCal()`, `compile()`, and related APIs use the explicitly composed standard plugins.

## Migration checklist

- Replace imports of deprecated errors with their typed replacements and handle `ScanError` separately from `ParseError`.
- Move plugin contracts to `smartcal/plugin`; stop importing scanner/parser/backend implementation classes from the root entry.
- Remove `uninstall` hooks and use a fresh `SmartCalEngine` when an isolated plugin configuration is needed.
- Update TypeScript data and result annotations to allow recursive plain objects where member access is used.
- Keep formula dependencies ordered and do not rely on unsupported string escapes or strict Unicode identifier validation.