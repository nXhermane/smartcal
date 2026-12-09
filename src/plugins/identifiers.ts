import type { ASTNodeDefinition } from '../ast/ast-extensions';
import { VariableNotFoundError } from '../errors/index';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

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
    if (name in data) {
      const value = data[name];
      if (typeof value === 'number' || typeof value === 'string' || Array.isArray(value)) {
        return value;
      }
      return 0;
    }
    if (options.strict) throw new VariableNotFoundError(name);
    return 0;
  },
  generateJIT: (node, _compile, options) => {
    const name = JSON.stringify(node.name as string);
    if (options.strict) return `(Object.hasOwn(d,${name})?d[${name}]:__onMissing(${name}))`;
    return `(d[${name}]??0)`;
  },
};

export const identifiersPlugin: SmartCalPlugin = {
  name: 'smartcal-identifiers',
  install(ctx) {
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
