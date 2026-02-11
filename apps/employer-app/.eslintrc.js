/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  plugins: ['@typescript-eslint'],
  rules: {},
  overrides: [
    {
      files: ['app/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}'],
      rules: {
        'no-hardcoded-colors': 'error',
      },
    },
    {
      files: ['src/design/theme/**/*.{ts,tsx}'],
      rules: {
        'no-hardcoded-colors': 'off',
      },
    },
  ],
  settings: {},
};
