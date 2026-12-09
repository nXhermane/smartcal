# Introduction

SmartCal est un moteur TypeScript qui évalue des formules. Les API publiques `SmartCal()` et `compile()` utilisent un profil de langage standard; les instances personnalisées de `SmartCalEngine` démarrent sans langage et n’acquièrent des règles que par les plugins installés.

## Chaîne d’évaluation

```mermaid
flowchart LR
    S["Source de la formule"] --> T["Tokenizers fournis par les plugins"]
    T --> P["Parseur Pratt générique"]
    P --> A["AST extensible"]
    A --> J["JIT : JavaScript généré"]
    A --> V["VM : sans génération dynamique"]
    J --> R["Scalaire, tableau ou objet imbriqué"]
    V --> R
```

`compile()` analyse la formule une fois et retourne un évaluateur réutilisable avec différentes données. `SmartCal()` est pratique pour une évaluation ponctuelle, car il exécute toute la chaîne à chaque appel.

## Choisir un mode d’exécution

- `auto` (par défaut) vérifie si `new Function` est disponible et sélectionne le JIT ou la VM.
- `jit` crée une fonction JavaScript avec `new Function`; une Content Security Policy de navigateur peut nécessiter `unsafe-eval`.
- `vm` évalue la formule sans génération de code dynamique et convient aux runtimes qui l’interdisent.

La VM ne sandboxe pas les fonctions personnalisées ni le code des plugins. N’utilisez que des callbacks de confiance, quel que soit le mode d’exécution.

## Langage standard et moteurs personnalisés

Les API globales installent des plugins pour les nombres et chaînes, les identifiants, le groupement, les opérateurs, les conditionnels, les appels de fonctions, les fonctions mathématiques standards, les tableaux, l’accès membre et la résolution des formules. Consultez le [catalogue des plugins intégrés](/fr/guide/built-in-plugins) et [Syntaxe et opérateurs](/fr/guide/syntax-and-operators) pour découvrir le langage pris en charge.

`new SmartCalEngine()` n’installe aucune de ces capacités. Une application peut ainsi composer un langage réduit ou ajouter une syntaxe sans valeurs par défaut cachées. Consultez l’[architecture des plugins](/fr/internals/plugins-architecture) pour connaître le contrat d’extension.

Le paquet n’a pas de dépendance de production et fournit des points d’entrée ESM et CommonJS. Les résultats incluent des nombres, des chaînes, des tableaux imbriqués et des objets simples récursifs.
