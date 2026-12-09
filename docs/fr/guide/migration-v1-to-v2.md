# Migrer de v1 vers v2

> Ce guide décrit le contrat API v2 préparé dans le dépôt. Il n’annonce pas une publication : vérifiez la version npm et les notes de version avant de migrer. Le dernier comportement v1 cité ici correspond à la version `1.2.0`.

La version 2 retire les erreurs de compatibilité dépréciées et les exports d’implémentation non contractualisés, sépare les imports destinés aux auteurs de plugins et aligne les valeurs objet récursives entre JIT et VM. Les API globales conservent leur profil de plugins standard; une nouvelle instance `SmartCalEngine` reste vide.

## Changements

| Domaine | v1 (`1.2.0`) | Cible de migration v2 |
| :--- | :--- | :--- |
| Formule vide | `InvalidFormulaError` | `EmptyExpressionError` avec le code `EMPTY_EXPRESSION` |
| Erreurs de syntaxe | `IncorrectSyntaxError` enveloppait les erreurs de scan et de parsing | `ScanError` et `ParseError` sont propagées directement avec leurs diagnostics |
| Variable absente | `FormulaVariableNotFoundError` pouvait être importée | `VariableNotFoundError` en mode strict |
| Erreurs d’exécution | `FormulaInterpreterError` masquait la catégorie précise | `JITError` ou `VMError` pour les erreurs de ces backends; les exceptions arbitraires de plugins restent inchangées |
| Imports de plugins | Les contrats de plugins et les classes d’implémentation étaient mélangés dans l’entrée racine | Importez les API applicatives depuis `smartcal` et les contrats d’extension depuis `smartcal/plugin` |
| Objets imbriqués | Absents du type public; le JIT pouvait retourner une propriété objet tandis que la VM la convertissait en `0` | Les objets simples et tableaux récursifs font partie de `DataType` et `EvaluationResult`; JIT et VM préservent les mêmes valeurs prises en charge |
| Désinstallation des plugins | `uninstall?` pouvait apparaître dans l’interface sans support moteur | Le contrat est install-only; il n’existe ni `unuse()`, ni rollback, ni hook de désinstallation |

## Adapter la gestion des erreurs

Remplacez les wrappers dépréciés et branchez votre code sur le code stable ou la classe spécialisée :

```typescript
import SmartCal, {
  EmptyExpressionError,
  ParseError,
  ScanError,
  SmartCalError,
} from 'smartcal';

try {
  SmartCal('');
} catch (error) {
  if (error instanceof EmptyExpressionError) {
    console.log(error.code); // 'EMPTY_EXPRESSION'
  } else if (error instanceof SmartCalError) {
    console.log(error.code);
  }
}

try {
  SmartCal('1 @ 2');
} catch (error) {
  if (error instanceof ScanError) console.log(error.pos);
}

try {
  SmartCal('1 + * 2');
} catch (error) {
  if (error instanceof ParseError) console.log(error.token.value);
}
```

Utilisez `VariableNotFoundError` pour les valeurs absentes en mode strict et `UnsupportedValueError` lorsqu’un membre présent contient une valeur hors des types récursifs pris en charge. `FormulaInterpreterError` n’a pas de remplacement unique : traitez `JITError` ou `VMError` si vous devez distinguer ces échecs des backends intégrés. Les exceptions levées par les callbacks utilisateur et les hooks de plugins ne sont pas converties en `SmartCalError`.

## Déplacer les imports de plugins

Les API destinées aux applications et les plugins standards restent dans l’entrée racine. Déplacez les contrats d’auteur de plugins vers le sous-chemin dédié :

```typescript
import { SmartCalEngine, usePlugin } from 'smartcal';
import type { PluginContext, SmartCalPlugin } from 'smartcal/plugin';
```

L’entrée racine ne garantit plus les classes d’implémentation comme `Scanner`, `Parser`, `JITCompiler` ou `VMInterpreter`. Les auteurs de plugins doivent contribuer via `PluginContext` plutôt que d’importer ces détails internes. Retirez toute propriété `uninstall`; installez sur un moteur isolé avec `engine.use(plugin)` ou sur le profil global partagé avec [`usePlugin()`](/fr/api/use-plugin).

## Utiliser des objets récursifs

Les valeurs de `DataType` peuvent maintenant contenir des nombres, des chaînes, des tableaux, des objets simples et, au niveau racine, des expressions compilées. `EvaluationResult` prend en charge les nombres, chaînes, tableaux et objets simples récursifs :

```typescript
import { compile } from 'smartcal';

const city = compile('customer.address.city');
console.log(city.evaluate({ customer: { address: { city: 'Lyon' } } })); // 'Lyon'

const address = compile('customer.address');
console.log(address.evaluate({ customer: { address: { city: 'Lyon' } } }));
// { city: 'Lyon' }
```

Une propriété absente vaut toujours `0`, sauf en mode strict où `VariableNotFoundError` est levée. Un membre présent contenant une valeur non prise en charge lève `UnsupportedValueError` dans les deux modes. Utilisez uniquement les formes de valeurs décrites par les types publics.

## Comportements inchangés

- Depuis `1.2.0`, le résolveur standard accepte les expressions compilées sous n’importe quelle clé, notamment `baseTotal`; le préfixe `f_` est facultatif. Il traite les clés dans l’ordre des données : placez les dépendances avant les formules qui les utilisent. La détection des cycles n’est pas fiable.
- Les séquences d’échappement des chaînes ne sont pas décodées par le plugin actuel des littéraux.
- La prise en charge des identifiants non ASCII est permissive et ne valide pas complètement les identifiants Unicode.
- `new SmartCalEngine()` démarre sans profil de langage; `SmartCal()`, `compile()` et les API globales utilisent la composition explicite des plugins standards.

## Liste de migration

- Remplacez les erreurs dépréciées par leurs remplacements typés et gérez `ScanError` séparément de `ParseError`.
- Déplacez les contrats de plugins vers `smartcal/plugin`; cessez d’importer les classes d’implémentation scanner/parseur/backends depuis l’entrée racine.
- Retirez les hooks `uninstall` et créez un nouveau `SmartCalEngine` pour isoler une configuration de plugins.
- Mettez à jour les types de données et de résultats pour inclure des objets simples récursifs si vous utilisez l’accès membre.
- Gardez les dépendances de formules ordonnées et ne comptez ni sur le décodage des échappements ni sur une validation Unicode stricte des identifiants.