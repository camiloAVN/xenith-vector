const base = require('.');

// Extends base config with Next.js rules.
// Requires @next/eslint-plugin-next to be installed in the consuming app.
/** @type {import('eslint').Linter.Config[]} */
const nextConfig = [
  ...base,
  {
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  },
];

module.exports = nextConfig;
