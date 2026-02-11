/**
 * Color Roles — semantisch, keine Werte.
 * Interface erzwingt vollständige Implementierung in jedem Theme.
 *
 * textOn*-Rollen: Textfarbe AUF gefüllten Flächen (Buttons, Badges, Toasts).
 * Primitive dürfen NIE Hex-Werte verwenden — nur diese Rollen.
 */
export interface ColorRoles {
  // Hintergrund
  background: string;
  surface: string;
  surfaceElevated: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  // Text auf gefüllten Flächen
  textOnAccent: string;
  textOnDanger: string;
  textOnSuccess: string;
  textInverse: string;

  // Akzent & Status
  border: string;
  accent: string;
  accentMuted: string;
  success: string;
  warning: string;
  danger: string;

  // System
  overlay: string;
  disabled: string;
}

export type ColorRole = keyof ColorRoles;
