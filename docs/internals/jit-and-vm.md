# Compilateur JIT vs Fast VM

SmartCal intègre une double stratégie d'exécution pour répondre à deux exigences complémentaires : **la performance brute** et **la compatibilité dans les environnements stricts**.

---

## 1. Pourquoi Deux Modes d'Exécution ?

1. **Calculs haute fréquence (serveur, worker dédié, batch)** : La conversion directe en code machine via le compilateur JIT de V8 permet d'atteindre plusieurs millions d'évaluations par seconde.
2. **Environnements sous Content Security Policy (CSP)** : Dans de nombreux contextes modernes (extensions de navigateur Chrome Manifest V3, Cloudflare Workers, applications bancaires ou d'entreprise), l'utilisation de `eval()` et `new Function()` est strictement interdite par la directive `script-src 'self'`. L'interpréteur Fast VM résout cette contrainte.

---

## 2. Le Compilateur JIT (Just-In-Time)

Le mode JIT (`mode: 'jit'`) compile l'AST en une fonction JavaScript native encapsulée dans une fermeture stricte via le constructeur `new Function`.

### Génération de Code

Pour une expression comme :
```text
(price * (1 - discount)) + shipping
```

Le compilateur JIT génère le code JavaScript suivant :
```javascript
"use strict";
return (d) => (((((d["price"]??0)*(1-(d["discount"]??0))))+(d["shipping"]??0)));
```

### Optimisations TurboFan & V8
- **Inline Caching** : V8 optimise l'accès répété aux propriétés de l'objet de données `d`.
- **Zéro surcoût d'arbre** : Une fois la fonction JavaScript générée, l'AST est déchargé de la mémoire. Chaque appel ultérieur s'exécute à la vitesse d'une fonction native JavaScript.
- **Résolution des variables** : L'opérateur de coalescence nulle `??` assure la valeur par défaut `0` lorsque la variable est absente (sauf en mode strict où un helper valide la présence des identifiants).

---

## 3. L'Interpréteur Fast VM (CSP-Safe)

L'interpréteur Fast VM (`mode: 'vm'`) évalue l'expression en parcourant directement l'AST par récursion sans jamais générer de code exécutable ni appeler `new Function`.

```typescript
// Principe de fonctionnement de l'interpréteur VM
function visit(node: ASTNode, data: DataType, options: ExecutorOptions): number | string {
  switch (node.type) {
    case 'Literal':
      return node.value;

    case 'Identifier': {
      const val = data[node.name];
      if (val === undefined && options.strict) {
        throw new VariableNotFoundError(node.name);
      }
      return val ?? 0;
    }

    case 'Binary': {
      // Les opérateurs && et || court-circuitent pour ne pas évaluer le membre droit inutilement
      if (node.op === '&&') {
        const left = visit(node.left, data, options);
        return left ? (visit(node.right, data, options) ? 1 : 0) : 0;
      }
      const left = visit(node.left, data, options);
      const right = visit(node.right, data, options);
      return applyBinaryOp(node.op, left, right);
    }

    case 'Conditional': {
      const cond = visit(node.test, data, options);
      return cond ? visit(node.consequent, data, options) : visit(node.alternate, data, options);
    }
  }
}
```

### Propriétés de la Fast VM :
- **100% CSP-Safe (Zéro-Eval)** : Aucun contournement des politiques de sécurité des navigateurs ou des runtimes serverless.
- **Court-circuit strict** : Pour les opérateurs logiques (`&&`, `||`) et le ternaire (`?:`), la branche non retenue n'est jamais visitée, évitant des calculs inutiles ou des erreurs de variables manquantes dans les branches inactives.

---

## 4. Le Mode Auto (`mode: 'auto'`)

Par défaut, SmartCal opère en mode automatique :
- Il vérifie dynamiquement à l'initialisation si `new Function` est autorisé via la fonction utilitaire `isJITAvailable()`.
- Si l'environnement autorise la génération de code, le mode JIT est sélectionné.
- Si une exception de sécurité CSP est interceptée, le moteur bascule silencieusement sur la Fast VM.

---

## 5. Synthèse Comparative

| Critère | Mode JIT (`'jit'`) | Mode VM (`'vm'`) | Mode Auto (`'auto'`) |
| :--- | :--- | :--- | :--- |
| **Mécanisme** | Traduction en JS natif + `new Function` | Parcours récursif d'AST | Détection dynamique de l'environnement |
| **CSP Compliance** | Nécessite `unsafe-eval` | **100% Conforme (Zéro-Eval)** | S'adapte automatiquement |
| **Débit d'évaluation** | Vitesse maximale (optimisé par TurboFan) | Élevé (sans compilation dynamique) | Le meilleur compromis selon le contexte |
| **Cas d'usage cibles** | Serveurs, Node.js, Bun, batchs analytiques | Extensions Chrome, Cloudflare Workers, banques | Bibliothèques universelles, composants front |

> Pour consulter les mesures de débit exactes et reproductibles sur votre machine, reportez-vous à la page [Mesures & Benchmarks](/internals/benchmarks).
