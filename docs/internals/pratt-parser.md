# Scanner & Pratt Parser

SmartCal transforme une chaîne de caractères en un Arbre de Syntaxe Abstraite (AST) grâce à deux composants complémentaires : un **Scanner sans allocation** et un **Pratt Parser linéaire**.

---

## 1. Scanner Zéro-Allocation

Le rôle du scanner (ou analyseur lexical) est de parcourir l'expression source et de la découper en un flux de jetons (`Token`), chacun doté d'une catégorie syntaxique (`TokenKind`), d'une valeur et de sa position d'origine.

```typescript
export interface Token {
  readonly kind: TokenKind;
  readonly value: string | number;
  readonly start: number;
}
```

### Principes de conception :
- **Curseur mémoire direct** : Le scanner parcourt la chaîne caractère par caractère via `charCodeAt()`. Il n'utilise jamais d'expressions régulières globales ni de `.split()`.
- **Détection rapide des opérateurs doubles** : Les opérateurs à deux caractères (`<=`, `>=`, `==`, `!=`, `&&`, `||`) sont détectés par comparaison immédiate du caractère courant et du caractère suivant (via encodage 16 bits `(c1 << 8) | c2`), sans allouer de sous-chaînes.
- **Support des chaînes et de l'Unicode** : Prise en charge complète des littéraux entre guillemets (`"texte"` ou `'texte'`) et des identifiants contenant des caractères Unicode (`U+0080` à `U+FFFF`).

---

## 2. Le Pratt Parser (Top-Down Operator Precedence)

Introduit par Vaughan Pratt en 1973, le Pratt Parser résout l'analyse syntaxique en associant les règles de précédence directement aux **tokens** plutôt qu'à une grammaire formelle rigide.

Il surpasse l'algorithme traditionnel Shunting-Yard grâce à :
- Une gestion naturelle des **opérateurs unaires et préfixes** sans état intermédiaire complexe.
- Le support sans ambiguïté des **opérateurs associatifs à droite** (comme la puissance `^`).
- La prise en charge fluide des **opérateurs ternaires imbriqués** (`a ? b : c ? d : e`).

Le parser s'articule autour de deux fonctions fondamentales :

### NUD (*Null Denotation*) — Position Préfixe
La méthode `nud(token)` est appelée lorsqu'un token apparaît en **début d'expression** ou juste après un opérateur :
- **Nombres et chaînes** : produit un nœud `Literal`.
- **Identifiants** : produit un nœud `Identifier`.
- **Signe moins `-` unaire** : consomme l'opérande droite avec une forte priorité pour produire un nœud `Unary`.
- **Parenthèse ouvrante `(`** : évalue l'expression intérieure avec une priorité nulle `0`, puis consomme la parenthèse fermante `)`.
- **Crochet ouvrant `[`** : parse une liste d'expressions séparées par des virgules pour produire un `ArrayLiteral`.

### LED (*Left Denotation*) — Position Infixe ou Postfixe
La méthode `led(token, left)` est appelée lorsqu'un token apparaît **après une expression existante** (`left`) :
- **Opérateurs binaires arithmétiques et logiques** (`+`, `*`, `&&`...) : consomme l'opérande droite et produit un nœud `Binary`.
- **Opérateur ternaire `?`** : consomme l'expression conséquente, vérifie la présence du séparateur obligatoire `:`, puis consomme l'expression alternative pour produire un nœud `Conditional`.
- **Parenthèse ouvrante `(`** suivant un identifiant : parse les arguments pour produire un nœud `FunctionCall`.
- **Crochet ouvrant `[`** ou **Point `.`** : parse l'index ou la propriété pour produire un nœud `MemberExpression`.

---

## 3. Binding Power (Force de Liaison)

La force de liaison (*Binding Power* ou BP) détermine avec quelle force un opérateur attire les opérandes situés autour de lui. Plus le nombre est élevé, plus l'opérateur lie fortement.

Tableau des priorités infixes dans SmartCal :

| Opérateur | TokenKind | Binding Power (BP) | Associativité |
| :--- | :--- | :--- | :--- |
| `?` (Ternaire) | `Question` | `2` | **Droite** (`BP - 1`) |
| `\|\|` (OU logique) | `Or` | `4` | Gauche |
| `&&` (ET logique) | `And` | `6` | Gauche |
| `==`, `!=` (Égalité) | `Eq`, `NotEq` | `8` | Gauche |
| `<`, `>`, `<=`, `>=` (Comparaison) | `Lt`, `Gt`, `LtEq`, `GtEq` | `10` | Gauche |
| `+`, `-` (Addition, Soustraction) | `Plus`, `Minus` | `20` | Gauche |
| `*`, `/`, `%` (Multiplication, Division, Modulo) | `Star`, `Slash`, `Percent` | `30` | Gauche |
| `^` (Puissance) | `Caret` | `40` | **Droite** (`BP - 1`) |
| `(`, `[`, `.` (Appel, Index, Propriété) | `LParen`, `LBracket`, `Dot` | `50` | Gauche |

Un token non répertorié dans cette table (ou marquant la fin comme `,`, `)` ou `EOF`) possède un BP implicite de `0`, ce qui interrompt la boucle de liaison.

---

## 4. L'Algorithme de Parsing Pas à Pas

Le cœur du parser réside dans une boucle récursive simple :

```typescript
parseExpression(minBP = 0): ASTNode {
  // 1. Position préfixe : NUD
  let token = this.scanner.next();
  let left = this.nud(token);

  // 2. Tant que le prochain token lie plus fort que le contexte actuel
  while (this.getInfixBP(this.scanner.peek().kind) > minBP) {
    token = this.scanner.next();
    // 3. Position infixe : LED
    left = this.led(token, left);
  }

  return left;
}
```

### Exemple de résolution : `2 + 3 * 4`
1. `minBP = 0` :
   - `nud(2)` renvoie `Literal(2)`.
   - Prochain token : `+` (`BP = 20 > 0`). On avance.
   - `led('+', Literal(2))` est appelé :
     - Pour l'addition (associative à gauche), on appelle récursivement `parseExpression(20)` pour obtenir le membre droit.
2. Dans l'appel récursif `minBP = 20` :
   - `nud(3)` renvoie `Literal(3)`.
   - Prochain token : `*` (`BP = 30 > 20`). On avance.
   - `led('*', Literal(3))` est appelé :
     - On appelle récursivement `parseExpression(30)`.
     - `nud(4)` renvoie `Literal(4)`.
     - Prochain token : `EOF` (`BP = 0 <= 30`), l'appel se termine et renvoie `Binary('*', 3, 4)`.
3. Le membre droit de l'addition reçoit `Binary('*', 3, 4)`.
4. L'AST final produit est `Binary('+', 2, Binary('*', 3, 4))`.

Cette méthode garantit une complexité strictement linéaire **$O(N)$** par rapport au nombre de tokens, avec une pile d'appels proportionnelle à la profondeur des opérateurs.
