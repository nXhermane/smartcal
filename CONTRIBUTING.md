# Contributing to SmartCal

Thanks for taking the time to contribute to SmartCal.

If you want to fix a bug, improve something, or add a new feature, start by setting up the project locally. This guide covers the basics.

## Requirements

You'll need:

- [Bun](https://bun.sh) `>= 1.3`. CI uses `1.4.4`, as specified by `packageManager`.
- Node.js `>= 20` is optional, but can be useful for IDE tooling and running `tsc`.

## Getting started

Clone the repository and install the dependencies:

```bash
git clone https://github.com/nXhermane/smartcal.git
cd smartcal
bun install
```

## Useful commands

Here are the commands you'll use most often while working on SmartCal.

```bash
bun run dev            # Rebuild on changes
bun run build          # Build the library
bun run examples       # Run examples.ts
bun run docs:dev       # Start the FR/EN documentation site
bun run docs:build     # Build the documentation
bun test               # Run tests
bun run test:watch     # Run tests in watch mode
bun run test:coverage  # Run tests with coverage
bun run bench          # Run benchmarks
bun run lint           # Check code with Biome
bun run lint:fix       # Apply Biome fixes
bun run check-types    # Check TypeScript types
```

Before opening a pull request, run the tests, linter, and type checker:

```bash
bun test && bun run lint && bun run check-types
```

## Project structure

The main source code lives in `src/`. The repository is organized as follows:

```text
smartcal/
├── src/
│   ├── api/              # Public API (SmartCal, compile, etc.)
│   ├── ast/              # AST nodes and walkers
│   ├── compiler/         # JIT compiler and CSP-safe VM
│   ├── engine.ts         # SmartCalEngine
│   ├── errors/           # Error types
│   ├── global-engine.ts  # Default engine and official plugins
│   ├── lifecycle/        # beforeScan / afterEval hooks
│   ├── parser/           # Extensible Pratt parser (NUD/LED)
│   ├── plugin/           # Plugin API, context, and registry
│   ├── plugins/          # Official plugins
│   ├── registry/         # Per-instance function registry
│   ├── scanner/          # Lexer and extensible tokens/operators
│   └── types/            # Shared public types
├── test/                 # Tests organized around src/
├── bench/                # Benchmarks
├── docs/                 # VitePress documentation (FR + EN)
└── scripts/              # Build and benchmark helpers
```

## Working on plugins

Official plugins are in `src/plugins/`. The plugin extension API lives in `src/plugin/`.

A few things to keep in mind when adding or changing a plugin:

1. If a feature affects expression evaluation, make sure both the JIT and VM paths support it.
2. Test both modes using `{ mode: 'jit' }` and `{ mode: 'vm' }`.
3. Prefer creating a separate engine in unit tests with `new SmartCalEngine().use(...)`. Avoid changing `globalEngine` unless you're testing v1 compatibility.

## Commits

SmartCal uses [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint.

| Prefix      | Use it for               |
| ----------- | ------------------------ |
| `feat:`     | A new feature            |
| `fix:`      | A bug fix                |
| `docs:`     | Documentation changes    |
| `perf:`     | Performance improvements |
| `refactor:` | Code restructuring       |
| `test:`     | Tests                    |
| `ci:`       | CI or tooling changes    |

For breaking changes, add `BREAKING CHANGE:` to the commit body or use `feat!:` / `fix!:`.

Husky runs Biome through `lint-staged` before commits and commitlint when checking commit messages.

## Opening a pull request

1. Fork the repository and create a branch from `main`. Use a prefix such as `feat/`, `fix/`, or `docs/`.
2. Make your changes and add tests where needed.
3. Run `bun test`, `bun run lint`, and `bun run check-types`.
4. Open a pull request using the repository template and link any related issues.

Keep pull requests focused. If you're planning a larger change, opening an issue first is a good way to discuss the approach before spending time on implementation.

## Code style

- Biome handles formatting and linting: 2 spaces and a 100-character line width.
- TypeScript runs in strict mode, with `noUncheckedIndexedAccess` enabled.
- Add JSDoc to public APIs.
- Keep changes focused rather than bundling unrelated refactors into the same pull request.

## License

By contributing to SmartCal, you agree that your contributions will be licensed under the [MIT License](./LICENCE).
