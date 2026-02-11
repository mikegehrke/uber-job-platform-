import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type { ColorRoles } from '../tokens/colorRoles';
import { light } from './light';
import { dark } from './dark';

/**
 * Theme Context — stellt die aktiven ColorRoles bereit.
 * Entscheidet automatisch basierend auf System-Präferenz.
 */

const ThemeContext = createContext<ColorRoles>(light);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const colors = useMemo(() => (scheme === 'dark' ? dark : light), [scheme]);

  return (
    <ThemeContext.Provider value={colors}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Hook: Gibt die aktiven Color Roles zurück.
 * Jede UI-Primitive nutzt diesen Hook statt hardcodierter Farben.
 */
export function useColors(): ColorRoles {
  return useContext(ThemeContext);
}
