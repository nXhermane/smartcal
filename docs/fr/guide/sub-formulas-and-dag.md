# Sous-formules (`f_*`)

Depuis la version `1.2.0`, `formulaResolverPlugin` résout une valeur `CompiledExpression` associée à n’importe quelle clé de données; la clé n’a pas besoin du préfixe `f_`. Ce préfixe reste une convention de nommage, pas une obligation. L’API globale installe ce plugin, contrairement aux moteurs isolés.

```typescript
import { compile, ConditionResult } from 'smartcal';

const baseTotal = compile('items * unitPrice');
const f_discount = compile('isPremium ? 0.15 : (baseTotal > 100 ? 0.1 : 0)');
const f_shipping = compile('baseTotal > 200 ? 0 : 10');
const f_grandTotal = compile('baseTotal * (1 - f_discount) + f_shipping');

const result = f_grandTotal.evaluate({
  items: 3,
  unitPrice: 40,
  isPremium: ConditionResult.True,
  baseTotal,
  f_discount,
  f_shipping,
});

console.log(result); // 112
```

## Ordre de résolution et limites

Le résolveur s’exécute dans le hook `beforeEval` du moteur et traite les clés de données dans l’ordre des propriétés JavaScript. Chaque expression compilée reçoit les valeurs primitives et les expressions déjà résolues plus tôt dans l’objet. Le résolveur n’inspecte pas les dépendances des formules et ne les trie pas topologiquement : placez une dépendance avant la formule qui l’utilise.

```typescript
import SmartCal, { compile } from 'smartcal';

const f_subtotal = compile('price * quantity');
const f_tax = compile('f_subtotal * 0.2');

const tax = SmartCal('f_tax', {
  price: 50,
  quantity: 2,
  f_subtotal, // dépendance en premier
  f_tax,
});

console.log(tax); // 20
```

Les valeurs résolues ne sont mémorisées que pendant l’appel courant du résolveur; les formules compilées sont recalculées lors des évaluations suivantes. L’implémentation actuelle ne détecte pas de façon fiable les références circulaires : ne comptez pas sur `FormulaResolutionError` pour les prévenir. Une référence vers une formule située plus loin peut être évaluée comme variable absente (valeur par défaut `0`, ou `VariableNotFoundError` en mode strict).
