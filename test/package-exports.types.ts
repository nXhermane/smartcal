import SmartCal, {
  compile,
  type DataType,
  type DataValue,
  type EvaluationResult,
  SmartCalEngine,
  usePlugin,
} from 'smartcal';
import {
  type ASTNode,
  type ASTNodeDefinition,
  type PluginContext,
  type SmartCalPlugin,
  type Token,
  type TokenHandlerOptions,
  TokenKind,
  type TokenKindId,
} from 'smartcal/plugin';

const customToken: TokenKindId = 'plugin:custom-token';
const token: Token = { kind: TokenKind.Number, value: 42, start: 0 };
const tokenOptions: TokenHandlerOptions = { firstChars: ['@'.charCodeAt(0)] };
const nodeDefinition: ASTNodeDefinition = {
  type: 'PluginNode',
  children: node => (node.operand as ASTNode[] | undefined) ?? [],
  evaluateVM: (node, visit, data) => visit(node.operand, data),
  generateJIT: (node, compileNode) => compileNode(node.operand),
};

const plugin: SmartCalPlugin = {
  name: 'package-contract-test',
  install(context: PluginContext) {
    context.scanner.addTokenHandler(() => null, tokenOptions);
    context.parser.addNud(customToken, (_token, parseExpression) => ({
      type: 'PluginNode',
      operand: parseExpression(0),
    }));
    context.ast.addNodeDefinition(nodeDefinition);
    context.jit.addUnaryOp('~', operand => `(~${operand})`);
    context.vm.addUnaryOp('~', operand => operand as number);
    context.functions.register('identity', value => value as number);
    context.hooks.beforeScan(source => source);
  },
};

const engine = new SmartCalEngine().use(plugin);
// @ts-expect-error Internal extension builders are not part of the public contract.
engine._scannerBuilder;
const data: DataType = {
  amount: 42,
  account: { address: { city: 'Lyon' }, records: [{ score: 42 }] },
  f_amount: compile('amount'),
};
const nestedValue: DataValue = data.account ?? 0;
const result: EvaluationResult = SmartCal('account', data);
const compiledResult: EvaluationResult = compile('amount').evaluate(data);
const engineResult: EvaluationResult = engine.evaluate('amount', data);

usePlugin(plugin);
void [token, nestedValue, result, compiledResult, engineResult];

const noUninstallContract: SmartCalPlugin = {
  name: 'install-only-contract',
  install() {},
  // @ts-expect-error Plugins cannot promise an unsupported uninstall operation.
  uninstall() {},
};
void noUninstallContract;
