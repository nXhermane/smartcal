import { TokenKind } from '../scanner/token';

/**
 * Binding powers for syntax still handled by the parser core. Plugins provide
 * language operator binding powers through parser extensions.
 */
export const INFIX_BP: Partial<Record<TokenKind, number>> = {};

/**
 * Returns the infix binding power of `kind`, or `0` if it is not an infix
 * operator (i.e. it terminates the current expression).
 */
export function getInfixBP(kind: TokenKind): number {
  return INFIX_BP[kind] ?? 0;
}
