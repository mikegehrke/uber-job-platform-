import type { ColorRoles } from '../tokens/colorRoles';

/**
 * Light Theme — Uber-Referenz.
 * Implementiert alle semantischen Farbrollen.
 * NICHT direkt importieren — nur über ThemeProvider / useColors().
 */
export const light: ColorRoles = {
  background:       '#FFFFFF',
  surface:          '#F6F6F6',
  surfaceElevated:  '#FFFFFF',
  textPrimary:      '#000000',
  textSecondary:    '#545454',
  textMuted:        '#AFAFAF',
  textOnAccent:     '#FFFFFF',
  textOnDanger:     '#FFFFFF',
  textOnSuccess:    '#FFFFFF',
  textInverse:      '#FFFFFF',
  border:           '#E2E2E2',
  accent:           '#276EF1',
  accentMuted:      '#EBF0FE',
  success:          '#05944F',
  warning:          '#FFC043',
  danger:           '#E11900',
  overlay:          'rgba(0,0,0,0.48)',
  disabled:         '#CBCBCB',
};
