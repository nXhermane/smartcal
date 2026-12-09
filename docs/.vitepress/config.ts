import { withMermaid } from 'vitepress-mermaid-viewer';
import { version } from './../../package.json';

const currentVersion = version;
const repositoryUrl = 'https://github.com/nXhermane/smartcal';

export default withMermaid({
  title: 'SmartCal',
  description:
    'A TypeScript expression engine with reusable compilation, JIT and CSP-compatible VM execution, and an extensible plugin system.',
  lang: 'en-US',
  base: '/smartcal/',
  cleanUrls: true,
  lastUpdated: true,

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/smartcal-favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#0e7490' }],
    [
      'meta',
      {
        name: 'description',
        content:
          'Evaluate formula strings with SmartCal’s JIT compiler or CSP-compatible VM. Start with the standard language profile or compose a custom engine from plugins.',
      },
    ],
    [
      'meta',
      {
        name: 'keywords',
        content:
          'expression engine, formula evaluator, TypeScript, JavaScript, JIT compiler, CSP-compatible VM, Pratt parser, plugins',
      },
    ],
    ['meta', { property: 'og:title', content: 'SmartCal — TypeScript Expression Engine' }],
    [
      'meta',
      {
        property: 'og:description',
        content:
          'Evaluate and compile formula strings with an explicit standard plugin profile, JIT execution, or a CSP-compatible VM.',
      },
    ],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  themeConfig: {
    logo: {
      light: '/smartcal-logo-light.svg',
      dark: '/smartcal-logo-dark.svg',
      alt: 'SmartCal',
    },
    siteTitle: 'SmartCal',
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'API reference', link: '/api/smartcal' },
      { text: 'Internals', link: '/internals/architecture' },
      {
        text: `v${currentVersion}`,
        items: [
          { text: 'Changelog', link: `${repositoryUrl}/blob/master/CHANGELOG.md` },
          { text: 'GitHub repository', link: repositoryUrl },
          { text: 'npm package', link: 'https://www.npmjs.com/package/smartcal' },
        ],
      },
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/introduction' },
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Migration to v2', link: '/guide/migration-v1-to-v2' },
            { text: 'Syntax and operators', link: '/guide/syntax-and-operators' },
            { text: 'Built-in plugins', link: '/guide/built-in-plugins' },
            { text: 'Sub-formulas', link: '/guide/sub-formulas-and-dag' },
            { text: 'Functions and extensions', link: '/guide/custom-functions' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'API reference',
          items: [
            { text: 'SmartCal()', link: '/api/smartcal' },
            { text: 'compile()', link: '/api/compile' },
            { text: 'isValidExpression()', link: '/api/is-valid-expression' },
            { text: 'extractVariables()', link: '/api/extract-variables' },
            { text: 'FunctionRegistry', link: '/api/function-registry' },
            { text: 'usePlugin()', link: '/api/use-plugin' },
            { text: 'Errors', link: '/api/errors' },
          ],
        },
      ],
      '/internals/': [
        {
          text: 'Internals',
          items: [
            { text: 'Engine architecture', link: '/internals/architecture' },
            { text: 'Scanner and Pratt parser', link: '/internals/pratt-parser' },
            { text: 'JIT and VM', link: '/internals/jit-and-vm' },
            { text: 'Plugin architecture', link: '/internals/plugins-architecture' },
            { text: 'Benchmarks', link: '/internals/benchmarks' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: repositoryUrl }],
    footer: {
      message: 'Released under the MIT License.',
      copyright: `Copyright © 2026 nXhermane`,
    },
    search: { provider: 'local' },
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
    },
    fr: {
      label: 'Français',
      lang: 'fr-FR',
      title: 'SmartCal',
      description:
        'Moteur d’expressions TypeScript avec compilation réutilisable, exécution JIT ou VM compatible CSP, et système de plugins.',
      themeConfig: {
        nav: [
          { text: 'Guide', link: '/fr/guide/getting-started' },
          { text: 'Référence API', link: '/fr/api/smartcal' },
          { text: 'Internes', link: '/fr/internals/architecture' },
          {
            text: `v${currentVersion}`,
            items: [
              { text: 'Journal des modifications', link: `${repositoryUrl}/blob/master/CHANGELOG.md` },
              { text: 'Dépôt GitHub', link: repositoryUrl },
              { text: 'Paquet npm', link: 'https://www.npmjs.com/package/smartcal' },
            ],
          },
        ],
        sidebar: {
          '/fr/guide/': [
            {
              text: 'Guide',
              items: [
                { text: 'Introduction', link: '/fr/guide/introduction' },
                { text: 'Prise en main', link: '/fr/guide/getting-started' },
                { text: 'Migration vers v2', link: '/fr/guide/migration-v1-to-v2' },
                { text: 'Syntaxe et opérateurs', link: '/fr/guide/syntax-and-operators' },
                { text: 'Plugins intégrés', link: '/fr/guide/built-in-plugins' },
                { text: 'Sous-formules', link: '/fr/guide/sub-formulas-and-dag' },
                { text: 'Fonctions et extensions', link: '/fr/guide/custom-functions' },
              ],
            },
          ],
          '/fr/api/': [
            {
              text: 'Référence API',
              items: [
                { text: 'SmartCal()', link: '/fr/api/smartcal' },
                { text: 'compile()', link: '/fr/api/compile' },
                { text: 'isValidExpression()', link: '/fr/api/is-valid-expression' },
                { text: 'extractVariables()', link: '/fr/api/extract-variables' },
                { text: 'FunctionRegistry', link: '/fr/api/function-registry' },
                { text: 'usePlugin()', link: '/fr/api/use-plugin' },
                { text: 'Erreurs', link: '/fr/api/errors' },
              ],
            },
          ],
          '/fr/internals/': [
            {
              text: 'Internes',
              items: [
                { text: 'Architecture du moteur', link: '/fr/internals/architecture' },
                { text: 'Scanner et parseur Pratt', link: '/fr/internals/pratt-parser' },
                { text: 'JIT et VM', link: '/fr/internals/jit-and-vm' },
                { text: 'Architecture des plugins', link: '/fr/internals/plugins-architecture' },
                { text: 'Benchmarks', link: '/fr/internals/benchmarks' },
              ],
            },
          ],
        },
        footer: {
          message: 'Distribué sous licence MIT.',
          copyright: `Copyright © 2026 nXhermane`,
        },
      },
    },
  },

  mermaid: {
    theme: 'base',
    themeVariables: {
      primaryColor: '#cffafe',
      primaryTextColor: '#164e63',
      primaryBorderColor: '#0e7490',
      lineColor: '#0e7490',
      secondaryColor: '#f0fdf4',
      tertiaryColor: '#faf5ff',
      tertiaryBorderColor: '#0e7490',
      tertiaryTextColor: '#164e63',
      edgeLabelBackground: '#ffffff',
    },
    themeCSS: `
      .dark .mermaid {
        --primary-color: #164e63;
        --primary-text-color: #ecfeff;
        --primary-border-color: #67e8f9;
        --line-color: #67e8f9;
        --secondary-color: #064e3b;
        --tertiary-color: #164e63;
        --tertiary-border-color: #22d3ee;
        --tertiary-text-color: #ecfeff;
        --edge-label-background: #0f172a;
      }
    `,
  },

  vite: {
    optimizeDeps: {
      include: ['mermaid', 'fastdom', 'dayjs'],
    },
    ssr: {
      noExternal: ['mermaid', 'vitepress-mermaid-viewer'],
    },
  },
});
