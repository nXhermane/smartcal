import { SmartCalEngine } from './engine';
import { arrayLiteralsPlugin } from './plugins/array-literals';
import { conditionalsPlugin } from './plugins/conditionals';
import { coreFunctionsPlugin } from './plugins/core-functions';
import { coreOperatorsPlugin } from './plugins/core-operators';
import { formulaResolverPlugin } from './plugins/formula-resolver';
import { functionCallsPlugin } from './plugins/function-calls';
import { groupingPlugin } from './plugins/grouping';
import { identifiersPlugin } from './plugins/identifiers';
import { literalsPlugin } from './plugins/literals';
import { memberAccessPlugin } from './plugins/member-access';
import { FunctionRegistry } from './registry/function-registry';

export const globalEngine = new SmartCalEngine()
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

FunctionRegistry._bindGlobalSink({
  register: (name, fn) => globalEngine._registry.registerLegacyGlobal(name, fn),
  unregister: name => globalEngine._registry.unregisterLegacyGlobal(name),
});
