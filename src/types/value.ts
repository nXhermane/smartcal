import type { EvaluationResult } from './index';

export function isEvaluationResult(value: unknown): value is EvaluationResult {
  if (typeof value === 'number' || typeof value === 'string' || Array.isArray(value)) {
    return true;
  }
  if (value === null || typeof value !== 'object') return false;

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
