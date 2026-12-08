import type { EvaluationResult } from '../types';

/** Signature for any function usable in a SmartCal expression. */
export type MathFn = (...args: EvaluationResult[]) => EvaluationResult;

export interface FunctionLookup {
  get(name: string): MathFn | undefined;
  has(name: string): boolean;
}

interface GlobalFunctionSink {
  register(name: string, fn: MathFn): void;
  unregister(name: string): void;
}

/**
 * Optional static registry for explicitly registered functions.
 *
 * Engine instances use their own registry; this registry is not an implicit
 * fallback for them.
 */
export class FunctionRegistry {
  private static customs: Map<string, MathFn> = new Map();
  private static globalSink?: GlobalFunctionSink;

  /** @internal Binds the legacy facade to the explicitly composed global engine. */
  static _bindGlobalSink(sink: GlobalFunctionSink): void {
    FunctionRegistry.globalSink = sink;
    for (const [name, fn] of FunctionRegistry.customs) sink.register(name, fn);
  }

  /**
   * Look up a function by name (case-insensitive).
   *
   * @returns The function, or `undefined` if not found.
   */
  static get(name: string): MathFn | undefined {
    const key = name.toLowerCase();
    return FunctionRegistry.customs.get(key);
  }

  /**
   * Returns `true` if the registry contains a function with the given name.
   */
  static has(name: string): boolean {
    const key = name.toLowerCase();
    return FunctionRegistry.customs.has(key);
  }

  /**
   * Register a custom function.
   * Overwrites any existing custom function with the same name.
   *
   * @param name   Case-insensitive function name.
   * @param fn     The implementation.
   */
  static register(name: string, fn: MathFn): void {
    const key = name.toLowerCase();
    FunctionRegistry.customs.set(key, fn);
    FunctionRegistry.globalSink?.register(key, fn);
  }

  /**
   * Remove a previously registered custom function.
   * No-op if the name is not found in customs.
   */
  static unregister(name: string): void {
    const key = name.toLowerCase();
    FunctionRegistry.customs.delete(key);
    FunctionRegistry.globalSink?.unregister(key);
  }

  /**
   * Return the list of functions explicitly registered in the global registry.
   * Useful for IDE auto-complete and documentation generation.
   */
  static list(): string[] {
    return [...FunctionRegistry.customs.keys()];
  }
}
