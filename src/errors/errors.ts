import type { Token } from '../scanner/token';

export type SmartCalErrorCode =
  | 'EMPTY_EXPRESSION'
  | 'SCAN_ERROR'
  | 'PARSE_ERROR'
  | 'JIT_ERROR'
  | 'VM_ERROR'
  | 'PLUGIN_ERROR'
  | 'PLUGIN_REGISTRATION_ERROR'
  | 'INVALID_RUNTIME_HELPER'
  | 'AST_TRAVERSAL_ERROR'
  | 'VARIABLE_NOT_FOUND'
  | 'UNSUPPORTED_VALUE'
  | 'FORMULA_RESOLUTION_ERROR';

/** Base class for errors raised by SmartCal, with a stable machine-readable code. */
export abstract class SmartCalError extends Error {
  abstract readonly code: SmartCalErrorCode;

  protected constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

/** Thrown when an evaluation or compilation request contains only whitespace. */
export class EmptyExpressionError extends SmartCalError {
  override readonly name = 'EmptyExpressionError';
  override readonly code = 'EMPTY_EXPRESSION';

  constructor(public readonly expression: string) {
    super('Expression cannot be empty.');
  }
}

/**
 * Thrown by `Scanner` when it encounters an unrecognized character or an
 * unterminated string literal.
 *
 * @example
 * // Source: "price @ 2"  ->  ScanError at pos 7 for '@'
 */
export class ScanError extends SmartCalError {
  override readonly name = 'ScanError';
  override readonly code = 'SCAN_ERROR';

  constructor(
    message: string,
    /** The full source string that was being scanned. */
    public readonly source: string,
    /** Byte offset of the offending character in `source`. */
    public readonly pos: number,
    options?: ErrorOptions,
  ) {
    const snippet = buildSnippet(source, pos);
    super(`${message}\n${snippet}`, options);
  }
}

/**
 * Thrown by `Parser` when the token stream does not match the grammar.
 *
 * Carries the offending `Token` for precise error reporting.
 *
 * @example
 * // Source: "2 + * 3"  ->  ParseError on token { kind: Star, value: "*", start: 4 }
 */
export class ParseError extends SmartCalError {
  override readonly name = 'ParseError';
  override readonly code = 'PARSE_ERROR';

  constructor(
    message: string,
    /** The token that triggered the error. */
    public readonly token: Token,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

/**
 * Thrown by `JITCompiler` when code generation fails or when `new Function`
 * is blocked by a Content Security Policy.
 */
export class JITError extends SmartCalError {
  override readonly name = 'JITError';
  override readonly code = 'JIT_ERROR';

  constructor(message: string, cause?: Error) {
    super(message, cause !== undefined ? { cause } : undefined);
  }
}

/**
 * Thrown by `VMInterpreter` when an AST node cannot be evaluated
 * (unknown function, unsupported node type, etc.).
 */
export class VMError extends SmartCalError {
  override readonly name = 'VMError';
  override readonly code = 'VM_ERROR';

  constructor(message: string) {
    super(message);
  }
}

/** Base type for invalid or conflicting plugin contributions. */
export class PluginError extends SmartCalError {
  override readonly name: string = 'PluginError';
  override readonly code: SmartCalErrorCode = 'PLUGIN_ERROR';

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

/** Thrown when a plugin contribution conflicts with an existing registration. */
export class PluginRegistrationError extends PluginError {
  override readonly name = 'PluginRegistrationError';
  override readonly code = 'PLUGIN_REGISTRATION_ERROR';
}

/** Thrown when a plugin registers an invalid or reserved JIT helper name. */
export class InvalidRuntimeHelperError extends PluginError {
  override readonly name = 'InvalidRuntimeHelperError';
  override readonly code = 'INVALID_RUNTIME_HELPER';

  constructor(
    message: string,
    public readonly identifier: string,
  ) {
    super(message);
  }
}

/** Thrown when AST traversal needs a node definition that was not installed. */
export class ASTTraversalError extends PluginError {
  override readonly name = 'ASTTraversalError';
  override readonly code = 'AST_TRAVERSAL_ERROR';

  constructor(public readonly nodeType: string) {
    super(`Missing AST traversal definition for node type "${nodeType}".`);
  }
}

/**
 * Thrown when `strict` mode is enabled and a variable referenced in the
 * expression is not present in the data object.
 */
export class VariableNotFoundError extends SmartCalError {
  override readonly name = 'VariableNotFoundError';
  override readonly code = 'VARIABLE_NOT_FOUND';

  constructor(
    /** The missing variable name. */
    public readonly variable: string,
    options?: ErrorOptions,
  ) {
    super(`Variable "${variable}" is not defined in the data object.`, options);
  }
}

/** Thrown when a member access returns a value outside SmartCal's supported value types. */
export class UnsupportedValueError extends SmartCalError {
  override readonly name = 'UnsupportedValueError';
  override readonly code = 'UNSUPPORTED_VALUE';

  constructor(
    /** The member whose value is unsupported. */
    public readonly property: string,
    /** The JavaScript type of the unsupported value. */
    public readonly valueType: string,
  ) {
    super(`Property "${property}" has an unsupported value of type "${valueType}".`);
  }
}

/**
 * Thrown by `FormulaResolver` when a circular dependency is detected in
 * the `f_*` sub-formula DAG.
 *
 * @example
 * // data = { f_a: compile('f_b + 1'), f_b: compile('f_a + 1') }
 * // -> FormulaResolutionError: cycle ["f_a", "f_b", "f_a"]
 */
export class FormulaResolutionError extends SmartCalError {
  override readonly name = 'FormulaResolutionError';
  override readonly code = 'FORMULA_RESOLUTION_ERROR';

  constructor(
    message: string,
    /** The cycle path, e.g. ["f_a", "f_b", "f_a"] */
    public readonly cycle: string[],
  ) {
    super(`${message} (cycle: ${cycle.join(' → ')})`);
  }
}

function buildSnippet(source: string, pos: number): string {
  const line = source.replace(/\n/g, ' ');
  const clampedPos = Math.max(0, Math.min(pos, line.length));
  const caret = `${' '.repeat(clampedPos)}^`;
  return `${line}\n${caret}`;
}
