# API : `extractVariables()`

Analyse une expression avec le profil global standard et retourne les noms de variables référencés par son AST. Le plugin standard des identifiants exclut les noms commençant par `f_`, conventionnellement réservés aux sous-formules compilées.

## Signature

```typescript
function extractVariables(expression: string): string[];
```

L’ordre suit le parcours de l’AST et chaque nom n’est retourné qu’une fois. Les nœuds définis par des plugins peuvent fournir leurs propres variables et enfants dans leur définition AST.

## Erreurs

Contrairement à `SmartCal()` et `compile()`, cette fonction n’enveloppe pas les erreurs du parseur :

- `ScanError` pour un caractère non reconnu ou une chaîne non terminée.
- `ParseError` pour une syntaxe invalide.

## Exemple

```typescript
import { extractVariables } from 'smartcal';

extractVariables('price + tax'); // ['price', 'tax']
extractVariables('f_total + price'); // ['price']
extractVariables('(price * 2) + tax'); // ['price', 'tax']
```