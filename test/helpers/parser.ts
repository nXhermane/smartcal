import { SmartCalEngine } from '../../src/engine';
import { parse as parseSource } from '../../src/parser/parser';
import { coreOperatorsPlugin } from '../../src/plugins/core-operators';

const engine = new SmartCalEngine().use(coreOperatorsPlugin);
const extensions = engine._parserBuilder.build();

export const parse = (source: string) => parseSource(source, extensions);
