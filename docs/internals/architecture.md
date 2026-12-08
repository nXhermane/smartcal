# Architecture du Moteur

SmartCal est articulé autour d'un pipeline d'évaluation structuré et de la classe `SmartCalEngine`. Cette page présente la vue d'ensemble du moteur, de la chaîne de compilation et de l'orchestration des données.

```mermaid
flowchart TB
    Source["Expression Source (string)"] --> beforeScan["Hook : beforeScan"]
    beforeScan --> Scanner["Scanner Zéro-Allocation"]
    Scanner --> afterScan["Hook : afterScan"]
    afterScan --> PrattParser["Pratt Parser (NUD / LED)"]
    PrattParser --> afterParse["Hook : afterParse"]
    afterParse --> beforeEval["Hook : beforeEval (Résolution des données)"]
    beforeEval --> Strategy{"Stratégie d'Exécution"}
    Strategy -->|Mode JIT| JIT["JIT Compiler (TurboFan / V8)"]
    Strategy -->|Mode VM| VM["Fast VM (Interpréteur CSP-Safe)"]
    JIT --> afterEval["Hook : afterEval"]
    VM --> afterEval
    afterEval --> Result["Résultat Final (number | string)"]
```

---

## 1. Le Cœur du Moteur : `SmartCalEngine`

Dans SmartCal, `SmartCalEngine` est l'entité centrale qui gère l'état d'exécution et les capacités du moteur :

- **Isolation d'instance** : Chaque moteur possède son propre registre de fonctions (`InstanceFunctionRegistry`) et ses propres règles d'extension, évitant toute fuite ou pollution globale entre différents contextes applicatifs.
- **Cycle d'invalidation et cache** : Les extensions enregistrées via `.use(plugin)` sont compilées et figées en mémoire lors de la première évaluation via `_ensureCache()`.
- **Deux méthodes principales d'exécution** :
  - `engine.evaluate(expr, data, options)` : effectue le cycle complet d'analyse et d'exécution immédiate.
  - `engine.compile(expr, options)` : parse et compile une fois pour produire un objet `CompiledExpression` réutilisable pour une evaluation de la même expression avec plusieur donnée (`data`).

---

## 2. Le Pipeline d'Évaluation en 5 Étapes

Chaque formule traverse séquentiellement les étapes suivantes :

1. **Pré-traitement lexical (`beforeScan`)** : La chaîne source peut être nettoyée ou réécrite (macros, alias de variables).
2. **Scan lexical** : Le scanner parcourt la chaîne caractère par caractère via un curseur mémoire sans allocation (`charCodeAt`) et produit un flux de `Token`.
3. **Analyse syntaxique (Pratt Parser)** : Le parseur convertit les tokens en un Arbre de Syntaxe Abstraite (`ASTNode`) par force de liaison (NUD pour les préfixes, LED pour les infixes).
4. **Préparation des données (`beforeEval`)** : Les données d'entrée sont normalisées. Les sous-formules dépendantes (`f_*`) sont résolues en ordre topologique sans calcul redondant.
5. **Compilation & Exécution** :
   - En mode **JIT** : l'AST est traduit en code JavaScript strict et compilé par V8 (`new Function`).
   - En mode **Fast VM** : l'AST est évalué par parcours récursif, sans jamais faire appel à `eval()`.
6. **Post-traitement (`afterEval`)** : Le résultat final peut être ajusté (arrondis, typage, métriques).

---

## 3. Les Plugins Officiels Bundlés

Pour garantir une modularité maximale tout en offrant une expérience clé en main, les fonctionnalités du langage sont structurées en modules officiels :

| Plugin                  | Rôle                                                                                                                                |
| :---------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| `coreOperatorsPlugin`   | Support des opérateurs arithmétiques (`+`, `-`, `*`, `/`, `%`, `^`), de comparaison (`==`, `<`, `>`...) et logiques (`&&`, `\|\|`). |
| `coreFunctionsPlugin`   | Registre des fonctions mathématiques standard (`min`, `max`, `abs`, `round`, `floor`, `ceil`, `sqrt`, `log`...).                    |
| `memberAccessPlugin`    | Prise en charge des accès par propriété et index (`data.user.age`, `items[0]`).                                                     |
| `arrayLiteralsPlugin`   | Prise en charge des listes et littéraux de tableaux (`[1, 2, 3]`).                                                                  |
| `formulaResolverPlugin` | Résolution dynamique des formules imbriquées (`f_*`) avec détection de cycles.                                                      |

> Pour comprendre le fonctionnement interne des builders et des hooks, consultez la page dédiée : [Architecture Interne des Plugins](/internals/plugins-architecture).

Un `SmartCalEngine` créé sans plugin n’active pas les opérateurs arithmétiques; ajoutez `coreOperatorsPlugin` pour les utiliser. L’API historique `SmartCal()` reste préconfigurée avec ce plugin.

---

## 4. Rétro-compatibilité & Instance Globale

Pour maintenir une compatibilité stricte avec le code existant et les versions 1.x, le point d'entrée historique `SmartCal(expr, data)` s'appuie sur une instance pré-configurée :

```typescript
import { SmartCalEngine } from "./engine";
import { arrayLiteralsPlugin } from "./plugins/array-literals";
import { coreFunctionsPlugin } from "./plugins/core-functions";
import { coreOperatorsPlugin } from "./plugins/core-operators";
import { formulaResolverPlugin } from "./plugins/formula-resolver";
import { memberAccessPlugin } from "./plugins/member-access";

export const globalEngine = new SmartCalEngine()
  .use(coreOperatorsPlugin)
  .use(coreFunctionsPlugin)
  .use(memberAccessPlugin)
  .use(arrayLiteralsPlugin)
  .use(formulaResolverPlugin);
```

Cette architecture garantit que les utilisateurs de l'API standard profitent de toutes les optimisations sans configuration manuelle, tout en permettant aux utilisateurs avancés de créer des moteurs épurés et strictement isolés.
