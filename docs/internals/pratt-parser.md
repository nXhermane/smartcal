# Scanner and Pratt parser

SmartCal has a generic scanner and a Pratt parser. Neither contains the standard expression vocabulary: plugins register tokenizers, token identities, prefix/infix rules, and binding powers.

## Scanner

The scanner traverses source text, skips whitespace, recognizes EOF, and tries registered token handlers. It returns allocated `Token` objects; `scanTokens()` also builds and returns a `Token[]`, so this is not a zero-allocation scanner.

```typescript
type TokenKindId = number | string;

interface Token {
  readonly kind: TokenKindId;
  readonly value: string | number;
  readonly start: number;
}
```

Plugins can register general token handlers or single-/two-character tokens. An optional first-character index lets the scanner skip handlers that cannot match the current character. If no handler recognizes a non-whitespace character, scanning throws `ScanError`.

Numbers, strings, identifiers, punctuation, and operators are recognized by the standard plugins. Identifier handling accepts non-ASCII characters permissively; it is not full Unicode identifier-category validation. String tokenizers strip delimiters but do not decode backslash escapes.

## Generic Pratt parser

The parser consumes a token reader and registered `ParserExtensions`. For each token, a prefix/NUD handler parses an expression start; infix/postfix/LED handlers extend an expression already parsed. Each LED registration includes a binding power, and handlers receive a controlled context for `peek`, `consume`, `expect`, and recursive `parseExpression` calls.

```mermaid
flowchart LR
    S["Source"] --> T["Plugin token handlers"]
    T --> R["Generic Pratt parser"]
    P["Plugin NUD / LED rules and binding powers"] --> R
    R --> A["Extensible AST nodes"]
```

The standard language uses these infix binding powers; they belong to the relevant plugins, not the parser core:

| Operator | Binding power | Associativity |
| :--- | :--- | :--- |
| `?` | `2` | Right |
| `\|\|` | `4` | Left |
| `&&` | `6` | Left |
| `==`, `!=` | `8` | Left |
| `<`, `>`, `<=`, `>=` | `10` | Left |
| `+`, `-` | `20` | Left |
| `*`, `/`, `%` | `30` | Left |
| `^` | `40` | Right |
| Calls, indexing, member access | `50` | Left |

The literals, identifiers, grouping, arrays, function calls, member access, conditionals, and operator plugins register their own prefix and infix rules. See [standard syntax](/guide/syntax-and-operators) and the [plugin architecture](/internals/plugins-architecture) for the plugin list and contracts.
