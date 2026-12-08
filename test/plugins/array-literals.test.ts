import { describe, expect, it } from 'vitest';
import { SmartCalEngine } from '../../src/engine';
import { arrayLiteralsPlugin } from '../../src/plugins/array-literals';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';
import { groupingPlugin } from '../../src/plugins/grouping';
import { identifiersPlugin } from '../../src/plugins/identifiers';
import { literalsPlugin } from '../../src/plugins/literals';

describe('arrayLiteralsPlugin', () => {
  it('evaluates array literals as arrays in both backends', () => {
    const engine = new SmartCalEngine()
      .use(literalsPlugin)
      .use(identifiersPlugin)
      .use(groupingPlugin)
      .use(coreOperatorsPlugin)
      .use(arrayLiteralsPlugin);
    for (const mode of ['jit', 'vm'] as const) {
      expect(engine.evaluate('[1,2,3]', {}, { mode })).toEqual([1, 2, 3]);
    }
  });
});
