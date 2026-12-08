import { describe, expect, it } from 'vitest';
import { SmartCalEngine } from '../../src/engine';
import { arrayLiteralsPlugin } from '../../src/plugins/array-literals';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';
import { groupingPlugin } from '../../src/plugins/grouping';
import { identifiersPlugin } from '../../src/plugins/identifiers';
import { literalsPlugin } from '../../src/plugins/literals';
import { memberAccessPlugin } from '../../src/plugins/member-access';

describe('memberAccessPlugin', () => {
  it('installs without error and keeps simple expressions working', () => {
    const engine = new SmartCalEngine()
      .use(literalsPlugin)
      .use(identifiersPlugin)
      .use(groupingPlugin)
      .use(coreOperatorsPlugin)
      .use(arrayLiteralsPlugin)
      .use(memberAccessPlugin);
    expect(engine.evaluate('1 + 2')).toBe(3);
    for (const mode of ['jit', 'vm'] as const) {
      expect(engine.evaluate('values[1]', { values: [4, 8] }, { mode })).toBe(8);
      expect(engine.evaluate('values.length', { values: [4, 8] }, { mode })).toBe(2);
    }
    expect(engine.listPlugins()).toContain('smartcal-member-access@2.0.0');
  });
});
