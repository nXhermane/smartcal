# Gestion des erreurs

Les erreurs SmartCal héritent de `SmartCalError` et exposent un `code` stable pour le traitement programmatique. Les erreurs spécialisées conservent leurs diagnostics, comme la position dans la source ou le token fautif. Les exceptions levées par les callbacks utilisateur et les hooks de plugins sont propagées sans transformation.

## Erreurs des API publiques

- `EmptyExpressionError` (`EMPTY_EXPRESSION`) : `SmartCal()` ou `compile()` reçoit une expression vide ou composée d’espaces.
- `ScanError` (`SCAN_ERROR`) : le scan échoue, par exemple si aucun tokenizer n’est enregistré pour un caractère; l’erreur conserve `source` et `pos`.
- `ParseError` (`PARSE_ERROR`) : le parseur rejette l’expression et conserve le `token` fautif.
- `VariableNotFoundError` (`VARIABLE_NOT_FOUND`) : le mode strict accède à une variable absente.
- `UnsupportedValueError` (`UNSUPPORTED_VALUE`) : un accès membre retourne une valeur hors des types récursifs pris en charge; cette erreur est levée dans les deux modes d’exécution.
- `FormulaResolutionError` est exportée pour le diagnostic des cycles, mais le résolveur actuel ne détecte pas de façon fiable les références circulaires ordinaires; ne comptez pas sur elle comme protection.
- `JITError` (`JIT_ERROR`) : la génération JIT échoue, notamment si `new Function` est bloqué.
- `VMError` (`VM_ERROR`) : la VM ne peut pas évaluer une fonction ou un type de nœud inconnu.

`isValidExpression()` intercepte les erreurs et retourne `false`. `extractVariables()` expose directement `ScanError` et `ParseError`. L’entrée principale du paquet n’expose volontairement pas les classes d’implémentation du scanner et du parseur comme API stables.

## Erreurs via l’API publique

L’API globale utilise le profil standard de plugins et propage les erreurs spécialisées de scan et de parsing :

```typescript
import SmartCal, { ParseError, ScanError } from 'smartcal';

try {
  SmartCal('1 @ 2');
} catch (error) {
  if (error instanceof ScanError) {
    console.log(error.source, error.pos); // '1 @ 2', 2
  }
}

try {
  SmartCal('1 + * 3');
} catch (error) {
  if (error instanceof ParseError) {
    console.log(error.token.value); // '*'
  }
}
```

## Erreurs de plugins

- `PluginError` (`PLUGIN_ERROR`) est la classe de base des erreurs de configuration des plugins.
- `PluginRegistrationError` (`PLUGIN_REGISTRATION_ERROR`) signale un conflit de tokens, de types AST ou de helpers.
- `InvalidRuntimeHelperError` (`INVALID_RUNTIME_HELPER`) signale un nom de helper JIT invalide ou réservé.
- `ASTTraversalError` (`AST_TRAVERSAL_ERROR`) signale une définition de nœud manquante pendant le parcours AST.
