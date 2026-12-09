# Built-in plugins

SmartCal ships language features as separate plugins. The global APIs (`SmartCal()`, `compile()`, and related helpers) install the standard profile through `globalEngine`; `new SmartCalEngine()` starts empty.

## Standard plugin catalog

| Plugin | What it provides | Notes |
| :--- | :--- | :--- |
| `literalsPlugin` | Number and quoted-string tokens, literal AST nodes, and JIT/VM handling. | String contents are not escape-decoded. |
| `identifiersPlugin` | Identifier tokens, variable lookup, strict-mode missing-variable errors, and variable extraction. | `f_*` names are omitted by `extractVariables()`; non-ASCII identifier handling is permissive. |
| `groupingPlugin` | Parenthesized expressions. | Requires parser rules for the expression inside. |
| `coreOperatorsPlugin` | Arithmetic, comparisons, equality, logical operators, and unary negation. | `&&` and `||` short-circuit; comparison and logical results are `1` or `0`. |
| `conditionalsPlugin` | The `test ? consequent : alternate` conditional expression. | Only the selected branch is evaluated. |
| `functionCallsPlugin` | Function-call syntax and dispatch to the engine's function registry. | It does not install math functions by itself. |
| `coreFunctionsPlugin` | Standard math functions: `abs`, `min`, `max`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan`, `log`, `pow`, `log2`, `log10`, `sign`, `trunc`, `exp`, and `hypot`. | Pair with `functionCallsPlugin` to parse calls. |
| `arrayLiteralsPlugin` | Array literals such as `[1, 2, 3]`, including nested arrays. | JIT and VM both return actual arrays. |
| `memberAccessPlugin` | Dot-property and computed `[]` access over recursive arrays and plain objects. | Missing members return `0` unless strict mode is enabled, which throws `VariableNotFoundError`; present values outside the supported types throw `UnsupportedValueError` in both modes. |
| `formulaResolverPlugin` | Resolves `CompiledExpression` values passed in the input data. | Since `1.2.0`, the data key can be any variable name, not only an `f_*` name. Dependencies must appear before formulas that use them. |

The order in `globalEngine` is `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals`, and `formula-resolver`.

## Install plugins on a custom engine

Install only the features needed by the expression language for an isolated engine. This minimal example supports numbers, identifiers, and arithmetic operators:

```typescript
import {
  SmartCalEngine,
  coreOperatorsPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(coreOperatorsPlugin);

console.log(engine.evaluate('price * 2', { price: 12 })); // 24
```

To add function calls, install `functionCallsPlugin` and register the functions the engine should expose; standard math functions are a separate opt-in via `coreFunctionsPlugin`. For custom syntax or AST node handlers, see the [plugin architecture](/internals/plugins-architecture). To install an extension on the shared global engine, use [`usePlugin()`](/api/use-plugin).