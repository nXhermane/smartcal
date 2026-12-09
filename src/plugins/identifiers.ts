import type { ASTNodeDefinition } from '../ast/ast-extensions';
import { VariableNotFoundError } from '../errors/errors';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';
import type { EvaluationResult } from '../types';
import { isEvaluationResult } from '../types/value';

function isIdentifierStart(ch: number): boolean {
  return (ch >= 65 && ch <= 90) || (ch >= 97 && ch <= 122) || ch === 95 || ch >= 0x80;
}

function isIdentifierPart(ch: number): boolean {
  return (
    (ch >= 65 && ch <= 90) ||
    (ch >= 97 && ch <= 122) ||
    (ch >= 48 && ch <= 57) ||
    ch === 95 ||
    ch >= 0x80
  );
}

const identifierStartChars = [
  ...Array.from({ length: 26 }, (_, index) => 65 + index),
  ...Array.from({ length: 26 }, (_, index) => 97 + index),
  95,
];

const identifierNode: ASTNodeDefinition = {
  type: 'Identifier',
  children: () => [],
  variables: node => {
    const name = node.name as string;
    return name.startsWith('f_') ? [] : [name];
  },
  evaluateVM: (node, _visit, data, options) => {
    const name = node.name as string;
    if (Object.hasOwn(data, name)) {
      const value = data[name];
      return isEvaluationResult(value) ? value : 0;
    }
    if (options.strict) throw new VariableNotFoundError(name);
    return 0;
  },
  generateJIT: node => `__identifierValue(d,${JSON.stringify(node.name as string)})`,
};

function getIdentifierValue(
  data: Record<string, unknown>,
  name: string,
  strict: boolean,
): EvaluationResult {
  if (Object.hasOwn(data, name)) {
    const value = data[name];
    return isEvaluationResult(value) ? value : 0;
  }
  if (strict) throw new VariableNotFoundError(name);
  return 0;
}

export const identifiersPlugin: SmartCalPlugin = {
  name: 'smartcal-identifiers',
  install(ctx) {
    ctx.jit.addRuntimeHelper(
      '__identifierValue',
      options => (data: Record<string, unknown>, name: string) =>
        getIdentifierValue(data, name, options.strict ?? false),
    );

    ctx.scanner.addTokenHandler(
      (ch, src, pos, advance) => {
        if (!isIdentifierStart(ch)) return null;

        let end = pos + 1;
        while (end < src.length && isIdentifierPart(src.charCodeAt(end))) end++;
        advance(end - pos);
        return { kind: TokenKind.Identifier, value: src.slice(pos, end), start: pos };
      },
      { firstChars: identifierStartChars, includeNonAscii: true },
    );

    ctx.parser.addNud(TokenKind.Identifier, token => ({
      type: 'Identifier',
      name: token.value as string,
    }));
    ctx.ast.addNodeDefinition(identifierNode);
  },
};
