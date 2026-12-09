import type { ASTNodeDefinition } from '../ast/ast-extensions';
import type { ASTNode } from '../ast/nodes';
import { ParseError, UnsupportedValueError, VariableNotFoundError } from '../errors/errors';
import type { SmartCalPlugin } from '../plugin/types';
import { TokenKind } from '../scanner/token';
import type { EvaluationResult, ExecutorOptions } from '../types';
import { isEvaluationResult } from '../types/value';

function getMemberValue(
  object: unknown,
  property: unknown,
  missingName: string,
  options: ExecutorOptions,
): EvaluationResult {
  if (!isEvaluationResult(object)) {
    if (options.strict) throw new VariableNotFoundError(missingName);
    return 0;
  }

  const target = Object(object);
  const key = property as PropertyKey;
  if (!Object.hasOwn(target, key)) {
    if (options.strict) throw new VariableNotFoundError(missingName);
    return 0;
  }

  const value = Reflect.get(target, key);
  if (value === undefined) {
    if (options.strict) throw new VariableNotFoundError(missingName);
    return 0;
  }
  if (!isEvaluationResult(value)) {
    const valueType = value === null ? 'null' : typeof value;
    throw new UnsupportedValueError(missingName, valueType);
  }
  return value;
}

const memberExpressionNode: ASTNodeDefinition = {
  type: 'MemberExpression',
  children: node =>
    node.computed ? ([node.object, node.property] as ASTNode[]) : [node.object as ASTNode],
  generateJIT: (node, compile) => {
    const obj = compile(node.object);
    const computed = node.computed as boolean;
    const prop = computed
      ? compile(node.property)
      : JSON.stringify((node.property as { name: string }).name);
    const varName = computed ? prop : JSON.stringify((node.property as { name: string }).name);
    return `__memberAccess(${obj},${prop},${varName})`;
  },
  evaluateVM: (node, visit, data, options) => {
    const obj = visit(node.object, data);
    const computed = node.computed as boolean;
    const prop = computed ? visit(node.property, data) : (node.property as { name: string }).name;
    return getMemberValue(obj, prop, String(prop), options);
  },
};

export const memberAccessPlugin: SmartCalPlugin = {
  name: 'smartcal-member-access',
  install(ctx) {
    ctx.jit.addRuntimeHelper(
      '__memberAccess',
      options => (object: unknown, property: unknown, missingName: unknown) =>
        getMemberValue(object, property, String(missingName), options),
    );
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
