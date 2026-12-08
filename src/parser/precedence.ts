import { TokenKind } from '../scanner/token';

/**
 * Binding powers for built-in syntax operators. Operator plugins provide their
 * own binding powers through parser extensions.
 */
export const INFIX_BP: Partial<Record<TokenKind, number>> = {
  // Ternary
  [TokenKind.Question]: 2,

  // Postfix-style: function call `(` and index `[`
  [TokenKind.LParen]: 50,
  [TokenKind.LBracket]: 50,
  [TokenKind.Dot]: 50,
};

/**
 * Returns the infix binding power of `kind`, or `0` if it is not an infix
 * operator (i.e. it terminates the current expression).
 */
export function getInfixBP(kind: TokenKind): number {
  return INFIX_BP[kind] ?? 0;
}
