import type { ASTNodeDefinition } from '../ast/ast-extensions';
import { ScanError } from '../errors/index';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const literalNode: ASTNodeDefinition = {
  type: 'Literal',
  children: () => [],
  evaluateVM: node => node.value as number | string,
  generateJIT: node =>
    typeof node.value === 'string' ? JSON.stringify(node.value) : String(node.value),
};

export const literalsPlugin: SmartCalPlugin = {
  name: 'smartcal-literals',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addTokenHandler((ch, src, pos, advance) => {
      if (ch < 48 || ch > 57) return null;

      let end = pos;
      while (end < src.length) {
        const code = src.charCodeAt(end);
        if ((code >= 48 && code <= 57) || code === 46) end++;
        else break;
      }

      advance(end - pos);
      return { kind: TokenKind.Number, value: Number(src.slice(pos, end)), start: pos };
    });

    ctx.scanner.addTokenHandler((ch, src, pos, advance) => {
      if (ch !== 34 && ch !== 39) return null;

      let end = pos + 1;
      while (end < src.length && src.charCodeAt(end) !== ch) end++;
      if (end >= src.length) throw new ScanError('Unterminated string literal', src, pos);

      const value = src.slice(pos + 1, end);
      advance(end - pos + 1);
      return { kind: TokenKind.String, value, start: pos };
    });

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
