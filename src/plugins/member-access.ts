import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import { ParseError, VariableNotFoundError } from '../errors/index';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';

const memberExpressionNode: ASTNodeDefinition = {
  type: 'MemberExpression',
  children: node =>
    node.computed ? ([node.object, node.property] as ASTNode[]) : [node.object as ASTNode],
  generateJIT: (node, compile, options) => {
    const obj = compile(node.object);
    const computed = node.computed as boolean;
    const prop = computed
      ? compile(node.property)
      : JSON.stringify((node.property as { name: string }).name);
    if (options.strict) {
      const varName = computed ? prop : JSON.stringify((node.property as { name: string }).name);
      return `(Object.hasOwn(${obj},${prop})?${obj}[${prop}]:__onMissing(${varName}))`;
    }
    return `(${obj}[${prop}]??0)`;
  },
  evaluateVM: (node, visit, data, options) => {
    const obj = visit(node.object, data);
    const computed = node.computed as boolean;
    const prop = computed ? visit(node.property, data) : (node.property as { name: string }).name;
    const container = obj as unknown as Record<string | number, unknown>;
    const value = container[prop as string | number];
    if (value === undefined) {
      if (options.strict) throw new VariableNotFoundError(String(prop));
      return 0;
    }
    return typeof value === 'number' || typeof value === 'string' || Array.isArray(value)
      ? value
      : 0;
  },
};

export const memberAccessPlugin: SmartCalPlugin = {
  name: 'smartcal-member-access',
  version: '2.0.0',
  install(ctx) {
    ctx.scanner.addSingleCharOp('['.charCodeAt(0), TokenKind.LBracket);
    ctx.scanner.addSingleCharOp(']'.charCodeAt(0), TokenKind.RBracket);
    ctx.scanner.addSingleCharOp('.'.charCodeAt(0), TokenKind.Dot);

    ctx.parser.addLed(TokenKind.LBracket, 50, (_token, object, parseExpr, parser) => {
      const property = parseExpr(0);
      parser.expect(TokenKind.RBracket);
      return { type: 'MemberExpression', object, property, computed: true };
    });
    ctx.parser.addLed(TokenKind.Dot, 50, (_token, object, _parseExpr, parser) => {
      const propertyToken = parser.consume();
      if (propertyToken.kind !== TokenKind.Identifier) {
        throw new ParseError(
          `Expected property name after "." but got "${propertyToken.value}"`,
          propertyToken,
        );
      }
      const property: ASTNode = { type: 'Identifier', name: propertyToken.value as string };
      return { type: 'MemberExpression', object, property, computed: false };
    });
    ctx.ast.addNodeDefinition(memberExpressionNode);
  },
};
