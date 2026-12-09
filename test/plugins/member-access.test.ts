import { describe, expect, it } from 'vitest';
import { type DataType, UnsupportedValueError, VariableNotFoundError } from '../../src';
import { SmartCalEngine } from '../../src/engine';
import { arrayLiteralsPlugin } from '../../src/plugins/array-literals';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';
import { groupingPlugin } from '../../src/plugins/grouping';
import { identifiersPlugin } from '../../src/plugins/identifiers';
import { literalsPlugin } from '../../src/plugins/literals';
import { memberAccessPlugin } from '../../src/plugins/member-access';

function captureError(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  return undefined;
}

function createMemberAccessEngine(): SmartCalEngine {
  return new SmartCalEngine()
    .use(literalsPlugin)
    .use(identifiersPlugin)
    .use(groupingPlugin)
    .use(coreOperatorsPlugin)
    .use(arrayLiteralsPlugin)
    .use(memberAccessPlugin);
}

describe('memberAccessPlugin', () => {
  it('installs without error and keeps simple expressions working', () => {
    const engine = createMemberAccessEngine();
    expect(engine.evaluate('1 + 2')).toBe(3);
    for (const mode of ['jit', 'vm'] as const) {
      expect(engine.evaluate('values[1]', { values: [4, 8] }, { mode })).toBe(8);
      expect(engine.evaluate('values.length', { values: [4, 8] }, { mode })).toBe(2);
    }
    expect(engine.listPlugins()).toContain('smartcal-member-access');
  });

  it('returns nested objects and arrays consistently in JIT and VM', () => {
    const engine = createMemberAccessEngine();
    const data = {
      account: {
        address: { city: 'Lyon', postalCode: 69000 },
        records: [{ score: 8 }, { score: 13 }],
      },
      section: 'address',
      field: 'city',
      index: 1,
    };

    for (const mode of ['jit', 'vm'] as const) {
      expect(engine.evaluate('account', data, { mode })).toEqual(data.account);
      expect(engine.evaluate('account.address.city', data, { mode })).toBe('Lyon');
      expect(engine.evaluate('account[section][field]', data, { mode })).toBe('Lyon');
      expect(engine.evaluate('account.records[index].score', data, { mode })).toBe(13);
      expect(engine.evaluate('account.records[0]', data, { mode })).toEqual({ score: 8 });
      expect(engine.evaluate('account.address', data, { mode })).toEqual({
        city: 'Lyon',
        postalCode: 69000,
      });
      expect(engine.evaluate('account.address.missing', data, { mode })).toBe(0);
      expect(() =>
        engine.evaluate('account.address.missing', data, { mode, strict: true }),
      ).toThrow(VariableNotFoundError);

      expect(engine.evaluate('account.records.map', data, { mode })).toBe(0);
      expect(() => engine.evaluate('account.records.map', data, { mode, strict: true })).toThrow(
        VariableNotFoundError,
      );
    }
  });

  it('throws a typed error for a present property outside the supported value types', () => {
    const engine = createMemberAccessEngine();
    const data = { account: { enabled: true } } as unknown as DataType;

    for (const mode of ['jit', 'vm'] as const) {
      const error = captureError(() => engine.evaluate('account.enabled', data, { mode }));

      expect(error).toBeInstanceOf(UnsupportedValueError);
      expect(error).toMatchObject({
        code: 'UNSUPPORTED_VALUE',
        property: 'enabled',
        valueType: 'boolean',
      });
    }
  });
});
