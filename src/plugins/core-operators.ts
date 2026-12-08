import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const leftAssociativeOperators: Array<[TokenKind, number]> = [
  [TokenKind.Or, 4],
  [TokenKind.And, 6],
  [TokenKind.Eq, 8],
  [TokenKind.NotEq, 8],
  [TokenKind.Lt, 10],
  [TokenKind.Gt, 10],
  [TokenKind.LtEq, 10],
  [TokenKind.GtEq, 10],
  [TokenKind.Plus, 20],
  [TokenKind.Minus, 20],
  [TokenKind.Star, 30],
  [TokenKind.Slash, 30],
  [TokenKind.Percent, 30],
];
const singleCharacterOperators: Array<[string, TokenKind]> = [
  ['+', TokenKind.Plus],
  ['-', TokenKind.Minus],
  ['*', TokenKind.Star],
  ['/', TokenKind.Slash],
  ['%', TokenKind.Percent],
  ['^', TokenKind.Caret],
  ['<', TokenKind.Lt],
  ['>', TokenKind.Gt],
];
const twoCharacterOperators: Array<[string, TokenKind]> = [
  ['<=', TokenKind.LtEq],
  ['>=', TokenKind.GtEq],
  ['==', TokenKind.Eq],
  ['!=', TokenKind.NotEq],
  ['&&', TokenKind.And],
  ['||', TokenKind.Or],
];
const unaryNode: ASTNodeDefinition = {
  type: 'Unary',
  children: node => [node.operand as ASTNode],
  evaluateVM: (node, _visit, data, _options, context) =>
    context.unary(node.op as string, node.operand as ASTNode, data),
  generateJIT: (node, _compile, _options, context) =>
    context.unary(node.op as string, node.operand as ASTNode),
};
const binaryNode: ASTNodeDefinition = {
  type: 'Binary',
  children: node => [node.left as ASTNode, node.right as ASTNode],
  evaluateVM: (node, _visit, data, _options, context) =>
    context.binary(node.op as string, node.left as ASTNode, node.right as ASTNode, data),
  generateJIT: (node, _compile, _options, context) =>
    context.binary(node.op as string, node.left as ASTNode, node.right as ASTNode),
};

export const coreOperatorsPlugin: SmartCalPlugin = {
  name: 'smartcal-core-operators',
  version: '2.0.0',
  install(ctx) {
    for (const [operator, kind] of singleCharacterOperators) {
      ctx.scanner.addSingleCharOp(operator.charCodeAt(0), kind);
    }
    for (const [operator, kind] of twoCharacterOperators) {
      ctx.scanner.addTwoCharOp(operator.charCodeAt(0), operator.charCodeAt(1), kind);
    }
    ctx.parser.addNud(TokenKind.Minus, (_op, parseExpr) => ({
      type: 'Unary',
      op: '-',
      operand: parseExpr(35),
    }));

    for (const [kind, bp] of leftAssociativeOperators) {
      ctx.parser.addLed(kind, bp, (op, left, parseExpr) => ({
        type: 'Binary',
        op: op.value as string,
        left,
        right: parseExpr(bp),
      }));
    }

    ctx.parser.addLed(TokenKind.Caret, 40, (op, left, parseExpr) => ({
      type: 'Binary',
      op: op.value as string,
      left,
      right: parseExpr(39),
    }));

    ctx.jit.addBinaryOp('+', (l, r) => `((${l})+(${r}))`);
    ctx.jit.addBinaryOp('-', (l, r) => `((${l})-(${r}))`);
    ctx.jit.addBinaryOp('*', (l, r) => `((${l})*(${r}))`);
    ctx.jit.addBinaryOp('/', (l, r) => `((${l})/(${r}))`);
    ctx.jit.addBinaryOp('%', (l, r) => `((${l})%(${r}))`);
    ctx.jit.addBinaryOp('^', (l, r) => `Math.pow((${l}),(${r}))`);
    ctx.jit.addBinaryOp('==', (l, r) => `((${l})===(${r})?1:0)`);
    ctx.jit.addBinaryOp('!=', (l, r) => `((${l})!==(${r})?1:0)`);
    ctx.jit.addBinaryOp('<', (l, r) => `((${l})<(${r})?1:0)`);
    ctx.jit.addBinaryOp('>', (l, r) => `((${l})>(${r})?1:0)`);
    ctx.jit.addBinaryOp('<=', (l, r) => `((${l})<=(${r})?1:0)`);
    ctx.jit.addBinaryOp('>=', (l, r) => `((${l})>=(${r})?1:0)`);
    ctx.jit.addBinaryOp('&&', (l, r) => `((${l})&&(${r})?1:0)`);
    ctx.jit.addBinaryOp('||', (l, r) => `((${l})||(${r})?1:0)`);
    ctx.jit.addUnaryOp('-', operand => `(-(${operand}))`);

    ctx.vm.addBinaryOp('+', (l, r) => (l as number) + (r as number));
    ctx.vm.addBinaryOp('-', (l, r) => (l as number) - (r as number));
    ctx.vm.addBinaryOp('*', (l, r) => (l as number) * (r as number));
    ctx.vm.addBinaryOp('/', (l, r) => (l as number) / (r as number));
    ctx.vm.addBinaryOp('%', (l, r) => (l as number) % (r as number));
    ctx.vm.addBinaryOp('^', (l, r) => (l as number) ** (r as number));
    ctx.vm.addBinaryOp('==', (l, r) => (l === r ? 1 : 0));
    ctx.vm.addBinaryOp('!=', (l, r) => (l !== r ? 1 : 0));
    ctx.vm.addBinaryOp('<', (l, r) => ((l as number) < (r as number) ? 1 : 0));
    ctx.vm.addBinaryOp('>', (l, r) => ((l as number) > (r as number) ? 1 : 0));
    ctx.vm.addBinaryOp('<=', (l, r) => ((l as number) <= (r as number) ? 1 : 0));
    ctx.vm.addBinaryOp('>=', (l, r) => ((l as number) >= (r as number) ? 1 : 0));
    ctx.vm.addUnaryOp('-', operand => -(operand as number));
    ctx.vm.addLazyBinaryOp('&&', (left, right, evaluate) => {
      const l = evaluate(left);
      if (!l) return 0;
      return evaluate(right) ? 1 : 0;
    });

    ctx.vm.addLazyBinaryOp('||', (left, right, evaluate) => {
      const l = evaluate(left);
      if (l) return 1;
      return evaluate(right) ? 1 : 0;
    });

    ctx.ast.addNodeDefinition(unaryNode);
    ctx.ast.addNodeDefinition(binaryNode);
  },
};
