# Scanner & Pratt Parser

SmartCal transforms an expression string into an Abstract Syntax Tree (AST) using two focused components: a **zero-allocation Scanner** and a **linear Pratt Parser**.

---

## 1. Zero-Allocation Scanner

The lexical analyzer (scanner) reads the raw expression string and produces a stream of tokens (`Token`), each with a syntactic category (`TokenKind`), a value, and its source offset.

```typescript
export interface Token {
  readonly kind: TokenKind;
  readonly value: string | number;
  readonly start: number;
}
```

### Design Principles:
- **Direct Memory Cursor**: The scanner traverses characters directly via `charCodeAt()`. It avoids regex splitting (`.split()`) or temporary array allocations during scanning.
- **Fast Two-Character Operator Matching**: Compound operators (`<=`, `>=`, `==`, `!=`, `&&`, `||`) are recognized using direct character comparison with a 16-bit shift `(c1 << 8) | c2`, without string allocations.
- **Strings and Unicode Support**: Full support for quoted strings (`"text"` or `'text'`) and identifiers with international Unicode characters (`U+0080` to `U+FFFF`).

---

## 2. The Pratt Parser (Top-Down Operator Precedence)

Introduced by Vaughan Pratt in 1973, the Pratt Parser associates precedence rules directly with **tokens** rather than with formal grammar productions.

It outperforms traditional Shunting-Yard algorithms through:
- Natural handling of **prefix and unary operators** without complex parser state.
- Unambiguous support for **right-associative operators** (such as exponentiation `^`).
- Clean parsing of **nested ternary conditionals** (`a ? b : c ? d : e`).

The parser is centered around two core functions:

### NUD (*Null Denotation*) — Prefix Position
`nud(token)` is called when a token appears at the **start of an expression** or immediately following an operator:
- **Numbers and strings**: produces a `Literal` node.
- **Identifiers**: produces an `Identifier` node.
- **Unary minus `-`**: parses the following operand with high precedence to produce a `Unary` node.
- **Left parenthesis `(`**: evaluates the enclosed expression with base precedence `0`, then consumes the matching closing `)`.
- **Left bracket `[`**: parses a comma-separated list of expressions to produce an `ArrayLiteral` node.

### LED (*Left Denotation*) — Infix or Postfix Position
`led(token, left)` is called when a token appears **after an existing expression** (`left`):
- **Binary operators** (`+`, `*`, `&&`...): consumes the right-hand operand and produces a `Binary` node.
- **Ternary operator `?`**: parses the consequent expression, asserts the mandatory `:` separator, and parses the alternate expression to produce a `Conditional` node.
- **Left parenthesis `(`** following an identifier: parses the argument list to produce a `FunctionCall` node.
- **Left bracket `[`** or **Dot `.`**: parses the index or property to produce a `MemberExpression` node.

---

## 3. Binding Power Table

The binding power (BP) determines how tightly an operator binds its surrounding operands. Higher numbers bind more tightly.

Infix binding power values in SmartCal:

| Operator | TokenKind | Binding Power (BP) | Associativity |
| :--- | :--- | :--- | :--- |
| `?` (Ternary) | `Question` | `2` | **Right** (`BP - 1`) |
| `\|\|` (Logical OR) | `Or` | `4` | Left |
| `&&` (Logical AND) | `And` | `6` | Left |
| `==`, `!=` (Equality) | `Eq`, `NotEq` | `8` | Left |
| `<`, `>`, `<=`, `>=` (Comparison) | `Lt`, `Gt`, `LtEq`, `GtEq` | `10` | Left |
| `+`, `-` (Addition, Subtraction) | `Plus`, `Minus` | `20` | Left |
| `*`, `/`, `%` (Multiplication, Division, Modulo) | `Star`, `Slash`, `Percent` | `30` | Left |
| `^` (Exponentiation) | `Caret` | `40` | **Right** (`BP - 1`) |
| `(`, `[`, `.` (Call, Index, Member) | `LParen`, `LBracket`, `Dot` | `50` | Left |

Any token not listed in this table (or ending an expression, such as `,`, `)`, or `EOF`) has an implicit binding power of `0`, terminating the Pratt loop.

---

## 4. Step-by-Step Parsing Loop

The heart of the parser is an elegant recursive loop:

```typescript
parseExpression(minBP = 0): ASTNode {
  // 1. Prefix position: NUD
  let token = this.scanner.next();
  let left = this.nud(token);

  // 2. While the next operator binds tighter than the current context
  while (this.getInfixBP(this.scanner.peek().kind) > minBP) {
    token = this.scanner.next();
    // 3. Infix position: LED
    left = this.led(token, left);
  }

  return left;
}
```

### Parsing Walkthrough: `2 + 3 * 4`
1. `minBP = 0`:
   - `nud(2)` returns `Literal(2)`.
   - Next token: `+` (`BP = 20 > 0`). Consume `+`.
   - `led('+', Literal(2))` is called:
     - For left-associative addition, recursively calls `parseExpression(20)` for the right-hand side.
2. In recursive call with `minBP = 20`:
   - `nud(3)` returns `Literal(3)`.
   - Next token: `*` (`BP = 30 > 20`). Consume `*`.
   - `led('*', Literal(3))` is called:
     - Recursively calls `parseExpression(30)`.
     - `nud(4)` returns `Literal(4)`.
     - Next token: `EOF` (`BP = 0 <= 30`), recursive call terminates and returns `Binary('*', 3, 4)`.
3. The right-hand side of addition receives `Binary('*', 3, 4)`.
4. Final AST: `Binary('+', 2, Binary('*', 3, 4))`.

This algorithm guarantees strictly linear **$O(N)$** parsing time with call stack depth proportional to expression operator nesting.
