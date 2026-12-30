import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, testConnection } from "../firebase/config";
import { authAPI, ensureCurrentUserProfile } from "../services/api";
import { User } from "../types";

interface AuthContextType {
  user: User | null;
  authReady: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  emailVerified: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) => Promise<User>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch {
      // ignore storage errors
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setEmailVerified(false);
        setAuthReady(true);
        setIsLoading(false);
        return;
      }

      setEmailVerified(Boolean(fbUser.emailVerified));
      try {
        await testConnection();
        const profile = await ensureCurrentUserProfile();
        setUser(profile);
      } catch (err) {
        console.error("Failed to load user profile:", err);
        setUser(null);
      } finally {
        setAuthReady(true);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await authAPI.login(email, password);
      setEmailVerified(Boolean(auth.currentUser?.emailVerified));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await authAPI.loginWithGoogle();
      setEmailVerified(Boolean(auth.currentUser?.emailVerified));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await authAPI.register(payload);
      setEmailVerified(Boolean(auth.currentUser?.emailVerified));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const resendVerificationEmail = async (): Promise<void> => {
    await authAPI.sendVerificationEmail();
  };

  const refreshAuth = async (): Promise<void> => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setEmailVerified(Boolean(auth.currentUser.emailVerified));
    const profile = await ensureCurrentUserProfile();
    setUser(profile);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } finally {
      setUser(null);
      setEmailVerified(false);
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isLoading,
        isAuthenticated: Boolean(user),
        emailVerified,
        login,
        loginWithGoogle,
        register,
        resendVerificationEmail,
        refreshAuth,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
