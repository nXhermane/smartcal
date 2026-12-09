# Architecture Interne des Plugins

SmartCal est conçu selon un modèle modulaire où les capacités d'extension (opérateurs personnalisés, gestion de types de nœuds AST, hooks de cycle de vie) sont enregistrées via des plugins.

Cette documentation détaille **le fonctionnement interne** de ce système au sein du moteur.

Les API destinées aux applications s’importent depuis `smartcal`; les auteurs de plugins importent les contrats d’extension pris en charge depuis `smartcal/plugin`.

---

## 1. Le Contrat `SmartCalPlugin`

Un plugin est un objet satisfaisant l'interface `SmartCalPlugin` :

```typescript
export interface SmartCalPlugin {
  /** Identifiant unique utilisé pour dédupliquer les plugins installés. */
  readonly name: string;
  install(ctx: PluginContext): void;
}
```

- **`name`** : identifiant unique utilisé par le `PluginRegistry` pour la déduplication lors des appels à `engine.use(plugin)`. Le registre n’associe pas de version aux plugins.
- **`install(ctx)`** : méthode appelée une seule fois lors de l'enregistrement. Le moteur injecte une instance de `PluginContext` pour permettre au plugin de déclarer ses contributions.
- L’installation est cumulative : le moteur ne fournit ni `unuse()` ni rollback sûr des contributions; le contrat ne promet donc pas de désinstallation.

---

## 2. Les Builders Internes & `BoundPluginContext`

Plutôt que d'exposer directement les structures internes de `SmartCalEngine`, le moteur utilise une couche d'encapsulation :

```
SmartCalEngine
  ├── _scannerBuilder  (ScannerExtensionsBuilder)
  ├── _parserBuilder   (ParserExtensionsBuilder)
  ├── _jitBuilder      (JITExtensionsBuilder)
  ├── _vmBuilder       (VMExtensionsBuilder)
  ├── _astBuilder      (ASTExtensionsBuilder)
  ├── _registry        (InstanceFunctionRegistry)
  └── _hooks           (LifecycleHooks)
```

Lorsqu'un plugin est installé via `engine.use(plugin)`, l'engine instancie un `BoundPluginContext` qui route chaque méthode vers le builder approprié :

```typescript
// Extrait de BoundPluginContext
export class BoundPluginContext implements PluginContext {
  constructor(private readonly engine: SmartCalEngine) {}

  readonly ast = {
    addNodeDefinition: (definition) => this.engine._registerNodeDefinition(definition),
  };

  readonly scanner = {
    addTokenHandler: (h) => this.engine._scannerBuilder.addTokenHandler(h),
    addTwoCharOp: (c1, c2, k) => this.engine._scannerBuilder.addTwoCharOp(c1, c2, k),
    addSingleCharOp: (c, k) => this.engine._scannerBuilder.addSingleCharOp(c, k),
  };

  readonly parser = {
    addNud: (k, h) => this.engine._parserBuilder.addNud(k, h),
    addLed: (k, bp, h) => this.engine._parserBuilder.addLed(k, bp, h),
    addPrecedence: (k, bp) => this.engine._parserBuilder.addPrecedence(k, bp),
  };

  readonly jit = {
    addBinaryOp: (op, g) => this.engine._jitBuilder.addBinaryOp(op, g),
    addUnaryOp: (op, g) => this.engine._jitBuilder.addUnaryOp(op, g),
    addRuntimeHelper: (id, p) => this.engine._jitBuilder.addRuntimeHelper(id, p),
  };

  readonly vm = {
    addBinaryOp: (op, h) => this.engine._vmBuilder.addBinaryOp(op, h),
    addUnaryOp: (op, h) => this.engine._vmBuilder.addUnaryOp(op, h),
    addLazyBinaryOp: (op, h) => this.engine._vmBuilder.addLazyBinaryOp(op, h),
  };

  readonly functions = {
    register: (name, fn) => this.engine._registry.register(name, fn),
    registerMany: (fns) => this.engine._registry.registerMany(fns),
  };

  readonly hooks = {
    beforeScan: (h) => this.engine._hooks.addBeforeScan(h),
    afterScan: (h) => this.engine._hooks.addAfterScan(h),
    afterParse: (h) => this.engine._hooks.addAfterParse(h),
    beforeEval: (h) => this.engine._hooks.addBeforeEval(h),
    afterEval: (h) => this.engine._hooks.addAfterEval(h),
  };
}
```

---

## 3. Cache des extensions (`_ensureCache`)

Les contributions des plugins sont collectées dans des builders modifiables :

1. **Construction** : chaque appel à `.use(plugin)` ajoute ses règles et invalide le cache des extensions.
2. **Préparation** : le premier appel à `.evaluate()`, `.compile()` ou `.extractVariables()` construit et met en cache les tables de recherche pour les extensions.
3. **Réutilisation** : les appels suivants réutilisent ces tables; le scan, le parsing, la construction d’AST et l’évaluation effectuent toujours leur travail normal par expression.

---

## 4. Pipeline des Hooks de Cycle de Vie (`LifecycleHooks`)

Les hooks permettent d'intercepter et de transformer les données à chaque point d'articulation de l'évaluation :

```mermaid
flowchart LR
  A["Source"] -->|beforeScan| B["Scanner"]
  B -->|afterScan| C["Pratt Parser"]
  C -->|afterParse| D["AST"]
  D -->|beforeEval| E["Executor (JIT/VM)"]
  E -->|afterEval| F["Résultat"]
```

| Hook | Type de signature | Rôle typique |
| :--- | :--- | :--- |
| **`beforeScan`** | `(source: string) => string` | Réécriture de chaîne source (macros, alias de variables). |
| **`afterScan`** | `(tokens: Token[]) => Token[]` | Filtrage de tokens ou injection de sentinelles. |
| **`afterParse`** | `(ast: ASTNode) => ASTNode` | Analyse statique, type-checking, optimisation ou réécriture d'AST. |
| **`beforeEval`** | `(data: DataType, options: ExecutorOptions) => DataType` | Préparation des données; le résolveur traite les formules compilées dans l’ordre des clés et ne détecte pas les cycles de façon fiable. |
| **`afterEval`** | `(result: EvaluationResult, options: ExecutorOptions) => EvaluationResult` | Post-traitement (arrondi monétaire, formatage, métrologie). |

---

## 5. Scanner et parseur génériques

`TokenKindId` accepte une identité numérique historique ou une chaîne définie par un plugin. Le scanner ne reconnaît que le parcours de la source, les espaces blancs, l'EOF et les erreurs lexicales; les plugins enregistrent les tokenizers et les correspondances de caractères.

Le Pratt parser fournit à chaque handler un `ParserContext` contrôlé (`peek`, `consume`, `expect` et `parseExpression`). Le noyau ne consomme aucun délimiteur propre à la grammaire.

## 6. Définition AST unifiée

Un plugin déclare chaque forme AST en une seule fois : le parcours, l'évaluation VM et la génération JIT sont regroupés. Les anciens enregistrements parallèles `addNodeCodegen` et `addNodeVisitor` ne font pas partie du contrat.

```typescript
import type { ASTNode } from 'smartcal/plugin';

ctx.ast.addNodeDefinition({
  type: 'Double',
  children: node => [node.operand as ASTNode],
  evaluateVM: (node, visit, data) => (visit(node.operand as ASTNode, data) as number) * 2,
  generateJIT: (node, compile) => `((${compile(node.operand as ASTNode)}) * 2)`,
});
```

Les gestionnaires JIT/VM reçoivent aussi un contexte contrôlé donnant accès aux fonctions explicitement installées et aux mécanismes génériques d'opérateurs. Un nœud sans définition complète échoue explicitement; l'extraction de variables utilise le même descripteur `children` et, si nécessaire, `variables`.

Les erreurs de configuration et d'extension sont typées : `PluginRegistrationError`, `InvalidRuntimeHelperError` et `ASTTraversalError`. Les backends conservent leurs propres erreurs `JITError` et `VMError`.

## 7. Composition des profils

`new SmartCalEngine()` ne charge aucun langage. L'instance reconnaît uniquement les tokens et nœuds fournis par les plugins qu'on lui a ajoutés.

Les API globales utilisent `globalEngine`, qui compose explicitement `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals` et `formula-resolver`. `FunctionRegistry` reste une façade reliée à ce moteur global; les moteurs isolés n'en héritent pas. Utilisez [`usePlugin()`](/fr/api/use-plugin) pour ajouter un plugin au moteur global partagé; cette installation ne s’applique pas aux moteurs isolés et ne peut pas être annulée.

Les résultats sont typés `EvaluationResult` : `number`, `string`, tableaux récursifs ou objets simples récursifs. Le JIT et la VM préservent les mêmes valeurs pour les accès membres et les littéraux de tableaux; une propriété absente suit le mode strict, et une valeur présente hors du contrat lève `UnsupportedValueError`.
