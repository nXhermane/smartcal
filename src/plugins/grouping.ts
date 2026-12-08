import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

export const groupingPlugin: SmartCalPlugin = {
  name: 'smartcal-grouping',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addSingleCharOp('('.charCodeAt(0), TokenKind.LParen);
    ctx.scanner.addSingleCharOp(')'.charCodeAt(0), TokenKind.RParen);

    ctx.parser.addNud(TokenKind.LParen, (_token, _parseExpr, parser) => {
      const expression = parser.parseExpression(0);
      parser.expect(TokenKind.RParen);
      return expression;
    });
  },
};
