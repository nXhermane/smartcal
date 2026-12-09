import { describe, expect, it } from 'vitest';
import { compile } from '../../src/api/compile';
import { SmartCalEngine } from '../../src/engine';
import { arrayLiteralsPlugin } from '../../src/plugins/array-literals';
import { conditionalsPlugin } from '../../src/plugins/conditionals';
import { coreFunctionsPlugin } from '../../src/plugins/core-functions';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';
import { formulaResolverPlugin } from '../../src/plugins/formula-resolver';
import { functionCallsPlugin } from '../../src/plugins/function-calls';
import { groupingPlugin } from '../../src/plugins/grouping';
import { identifiersPlugin } from '../../src/plugins/identifiers';
import { literalsPlugin } from '../../src/plugins/literals';
import { memberAccessPlugin } from '../../src/plugins/member-access';

describe('formulaResolverPlugin', () => {
  it('is a no-op that keeps f_* sub-formulas working', () => {
    const engine = new SmartCalEngine()
      .use(literalsPlugin)
      .use(identifiersPlugin)
      .use(groupingPlugin)
      .use(coreOperatorsPlugin)
      .use(conditionalsPlugin)
      .use(functionCallsPlugin)
      .use(coreFunctionsPlugin)
      .use(memberAccessPlugin)
      .use(arrayLiteralsPlugin)
      .use(formulaResolverPlugin);
    const sub = engine.compile('price * 0.1');
    const arrayFormula = engine.compile('[4, 9]');
    for (const mode of ['jit', 'vm'] as const) {
      expect(engine.evaluate('price + tax', { price: 100, tax: 10 }, { mode })).toBe(110);
      expect(engine.evaluate('f_tax + price', { price: 100, f_tax: sub }, { mode })).toBe(110);
      expect(engine.evaluate('f_values[1]', { f_values: arrayFormula }, { mode })).toBe(9);
    }
    expect(compile).toBeDefined();
  });
});
