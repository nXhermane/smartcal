# Prise en main rapide

## Installation

Installez SmartCal via votre gestionnaire de paquets favori :

::: code-group
```bash [bun]
bun add smartcal
```

```bash [pnpm]
pnpm add smartcal
```

```bash [npm]
npm install smartcal
```

```bash [yarn]
yarn add smartcal
```
:::

---

## Importation

SmartCal fournit un support universel (ESM et CommonJS) avec des déclarations TypeScript complètes intégrées :

::: code-group
```typescript [ESM / TypeScript]
import SmartCal, { compile, isValidExpression } from 'smartcal';
```

```javascript [CommonJS]
const { default: SmartCal, compile, isValidExpression } = require('smartcal');
```
:::

---

## Les façons d’utiliser SmartCal

### 1. Évaluation Directe (`SmartCal`)
Idéal pour un calcul ponctuel où l'expression n'est évaluée qu'une seule fois.

```typescript
import SmartCal from 'smartcal';

// Expression arithmétique simple
const total = SmartCal('10 + 20 * 2'); // 50

// Expression avec variables
const score = SmartCal('basePoints + bonus * multiplier', {
  basePoints: 100,
  bonus: 25,
  multiplier: 2,
}); // 150
```

---

### 2. Évaluation réutilisable (`compile`)
Lorsque la même formule doit être évaluée plusieurs fois avec des données différentes, utilisez `compile()` pour ne la scanner et l’analyser qu’une fois :

```typescript
import { compile } from 'smartcal';

// Analyse l’expression une fois et prépare le moteur choisi
const formula = compile('price * (1 - discount) + shipping');

// Réutilisation de l’expression compilée avec différentes données
const order1 = formula.evaluate({ price: 100, discount: 0.1, shipping: 5 }); // 95
const order2 = formula.evaluate({ price: 200, discount: 0.2, shipping: 0 }); // 160
```

`compile()` utilise `mode: 'auto'` par défaut. Choisissez `mode: 'vm'` si la génération de code dynamique est interdite; consultez les [modes d’exécution](/fr/internals/jit-and-vm).

---

### 3. Validation de Formule sans Erreur (`isValidExpression`)
Idéal pour vérifier la validité de la syntaxe saisie par un utilisateur dans un formulaire (sans lancer d'exception).

```typescript
import { isValidExpression } from 'smartcal';

console.log(isValidExpression('price * (1 - discount)')); // true
console.log(isValidExpression('price * '));               // false
```
