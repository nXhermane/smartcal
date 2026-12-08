import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const arrayLiteralNode: ASTNodeDefinition = {
  type: 'ArrayLiteral',
  children: node => node.elements as ASTNode[],
  generateJIT: (node, compile) => {
    const elements = (node.elements as unknown[]).map(e => compile(e));
    return `[${elements.join(',')}]`;
  },
  evaluateVM: (node, visit, data) => (node.elements as unknown[]).map(e => visit(e, data)),
};

export const arrayLiteralsPlugin: SmartCalPlugin = {
  name: 'smartcal-array-literals',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addSingleCharOp('['.charCodeAt(0), TokenKind.LBracket);
    ctx.scanner.addSingleCharOp(']'.charCodeAt(0), TokenKind.RBracket);
    ctx.scanner.addSingleCharOp(','.charCodeAt(0), TokenKind.Comma);

    ctx.parser.addNud(TokenKind.LBracket, (_token, parseExpr, parser) => {
      const elements: ASTNode[] = [];
      if (parser.peek().kind === TokenKind.RBracket) {
        parser.consume();
        return { type: 'ArrayLiteral', elements };
      }

      elements.push(parseExpr(0));
      while (parser.peek().kind === TokenKind.Comma) {
        parser.consume();
        elements.push(parseExpr(0));
      }
      parser.expect(TokenKind.RBracket);
      return { type: 'ArrayLiteral', elements };
    });
    ctx.ast.addNodeDefinition(arrayLiteralNode);
  },
};
