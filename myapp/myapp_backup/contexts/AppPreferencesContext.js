import React, { createContext, useContext, useState } from "react";

const AppPreferencesContext = createContext(null);

export function AppPreferencesProvider({ children }) {
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [scanTipsEnabled, setScanTipsEnabled] = useState(true);

  return (
    <AppPreferencesContext.Provider
      value={{ hapticsEnabled, setHapticsEnabled, scanTipsEnabled, setScanTipsEnabled }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const context = useContext(AppPreferencesContext);
  if (!context) {
    throw new Error("useAppPreferences must be used within an AppPreferencesProvider");
  }
  return context;
}