# Plugins intégrés

SmartCal fournit les fonctionnalités du langage sous forme de plugins séparés. Les API globales (`SmartCal()`, `compile()` et les fonctions associées) installent le profil standard dans `globalEngine`; `new SmartCalEngine()` démarre sans langage.

## Catalogue des plugins standards

| Plugin | Ce qu’il apporte | Remarques |
| :--- | :--- | :--- |
| `literalsPlugin` | Tokens numériques et de chaînes entre guillemets, nœuds littéraux et traitement JIT/VM. | Les échappements des chaînes ne sont pas décodés. |
| `identifiersPlugin` | Tokens d’identifiants, résolution des variables, erreurs de variables absentes en mode strict et extraction des variables. | `extractVariables()` ignore les noms `f_*`; la prise en charge non ASCII est permissive. |
| `groupingPlugin` | Expressions entre parenthèses. | Nécessite des règles de parsing pour l’expression intérieure. |
| `coreOperatorsPlugin` | Opérateurs arithmétiques, comparaisons, égalité, logique et négation unaire. | `&&` et `||` court-circuitent; les comparaisons et opérateurs logiques renvoient `1` ou `0`. |
| `conditionalsPlugin` | Expression conditionnelle `test ? consequent : alternate`. | Seule la branche sélectionnée est évaluée. |
| `functionCallsPlugin` | Syntaxe des appels de fonctions et dispatch vers le registre de l’instance. | N’installe pas les fonctions mathématiques. |
| `coreFunctionsPlugin` | Fonctions mathématiques standard : `abs`, `min`, `max`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan`, `log`, `pow`, `log2`, `log10`, `sign`, `trunc`, `exp` et `hypot`. | À associer à `functionCallsPlugin` pour analyser les appels. |
| `arrayLiteralsPlugin` | Littéraux de tableaux comme `[1, 2, 3]`, y compris les tableaux imbriqués. | Le JIT et la VM renvoient tous deux de vrais tableaux. |
| `memberAccessPlugin` | Accès par point et accès calculé avec `[]` sur des tableaux et objets simples récursifs. | Une propriété absente vaut `0`, sauf en mode strict où `VariableNotFoundError` est levée; une valeur présente hors des types pris en charge lève `UnsupportedValueError` dans les deux modes. |
| `formulaResolverPlugin` | Résolution des valeurs `CompiledExpression` transmises dans les données. | Depuis la version `1.2.0`, la clé peut être n’importe quel nom de variable, pas seulement un nom `f_*`. Les dépendances doivent précéder les formules qui les utilisent. |

L’ordre d’installation dans `globalEngine` est `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals` et `formula-resolver`.

## Installer des plugins sur un moteur personnalisé

Pour un moteur isolé, installez seulement les fonctionnalités nécessaires au langage de vos formules. Cet exemple minimal prend en charge les nombres, les identifiants et les opérateurs arithmétiques :

```typescript
import {
  SmartCalEngine,
  coreOperatorsPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(coreOperatorsPlugin);

console.log(engine.evaluate('price * 2', { price: 12 })); // 24
```

Pour ajouter des appels de fonctions, installez `functionCallsPlugin` et enregistrez les fonctions à exposer par le moteur; les fonctions mathématiques standard restent optionnelles via `coreFunctionsPlugin`. Pour la syntaxe personnalisée et les handlers AST, consultez l’[architecture des plugins](/fr/internals/plugins-architecture). Pour installer une extension sur le moteur global partagé, utilisez [`usePlugin()`](/fr/api/use-plugin).