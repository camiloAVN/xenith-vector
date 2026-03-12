import pluginNext from '@next/eslint-plugin-next';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    plugins: {
      '@next/next': pluginNext,
    },
    rules: {
      ...pluginNext.configs.recommended.rules,
      ...pluginNext.configs['core-web-vitals'].rules,
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**'],
  },
];

export default config;
