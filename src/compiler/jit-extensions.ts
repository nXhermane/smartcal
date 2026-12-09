import type { ASTNode } from '../ast/nodes';
import { InvalidRuntimeHelperError, PluginRegistrationError } from '../errors/errors';
import type { FunctionLookup } from '../registry/function-registry';
import { ExecutorOptions } from '../types';

/**
 * JIT code generator for a custom binary operator.
 * Receives the JS strings for the left and right operands.
 * Must return a valid JS string (expression, not statement).
 */
export type JITBinaryOpGenerator = (l: string, r: string) => string;

export type JITUnaryOpGenerator = (operand: string) => string;

export interface JITNodeContext {
  readonly functions?: FunctionLookup;
  useFunction(name: string): void;
  unary(operator: string, operand: ASTNode): string;
  binary(operator: string, left: ASTNode, right: ASTNode): string;
}

/**
 * JIT code generator for a custom AST node type.
 */
export type JITNodeGenerator = (
  node: Record<string, unknown>,
  compile: (subNode: unknown) => string,
  options: ExecutorOptions,
  context: JITNodeContext,
) => string;

/**
 *
 */
export type JITRuntimeHelperProvider = (options: ExecutorOptions) => unknown;

const FORBIDDEN_IDENTIFIERS = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'd', // used by JIT as data record name : (d) => ...
  '__registry', // reserved for functions
  '__onMissing', // reserved for variable missing on strict mode
]);
/**
 * Convention : start with '__'.
 */
function assertValidHelperIdentifier(identifier: string): void {
  if (!/^__[a-zA-Z0-9_]+$/.test(identifier)) {
    throw new InvalidRuntimeHelperError(
      `Invalid JIT runtime helper identifier "${identifier}". ` +
        `Helper names must match pattern /^__[a-zA-Z0-9_]+$/ (e.g., "__myHelper").`,
      identifier,
    );
  }

  if (FORBIDDEN_IDENTIFIERS.has(identifier)) {
    throw new InvalidRuntimeHelperError(
      `Cannot register reserved JIT runtime helper identifier "${identifier}".`,
      identifier,
    );
  }
}

export interface JITExtensions {
  readonly binaryOps: ReadonlyMap<string, JITBinaryOpGenerator>;
  readonly unaryOps: ReadonlyMap<string, JITUnaryOpGenerator>;
  readonly nodeGenerators: ReadonlyMap<string, JITNodeGenerator>;
  readonly runtimeHelpers: ReadonlyMap<string, JITRuntimeHelperProvider>;
}

export class JITExtensionsBuilder {
  private readonly _binaryOps: Map<string, JITBinaryOpGenerator> = new Map();
  private readonly _unaryOps: Map<string, JITUnaryOpGenerator> = new Map();
  private readonly _nodeGenerators: Map<string, JITNodeGenerator> = new Map();
  private readonly _runtimeHelpers: Map<string, JITRuntimeHelperProvider> = new Map();

  addBinaryOp(op: string, generator: JITBinaryOpGenerator): void {
    this._binaryOps.set(op, generator);
  }

  addUnaryOp(op: string, generator: JITUnaryOpGenerator): void {
    this._unaryOps.set(op, generator);
  }

  addNodeCodegen(nodeType: string, generator: JITNodeGenerator): void {
    this._nodeGenerators.set(nodeType, generator);
  }

  addRuntimeHelper(identifier: string, provider: JITRuntimeHelperProvider): void {
    assertValidHelperIdentifier(identifier);

    if (this._runtimeHelpers.has(identifier)) {
      throw new PluginRegistrationError(
        `JIT collision: Runtime helper "${identifier}" is already registered by another plugin.`,
      );
    }

    this._runtimeHelpers.set(identifier, provider);
  }

  build(): JITExtensions {
    return {
      binaryOps: new Map(this._binaryOps),
      unaryOps: new Map(this._unaryOps),
      nodeGenerators: new Map(this._nodeGenerators),
      runtimeHelpers: new Map(this._runtimeHelpers),
    };
  }
}
