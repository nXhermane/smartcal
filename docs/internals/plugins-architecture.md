# Architecture Interne des Plugins

SmartCal est conçu selon un modèle modulaire où les capacités d'extension (opérateurs personnalisés, gestion de types de nœuds AST, hooks de cycle de vie) sont enregistrées via des plugins.

Cette documentation détaille **le fonctionnement interne** de ce système au sein du moteur.

---

## 1. Le Contrat `SmartCalPlugin`

Un plugin est un objet stateless satisfaisant l'interface `SmartCalPlugin` :

```typescript
export interface SmartCalPlugin {
  /** Identifiant unique utilisé pour dédupliquer les plugins installés. */
  readonly name: string;
  install(ctx: PluginContext): void;
  uninstall?(ctx: PluginContext): void;
}
```

- **`name`** : identifiant unique utilisé par le `PluginRegistry` pour la déduplication lors des appels à `engine.use(plugin)`. Le registre n’associe pas de version aux plugins.
- **`install(ctx)`** : méthode appelée une seule fois lors de l'enregistrement. Le moteur injecte une instance de `PluginContext` pour permettre au plugin de déclarer ses contributions.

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

## 3. Gestion du Cache et Invalidation (`_ensureCache`)

Pour concilier modularité et performance extrême, l'enregistrement des extensions ne ralentit pas les évaluations ultérieures :

1. **Phase de construction (mutable)** : Chaque appel à `.use(plugin)` enregistre des règles dans les builders et bascule l'indicateur interne `_cacheValid = false`.
2. **Phase de gel (immutable)** : Dès que `.evaluate()` ou `.compile()` est appelé, la méthode privée `_ensureCache()` compile les builders en structures optimisées en lecture seule (`ScannerExtensions`, `ParserExtensions`, `JITExtensions`, `VMExtensions`) et passe `_cacheValid = true`.
3. **Évaluations répétées** : Les appels suivants réutilisent directement les structures pré-compilées sans aucune allocation ni recalcul d'extensions.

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
| **`beforeEval`** | `(data: DataType, options: ExecutorOptions) => DataType` | Résolution des dépendances (ex: sous-formules `f_*` aplaties par `formulaResolverPlugin`). |
| **`afterEval`** | `(result: EvaluationResult, options: ExecutorOptions) => EvaluationResult` | Post-traitement (arrondi monétaire, formatage, métrologie). |

---

## 5. Scanner et parseur génériques

`TokenKindId` accepte une identité numérique historique ou une chaîne définie par un plugin. Le scanner ne reconnaît que le parcours de la source, les espaces blancs, l'EOF et les erreurs lexicales; les plugins enregistrent les tokenizers et les correspondances de caractères.

Le Pratt parser fournit à chaque handler un `ParserContext` contrôlé (`peek`, `consume`, `expect` et `parseExpression`). Le noyau ne consomme aucun délimiteur propre à la grammaire.

## 6. Définition AST unifiée

Un plugin déclare chaque forme AST en une seule fois : le parcours, l'évaluation VM et la génération JIT sont regroupés. Les anciens enregistrements parallèles `addNodeCodegen` et `addNodeVisitor` ne font pas partie du contrat.

```typescript
ctx.ast.addNodeDefinition({
  type: 'Double',
  children: node => [node.operand as ASTNode],
  evaluateVM: (node, visit, data) => (visit(node.operand, data) as number) * 2,
  generateJIT: (node, compile) => `((${compile(node.operand)}) * 2)`,
});
```

Les gestionnaires JIT/VM reçoivent aussi un contexte contrôlé donnant accès aux fonctions explicitement installées et aux mécanismes génériques d'opérateurs. Un nœud sans définition complète échoue explicitement; l'extraction de variables utilise le même descripteur `children` et, si nécessaire, `variables`.

Les erreurs de configuration et d'extension sont typées : `PluginRegistrationError`, `InvalidRuntimeHelperError` et `ASTTraversalError`. Les backends conservent leurs propres erreurs `JITError` et `VMError`.

## 7. Composition des profils

`new SmartCalEngine()` ne charge aucun langage. L'instance reconnaît uniquement les tokens et nœuds fournis par les plugins qu'on lui a ajoutés.

Les API historiques utilisent `globalEngine`, qui compose explicitement `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals` et `formula-resolver`. `FunctionRegistry` reste une façade de compatibilité reliée à ce moteur global; les moteurs isolés n'en héritent pas.

Les résultats sont typés `EvaluationResult` (`number`, `string` ou tableau, éventuellement imbriqué); le VM et le JIT renvoient la même valeur pour les littéraux de tableaux.
