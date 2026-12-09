---
layout: home

hero:
  name: SmartCal
  text: TypeScript expression engine
  tagline: Compile formula strings once, evaluate them repeatedly, and choose between generated JavaScript and a CSP-compatible VM.
  image:
    light: /smartcal-logo-light.svg
    dark: /smartcal-logo-dark.svg
    alt: SmartCal
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: API reference
      link: /api/smartcal
    - theme: alt
      text: View on GitHub
      link: https://github.com/nXhermane/smartcal

features:
  - title: Compile once, reuse
    details: Parse and prepare an expression once with compile(), then evaluate it against many data records.
  - title: Choose an execution mode
    details: Use JIT for generated JavaScript, VM when dynamic code generation is unavailable, or auto to select based on runtime availability.
  - title: Standard language profile
    details: The global API provides the familiar expression syntax through an explicitly composed set of standard plugins.
  - title: Build a custom engine
    details: SmartCalEngine starts without language syntax. Install only the scanner, parser, AST, and execution plugins your application needs.
  - title: Structured formulas
    details: Compose precompiled sub-formulas with the optional resolver; place each dependency before the compiled formula that uses it.
  - title: No runtime dependencies
    details: The package ships without production dependencies and provides ESM and CommonJS entry points.
---

## Start with a formula

```typescript
import { compile } from 'smartcal';

const tax = compile('income > 50000 ? (income - 50000) * 0.30 + 5000 : income * 0.10');

console.log(tax.evaluate({ income: 75000 })); // 12500
console.log(tax.evaluate({ income: 30000 })); // 3000
```

`compile()` uses `auto` mode by default. Choose `mode: 'vm'` when your environment prohibits dynamic code generation. See [execution modes](/internals/jit-and-vm) for the trade-offs and [benchmarks](/internals/benchmarks) for measurement guidance; throughput depends on the expression and runtime.
