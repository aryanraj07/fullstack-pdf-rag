"use client";

import { useEffect } from "react";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

export type AuthMode = "login" | "register";

interface Props {
  isOpen: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onSwitch: (mode: AuthMode) => void;
}

export default function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSwitch,
}: Props) {
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-[5px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative my-auto max-h-[calc(100dvh-32px)] w-full max-w-[440px] animate-[modalEnter_200ms_ease-out] overflow-y-auto rounded-[18px] bg-white shadow-[0_25px_80px_rgba(0,0,0,0.2)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 z-10 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-slate-100 text-2xl leading-none text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900"
        >
          &times;
        </button>

        <div className="px-6 pb-6 pt-9 sm:px-[34px] sm:pb-7">
          <div className="mb-5 flex justify-center">
            <div className="flex items-center gap-2 text-xl font-bold tracking-tight text-[#172b46]">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#315efb] text-lg text-white">
                P
              </span>
              <span>
                PDF<span className="text-[#315efb]">Mind</span>
              </span>
            </div>
          </div>

          <h2 className="text-center text-[23px] font-bold tracking-tight text-[#172b46] sm:text-[26px]">
            {initialMode === "login" ? "Welcome back" : "Create your account"}
          </h2>

          <p className="mb-7 mt-2 text-center text-[13px] leading-relaxed text-[#8290a3]">
            {initialMode === "login"
              ? "Sign in to continue learning with your documents."
              : "Create an account and start learning smarter with PDFMind."}
          </p>

          {initialMode === "login" ? (
            <LoginForm
              onSuccess={onClose}
              onSwitch={() => onSwitch("register")}
            />
          ) : (
            <RegisterForm
              onSuccess={onClose}
              onSwitch={() => onSwitch("login")}
            />
          )}

          <div className="mt-7 border-t border-slate-100 pt-4 text-center text-[11px] leading-relaxed text-slate-400">
            By continuing, you agree to our{" "}
            <a href="/terms" className="text-slate-500 hover:text-[#315efb]">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="/privacy" className="text-slate-500 hover:text-[#315efb]">
              Privacy Policy
            </a>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
