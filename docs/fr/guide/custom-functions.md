# Fonctions et extensions

La syntaxe des appels et les implémentations de fonctions sont fournies par des plugins distincts. L’API globale installe `functionCallsPlugin` et `coreFunctionsPlugin`; un nouveau `SmartCalEngine` ne les installe pas automatiquement.

## Fonctions mathématiques standard

`coreFunctionsPlugin` enregistre les fonctions suivantes dans le profil standard :

`abs`, `min`, `max`, `round`, `floor`, `ceil`, `sqrt`, `sin`, `cos`, `tan`, `log`, `pow`, `log2`, `log10`, `sign`, `trunc`, `exp`, `hypot`.

```typescript
import SmartCal from 'smartcal';

SmartCal('sqrt(a ^ 2 + b ^ 2)', { a: 3, b: 4 }); // 5
```

## Enregistrer une fonction globale personnalisée

`FunctionRegistry` est la façade de compatibilité des fonctions utilisées par les API globales. Ses méthodes statiques `get()`, `has()` et `list()` ne consultent que les fonctions personnalisées; les fonctions standards sont installées sur `globalEngine` par `coreFunctionsPlugin`.

```typescript
import { compile, FunctionRegistry } from 'smartcal';

FunctionRegistry.register('clamp', (value, min, max) =>
  Math.min(Math.max(value as number, min as number), max as number),
);

const clampSpeed = compile('clamp(speed, 0, 130)');
clampSpeed.evaluate({ speed: 150 }); // 130

FunctionRegistry.has('clamp'); // true
FunctionRegistry.get('clamp');
FunctionRegistry.list(); // noms des fonctions personnalisées
FunctionRegistry.unregister('clamp');
```

Le registre ne possède pas de méthode `listAll()` ni `clearCustom()`. Une fonction enregistrée est disponible pour les appels suivants via le moteur global; elle n’est pas ajoutée aux instances isolées de `SmartCalEngine`.

## Enregistrer une fonction sur un moteur personnalisé

Pour un moteur isolé, enregistrez la fonction dans un plugin et installez aussi la syntaxe des appels. Le contrat `SmartCalPlugin` s’importe depuis `smartcal/plugin` :

```typescript
import {
  SmartCalEngine,
  functionCallsPlugin,
  identifiersPlugin,
  literalsPlugin,
} from 'smartcal';
import type { SmartCalPlugin } from 'smartcal/plugin';

const domainFunctions: SmartCalPlugin = {
  name: 'domain-functions',
  install(ctx) {
    ctx.functions.register('clamp', (value, min, max) =>
      Math.min(Math.max(value as number, min as number), max as number),
    );
  },
};

const engine = new SmartCalEngine()
  .use(literalsPlugin)
  .use(identifiersPlugin)
  .use(functionCallsPlugin)
  .use(domainFunctions);

engine.evaluate('clamp(speed, 0, 130)', { speed: 150 }); // 130
```

Pour la liste complète des plugins standards et de leurs responsabilités, consultez les [plugins intégrés](/fr/guide/built-in-plugins). Pour installer un plugin sur le moteur global partagé, consultez l’API [`usePlugin()`](/fr/api/use-plugin).
