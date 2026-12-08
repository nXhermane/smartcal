import { ASTNode } from '../ast/nodes';
import type { FunctionLookup } from '../registry/function-registry';
import { EvaluationResult, ExecutorOptions } from '../types';
import type { DataRecord } from './vm-interpreter';

export type VMBinaryOpHandler = (l: unknown, r: unknown) => EvaluationResult;

export type VMUnaryOpHandler = (operand: unknown) => EvaluationResult;

export type VMLazyBinaryOpHandler = (
  leftNode: ASTNode,
  rightNode: ASTNode,
  evalNode: (node: ASTNode) => EvaluationResult,
  options: ExecutorOptions,
) => EvaluationResult;

export interface VMNodeContext {
  readonly functions?: FunctionLookup;
  unary(operator: string, operand: ASTNode, data: DataRecord): EvaluationResult;
  binary(operator: string, left: ASTNode, right: ASTNode, data: DataRecord): EvaluationResult;
}

export type VMNodeVisitor = (
  node: Record<string, unknown>,
  visit: (subNode: unknown, data: DataRecord) => EvaluationResult,
  data: DataRecord,
  options: ExecutorOptions,
  context: VMNodeContext,
) => EvaluationResult;

export interface VMExtensions {
  readonly binaryOps: ReadonlyMap<string, VMBinaryOpHandler>;
  readonly unaryOps: ReadonlyMap<string, VMUnaryOpHandler>;
  readonly lazyBinaryOps: ReadonlyMap<string, VMLazyBinaryOpHandler>;
  readonly nodeVisitors: ReadonlyMap<string, VMNodeVisitor>;
}

export class VMExtensionsBuilder {
  private readonly _binaryOps: Map<string, VMBinaryOpHandler> = new Map();
  private readonly _unaryOps: Map<string, VMUnaryOpHandler> = new Map();
  private readonly _lazyBinaryOps: Map<string, VMLazyBinaryOpHandler> = new Map();
  private readonly _nodeVisitors: Map<string, VMNodeVisitor> = new Map();

  addBinaryOp(op: string, handler: VMBinaryOpHandler): void {
    this._binaryOps.set(op, handler);
  }

  addUnaryOp(op: string, handler: VMUnaryOpHandler): void {
    this._unaryOps.set(op, handler);
  }

  addLazyBinaryOp(op: string, handler: VMLazyBinaryOpHandler): void {
    this._lazyBinaryOps.set(op, handler);
  }

  addNodeVisitor(nodeType: string, visitor: VMNodeVisitor): void {
    this._nodeVisitors.set(nodeType, visitor);
  }

  build(): VMExtensions {
    return {
      binaryOps: new Map(this._binaryOps),
      unaryOps: new Map(this._unaryOps),
      lazyBinaryOps: new Map(this._lazyBinaryOps),
      nodeVisitors: new Map(this._nodeVisitors),
    };
  }
}
