# Syntax and operators

This reference describes the language installed by the global API. A new `SmartCalEngine` has no built-in syntax; install the relevant plugins before evaluating these examples.

## Standard operator precedence

Rows are ordered from highest to lowest precedence. The standard profile currently defines unary negation (`-`), not unary plus.

| Operator | Meaning | Associativity | Example |
| :--- | :--- | :--- | :--- |
| Function calls, member access, indexing | `f(x)`, `item.name`, `items[0]` | Left | `round(price * tax)` |
| Grouping | `( )` | — | `(2 + 3) * 4` |
| `^` | Exponentiation | Right | `2 ^ 3 ^ 2` → `512` |
| Unary `-` | Negation | Prefix | `-x`, `-(a + b)` |
| `*`, `/`, `%` | Multiply, divide, remainder | Left | `10 % 3 * 2` |
| `+`, `-` | Add, subtract | Left | `10 + 5 - 2` |
| `<`, `<=`, `>`, `>=` | Relational comparison | Left | `age >= 18` |
| `==`, `!=` | Strict equality and inequality | Left | `status == 'active'` |
| `&&` | Logical AND, short-circuiting | Left | `a > 0 && b > 0` |
| `\|\|` | Logical OR, short-circuiting | Left | `isAdmin \|\| isOwner` |
| `? :` | Conditional expression | Right | `score > 50 ? 1 : 0` |

Comparisons and logical operators return numeric `1` or `0`. In `&&`, `||`, and conditional expressions, only the required branches are evaluated.

## Literals and identifiers

### Numbers and strings

The literal plugin recognizes integer and decimal numbers, plus strings delimited by matching single or double quotes. String contents are read as-is; backslash escapes are not decoded by the current tokenizer.

```typescript
SmartCal('3.14159 * radius ^ 2', { radius: 5 });
SmartCal("user == 'John Doe' ? 'VIP' : 'Standard'", { user: 'John Doe' }); // 'VIP'
```

### Identifiers and non-ASCII names

Identifiers may start with an ASCII letter, `_`, or a non-ASCII character; following characters may also include digits. This permissive rule accepts names such as Chinese identifiers, but it is not full Unicode identifier-category validation.

```typescript
SmartCal('价格 * 数量', { 价格: 12, 数量: 3 }); // 36
```

## Arrays and member access

The standard profile also includes array literals and access through `.` or `[]`. Array literals return actual (possibly nested) arrays in both JIT and VM modes.

```typescript
SmartCal('[items[0], items[1], title.length]', {
  items: [10, 15],
  title: 'Smart',
}); // [10, 15, 5]
```

## Nested conditionals

The conditional operator associates to the right. Parentheses can make a longer decision tree easier to scan:

```typescript
const taxBracket = compile(
  'income < 10000 ? 0 : (income < 40000 ? 0.15 : (income < 100000 ? 0.30 : 0.45))',
);

taxBracket.evaluate({ income: 55000 }); // 0.3
```
