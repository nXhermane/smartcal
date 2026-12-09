# Mesures & Benchmarks

> [!NOTE]
> Ces résultats et leurs métadonnées d’environnement sont générés par `bun run bench:save`.
> Le tableau est un instantané d’un seul passage, pas une garantie de performance portable. Utilisez `bench:capture` pour des comparaisons répétées avec vérification de l’environnement.

<!-- bench-content-start -->
<!-- Cette section est auto-générée. Ne pas modifier manuellement. -->

<!-- @include: ../../internals/benchmarks.generated.md -->

<!-- bench-content-end -->

---

## Reproductibilité des Benchmarks

Les mesures de performance doivent être prises sur la même machine, avec les mêmes versions de Bun et Vitest, et sans autres tâches lourdes en cours. Les captures contiennent cinq exécutions indépendantes par défaut; la comparaison utilise la médiane de débit et refuse les environnements ou scénarios différents. Exécutez la capture de référence puis celle du candidat dans le même environnement :

```bash
# Sur la version de référence
bun run bench:capture -- --label=baseline --output=/tmp/smartcal-baseline.json

# Sur la version candidate, sans déplacer ni modifier la capture de référence
bun run bench:capture -- --label=candidate --output=/tmp/smartcal-candidate.json

# Comparer les médianes
bun run bench:compare -- --baseline=/tmp/smartcal-baseline.json --candidate=/tmp/smartcal-candidate.json
```

Chaque capture exige au moins trois passages et inclut le runtime, le système, l’architecture, le processeur, le nombre de cœurs et la version de Vitest. `bun run bench:save` reste réservé à la génération des tableaux de documentation; utilisez les captures ci-dessus pour comparer des changements de code.
