import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import { JITError, ParseError, VMError } from '../errors/index';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';
import type { EvaluationResult } from '../types';

const functionCallNode: ASTNodeDefinition = {
  type: 'FunctionCall',
  children: node => node.args as ASTNode[],
  evaluateVM: (node, visit, data, _options, context) => {
    const name = node.name as string;
    const fn = context.functions?.get(name);
    if (!fn) throw new VMError(`Unknown function: "${name}"`);
    const args = (node.args as ASTNode[]).map(arg => visit(arg, data)) as EvaluationResult[];
    return fn(...args);
  },
  generateJIT: (node, compile, _options, context) => {
    const name = (node.name as string).toLowerCase();
    if (!context.functions?.has(name)) throw new JITError(`Unknown function: "${node.name}"`);
    context.useFunction(name);
    const args = (node.args as ASTNode[]).map(arg => compile(arg)).join(',');
    return `(__registry[${JSON.stringify(name)}](${args}))`;
  },
};

export const functionCallsPlugin: SmartCalPlugin = {
  name: 'smartcal-function-calls',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addSingleCharOp('('.charCodeAt(0), TokenKind.LParen);
    ctx.scanner.addSingleCharOp(')'.charCodeAt(0), TokenKind.RParen);
    ctx.scanner.addSingleCharOp(','.charCodeAt(0), TokenKind.Comma);
    ctx.parser.addLed(TokenKind.LParen, 50, (token, left, parseExpr, parser) => {
      if (left.type !== 'Identifier') {
        throw new ParseError('Cannot call non-identifier expression', token);
      }

      const args: ASTNode[] = [];
      if (parser.peek().kind === TokenKind.RParen) {
        parser.consume();
      } else {
        args.push(parseExpr(0));
        while (parser.peek().kind === TokenKind.Comma) {
          parser.consume();
          args.push(parseExpr(0));
        }
        parser.expect(TokenKind.RParen);
      }

      return { type: 'FunctionCall', name: (left as { name: string }).name, args };
    });
    ctx.ast.addNodeDefinition(functionCallNode);
  },
};
