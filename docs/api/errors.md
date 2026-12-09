# Error handling

SmartCal errors extend `SmartCalError` and expose a stable `code` for programmatic handling. Specialized errors retain their diagnostic fields, such as a source position or offending token. Exceptions thrown by user callbacks or plugin hooks are propagated unchanged.

## Errors from public APIs

- `EmptyExpressionError` (`EMPTY_EXPRESSION`): `SmartCal()` or `compile()` received an empty or whitespace-only expression.
- `ScanError` (`SCAN_ERROR`): scanning failed, for example because a character has no registered tokenizer; it retains `source` and `pos`.
- `ParseError` (`PARSE_ERROR`): the parser rejected the expression and retains the offending `token`.
- `VariableNotFoundError` (`VARIABLE_NOT_FOUND`): strict mode accessed a missing variable.
- `UnsupportedValueError` (`UNSUPPORTED_VALUE`): member access returned a value outside the supported recursive value types; this is thrown in both execution modes.
- `FormulaResolutionError` is exported for formula-cycle diagnostics, but the current resolver does not reliably detect ordinary circular references; do not rely on it for cycle protection.
- `JITError` (`JIT_ERROR`): JIT code generation failed, including when `new Function` is blocked.
- `VMError` (`VM_ERROR`): the VM cannot evaluate an unknown function or node type.

`isValidExpression()` catches errors and returns `false`. `extractVariables()` exposes `ScanError` and `ParseError` directly. The root package intentionally does not expose the scanner or parser implementation classes as stable APIs.

## Errors through the public API

The global API uses the standard plugin profile and propagates the specialized scan and parse errors:

```typescript
import SmartCal, { ParseError, ScanError } from 'smartcal';

try {
  SmartCal('1 @ 2');
} catch (error) {
  if (error instanceof ScanError) {
    console.log(error.source, error.pos); // '1 @ 2', 2
  }
}

try {
  SmartCal('1 + * 3');
} catch (error) {
  if (error instanceof ParseError) {
    console.log(error.token.value); // '*'
  }
}
```

## Plugin errors

- `PluginError` (`PLUGIN_ERROR`) is the base class for plugin configuration errors.
- `PluginRegistrationError` (`PLUGIN_REGISTRATION_ERROR`) reports conflicting token, AST, or helper registrations.
- `InvalidRuntimeHelperError` (`INVALID_RUNTIME_HELPER`) reports an invalid or reserved JIT helper name.
- `ASTTraversalError` (`AST_TRAVERSAL_ERROR`) reports a missing node definition during AST traversal.
