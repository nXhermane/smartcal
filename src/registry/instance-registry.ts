import type { FunctionLookup, MathFn } from './function-registry';

/**
 * Per-instance function registry for SmartCalEngine.
 * Unlike FunctionRegistry (static singleton), each
 * SmartCalEngine owns its own InstanceFunctionRegistry.
 *
 * Only functions explicitly registered on this engine are available.
 */
export class InstanceFunctionRegistry implements FunctionLookup {
  private readonly customs: Map<string, MathFn> = new Map();
  private readonly legacyGlobals: Map<string, MathFn> = new Map();

  get(name: string): MathFn | undefined {
    const key = name.toLowerCase();
    return this.legacyGlobals.get(key) ?? this.customs.get(key);
  }

  has(name: string): boolean {
    const key = name.toLowerCase();
    return this.legacyGlobals.has(key) || this.customs.has(key);
  }

  register(name: string, fn: MathFn): void {
    this.customs.set(name.toLowerCase(), fn);
  }

  registerMany(fns: Record<string, MathFn>): void {
    for (const [name, fn] of Object.entries(fns)) {
      this.register(name, fn);
    }
  }

  registerLegacyGlobal(name: string, fn: MathFn): void {
    this.legacyGlobals.set(name.toLowerCase(), fn);
  }

  unregisterLegacyGlobal(name: string): void {
    this.legacyGlobals.delete(name.toLowerCase());
  }

  unregister(name: string): void {
    this.customs.delete(name.toLowerCase());
  }

  list(): string[] {
    return [...this.customs.keys()];
  }
}
