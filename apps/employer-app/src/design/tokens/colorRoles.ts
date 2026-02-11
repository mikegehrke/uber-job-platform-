/**
 * Color Roles — semantisch, keine Werte.
 * Interface erzwingt vollständige Implementierung in jedem Theme.
 *
 * textOn*-Rollen: Textfarbe AUF gefüllten Flächen (Buttons, Badges, Toasts).
 * Primitive dürfen NIE Hex-Werte verwenden — nur diese Rollen.
 */
export interface ColorRoles {
  background: string;
  surface: string;
  surfaceElevated: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  textOnAccent: string;
  textOnDanger: string;
  textOnSuccess: string;
  textInverse: string;

  border: string;
  accent: string;
  accentMuted: string;
  success: string;
  warning: string;
  danger: string;

  overlay: string;
  disabled: string;
}

export type ColorRole = keyof ColorRoles;
