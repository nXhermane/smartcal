import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const rootSpecifier: string = 'smartcal';
const pluginSpecifier: string = 'smartcal/plugin';

const [rootEsm, pluginEsm] = await Promise.all([
  import(rootSpecifier),
  import(pluginSpecifier),
]);
const rootCjs = require(rootSpecifier) as Record<string, unknown>;
const pluginCjs = require(pluginSpecifier) as Record<string, unknown>;
const pluginCjsTokenKind = pluginCjs.TokenKind as { Number: number };

for (const api of [rootEsm, rootCjs]) {
  assert.equal(typeof api.compile, 'function');
  assert.equal(typeof api.SmartCalEngine, 'function');
  assert.equal(typeof api.usePlugin, 'function');

  for (const internalExport of [
    'Parser',
    'Scanner',
    'JITCompiler',
    'VMInterpreter',
    'createExecutor',
    'INFIX_BP',
    'TokenKind',
    'PluginContext',
    'SmartCalPlugin',
  ]) {
    assert.equal(internalExport in api, false, `root entry must not expose ${internalExport}`);
  }
}

assert.equal(typeof rootEsm.default, 'function');
assert.equal(typeof rootCjs.default, 'function');
assert.equal(pluginEsm.TokenKind.Number, 1);
assert.equal(pluginCjsTokenKind.Number, 1);

const pluginToken = 'package-test:at';
const customPlugin = {
  name: 'package-entry-contract-test',
  install(context: any) {
    context.scanner.addTokenHandler(
      (ch: number, _source: string, pos: number, advance: (n: number) => void) => {
        if (ch !== '@'.charCodeAt(0)) return null;
        advance(1);
        return { kind: pluginToken, value: '@', start: pos };
      },
    );
    context.parser.addNud(pluginToken, () => ({ type: 'PackageTestNode', value: 42 }));
    context.ast.addNodeDefinition({
      type: 'PackageTestNode',
      children: () => [],
      evaluateVM: () => 42,
      generateJIT: () => '42',
    });
  },
};
const customEngine = new rootEsm.SmartCalEngine().use(customPlugin);
assert.equal(customEngine.evaluate('@', {}, { mode: 'jit' }), 42);
assert.equal(customEngine.evaluate('@', {}, { mode: 'vm' }), 42);