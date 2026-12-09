import type { EvaluationResult } from 'smartcal';
import SmartCal, { compile, SmartCalEngine } from 'smartcal';
import type { SmartCalPlugin, TokenKindId } from 'smartcal/plugin';
import { TokenKind } from 'smartcal/plugin';

const pluginToken: TokenKindId = TokenKind.Number;
const plugin: SmartCalPlugin = {
  name: 'cjs-type-contract',
  install(context) {
    context.scanner.addSingleCharOp('@'.charCodeAt(0), pluginToken);
  },
};

const engine = new SmartCalEngine().use(plugin);
const result: EvaluationResult = SmartCal('amount', { amount: 10 });
const compiled: EvaluationResult = compile('amount').evaluate({ amount: 10 });
const isolated: EvaluationResult = engine.evaluate('amount', { amount: 10 });

void [result, compiled, isolated];
