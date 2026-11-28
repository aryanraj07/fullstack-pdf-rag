"use client";

import { Suspense, useEffect, type ReactNode } from "react";

import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";

import ConversationSidebar from "@/components/conversation/ConversationSidebar";
import WorkspaceHeader from "@/components/WorkspaceHeader";
import WorkspaceRouteListener from "@/components/workspace/WorkspaceRouteListener";

import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceStore } from "@/store/workspace.store";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const router = useRouter();

  const { user, isLoading, isError, refetch } = useAuth();

  const isSidebarOpen = useWorkspaceStore((state) => state.isSidebarOpen);

  const isMobileSidebarOpen = useWorkspaceStore(
    (state) => state.isMobileSidebarOpen,
  );

  const closeMobileSidebar = useWorkspaceStore(
    (state) => state.closeMobileSidebar,
  );

  // Redirect unauthenticated users.
  useEffect(() => {
    if (!isLoading && !isError && !user) {
      router.replace("/");
    }
  }, [user, isLoading, isError, router]);

  // Close mobile sidebar using Escape.
  useEffect(() => {
    if (!isMobileSidebarOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobileSidebar();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isMobileSidebarOpen, closeMobileSidebar]);

  if (isLoading) {
    return (
      <main className="flex h-dvh items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={30} className="animate-spin text-blue-600" />

          <p className="text-sm text-slate-500">Loading your workspace...</p>
        </div>
      </main>
    );
  }

  if (isError && !user) {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-sm text-red-600">Unable to verify your session.</p>

        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm text-white"
        >
          Try again
        </button>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-50">
      {/* Route change listener */}
      <Suspense fallback={null}>
        <WorkspaceRouteListener />
      </Suspense>

      {/* Persistent workspace header */}
      <div className="shrink-0">
        <WorkspaceHeader />
      </div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop sidebar */}
        {isSidebarOpen && (
          <aside className="hidden h-full w-80 shrink-0 overflow-hidden border-r border-slate-200 bg-white md:block">
            <Suspense fallback={<SidebarFallback />}>
              <ConversationSidebar />
            </Suspense>
          </aside>
        )}

        {/* Mobile sidebar overlay */}
        {isMobileSidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileSidebar}
            className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          />
        )}

        {/* Mobile sidebar drawer */}
        {isMobileSidebarOpen && (
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
            className="fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-80 flex-col bg-white shadow-xl md:hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
              <span className="text-sm font-semibold text-slate-800">
                Navigation
              </span>

              <button
                type="button"
                onClick={closeMobileSidebar}
                aria-label="Close sidebar"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              <Suspense fallback={<SidebarFallback />}>
                <ConversationSidebar />
              </Suspense>
            </div>
          </aside>
        )}

        {/* Dynamic workspace content */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <Suspense fallback={<WorkspaceFallback />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}

function SidebarFallback() {
  return (
    <div className="flex h-full items-center justify-center">
      <Loader2 size={24} className="animate-spin text-blue-600" />
    </div>
  );
}

function WorkspaceFallback() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={28} className="animate-spin text-blue-600" />

        <p className="text-sm text-slate-500">Loading conversation...</p>
      </div>
    </div>
  );
}
