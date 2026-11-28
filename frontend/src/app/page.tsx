"use client";

import { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import Header from "@/components/layouts/Header";
import AuthModal, { type AuthMode } from "@/components/auth/AuthModal";

import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const router = useRouter();

  const { user, isLoading, isError, refetch } = useAuth();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");

  const openAuthModal = (mode: AuthMode) => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthOpen(false);
  };

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/workspace");
    }
  }, [user, isLoading, router]);

  // Authentication loading or redirecting.
  if (isLoading || user) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={30} className="animate-spin text-blue-600" />

          <p className="text-sm text-slate-500">
            {user ? "Opening your workspace..." : "Checking your session..."}
          </p>
        </div>
      </main>
    );
  }

  // Network or server error.
  if (isError) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-4">
        <p className="text-sm text-red-600">Unable to verify your session.</p>

        <button
          onClick={() => refetch()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white"
        >
          Try again
        </button>
      </main>
    );
  }

  return (
    <>
      <div className="flex min-h-dvh flex-col bg-slate-50">
        <Header />

        <main className="flex flex-1 items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <FileText size={28} />
            </div>

            <h1 className="mt-5 text-2xl font-bold text-slate-900">
              Welcome to PDFMind
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Sign in to upload PDFs, ask questions, and access your saved
              documents and conversation history.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Create account
              </button>
            </div>
          </div>
        </main>
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={closeAuthModal}
        onSwitch={setAuthMode}
      />
    </>
  );
}
