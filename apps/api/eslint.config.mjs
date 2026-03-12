/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-console': 'off',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
];

export default config;
