# Getting Started

## Installation

Install SmartCal via your favorite package manager:

::: code-group
```bash [bun]
bun add smartcal
```

```bash [pnpm]
pnpm add smartcal
```

```bash [npm]
npm install smartcal
```

```bash [yarn]
yarn add smartcal
```
:::

---

## Import

SmartCal provides universal support (ESM and CommonJS) with built-in full TypeScript declarations:

::: code-group
```typescript [ESM / TypeScript]
import SmartCal, { compile, isValidExpression } from 'smartcal';
```

```javascript [CommonJS]
const { default: SmartCal, compile, isValidExpression } = require('smartcal');
```
:::

---

## Ways to use SmartCal

### 1. Direct Evaluation (`SmartCal`)
Ideal for one-off calculations where the expression is evaluated only once.

```typescript
import SmartCal from 'smartcal';

// Simple arithmetic expression
const total = SmartCal('10 + 20 * 2'); // 50

// Expression with variables
const score = SmartCal('basePoints + bonus * multiplier', {
  basePoints: 100,
  bonus: 25,
  multiplier: 2,
}); // 150
```

---

### 2. Reusable Evaluation (`compile`)
When the same formula is evaluated repeatedly with different data, use `compile()` to scan and parse it once:

```typescript
import { compile } from 'smartcal';

// Parse the expression once and prepare the selected executor
const formula = compile('price * (1 - discount) + shipping');

// Reuse the compiled expression with different data
const order1 = formula.evaluate({ price: 100, discount: 0.1, shipping: 5 }); // 95
const order2 = formula.evaluate({ price: 200, discount: 0.2, shipping: 0 }); // 160
```

`compile()` defaults to `mode: 'auto'`. Use `mode: 'vm'` when dynamic code generation is prohibited; see [execution modes](/internals/jit-and-vm).

---

### 3. Formula Validation without Errors (`isValidExpression`)
Ideal for checking the validity of user-entered syntax in a form (without throwing exceptions).

```typescript
import { isValidExpression } from 'smartcal';

console.log(isValidExpression('price * (1 - discount)')); // true
console.log(isValidExpression('price * '));               // false
```
