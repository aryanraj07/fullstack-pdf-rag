"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { authService } from "@/services/auth/service";
import type { User } from "@/types/auth";
import { AUTH_QUERY_KEY } from "@/hooks/useAuth";

interface Props {
  onSuccess: () => void;
  onSwitch: () => void;
}

export default function RegisterForm({ onSuccess, onSwitch }: Props) {
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      queryClient.setQueryData<User>(AUTH_QUERY_KEY, data.user);
      onSuccess();
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError("");

    if (password !== confirmPassword) {
      setValidationError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setValidationError("Password must contain at least 8 characters.");
      return;
    }

    registerMutation.mutate({
      full_name: fullName,
      email,
      password,
    });
  };

  const errorMessage = registerMutation.isError
    ? axios.isAxiosError(registerMutation.error)
      ? registerMutation.error.response?.data?.detail ||
        "Unable to create account. Please try again."
      : "Something went wrong."
    : null;

  const inputClass =
    "h-[46px] w-full rounded-[9px] border border-[#dce3ed] bg-white px-[13px] text-sm text-[#172b46] outline-none transition-all placeholder:text-[#a6b0bf] focus:border-[#315efb] focus:ring-[3px] focus:ring-[#315efb]/10";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label
          htmlFor="register-name"
          className="text-[13px] font-semibold text-slate-700"
        >
          Full name
        </label>

        <input
          id="register-name"
          type="text"
          placeholder="Your full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          autoComplete="name"
          maxLength={150}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="register-email"
          className="text-[13px] font-semibold text-slate-700"
        >
          Email address
        </label>

        <input
          id="register-email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className={inputClass}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="register-password"
          className="text-[13px] font-semibold text-slate-700"
        >
          Password
        </label>

        <div className="relative">
          <input
            id="register-password"
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            className={`${inputClass} pr-[65px]`}
            required
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#315efb] hover:text-[#244bd4]"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="confirm-password"
          className="text-[13px] font-semibold text-slate-700"
        >
          Confirm password
        </label>

        <input
          id="confirm-password"
          type="password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          className={inputClass}
          required
        />
      </div>

      {(validationError || errorMessage) && (
        <div
          role="alert"
          className="rounded-lg border border-[#fecdca] bg-[#fef3f2] px-[13px] py-[11px] text-[13px] text-[#b42318]"
        >
          {validationError || errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={registerMutation.isPending}
        className="mt-0.5 h-[47px] w-full rounded-[9px] bg-[#315efb] text-sm font-bold text-white transition-colors hover:bg-[#244bd4] disabled:cursor-not-allowed disabled:opacity-65"
      >
        {registerMutation.isPending ? "Creating account..." : "Create account"}
      </button>

      <p className="mt-0.5 text-center text-[13px] text-[#7b8798]">
        Already have an account?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="font-bold text-[#315efb] hover:text-[#244bd4]"
        >
          Sign in
        </button>
      </p>
    </form>
  );
}
