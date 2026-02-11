/**
 * ESLint Custom Rule: no-hardcoded-colors
 *
 * Verbietet hardcodierte Farbwerte (#hex, rgb(), rgba(), hsl(), hsla())
 * in app/ und src/ui/ Dateien.
 *
 * Farben dürfen NUR über useColors() → ColorRoles bezogen werden.
 * Einzige erlaubte Ausnahme: 'transparent'.
 */

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow hardcoded color values. Use useColors() and ColorRoles instead.',
    },
    messages: {
      noHex: 'Hardcoded Hex-Farbe "{{value}}" verboten. Verwende useColors() → ColorRoles.',
      noRgb: 'Hardcoded rgb/rgba/hsl/hsla "{{value}}" verboten. Verwende useColors() → ColorRoles.',
    },
    schema: [],
  },
  create(context) {
    // Nur in app/ und src/ui/ enforced
    const filePath = context.getFilename();
    const isEnforced =
      filePath.includes('/app/') ||
      filePath.includes('/src/ui/');

    if (!isEnforced) return {};

    // 'transparent' ist erlaubt
    const ALLOWED = new Set(['transparent']);

    return {
      Literal(node) {
        if (typeof node.value !== 'string') return;
        const val = node.value.trim();

        if (ALLOWED.has(val)) return;

        // Hex: #RGB, #RRGGBB, #RRGGBBAA
        if (/^#[0-9a-fA-F]{3,8}$/.test(val)) {
          context.report({ node, messageId: 'noHex', data: { value: val } });
          return;
        }

        // rgb(), rgba(), hsl(), hsla()
        if (/^(rgb|rgba|hsl|hsla)\s*\(/.test(val)) {
          context.report({ node, messageId: 'noRgb', data: { value: val } });
        }
      },

      TemplateLiteral(node) {
        for (const quasi of node.quasis) {
          const raw = quasi.value.raw;
          if (/^#[0-9a-fA-F]{3,8}$/.test(raw.trim())) {
            context.report({ node, messageId: 'noHex', data: { value: raw.trim() } });
          }
        }
      },
    };
  },
};
