import React, { createContext, useContext } from 'react';
import type { DesignStyle } from './cozyTheme';

export interface DesignContextValue {
  designStyle: DesignStyle;
  resolvedTheme: 'dark' | 'light';
}

const DesignContext = createContext<DesignContextValue>({
  designStyle: 'minimal',
  resolvedTheme: 'dark',
});

interface DesignProviderProps extends DesignContextValue {
  children: React.ReactNode;
}

export const DesignProvider: React.FC<DesignProviderProps> = ({
  designStyle,
  resolvedTheme,
  children,
}) => (
  <DesignContext.Provider value={{ designStyle, resolvedTheme }}>
    {children}
  </DesignContext.Provider>
);

export function useDesign(): DesignContextValue {
  return useContext(DesignContext);
}
