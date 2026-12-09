# API : `FunctionRegistry`

Façade statique de compatibilité pour enregistrer des fonctions personnalisées sur le moteur global. Elle ne sert pas de fallback implicite aux instances isolées de `SmartCalEngine`.

## Méthodes

- `register(name, fn): void` ajoute ou remplace une fonction personnalisée sur le moteur global.
- `get(name): MathFn | undefined` retourne une fonction personnalisée si elle existe.
- `has(name): boolean` vérifie la présence d’une fonction personnalisée.
- `unregister(name): void` supprime une fonction personnalisée.
- `list(): string[]` retourne les noms des fonctions personnalisées.

Les noms sont insensibles à la casse. Ces méthodes ne consultent que les fonctions personnalisées; les fonctions standard installées par `coreFunctionsPlugin` ne figurent pas dans `get()`, `has()` ou `list()`.

```typescript
import { compile, FunctionRegistry } from 'smartcal';

FunctionRegistry.register('hypot', (a, b) =>
  Math.sqrt((a as number) ** 2 + (b as number) ** 2),
);

const expression = compile('hypot(x, y)');
console.log(expression.evaluate({ x: 3, y: 4 })); // 5

FunctionRegistry.has('hypot'); // true
FunctionRegistry.list(); // ['hypot', ...]
FunctionRegistry.unregister('hypot');
```

Pour un moteur personnalisé, enregistrez les fonctions dans l’espace `ctx.functions` d’un plugin plutôt que dans cette façade globale. Consultez [Fonctions et extensions](/fr/guide/custom-functions).
