# Gestion des erreurs

SmartCal exporte des erreurs typées pour les échecs du scanner, du parseur, de l’exécution, des plugins et de la résolution des formules. Le type observé dépend de la fonction appelée.

## Erreurs des API publiques

- `InvalidFormulaError` : `SmartCal()` ou `compile()` reçoit une expression vide.
- `ScanError` : le scan échoue, par exemple si aucun tokenizer n’est enregistré pour un caractère. Cette erreur est actuellement propagée par `SmartCal()` et `compile()`.
- `IncorrectSyntaxError` : le parseur rejette l’expression via `SmartCal()` ou `compile()`. Il s’agit d’un wrapper de compatibilité déprécié.
- `VariableNotFoundError` : le mode strict accède à une variable absente.
- `FormulaResolutionError` est exportée pour le diagnostic des cycles, mais le résolveur actuel ne détecte pas de façon fiable les références circulaires ordinaires; ne comptez pas sur elle comme protection.
- `JITError` : la génération JIT échoue, notamment si `new Function` est bloqué.
- `VMError` : la VM ne peut pas évaluer une fonction ou un type de nœud inconnu.

`isValidExpression()` intercepte les erreurs et retourne `false`. `extractVariables()` expose directement `ScanError` et `ParseError`. L’utilisation directe de `Parser` lève aussi `ParseError` avec le token fautif.

## Exemple d’erreur du scanner

Le scanner est générique et ne possède pas de tokenizer de langage intégré. `@` n’est reconnu par aucun scanner vide :

```typescript
import { ScanError, Scanner } from 'smartcal';

try {
  new Scanner('@').scanTokens();
} catch (error) {
  if (error instanceof ScanError) {
    console.log(error.pos); // 0
  }
}
```

## Exemple d’erreur du parseur

Un moteur doit installer les plugins nécessaires avant de tokeniser et analyser la syntaxe standard. `extractVariables()` expose l’erreur brute `ParseError` :

```typescript
import {
  coreOperatorsPlugin,
  literalsPlugin,
  ParseError,
  SmartCalEngine,
} from 'smartcal';

const engine = new SmartCalEngine().use(literalsPlugin).use(coreOperatorsPlugin);

try {
  engine.extractVariables('2 + * 3');
} catch (error) {
  if (error instanceof ParseError) {
    console.log(error.token.value); // '*'
  }
}
```

## Erreurs de plugins

- `PluginError` est la classe de base des erreurs de configuration des plugins.
- `PluginRegistrationError` signale un conflit de tokens, de types AST ou de helpers.
- `InvalidRuntimeHelperError` signale un nom de helper JIT invalide ou réservé.
- `ASTTraversalError` signale une définition de nœud manquante pendant le parcours AST.

## Exports de compatibilité

`IncorrectSyntaxError` et `InvalidFormulaError` restent exportées pour compatibilité. `FormulaInterpreterError` et `FormulaVariableNotFoundError` sont également conservées pour les anciennes intégrations; les chemins actuels du moteur utilisent les erreurs plus spécifiques ci-dessus.
