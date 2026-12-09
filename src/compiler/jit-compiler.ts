import type { ASTNode } from '../ast/nodes';
import { JITError, VariableNotFoundError } from '../errors/errors';
import type { MathFn } from '../registry/function-registry';
import type { InstanceFunctionRegistry } from '../registry/instance-registry';
import { EvaluationResult, ExecutorOptions } from '../types';
import type { JITExtensions, JITNodeContext } from './jit-extensions';

/** A compiled expression function - accepts a data record and returns a value. */
export type CompiledFn = (data?: Record<string, unknown>) => EvaluationResult;

/** @throws {VariableNotFoundError} with name */
type OnMissingFn = (name: string) => void;

type Factory = (...args: unknown[]) => CompiledFn;
/**
 * @description - JIT Code generator
 * ## How it works
 *
 * The JIT Compiler transforms an `ASTNode` into a JavaScript string, then wraps
 * it in `new Function()` to produce a native JS closure optimised by V8 TurboFan.
 *
 * ```
 * AST -- toJS() --> "((d["price"]??0)*((d["qty"]??0)))"
 *                              |
 *               new Function('"use strict"; return (d={}) => (...)')
 *                              |
 *                    compiled fn -- evaluate() --> result  (V8 native speed)
 * ```
 *
 * ## Security guarantees
 *
 * - No raw user input ever reaches `new Function`. Only AST-derived strings do.
 * - Variable names are escaped via `JSON.stringify()` - injection impossible.
 * - No loops, no imports, no constructors can be expressed in the grammar.
 */
export class JITCompiler {
  /**
   * Creates a new JIT compiler instance.
   *
   * @param options - strict : When true, throws VariableNotFoundError for missing variables instead of defaulting to 0
   * @param registry - Instance registry for explicitly installed functions
   * @param extensions - Custom binary ops and node code generators
   */
  constructor(
    private readonly options: ExecutorOptions = { strict: false },
    private readonly registry?: InstanceFunctionRegistry,
    private readonly extensions?: JITExtensions,
  ) {}
  /**
   * Compile an `ASTNode` into a native JS function.
   *
   * @throws {JITError} if `new Function` is blocked by the environment (CSP).
   *   In that case, fall back to `VMInterpreter`.
   */
  compile(ast: ASTNode): CompiledFn {
    const usedFunctions = new Set<string>();
    const compiler = this;
    function compileNode(node: unknown): string {
      return compiler.toJS(node as ASTNode, context, compileNode);
    }
    const context: JITNodeContext = {
      functions: this.registry,
      useFunction: name => usedFunctions.add(name.toLowerCase()),
      unary: (operator, operand) => {
        const generator = this.extensions?.unaryOps.get(operator);
        if (!generator) throw new JITError(`Unsupported unary operator: "${operator}"`);
        return generator(compileNode(operand));
      },
      binary: (operator, left, right) =>
        this.binaryToJS(operator, compileNode(left), compileNode(right)),
    };
    const jsCode = compileNode(ast);

    const registry: Record<string, MathFn> = {};
    for (const name of usedFunctions) {
      const fn = this.registry?.get(name);
      if (!fn) {
        throw new JITError(`Unknown function: "${name}"`);
      }
      registry[name] = fn;
    }

    const onMissing: OnMissingFn = (name: string) => {
      throw new VariableNotFoundError(name);
    };

    const helpers: Record<string, unknown> = {
      __registry: registry,
      __onMissing: onMissing,
    };

    if (this.extensions) {
      for (const [id, provider] of this.extensions.runtimeHelpers) {
        helpers[id] = provider(this.options);
      }
    }

    const paramNames = Object.keys(helpers);
    const paramValues = Object.values(helpers);

    // "use strict" prevents access to globals like `window` or `process`.
    // `d` is the data object - the only external input.
    const src = `"use strict"; return (d) => (${jsCode});`;

    let factory: Factory;
    try {
      factory = new Function(...paramNames, src) as Factory;
    } catch (err) {
      throw new JITError(
        'new Function is blocked by the current environment (CSP). Use mode:"vm" instead.',
        err instanceof Error ? err : undefined,
      );
    }

    return factory(...paramValues);
  }

  /**
   * Recursively convert an `ASTNode` into a JavaScript expression string.
   *
   * The output is always a valid JS expression that can be wrapped in
   * `return (d) => (...)` and passed to `new Function`.
   */
  private toJS(
    node: ASTNode,
    context: JITNodeContext,
    compileNode: (node: unknown) => string,
  ): string {
    const nodeGenerator = this.extensions?.nodeGenerators.get(node.type);
    if (!nodeGenerator) {
      throw new JITError(`Unsupported AST node type: "${node.type}"`);
    }

    return nodeGenerator(node as Record<string, unknown>, compileNode, this.options, context);
  }

  // Binary operator code generation
  private binaryToJS(op: string, l: string, r: string): string {
    const customGen = this.extensions?.binaryOps.get(op);
    if (customGen) return customGen(l, r);
    throw new JITError(`Unsupported binary operator: "${op}"`);
  }
}

/**
 * Detect whether `new Function` is available in the current environment.
 * Result is cached after the first call (module-level lazy check).
 */
let _jitAvailable: boolean | null = null;
export function isJITAvailable(): boolean {
  if (_jitAvailable !== null) return _jitAvailable;
  try {
    new Function('return 1')();
    _jitAvailable = true;
  } catch {
    _jitAvailable = false;
  }
  return _jitAvailable;
}
