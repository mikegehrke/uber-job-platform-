/**
 * ESLint Custom Plugin: @uber-job/design-system
 * Enthält alle Design-System-Guardrails.
 */
module.exports = {
  rules: {
    'no-hardcoded-colors': require('./no-hardcoded-colors'),
  },
};
