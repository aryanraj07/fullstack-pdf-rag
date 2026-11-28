import { axiosInstance, publicAxios } from "@/lib/axios";
import type { User } from "@/types/auth";

interface AuthResponse {
  user: User;
}

interface MessageResponse {
  message: string;
}

interface RegisterPayload {
  email: string;
  password: string;
  full_name?: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  register: async (payload: RegisterPayload) => {
    const { data } = await publicAxios.post<AuthResponse>(
      "/auth/register",
      payload,
    );

    return data;
  },

  login: async (payload: LoginPayload) => {
    const { data } = await publicAxios.post<AuthResponse>(
      "/auth/login",
      payload,
    );

    return data;
  },

  me: async () => {
    const { data } = await axiosInstance.get<User>("/auth/me");

    return data;
  },

  refresh: async () => {
    const { data } = await axiosInstance.post<AuthResponse>("/auth/refresh");

    return data;
  },

  logout: async () => {
    const { data } = await axiosInstance.post<MessageResponse>("/auth/logout");

    return data;
  },
};
