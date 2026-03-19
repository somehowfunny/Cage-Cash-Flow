import { createContext, useContext, type ReactNode } from "react";
import type { User } from "@shared/schema";

const DEFAULT_USER: User = { id: 1, username: "admin", role: "admin", password: "" };

interface AuthContextType {
  user: User;
}

const AuthContext = createContext<AuthContextType>({ user: DEFAULT_USER });

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{ user: DEFAULT_USER }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
