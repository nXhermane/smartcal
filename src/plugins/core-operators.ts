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

export const coreOperatorsPlugin: SmartCalPlugin = {
  name: 'smartcal-core-operators',
  version: '2.0.0',
  install(ctx) {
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
  },
};
