"use client";

import React from "react";
import { useAuth } from "@/hooks/useAuth";

interface AuthProviderProps {
  children: React.ReactNode;
}

const AuthProvider = ({ children }: AuthProviderProps) => {
  // Initializes authentication on application startup.
  // Header and other components share the same query.
  useAuth();

  return <>{children}</>;
};

export default AuthProvider;
