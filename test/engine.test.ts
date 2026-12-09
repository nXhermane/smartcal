import { describe, expect, it } from 'vitest';
import type { ASTNode } from '../src/ast/nodes';
import { SmartCalEngine } from '../src/engine';
import {
  ASTTraversalError,
  InvalidRuntimeHelperError,
  PluginRegistrationError,
} from '../src/errors/errors';
import { globalEngine } from '../src/global-engine';
import { arrayLiteralsPlugin } from '../src/plugins/array-literals';
import { conditionalsPlugin } from '../src/plugins/conditionals';
import { coreFunctionsPlugin } from '../src/plugins/core-functions';
import { coreOperatorsPlugin } from '../src/plugins/core-operators';
import { formulaResolverPlugin } from '../src/plugins/formula-resolver';
import { functionCallsPlugin } from '../src/plugins/function-calls';
import { groupingPlugin } from '../src/plugins/grouping';
import { identifiersPlugin } from '../src/plugins/identifiers';
import { literalsPlugin } from '../src/plugins/literals';
import { memberAccessPlugin } from '../src/plugins/member-access';
import { FunctionRegistry } from '../src/registry/function-registry';
import { TokenKind } from '../src/scanner/token';

function engineWithAtoms(): SmartCalEngine {
  return new SmartCalEngine().use(literalsPlugin).use(identifiersPlugin).use(groupingPlugin);
}

describe('SmartCalEngine', () => {
  it('does not recognize language atoms or arithmetic without plugins', () => {
    const engine = new SmartCalEngine();
    expect(() => engine.evaluate('42')).toThrow();
    expect(() => engine.evaluate('"text"')).toThrow();
    expect(() => engine.evaluate('price')).toThrow();
    expect(() => engine.evaluate('(42)')).toThrow();
    expect(() => engine.evaluate('2 + 3')).toThrow();
    expect(() => engine.evaluate('-3')).toThrow();
  });

  it('does not recognize operator or conditional syntax without their plugins', () => {
    const atoms = engineWithAtoms();
    expect(() => atoms.evaluate('1 + 2')).toThrow();
    expect(() => atoms.evaluate('1 ? 2 : 3')).toThrow();
  });

  it('does not recognize function calls without the function-calls plugin', () => {
    expect(() => engineWithAtoms().evaluate('f(1)')).toThrow();
  });

  it('does not install standard math functions without the core-functions plugin', () => {
    expect(() => engineWithAtoms().use(functionCallsPlugin).evaluate('sqrt(16)')).toThrow();
  });

  it('keeps static custom functions on the global profile only', () => {
    FunctionRegistry.register('globalOnlyFunction', () => 42);
    try {
      const isolated = engineWithAtoms().use(functionCallsPlugin);
      expect(() => isolated.evaluate('globalOnlyFunction()')).toThrow();
      expect(globalEngine.evaluate('globalOnlyFunction()')).toBe(42);
    } finally {
      FunctionRegistry.unregister('globalOnlyFunction');
    }
  });

  it('evaluates a simple expression', () => {
    const engine = engineWithAtoms().use(coreOperatorsPlugin);
    expect(engine.evaluate('2 + 3')).toBe(5);
  });

  it('use() is idempotent', () => {
    const engine = new SmartCalEngine().use(coreOperatorsPlugin);
    engine.use(coreOperatorsPlugin);
    expect(engine.listPlugins()).toHaveLength(1);
  });

  it('two instances are isolated', () => {
    const e1 = engineWithAtoms()
      .use(functionCallsPlugin)
      .use({
        name: 'custom',
        install(ctx) {
          ctx.functions.register('double', x => (x as number) * 2);
        },
      });
    const e2 = new SmartCalEngine();
    expect(e1.evaluate('double(5)', {}, { strict: true })).toBe(10);
    expect(() => e2.evaluate('double(5)', {}, { strict: true })).toThrow();
  });

  it('beforeScan hook rewrites the source', () => {
    const engine = engineWithAtoms().use(coreOperatorsPlugin).use(coreFunctionsPlugin);
    engine.use({
      name: 'alias',
      install(ctx) {
        ctx.hooks.beforeScan(src => src.replace(/PI/g, '3.14159'));
      },
    });
    expect(engine.evaluate('PI * 2')).toBeCloseTo(6.28318, 4);
  });

  it('afterEval hook post-processes the result', () => {
    const engine = engineWithAtoms().use(coreOperatorsPlugin);
    engine.use({
      name: 'rounder',
      install(ctx) {
        ctx.hooks.afterEval(r => Math.round(r as number));
      },
    });
    expect(engine.evaluate('1 / 3')).toBe(0);
  });

  it('compile() parses once and reuses the executor', () => {
    const engine = engineWithAtoms().use(coreOperatorsPlugin);
    const expr = engine.compile('price * qty');
    expect(expr.evaluate({ price: 10, qty: 3 })).toBe(30);
    expect(expr.evaluate({ price: 5, qty: 4 })).toBe(20);
  });

  it('full default stack evaluates simple expressions', () => {
    const engine = engineWithAtoms()
      .use(coreOperatorsPlugin)
      .use(conditionalsPlugin)
      .use(functionCallsPlugin)
      .use(coreFunctionsPlugin)
      .use(memberAccessPlugin)
      .use(arrayLiteralsPlugin)
      .use(formulaResolverPlugin);
    expect(engine.evaluate('a + b', { a: 2, b: 3 })).toBe(5);
    expect(engine.listPlugins()).toHaveLength(10);
  });
});

describe('Custom plugin', () => {
  it('uses typed errors for missing definitions and conflicting registrations', () => {
    const engine = new SmartCalEngine();
    expect(() => engine.extractVariables({ type: 'UnregisteredNode' })).toThrow(ASTTraversalError);

    const first = {
      name: 'first-token',
      install(ctx: { scanner: { addSingleCharOp(ch: number, kind: string): void } }) {
        ctx.scanner.addSingleCharOp('!'.charCodeAt(0), 'first-token');
      },
    };
    const second = {
      name: 'second-token',
      install(ctx: { scanner: { addSingleCharOp(ch: number, kind: string): void } }) {
        ctx.scanner.addSingleCharOp('!'.charCodeAt(0), 'second-token');
      },
    };
    expect(() => engine.use(first).use(second)).toThrow(PluginRegistrationError);

    expect(() =>
      engine.use({
        name: 'invalid-helper',
        install(ctx) {
          ctx.jit.addRuntimeHelper('not-valid', () => null);
        },
      }),
    ).toThrow(InvalidRuntimeHelperError);
  });

  it('can define a token, Pratt rule and complete AST node handlers', () => {
    const engine = engineWithAtoms().use({
      name: 'test-double-node',
      install(ctx) {
        const doublePrefix = 'test.double-prefix';
        ctx.scanner.addTokenHandler((ch, _src, pos, advance) => {
          if (ch !== '@'.charCodeAt(0)) return null;
          advance(1);
          return { kind: doublePrefix, value: '@', start: pos };
        });
        ctx.parser.addNud(doublePrefix, (_token, _parseExpr, parser) => {
          parser.expect(TokenKind.LParen);
          const operand = parser.parseExpression(0);
          parser.expect(TokenKind.RParen);
          return { type: 'Double', operand };
        });
        ctx.ast.addNodeDefinition({
          type: 'Double',
          children: node => [node.operand as ASTNode],
          evaluateVM: (node, visit, data) => (visit(node.operand, data) as number) * 2,
          generateJIT: (node, compile) => `((${compile(node.operand)})*2)`,
        });
      },
    });

    expect(engine.evaluate('@(amount)', { amount: 21 }, { mode: 'vm' })).toBe(42);
    expect(engine.evaluate('@(amount)', { amount: 21 }, { mode: 'jit' })).toBe(42);
    expect(engine.extractVariables('@(amount)')).toEqual(['amount']);
  });

  it('supports JIT node context helpers for plugin-defined nodes', () => {
    const engine = engineWithAtoms()
      .use(coreOperatorsPlugin)
      .use({
        name: 'test-jit-node-context',
        install(ctx) {
          const contextNode = 'test.context-node';
          ctx.scanner.addTokenHandler((ch, _src, pos, advance) => {
            if (ch !== '@'.charCodeAt(0)) return null;
            advance(1);
            return { kind: contextNode, value: '@', start: pos };
          });
          ctx.parser.addNud(contextNode, (_token, _parseExpr, parser) => {
            parser.expect(TokenKind.LParen);
            const operand = parser.parseExpression(0);
            parser.expect(TokenKind.RParen);
            return { type: 'ContextNode', operand };
          });
          ctx.functions.register('double', value => (value as number) * 2);
          ctx.ast.addNodeDefinition({
            type: 'ContextNode',
            children: node => [node.operand as ASTNode],
            evaluateVM: (node, visit, data) => ((visit(node.operand, data) as number) + 1) * 2 + 1,
            generateJIT: (node, _compile, _options, context) => {
              context.useFunction('double');
              const incremented = context.binary('+', node.operand as ASTNode, {
                type: 'Literal',
                value: 1,
              });
              const one = context.unary('-', { type: 'Literal', value: -1 });
              return `(__registry["double"](${incremented})+${one})`;
            },
          });
        },
      });

    expect(engine.evaluate('@(amount)', { amount: 3 }, { mode: 'vm' })).toBe(9);
    expect(engine.evaluate('@(amount)', { amount: 3 }, { mode: 'jit' })).toBe(9);
  });

  it('a plugin can add a custom operator via JIT and VM', () => {
    const engine = engineWithAtoms()
      .use(coreOperatorsPlugin)
      .use({
        name: 'test-floor-div',
        install(ctx) {
          const FloorDivToken = 1000;
          ctx.scanner.addTwoCharOp('\\'.charCodeAt(0), '\\'.charCodeAt(0), FloorDivToken);
          ctx.parser.addLed(FloorDivToken, 30, (_op, left, parseExpr) => ({
            type: 'Binary',
            op: '//',
            left,
            right: parseExpr(30),
          }));
          ctx.jit.addBinaryOp('//', (l, r) => `Math.floor((${l})/(${r}))`);
          ctx.vm.addBinaryOp('//', (l, r) => Math.floor((l as number) / (r as number)));
        },
      });

    expect(engine.evaluate('7 \\\\ 2', {}, { mode: 'vm' })).toBe(3);
    expect(engine.evaluate('7 \\\\ 2', {}, { mode: 'jit' })).toBe(3);
  });
});
