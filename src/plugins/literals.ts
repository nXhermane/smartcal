import type { ASTNodeDefinition } from '../ast/ast-extensions';
import { ScanError } from '../errors/errors';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const numberStartChars = Array.from({ length: 10 }, (_, index) => 48 + index);
const stringStartChars = [34, 39];

const literalNode: ASTNodeDefinition = {
  type: 'Literal',
  children: () => [],
  evaluateVM: node => node.value as number | string,
  generateJIT: node =>
    typeof node.value === 'string' ? JSON.stringify(node.value) : String(node.value),
};

export const literalsPlugin: SmartCalPlugin = {
  name: 'smartcal-literals',
  install(ctx) {
    ctx.scanner.addTokenHandler(
      (ch, src, pos, advance) => {
        if (ch < 48 || ch > 57) return null;

        let end = pos;
        while (end < src.length) {
          const code = src.charCodeAt(end);
          if ((code >= 48 && code <= 57) || code === 46) end++;
          else break;
        }

        advance(end - pos);
        return { kind: TokenKind.Number, value: Number(src.slice(pos, end)), start: pos };
      },
      { firstChars: numberStartChars },
    );

    ctx.scanner.addTokenHandler(
      (ch, src, pos, advance) => {
        if (ch !== 34 && ch !== 39) return null;

        let end = pos + 1;
        while (end < src.length && src.charCodeAt(end) !== ch) end++;
        if (end >= src.length) throw new ScanError('Unterminated string literal', src, pos);

        const value = src.slice(pos + 1, end);
        advance(end - pos + 1);
        return { kind: TokenKind.String, value, start: pos };
      },
      { firstChars: stringStartChars },
    );

    ctx.parser.addNud(TokenKind.Number, token => ({
      type: 'Literal',
      value: token.value as number,
    }));
    ctx.parser.addNud(TokenKind.String, token => ({
      type: 'Literal',
      value: token.value as string,
    }));
    ctx.ast.addNodeDefinition(literalNode);
  },
};
