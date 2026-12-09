# API: `usePlugin()`

Installs a plugin on the shared `globalEngine` used by `SmartCal()`, `compile()`, and the other global APIs.

## Signature

```typescript
function usePlugin(plugin: SmartCalPlugin): void;
```

Application APIs are imported from `smartcal`; plugin authors import `SmartCalPlugin` and `PluginContext` from `smartcal/plugin`.

## Example

```typescript
import SmartCal, { usePlugin } from 'smartcal';
import type { SmartCalPlugin } from 'smartcal/plugin';

const doubleFunctionPlugin: SmartCalPlugin = {
  name: 'example-double-function',
  install(ctx) {
    ctx.functions.register('double', value => (typeof value === 'number' ? value * 2 : 0));
  },
};

usePlugin(doubleFunctionPlugin);
console.log(SmartCal('double(21)')); // 42
```

## Behavior and limitations

- The plugin affects subsequent calls that use the shared global APIs; it is not installed on isolated `SmartCalEngine` instances.
- Plugin names are identifiers. Installing a plugin whose name is already present does not install it a second time.
- Installation is cumulative. There is no `unuse()` method, rollback, or `uninstall` hook; create a separate engine if you need an isolated plugin configuration.
- Plugin code and callbacks are trusted executable code. VM mode prevents dynamic code generation, but does not sandbox plugins.

For an isolated engine, call `engine.use(plugin)` directly; see the [built-in plugin catalog](/guide/built-in-plugins) and [plugin architecture](/internals/plugins-architecture).