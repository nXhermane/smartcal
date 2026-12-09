# Error handling

SmartCal exports typed errors for scanner, parser, execution, plugin, and formula-resolution failures. The error surfaced depends on which API you call.

## Errors from public APIs

- `InvalidFormulaError`: `SmartCal()` or `compile()` received an empty expression.
- `ScanError`: scanning failed, for example because a character has no registered tokenizer. This currently propagates from `SmartCal()` and `compile()`.
- `IncorrectSyntaxError`: the parser rejected the expression in `SmartCal()` or `compile()`. This is a deprecated compatibility wrapper.
- `VariableNotFoundError`: strict mode accessed a missing variable.
- `FormulaResolutionError` is exported for formula-cycle diagnostics, but the current resolver does not reliably detect ordinary circular references; do not rely on it for cycle protection.
- `JITError`: JIT code generation failed, including when `new Function` is blocked.
- `VMError`: the VM cannot evaluate an unknown function or node type.

`isValidExpression()` catches errors and returns `false`. `extractVariables()` exposes `ScanError` and `ParseError` directly. Direct `Parser` use also throws `ParseError` with the offending token.

## Scanner error example

The scanner is generic and has no built-in language tokenizers. `@` is unrecognized even by an empty scanner:

```typescript
import { ScanError, Scanner } from 'smartcal';

try {
  new Scanner('@').scanTokens();
} catch (error) {
  if (error instanceof ScanError) {
    console.log(error.pos); // 0
  }
}
```

## Parser error example

An engine needs the relevant plugins before it can tokenize and parse standard syntax. `extractVariables()` exposes the raw `ParseError`:

```typescript
import {
  coreOperatorsPlugin,
  literalsPlugin,
  ParseError,
  SmartCalEngine,
} from 'smartcal';

const engine = new SmartCalEngine().use(literalsPlugin).use(coreOperatorsPlugin);

try {
  engine.extractVariables('2 + * 3');
} catch (error) {
  if (error instanceof ParseError) {
    console.log(error.token.value); // '*'
  }
}
```

## Plugin errors

- `PluginError` is the base class for plugin configuration errors.
- `PluginRegistrationError` reports conflicting token, AST, or helper registrations.
- `InvalidRuntimeHelperError` reports an invalid or reserved JIT helper name.
- `ASTTraversalError` reports a missing node definition during AST traversal.

## Compatibility exports

`IncorrectSyntaxError` and `InvalidFormulaError` remain exported for compatibility. `FormulaInterpreterError` and `FormulaVariableNotFoundError` are also exported for older integrations; current engine paths use the more specific errors above.
