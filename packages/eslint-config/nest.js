const base = require('.');

/** @type {import('eslint').Linter.Config[]} */
const nestConfig = [
  ...base,
  {
    rules: {
      'no-console': 'off',
    },
  },
];

module.exports = nestConfig;
