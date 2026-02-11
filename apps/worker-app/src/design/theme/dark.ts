import type { ColorRoles } from '../tokens/colorRoles';

/**
 * Dark Theme — Uber-Referenz.
 * Implementiert alle semantischen Farbrollen.
 * NICHT direkt importieren — nur über ThemeProvider / useColors().
 */
export const dark: ColorRoles = {
  background:       '#000000',
  surface:          '#141414',
  surfaceElevated:  '#1F1F1F',
  textPrimary:      '#FFFFFF',
  textSecondary:    '#AFAFAF',
  textMuted:        '#6B6B6B',
  textOnAccent:     '#FFFFFF',
  textOnDanger:     '#FFFFFF',
  textOnSuccess:    '#FFFFFF',
  textInverse:      '#000000',
  border:           '#333333',
  accent:           '#5B91F5',
  accentMuted:      '#1A2744',
  success:          '#06C167',
  warning:          '#FFC043',
  danger:           '#FF6347',
  overlay:          'rgba(0,0,0,0.72)',
  disabled:         '#4A4A4A',
};
