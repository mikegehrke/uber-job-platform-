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
      // Design System Lockdown: app/ und src/ui/
      // Hardcodierte Farben sind verboten.
      // Regel wird via --rulesdir geladen.
      files: ['app/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}'],
      rules: {
        'no-hardcoded-colors': 'error',
      },
    },
    {
      // Theme-Implementierungen dürfen Hex-Werte enthalten (sie DEFINIEREN die Farben)
      files: ['src/design/theme/**/*.{ts,tsx}'],
      rules: {
        'no-hardcoded-colors': 'off',
      },
    },
  ],
  settings: {},
};
