import { globalEngine } from './global-engine';
import type { SmartCalPlugin } from './plugin';

export { compile } from './api/compile';
export { extractVariables } from './api/extract-variables';
export { isValidExpression } from './api/is-valid-expression';
export { default, type SmartCalOptions } from './api/smartcal';

export type { CompileOptions, EngineOptions, EvalOptions } from './engine';
export { SmartCalEngine } from './engine';
export type { SmartCalErrorCode } from './errors/errors';
export {
  ASTTraversalError,
  EmptyExpressionError,
  FormulaResolutionError,
  InvalidRuntimeHelperError,
  JITError,
  ParseError,
  PluginError,
  PluginRegistrationError,
  ScanError,
  SmartCalError,
  UnsupportedValueError,
  VariableNotFoundError,
  VMError,
} from './errors/errors';
export { globalEngine } from './global-engine';
export { arrayLiteralsPlugin } from './plugins/array-literals';
export { conditionalsPlugin } from './plugins/conditionals';
export { coreFunctionsPlugin } from './plugins/core-functions';
export { coreOperatorsPlugin } from './plugins/core-operators';
export { formulaResolverPlugin } from './plugins/formula-resolver';
export { functionCallsPlugin } from './plugins/function-calls';
export { groupingPlugin } from './plugins/grouping';
export { identifiersPlugin } from './plugins/identifiers';
export { literalsPlugin } from './plugins/literals';
export { memberAccessPlugin } from './plugins/member-access';
export { FunctionRegistry } from './registry/function-registry';
export type {
  CompiledExpression,
  ConditionResultType,
  DataType,
  DataValue,
  EvaluationResult,
  ExecMode,
} from './types';
export { ConditionResult } from './types';

/**
 * Registers a plugin on the global instance.
 * Affects all subsequent SmartCal() calls.
 */
export function usePlugin(plugin: SmartCalPlugin): void {
  globalEngine.use(plugin);
}
