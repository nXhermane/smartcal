# API : `SmartCal()`

Évalue immédiatement une expression avec le profil de langage standard installé sur `globalEngine`.

## Signature

```typescript
function SmartCal(
  expression: string,
  data?: DataType,
  options?: SmartCalOptions,
): EvaluationResult;
```

```typescript
type EvaluationResult = number | string | EvaluationResult[];
type DataType = Record<string, EvaluationResult | CompiledExpression>;
type SmartCalOptions = {
  mode?: 'auto' | 'jit' | 'vm';
  strict?: boolean;
};
```

## Paramètres

- `expression` : Texte de la formule. Une chaîne vide ou composée d’espaces lève `InvalidFormulaError`.
- `data` : Liaisons des variables. Les valeurs peuvent être des nombres, des chaînes, des tableaux imbriqués de résultats ou des expressions compilées résolues par le plugin correspondant.
- `options.mode` : `auto` par défaut; choisit le JIT si `new Function` est disponible, sinon la VM. `jit` force le JavaScript généré; `vm` évite la génération de code dynamique.
- `options.strict` : Les variables manquantes valent `0` par défaut; avec `true`, leur accès lève `VariableNotFoundError`.

## Erreurs

- `ScanError` est levée pour un caractère non reconnu ou une chaîne non terminée.
- `IncorrectSyntaxError` (classe de compatibilité dépréciée) est levée lorsque le parseur rejette l’expression.
- `VariableNotFoundError` est levée pour une variable absente en mode strict.
- Le résolveur standard dépend actuellement de l’ordre des clés de données et ne détecte pas les cycles de façon fiable; consultez [Sous-formules](/fr/guide/sub-formulas-and-dag). Ne comptez pas sur `FormulaResolutionError` pour protéger contre les cycles.
- `JITError` peut être levée si la génération JIT échoue; `mode: 'vm'` évite la génération de code dynamique.

## Exemple

```typescript
import SmartCal from 'smartcal';

const total = SmartCal('quantity * price * (1 - discount)', {
  quantity: 5,
  price: 20,
  discount: 0.1,
});
console.log(total); // 90

const values = SmartCal('[items[0], items[1]]', { items: [10, 15] }, { mode: 'vm' });
console.log(values); // [10, 15]
```
