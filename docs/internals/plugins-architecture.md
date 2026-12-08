# Architecture Interne des Plugins

SmartCal est conçu selon un modèle modulaire où les capacités d'extension (opérateurs personnalisés, gestion de types de nœuds AST, hooks de cycle de vie) sont enregistrées via des plugins.

Cette documentation détaille **le fonctionnement interne** de ce système au sein du moteur.

---

## 1. Le Contrat `SmartCalPlugin`

Un plugin est un objet stateless satisfaisant l'interface `SmartCalPlugin` :

```typescript
export interface SmartCalPlugin {
  readonly name: string;
  readonly version?: string;
  install(ctx: PluginContext): void;
  uninstall?(ctx: PluginContext): void;
}
```

- **`name`** : identifiant unique utilisé par le `PluginRegistry` pour la déduplication lors des appels à `engine.use(plugin)`.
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
    addNodeCodegen: (t, g) => this.engine._jitBuilder.addNodeCodegen(t, g),
    addRuntimeHelper: (id, p) => this.engine._jitBuilder.addRuntimeHelper(id, p),
  };

  readonly vm = {
    addBinaryOp: (op, h) => this.engine._vmBuilder.addBinaryOp(op, h),
    addUnaryOp: (op, h) => this.engine._vmBuilder.addUnaryOp(op, h),
    addLazyBinaryOp: (op, h) => this.engine._vmBuilder.addLazyBinaryOp(op, h),
    addNodeVisitor: (t, v) => this.engine._vmBuilder.addNodeVisitor(t, v),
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
| **`afterEval`** | `(result: number \| string, options: ExecutorOptions) => number \| string` | Post-traitement (arrondi monétaire, formatage, métrologie). |

---

## 5. La Règle Duale : JIT + VM

Dans l'architecture de SmartCal, tout plugin qui introduit une opération d'évaluation doit obligatoirement couvrir les deux stratégies d'exécution :

```typescript
// Exemple de plugin enregistrant une division entière //
export const floorDivPlugin: SmartCalPlugin = {
  name: 'floor-div',
  install(ctx) {
    // 1. Grammaire (Scanner + Pratt Parser)
    const FloorDivToken = 1000;
    ctx.scanner.addTwoCharOp('/'.charCodeAt(0), '/'.charCodeAt(0), FloorDivToken);
    ctx.parser.addLed(FloorDivToken, 30, (op, left, parseExpr) => ({
      type: 'Binary',
      op: '//',
      left,
      right: parseExpr(30),
    }));

    // 2. Génération de code JIT (pour le mode TurboFan / V8)
    ctx.jit.addBinaryOp('//', (l, r) => `Math.floor((${l})/(${r}))`);

    // 3. Évaluation VM (pour les contextes CSP stricts sans eval)
    ctx.vm.addBinaryOp('//', (l, r) => Math.floor((l as number) / (r as number)));
  },
};
```

Si l'un des deux modes n'est pas renseigné, une expression l'utilisant échouera lorsqu'elle basculera dans ce mode.
