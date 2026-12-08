# JIT Compiler vs Fast VM

SmartCal embeds a dual execution strategy designed to meet two fundamental requirements: **raw runtime throughput** and **compatibility with strict security environments**.

---

## 1. Why Two Execution Modes?

1. **High-Frequency Evaluations (servers, dedicated workers, batch computing)**: Direct compilation into native machine code via V8's JIT engine delivers millions of operations per second.
2. **Content Security Policy (CSP) Constrained Environments**: In many modern runtimes (Chrome Manifest V3 extensions, Cloudflare Workers, financial or enterprise web applications), `eval()` and `new Function()` are prohibited under `script-src 'self'`. The Fast VM eliminates dynamic code generation entirely.

---

## 2. The JIT Compiler (Just-In-Time)

JIT mode (`mode: 'jit'`) compiles the AST into a native JavaScript function wrapped in a strict closure using the `new Function` constructor.

### Code Generation Walkthrough

For an expression such as:
```text
(price * (1 - discount)) + shipping
```

The JIT compiler outputs the following JavaScript code:
```javascript
"use strict";
return (d) => (((((d["price"]??0)*(1-(d["discount"]??0))))+(d["shipping"]??0)));
```

### TurboFan & V8 Optimizations
- **Inline Caching**: V8 optimizes repeated property lookups on the data record `d`.
- **Zero AST Overhead**: Once the function is compiled, the AST can be discarded. Subsequent evaluations run at native JavaScript execution speed.
- **Nullish Coalescing Defaults**: The `??` operator transparently resolves missing variables to `0` (unless strict mode is requested, where a validation check enforces variable presence).

---

## 3. The Fast VM Interpreter (CSP-Safe)

The Fast VM interpreter (`mode: 'vm'`) evaluates formulas by walking the AST directly via recursive visits without generating executable strings or calling `new Function`.

```typescript
// Fast VM recursive evaluation model
function visit(node: ASTNode, data: DataType, options: ExecutorOptions): number | string {
  switch (node.type) {
    case 'Literal':
      return node.value;

    case 'Identifier': {
      const val = data[node.name];
      if (val === undefined && options.strict) {
        throw new VariableNotFoundError(node.name);
      }
      return val ?? 0;
    }

    case 'Binary': {
      // && and || short-circuit evaluation
      if (node.op === '&&') {
        const left = visit(node.left, data, options);
        return left ? (visit(node.right, data, options) ? 1 : 0) : 0;
      }
      const left = visit(node.left, data, options);
      const right = visit(node.right, data, options);
      return applyBinaryOp(node.op, left, right);
    }

    case 'Conditional': {
      const cond = visit(node.test, data, options);
      return cond ? visit(node.consequent, data, options) : visit(node.alternate, data, options);
    }
  }
}
```

### Key Properties of Fast VM:
- **100% CSP-Safe (Zero-Eval)**: Fully adheres to strict security policies in browsers and serverless runtimes.
- **Strict Short-Circuiting**: For logical operators (`&&`, `||`) and conditionals (`?:`), inactive branches are never evaluated, preventing unnecessary computation or errors for absent variables in unselected branches.

---

## 4. Automatic Mode (`mode: 'auto'`)

SmartCal defaults to automatic detection:
- It runs a lightweight probe (`isJITAvailable()`) to verify if `new Function` is permitted in the current context.
- If dynamic code generation is allowed, JIT mode is selected.
- If a CSP violation or security error is intercepted, it falls back to Fast VM.

---

## 5. Comparative Overview

| Criterion | JIT Mode (`'jit'`) | VM Mode (`'vm'`) | Auto Mode (`'auto'`) |
| :--- | :--- | :--- | :--- |
| **Mechanism** | Translation to JS + `new Function` | Direct recursive AST traversal | Dynamic environment probe |
| **CSP Compliance** | Requires `unsafe-eval` | **100% Compliant (Zero-Eval)** | Adapts automatically |
| **Throughput** | Maximum performance (TurboFan optimized) | High (zero dynamic code generation) | Best trade-off per runtime |
| **Target Use Cases** | Backend, Node.js, Bun, analytics engines | Browser extensions, Cloudflare Workers, fintech | Universal libraries, frontend widgets |

> To inspect verified performance figures on your hardware, refer to the [Metrics & Benchmarks](/en/internals/benchmarks) page.
