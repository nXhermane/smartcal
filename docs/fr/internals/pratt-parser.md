# Scanner et parseur Pratt

SmartCal possède un scanner générique et un parseur Pratt. Aucun des deux ne contient le vocabulaire standard des expressions : les plugins enregistrent les tokenizers, les identités de tokens, les règles de préfixe/infixe et les priorités.

## Scanner

Le scanner parcourt le texte source, ignore les espaces, reconnaît EOF et essaie les handlers enregistrés. Il produit des objets `Token`; `scanTokens()` construit et retourne aussi un `Token[]`. Ce n’est donc pas un scanner sans allocation.

```typescript
type TokenKindId = number | string;

interface Token {
  readonly kind: TokenKindId;
  readonly value: string | number;
  readonly start: number;
}
```

Les plugins peuvent enregistrer des handlers génériques ou des tokens d’un ou deux caractères. Un index facultatif du premier caractère permet au scanner d’ignorer les handlers incompatibles avec le caractère courant. Si aucun handler ne reconnaît un caractère non blanc, le scanner lève `ScanError`.

Les nombres, chaînes, identifiants, signes de ponctuation et opérateurs sont reconnus par les plugins standards. Les identifiants acceptent les caractères non ASCII de manière permissive, sans validation complète des catégories Unicode. Les tokenizers de chaînes retirent les guillemets, mais ne décodent pas les échappements avec barre oblique inverse.

## Parseur Pratt générique

Le parseur consomme un lecteur de tokens et des `ParserExtensions` enregistrées. Pour chaque token, un handler préfixe/NUD analyse un début d’expression; un handler infixe/postfixe/LED prolonge l’expression déjà analysée. Chaque règle LED contient une force de liaison (*binding power*) et reçoit un contexte contrôlé donnant accès à `peek`, `consume`, `expect` et aux appels récursifs à `parseExpression`.

```mermaid
flowchart LR
    S["Source"] --> T["Handlers de tokens des plugins"]
    T --> R["Parseur Pratt générique"]
    P["Règles NUD / LED et priorités des plugins"] --> R
    R --> A["Nœuds AST extensibles"]
```

Le langage standard utilise les priorités infixes suivantes; elles appartiennent aux plugins concernés, pas au cœur du parseur :

| Opérateur | Force de liaison | Associativité |
| :--- | :--- | :--- |
| `?` | `2` | Droite |
| `\|\|` | `4` | Gauche |
| `&&` | `6` | Gauche |
| `==`, `!=` | `8` | Gauche |
| `<`, `>`, `<=`, `>=` | `10` | Gauche |
| `+`, `-` | `20` | Gauche |
| `*`, `/`, `%` | `30` | Gauche |
| `^` | `40` | Droite |
| Appels, indexation, accès membre | `50` | Gauche |

Les plugins de littéraux, identifiants, groupement, tableaux, appels, accès membre, conditionnels et opérateurs enregistrent leurs propres règles de préfixe et d’infixe. Consultez la [syntaxe standard](/fr/guide/syntax-and-operators) et l’[architecture des plugins](/fr/internals/plugins-architecture) pour les contrats et la liste des plugins.
