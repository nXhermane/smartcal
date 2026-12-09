# Architecture du moteur

SmartCal sépare un noyau d’évaluation mécanique du profil de langage apporté par les plugins. Les API globales utilisent un profil standard; une nouvelle instance `SmartCalEngine` démarre sans syntaxe ni fonctions standards.

```mermaid
flowchart LR
    API["API globales"] --> G["globalEngine"] --> P["Plugins standards"]
    E["Nouveau moteur"] --> EMPTY["Aucun plugin"]
    P --> CORE["Noyau générique"]
    EMPTY --> CORE
```

Le pipeline d’évaluation est indépendant du profil sélectionné :

```mermaid
flowchart LR
    S["Source"] --> X["Scanner"] --> R["Parseur Pratt"] --> A["AST extensible"]
    A --> J["JIT"]
    A --> V["VM"]
```

## Responsabilités du moteur

`SmartCalEngine` possède les builders d’extensions, un registre de fonctions propre à l’instance, des hooks de cycle de vie et des tables d’extensions mises en cache. Ses méthodes publiques incluent :

- `evaluate(expression, data, options)` : scanne, analyse et évalue une expression.
- `compile(expression, options)` : scanne et analyse une fois, puis retourne un `CompiledExpression` réutilisable.
- `extractVariables(expression)` : analyse avec les extensions installées et parcourt les définitions AST.
- `isValidExpression(expression)` : tente le scan et l’analyse, puis retourne `false` en cas d’échec.

Le moteur met les tables d’extensions en cache après la première utilisation. Cela ne supprime pas le travail de scan, de parsing, de construction d’AST ou d’évaluation de chaque expression.

## Pipeline et hooks

Le parcours d’évaluation est `beforeScan` → scanner → `afterScan` → parseur Pratt → `afterParse` → `beforeEval` → exécuteur → `afterEval`. Les hooks s’exécutent dans leur ordre d’enregistrement et peuvent transformer le texte source, les tokens, l’AST, les données ou le résultat.

Le scanner gère les espaces, le parcours de la source, EOF, les handlers enregistrés et les erreurs de scan génériques. Les plugins fournissent les tokenizers du langage et les identités de tokens. Le parseur Pratt stocke des handlers de préfixe/infixe et leurs précédences, eux aussi fournis par les plugins. Les définitions AST fournissent le parcours des enfants, l’évaluation VM et la génération JIT de chaque type de nœud.

## Exécution et types de résultat

Le mode JIT génère du code source JavaScript et construit une fonction avec `new Function`. Le mode VM parcourt les handlers des nœuds sans génération de code dynamique. Les deux modes retournent une `EvaluationResult` : nombre, chaîne, tableau imbriqué ou objet simple récursif.

`auto` choisit le JIT si la vérification d’exécution autorise `new Function`; sinon, il sélectionne la VM. Les erreurs de génération JIT sont exposées comme `JITError`; le mode automatique ne garantit pas de fallback après une erreur de compilation.

## Profil standard

`globalEngine` compose explicitement `literals`, `identifiers`, `grouping`, `core-operators`, `conditionals`, `function-calls`, `core-functions`, `member-access`, `array-literals` et `formula-resolver`. `FunctionRegistry` transmet les inscriptions historiques de fonctions personnalisées à ce moteur.

Le résolveur de formules traite les expressions compilées selon l’ordre des clés de données; il ne trie pas un graphe de dépendances. Placez chaque prérequis avant la formule compilée qui l’utilise; les dépendances circulaires ne sont pas détectées de façon fiable. Consultez [Sous-formules](/fr/guide/sub-formulas-and-dag) et l’[architecture des plugins](/fr/internals/plugins-architecture).
