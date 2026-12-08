import { SmartCalEngine } from '../../src/engine';
import { parse as parseSource } from '../../src/parser/parser';
import { arrayLiteralsPlugin } from '../../src/plugins/array-literals';
import { conditionalsPlugin } from '../../src/plugins/conditionals';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';
import { functionCallsPlugin } from '../../src/plugins/function-calls';
import { groupingPlugin } from '../../src/plugins/grouping';
import { identifiersPlugin } from '../../src/plugins/identifiers';
import { literalsPlugin } from '../../src/plugins/literals';
import { memberAccessPlugin } from '../../src/plugins/member-access';

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(groupingPlugin)
  .use(coreOperatorsPlugin)
  .use(conditionalsPlugin)
  .use(functionCallsPlugin)
  .use(arrayLiteralsPlugin)
  .use(memberAccessPlugin);
const extensions = engine._parserBuilder.build();
const scannerExtensions = engine._scannerBuilder.build();

export const parse = (source: string) => parseSource(source, extensions, scannerExtensions);
