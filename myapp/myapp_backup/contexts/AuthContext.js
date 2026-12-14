import React, { createContext, useContext, useState } from "react";
import { loginAccount, loginWithGoogle, registerAccount as createAccount } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);

  async function registerAccount(details) {
    return createAccount(details);
  }

  async function authenticate(identifier, password, identifierType) {
    const result = await loginAccount(identifier, password, identifierType);
    const nextSession = { token: result.access_token, user: result.user };
    setSession(nextSession);
    return nextSession;
  }

  async function authenticateWithGoogle(idToken) {
    const result = await loginWithGoogle(idToken);
    const nextSession = { token: result.access_token, user: result.user };
    setSession(nextSession);
    return nextSession;
  }

  function logout() {
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, account: session?.user || null, token: session?.token || null, registerAccount, authenticate, authenticateWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}