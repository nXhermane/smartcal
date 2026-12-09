# API : `usePlugin()`

Installe un plugin sur le `globalEngine` partagé par `SmartCal()`, `compile()` et les autres API globales.

## Signature

```typescript
function usePlugin(plugin: SmartCalPlugin): void;
```

Les API destinées aux applications s’importent depuis `smartcal`; les auteurs de plugins importent `SmartCalPlugin` et `PluginContext` depuis `smartcal/plugin`.

## Exemple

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

## Comportement et limites

- Le plugin affecte les appels suivants qui utilisent les API globales partagées; il n’est pas installé sur les instances isolées de `SmartCalEngine`.
- Le nom du plugin sert d’identifiant. Un plugin dont le nom est déjà installé n’est pas installé une seconde fois.
- L’installation est cumulative. Il n’existe ni méthode `unuse()`, ni rollback, ni hook `uninstall`; créez un moteur séparé pour isoler une configuration de plugins.
- Le code des plugins et leurs callbacks sont du code exécutable de confiance. Le mode VM interdit la génération de code dynamique, mais ne sandboxe pas les plugins.

Pour un moteur isolé, appelez directement `engine.use(plugin)`; consultez le [catalogue des plugins intégrés](/fr/guide/built-in-plugins) et l’[architecture des plugins](/fr/internals/plugins-architecture).