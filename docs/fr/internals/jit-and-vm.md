# Exécution JIT et VM

`compile()` scanne et analyse une expression, puis prépare un mode d’exécution. Réutiliser le `CompiledExpression` évite de répéter le scan et l’analyse; le débit dépend toujours de la complexité de la formule, du runtime et du matériel.

## Mode JIT

Avec `mode: 'jit'`, les définitions AST enregistrées génèrent du code source JavaScript. SmartCal construit l’évaluateur avec `new Function`; il n’émet pas directement du code machine ou du bytecode V8. Une Content Security Policy de navigateur qui bloque la génération dynamique peut exiger `unsafe-eval`; dans ce cas, la compilation lève `JITError`.

## Mode VM

Avec `mode: 'vm'`, l’interpréteur parcourt récursivement l’AST et envoie ses nœuds aux handlers VM enregistrés. Il ne construit pas de source exécutable et n’appelle pas `new Function`. La VM évite la génération de code dynamique, mais ne sandboxe pas le code des plugins personnalisés ni les fonctions appelées par une expression.

## Mode automatique

`mode: 'auto'` est le mode par défaut. `createExecutor()` appelle `isJITAvailable()` et sélectionne le JIT si la vérification d’exécution autorise `new Function`; sinon, il sélectionne la VM. Il ne garantit pas de réessayer en VM si la génération JIT échoue ensuite.

| Mode | Chemin d’exécution | Génération de code dynamique | Motif courant |
| :--- | :--- | :--- | :--- |
| `jit` | Fonction JavaScript générée | Oui, via `new Function` | Le runtime autorise la génération de code. |
| `vm` | Visiteurs AST enregistrés | Non | Le runtime interdit la génération de code dynamique. |
| `auto` | JIT si disponible, sinon VM | Selon la vérification | Choix par défaut adapté au runtime. |

Tous les modes prennent en charge le même profil standard lorsque ses plugins sont installés. Les littéraux de tableaux renvoient de vrais tableaux en JIT comme en VM. Consultez la [méthodologie des benchmarks](/fr/internals/benchmarks); aucun débit unique ne vaut pour toutes les formules et tous les environnements.
