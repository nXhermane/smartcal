# API : `isValidExpression()`

Essaie de scanner et d’analyser une expression avec le profil global standard. La fonction n’évalue pas l’expression et retourne `false` au lieu de lever une erreur en cas d’échec du scan ou du parsing.

## Signature

```typescript
function isValidExpression(expression: string): boolean;
```

Une expression vide ou composée d’espaces retourne `false`. Le résultat indique seulement si le scanner et le parseur actuellement installés sur le moteur global acceptent le texte; il ne valide ni les données des variables, ni la disponibilité des fonctions à l’exécution, ni le résultat du calcul.

## Exemple

```typescript
import { isValidExpression } from 'smartcal';

isValidExpression('10 + 20'); // true
isValidExpression('age >= 18 ? "majeur" : "mineur"'); // true
isValidExpression('price *'); // false
isValidExpression(''); // false
```
