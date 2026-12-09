# API : `compile()`

Scanne et analyse une expression, prépare une fois le moteur choisi et retourne un `CompiledExpression` réutilisable.

## Signature

```typescript
function compile(expression: string, options?: CompileOptions): CompiledExpression;
```

`CompileOptions` accepte `mode?: 'auto' | 'jit' | 'vm'` et `strict?: boolean`. Le mode par défaut est `auto`; consultez les [modes d’exécution](/fr/internals/jit-and-vm) pour savoir comment il choisit le JIT ou la VM.

## Valeur retournée

```typescript
interface CompiledExpression {
  readonly type: 'CompiledExpression';
  evaluate<T extends DataType>(data: T): EvaluationResult;
  toString(): string;
}
```

- `evaluate(data)` exécute le moteur préparé avec les liaisons de variables fournies. Le résultat peut être un nombre, une chaîne, un tableau imbriqué ou un objet simple récursif.
- `toString()` retourne le texte source original de la formule.

`compile()` évite de rescanner et de réanalyser l’expression à chaque évaluation. Il ne garantit pas un débit fixe : les performances dépendent de la formule, du mode, du runtime et du matériel. Le mode JIT génère une fonction JavaScript; il n’expose pas le bytecode de V8.

Une expression vide ou composée uniquement d’espaces lève `EmptyExpressionError`; les erreurs de scan et de parsing sont propagées comme `ScanError` et `ParseError`. L’évaluation peut lever `VariableNotFoundError` en mode strict ou `UnsupportedValueError` si un accès membre retourne une valeur hors des types récursifs pris en charge; consultez la [gestion des erreurs](/fr/api/errors).

```typescript
import { compile } from 'smartcal';

const taxFormula = compile('income * taxRate - taxCredit');

for (const employee of employees) {
  employee.tax = taxFormula.evaluate(employee);
}
```
