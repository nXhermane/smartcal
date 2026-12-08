import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const conditionalNode: ASTNodeDefinition = {
  type: 'Conditional',
  children: node => [node.test, node.consequent, node.alternate] as ASTNode[],
  evaluateVM: (node, visit, data) => {
    const test = visit(node.test, data);
    return test ? visit(node.consequent, data) : visit(node.alternate, data);
  },
  generateJIT: (node, compile) =>
    `((${compile(node.test)})?(${compile(node.consequent)}):(${compile(node.alternate)}))`,
};

export const conditionalsPlugin: SmartCalPlugin = {
  name: 'smartcal-conditionals',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addSingleCharOp('?'.charCodeAt(0), TokenKind.Question);
    ctx.scanner.addSingleCharOp(':'.charCodeAt(0), TokenKind.Colon);
    ctx.parser.addLed(TokenKind.Question, 2, (_token, test, parseExpr, parser) => {
      const consequent = parseExpr(0);
      parser.expect(TokenKind.Colon);
      const alternate = parseExpr(1);
      return { type: 'Conditional', test, consequent, alternate };
    });
    ctx.ast.addNodeDefinition(conditionalNode);
  },
};
