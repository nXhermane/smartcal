import type { ASTNode, BinaryNode } from '../ast/nodes';
import { VMError } from '../errors/errors';
import type { InstanceFunctionRegistry } from '../registry/instance-registry';
import { EvaluationResult, ExecutorOptions } from '../types';
import type { VMExtensions, VMNodeContext } from './vm-extensions';

/** A plain data record - variable names -> values. */
export type DataRecord = Record<string, unknown>;

/**
 * @description Fast Stack VM (CSP-safe AST evaluator)
 *
 * ## When to use
 *
 * Environments that block `new Function` and `eval` via Content Security Policy
 * (Cloudflare Workers, browser extensions Manifest V3, banking apps) cannot use
 * the JIT Compiler. The VM Interpreter provides a pure-JS alternative:
 *
 * - **0 uses of `eval`** or `new Function`.
 * - **0 closures allocated per evaluation** (switch/case dispatch is V8-friendly).
 * - **0 intermediate arrays** — the AST is walked in-place.
 *
 * ## Design
 *
 * A simple recursive visitor pattern with a `switch` on `node.type`.
 * TypeScript's exhaustive narrowing ensures every node type is handled.
 */
export class VMInterpreter {
  private readonly nodeContext: VMNodeContext;
  private readonly visitNode = (subNode: unknown, data: DataRecord): EvaluationResult =>
    this.visit(subNode as ASTNode, data);

  /**
   * Creates a new VM interpreter instance.
   *
   * @param options - strict : When true, throws VariableNotFoundError for missing variables instead of defaulting to 0
   * @param registry - Instance registry for explicitly installed functions
   * @param extensions - Custom binary ops and node visitors
   */
  constructor(
    private readonly options: ExecutorOptions = { strict: false },
    registry?: InstanceFunctionRegistry,
    private readonly extensions?: VMExtensions,
  ) {
    this.nodeContext = {
      functions: registry,
      unary: (operator, operand, data) => {
        const handler = this.extensions?.unaryOps.get(operator);
        if (!handler) throw new VMError(`Unsupported unary operator: "${operator}"`);
        return handler(this.visit(operand, data));
      },
      binary: (operator, left, right, data) =>
        this.visitBinary({ type: 'Binary', op: operator, left, right }, data),
    };
  }
  /**
   * Evaluate `ast` against `data` and return the result.
   *
   * @throws {VMError} on unsupported node types or unknown variables.
   */
  evaluate(ast: ASTNode, data: DataRecord): EvaluationResult {
    return this.visit(ast, data);
  }

  private visit(node: ASTNode, data: DataRecord): EvaluationResult {
    const customVisitor = this.extensions?.nodeVisitors.get(node.type);
    if (!customVisitor) {
      throw new VMError(`Unsupported node type: "${node.type}"`);
    }

    return customVisitor(
      node as Record<string, unknown>,
      this.visitNode,
      data,
      this.options,
      this.nodeContext,
    );
  }

  private visitBinary(node: BinaryNode, data: DataRecord): EvaluationResult {
    // Short-circuit logical operators before evaluating both sides.
    const lazyOp = this.extensions?.lazyBinaryOps.get(node.op);
    if (lazyOp) {
      return lazyOp(node.left, node.right, subNode => this.visit(subNode, data), this.options);
    }

    const customOp = this.extensions?.binaryOps.get(node.op);
    if (!customOp) throw new VMError(`Unsupported binary operator: "${node.op}"`);
    return customOp(this.visit(node.left, data), this.visit(node.right, data));
  }
}
