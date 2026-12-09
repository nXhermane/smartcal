---
layout: home

hero:
  name: SmartCal
  text: Moteur d’expressions TypeScript
  tagline: Compilez une formule une fois, réutilisez-la et choisissez entre du JavaScript généré et une VM compatible avec les CSP strictes.
  image:
    light: /smartcal-logo-light.svg
    dark: /smartcal-logo-dark.svg
    alt: SmartCal
  actions:
    - theme: brand
      text: Prise en main
      link: /fr/guide/getting-started
    - theme: alt
      text: Référence API
      link: /fr/api/smartcal
    - theme: alt
      text: Voir sur GitHub
      link: https://github.com/nXhermane/smartcal

features:
  - title: Compiler et réutiliser
    details: Analysez et préparez une expression avec compile(), puis évaluez-la sur plusieurs jeux de données.
  - title: Choisir le mode d’exécution
    details: Utilisez le JIT pour générer du JavaScript, la VM lorsque la génération de code dynamique est interdite, ou auto selon les capacités du runtime.
  - title: Profil de langage standard
    details: Les API globales fournissent la syntaxe habituelle grâce à une composition explicite de plugins standards.
  - title: Créer un moteur personnalisé
    details: SmartCalEngine démarre sans syntaxe de langage. Installez uniquement les plugins de scanner, parseur, AST et exécution nécessaires à votre application.
  - title: Formules composées
    details: Composez des sous-formules précompilées avec le résolveur optionnel; placez chaque dépendance avant la formule qui l’utilise.
  - title: Aucune dépendance d’exécution
    details: Le paquet ne contient pas de dépendance de production et fournit des points d’entrée ESM et CommonJS.
---

## Évaluer une formule

```typescript
import { compile } from 'smartcal';

const tax = compile('income > 50000 ? (income - 50000) * 0.30 + 5000 : income * 0.10');

console.log(tax.evaluate({ income: 75000 })); // 12500
console.log(tax.evaluate({ income: 30000 })); // 3000
```

`compile()` utilise le mode `auto` par défaut. Choisissez `mode: 'vm'` si votre environnement interdit la génération de code dynamique. Consultez les [modes d’exécution](/fr/internals/jit-and-vm) pour leurs compromis et les [benchmarks](/fr/internals/benchmarks) pour la méthodologie de mesure : le débit dépend de l’expression et du runtime.
