# Syntaxe et opérateurs

Cette référence décrit le langage installé par les API globales. Une nouvelle instance `SmartCalEngine` n’a aucune syntaxe intégrée; installez les plugins nécessaires avant d’évaluer ces exemples.

## Priorité standard des opérateurs

Les lignes sont classées de la priorité la plus élevée à la plus faible. Le profil standard définit la négation unaire (`-`), mais pas le signe unaire `+`.

| Opérateur | Signification | Associativité | Exemple |
| :--- | :--- | :--- | :--- |
| Appels, accès membre, indexation | `f(x)`, `item.name`, `items[0]` | Gauche | `round(price * tax)` |
| Groupement | `( )` | — | `(2 + 3) * 4` |
| `^` | Puissance | Droite | `2 ^ 3 ^ 2` → `512` |
| `-` unaire | Négation | Préfixe | `-x`, `-(a + b)` |
| `*`, `/`, `%` | Multiplication, division, reste | Gauche | `10 % 3 * 2` |
| `+`, `-` | Addition, soustraction | Gauche | `10 + 5 - 2` |
| `<`, `<=`, `>`, `>=` | Comparaison relationnelle | Gauche | `age >= 18` |
| `==`, `!=` | Égalité et inégalité strictes | Gauche | `status == 'active'` |
| `&&` | ET logique avec court-circuit | Gauche | `a > 0 && b > 0` |
| `\|\|` | OU logique avec court-circuit | Gauche | `isAdmin \|\| isOwner` |
| `? :` | Expression conditionnelle | Droite | `score > 50 ? 1 : 0` |

Les comparaisons et opérateurs logiques renvoient le nombre `1` ou `0`. Pour `&&`, `||` et les expressions conditionnelles, seules les branches nécessaires sont évaluées.

## Littéraux et identifiants

### Nombres et chaînes

Le plugin de littéraux reconnaît les nombres entiers et décimaux, ainsi que les chaînes délimitées par des guillemets simples ou doubles correspondants. Le contenu d’une chaîne est lu tel quel; le tokenizer actuel ne décode pas les échappements avec barre oblique inverse.

```typescript
SmartCal('3.14159 * radius ^ 2', { radius: 5 });
SmartCal("user == 'John Doe' ? 'VIP' : 'Standard'", { user: 'John Doe' }); // 'VIP'
```

### Identifiants et caractères non ASCII

Un identifiant peut commencer par une lettre ASCII, `_` ou un caractère non ASCII; les chiffres sont également permis ensuite. Cette règle permissive accepte des noms chinois, mais ne valide pas les catégories Unicode complètes pour les identifiants.

```typescript
SmartCal('价格 * 数量', { 价格: 12, 数量: 3 }); // 36
```

## Tableaux et accès membre

Le profil standard inclut également les littéraux de tableaux et les accès avec `.` ou `[]`. Les littéraux de tableaux renvoient de vrais tableaux (éventuellement imbriqués) en mode JIT comme en VM.

```typescript
SmartCal('[items[0], items[1], title.length]', {
  items: [10, 15],
  title: 'Smart',
}); // [10, 15, 5]
```

## Conditionnels imbriqués

L’opérateur conditionnel est associatif à droite. Les parenthèses rendent les arbres de décision longs plus faciles à lire :

```typescript
const taxBracket = compile(
  'income < 10000 ? 0 : (income < 40000 ? 0.15 : (income < 100000 ? 0.30 : 0.45))',
);

taxBracket.evaluate({ income: 55000 }); // 0.3
```
