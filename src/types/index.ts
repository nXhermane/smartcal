/** Values returned by expressions, including recursively nested arrays and objects. */
export type EvaluationResult =
  | number
  | string
  | EvaluationResult[]
  | { [key: string]: EvaluationResult };

/**
 * Represents the interface for pre-compiled formula expressions.
 */
export interface CompiledExpression {
  /** Type identifier for the compiled expression */
  type: 'CompiledExpression';

  /**
   * Evaluates the compiled expression with the provided data.
   *
   * @param data - Object containing variable bindings.
   * @returns Evaluated scalar, array, or object result.
   */
  evaluate<T extends DataType>(data: T): EvaluationResult;

  /**
   * Returns the string representation of the original formula expression.
   */
  toString(): string;
}

/**
 * Represents the data object passed to expression evaluation functions.
 * Keys are variable names, and values can be recursive data or precompiled expressions.
 */
export type DataValue = EvaluationResult | CompiledExpression;

export type DataType = Record<string, DataValue>;

/**
 * Enumeration for boolean condition results in expressions.
 * Used for ternary operations and logical evaluations.
 */
export const ConditionResult = {
  /** Represents true (evaluates to 1 in numeric context) */
  True: 1,
  /** Represents false (evaluates to 0 in numeric context) */
  False: 0,
} as const;

export type ConditionResultType = (typeof ConditionResult)[keyof typeof ConditionResult];

/**
 * Execution mode at runtime:
 * - `'jit'`  - always use `new Function` (fastest)
 * - `'vm'`   - always use the VM interpreter (CSP-safe)
 * - `'auto'` - use JIT if available, fall back to VM automatically
 */
export type ExecMode = 'auto' | 'jit' | 'vm';

/**
 * Options for configuring the executor behavior.
 *
 * @property mode   - `'auto'` (default) | `'jit'` | `'vm'`. See {@link ExecMode}.
 * @property strict - If `true`, throws {@link VariableNotFoundError} on missing variables
 *                    instead of defaulting to `0`.
 */
export interface ExecutorOptions {
  mode?: ExecMode;
  strict?: boolean;
}
