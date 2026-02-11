import { TextStyle } from 'react-native';

/**
 * Typography Roles — semantische Textstile.
 * Keine konkreten Fonts. Rollen bestimmen Hierarchie.
 */
export const typography: Record<TypographyRole, TextStyle> = {
  display:  { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -0.5 },
  title:    { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  header:   { fontSize: 22, lineHeight: 28, fontWeight: '600' },
  subheader:{ fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body:     { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  bodyBold: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption:  { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro:    { fontSize: 11, lineHeight: 14, fontWeight: '500', letterSpacing: 0.5, textTransform: 'uppercase' },
};

export type TypographyRole =
  | 'display'
  | 'title'
  | 'header'
  | 'subheader'
  | 'body'
  | 'bodyBold'
  | 'caption'
  | 'micro';
