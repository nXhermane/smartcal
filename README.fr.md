<div align="center">
  <picture align="center">
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/smartcal-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/smartcal-logo-light.svg">
    <img alt="Logo SmartCal" src=".github/assets/smartcal-logo-light.svg" width="200" />
  </picture>
</div>

<h1 align="center">SmartCal — Moteur d’expressions TypeScript</h1>

<p align="center">
  <strong>Évaluez des formules avec compilation réutilisable, exécution JIT ou VM compatible avec les CSP strictes.</strong>
</p>

<p align="center"><a href="README.md">Read this README in English</a></p>

<p align="center">
  <img src="https://img.shields.io/npm/v/smartcal?style=flat-square&logo=npm&logoColor=white" alt="Version npm" />
  <img src="https://img.shields.io/npm/dm/smartcal?style=flat-square&logo=npm&logoColor=white" alt="Téléchargements" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/No-Runtime_Dependencies-22C55E?style=flat-square" alt="Aucune dépendance d’exécution" />
  <img src="https://img.shields.io/badge/VM-CSP_Compatible-6366F1?style=flat-square" alt="Mode VM compatible CSP" />
  <img src="https://img.shields.io/badge/License-MIT-EA580C?style=flat-square" alt="Licence MIT" />
  <img src="https://github.com/nXhermane/smartcal/actions/workflows/ci.yml/badge.svg?style=flat-square" alt="CI" />
</p>

---

## Ce que fournit SmartCal

SmartCal est un moteur TypeScript qui évalue des formules sans exécuter directement du code JavaScript arbitraire. Les API globales utilisent un profil de langage standard composé de plugins; les instances `SmartCalEngine` démarrent sans syntaxe afin que chaque application choisisse ses capacités.

- `compile()` analyse une expression une fois et retourne un évaluateur réutilisable.
- Le mode JIT génère une fonction JavaScript avec `new Function`; une CSP de navigateur peut donc nécessiter `unsafe-eval`.
- Le mode VM évalue l’expression sans génération de code dynamique et convient aux environnements qui l’interdisent.
- Le paquet n’a pas de dépendance de production et fournit des points d’entrée ESM et CommonJS.

Les plugins et fonctions personnalisés sont du code exécutable de confiance. Le mode VM évite la génération de code dynamique, mais ne sandboxe pas les callbacks que vous enregistrez.

## Prise en main

```bash
bun add smartcal
# ou
npm install smartcal
```

### Évaluation directe

```typescript
import SmartCal from 'smartcal';

console.log(SmartCal('2 + 3 * 4')); // 14
console.log(SmartCal('2 ^ 3 ^ 2')); // 512 — puissance associative à droite

const bmi = SmartCal('weight / (height ^ 2)', { weight: 70, height: 1.75 });
console.log(bmi); // environ 22.86

console.log(SmartCal('score >= 80 ? "A" : "B"', { score: 85 })); // "A"
console.log(SmartCal('[1, 2, 3]')); // [1, 2, 3], un vrai tableau
console.log(SmartCal('customer.address.city', {
  customer: { address: { city: 'Lyon' } },
})); // 'Lyon'
```

Les comparaisons et opérateurs logiques produisent `1` ou `0`. Les littéraux de tableaux renvoient des tableaux réels dans les modes JIT et VM.

### Compiler une formule réutilisable

```typescript
import { compile } from 'smartcal';

const tax = compile('income > 50000 ? (income - 50000) * 0.30 + 5000 : income * 0.10');

console.log(tax.evaluate({ income: 75000 })); // 12500
console.log(tax.evaluate({ income: 30000 })); // 3000
```

### Modes d’exécution

```typescript
const jit = compile('price * quantity', { mode: 'jit' });
const vm = compile('price * quantity', { mode: 'vm' });
const auto = compile('price * quantity', { mode: 'auto' }); // mode par défaut
```

`auto` vérifie si `new Function` est disponible et choisit JIT ou VM. Le mode JIT forcé lève `JITError` si la génération dynamique est bloquée.

## Mode strict

Par défaut, une variable ou une propriété absente des données vaut `0`. Activez `strict` pour lever `VariableNotFoundError`. Une propriété présente contenant une valeur hors des types récursifs pris en charge lève `UnsupportedValueError` dans les deux modes :

```typescript
import SmartCal, { VariableNotFoundError } from 'smartcal';

try {
  SmartCal('price + tax', { price: 100 }, { strict: true });
} catch (error) {
  if (error instanceof VariableNotFoundError) {
    console.error(`Variable manquante : ${error.variable}`);
  }
}
```

Utilisez `extractVariables()` pour vérifier les variables attendues et `isValidExpression()` pour tester la syntaxe sans évaluer la formule.

## Plugins

Les API globales `SmartCal()`, `compile()` et les fonctions associées utilisent `globalEngine`, qui installe explicitement le profil standard. Une nouvelle instance `SmartCalEngine` est vide; installez les plugins dont elle a besoin :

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

engine.evaluate('price * 2', { price: 12 }); // 24
```

Ajoutez `groupingPlugin`, `conditionalsPlugin`, `functionCallsPlugin`, `coreFunctionsPlugin`, `arrayLiteralsPlugin` ou `memberAccessPlugin` si vos formules en ont besoin. Les auteurs de plugins importent le contrat `SmartCalPlugin` depuis `smartcal/plugin`. Consultez le [catalogue des plugins intégrés](https://nxhermane.github.io/smartcal/guide/built-in-plugins), la [documentation de l’architecture des plugins](https://nxhermane.github.io/smartcal/internals/plugins-architecture) et l’API [`usePlugin()`](https://nxhermane.github.io/smartcal/api/use-plugin).

## Fonctions

Le profil standard enregistre notamment `abs`, `min`, `max`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan`, `log`, `pow`, `log2`, `log10`, `sign`, `trunc`, `exp` et `hypot`.

Enregistrez une fonction personnalisée pour les API globales avec `FunctionRegistry` :

```typescript
import { compile, FunctionRegistry } from 'smartcal';

FunctionRegistry.register('clamp', (value, min, max) =>
  Math.min(Math.max(value as number, min as number), max as number),
);

const limit = compile('clamp(speed, 0, 130)');
console.log(limit.evaluate({ speed: 150 })); // 130
```

## Sous-formules (`f_*`)

Depuis la version `1.2.0`, le plugin `formulaResolverPlugin`, inclus dans `globalEngine`, accepte une expression compilée sous n’importe quelle clé, par exemple `baseTotal` (le préfixe `f_*` est facultatif). Il traite les clés dans l’ordre des propriétés JavaScript; placez chaque dépendance avant la formule qui l’utilise :

```typescript
import { compile, ConditionResult } from 'smartcal';

const baseTotal = compile('items * unitPrice');
const f_discount = compile('isPremium ? 0.15 : (baseTotal > 100 ? 0.1 : 0)');
const f_shipping = compile('baseTotal > 200 ? 0 : 10');
const f_grandTotal = compile('baseTotal * (1 - f_discount) + f_shipping');

const total = f_grandTotal.evaluate({
  items: 3,
  unitPrice: 40,
  isPremium: ConditionResult.True,
  baseTotal,
  f_discount,
  f_shipping,
}); // 112
```

Le résolveur actuel ne trie pas les dépendances et ne détecte pas de façon fiable les cycles. Une référence vers une formule placée plus loin peut être traitée comme absente (valeur `0` par défaut, ou erreur en mode strict); ne comptez pas sur `FormulaResolutionError` comme protection contre les cycles.

## Benchmarks

Le débit dépend de la complexité de la formule, du mode d’exécution, du runtime et du matériel. Les `ops/s` désignent des évaluations de formules par seconde, pas des opérations arithmétiques élémentaires; il ne s’agit pas d’une garantie de performance.

Consultez la [méthodologie et les résultats générés](https://nxhermane.github.io/smartcal/internals/benchmarks). Lancez `bun run bench` pour une mesure locale, ou `bun run bench:capture` et `bun run bench:compare` pour comparer plusieurs passages avec vérification de l’environnement.

## Documentation et contribution

- [Documentation complète](https://nxhermane.github.io/smartcal/) — anglais par défaut, français sous `/fr/`
- [Journal des modifications](CHANGELOG.md)
- [Guide de contribution](CONTRIBUTING.md)
- Licence MIT