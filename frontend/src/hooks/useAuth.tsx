"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { authKeys } from "@/lib/queryKeys";
import { authService } from "@/services/auth/service";
import type { User } from "@/types/auth";

export const AUTH_QUERY_KEY = authKeys.me();

async function getCurrentUser(): Promise<User | null> {
  try {
    // First, try the existing access token.
    return await authService.me();
  } catch (error) {
    // Only attempt refresh when the access token is unauthorized.
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }

    try {
      // Refresh the access and refresh cookies.
      const response = await authService.refresh();

      // Refresh endpoint returns { user }.
      return response.user;
    } catch (refreshError) {
      // Invalid/expired refresh token means the user is logged out.
      if (
        axios.isAxiosError(refreshError) &&
        refreshError.response?.status === 401
      ) {
        return null;
      }

      throw refreshError;
    }
  }
}

export const useAuth = () => {
  const queryClient = useQueryClient();

  const meQuery = useQuery<User | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const refreshMutation = useMutation({
    mutationFn: authService.refresh,

    onSuccess: (response) => {
      queryClient.setQueryData<User>(AUTH_QUERY_KEY, response.user);
    },
  });

  const user = meQuery.data ?? null;

  return {
    user,
    userId: user?.id ?? null,
    isAuthenticated: !!user,
    isLoading: meQuery.isPending,
    isError: meQuery.isError,

    refetch: meQuery.refetch,

    refresh: refreshMutation.mutateAsync,
    isRefreshing: refreshMutation.isPending,
  };
};
