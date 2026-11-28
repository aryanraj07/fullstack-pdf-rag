"use client";

import Link from "next/link";

import { PanelLeft, FileText, Plus, Menu } from "lucide-react";

import { useWorkspaceStore } from "@/store/workspace.store";
import { useAuth } from "@/hooks/useAuth";

export default function WorkspaceHeader() {
  const { user } = useAuth();

  const toggleSidebar = useWorkspaceStore((state) => state.toggleSidebar);

  const toggleMobileSidebar = useWorkspaceStore(
    (state) => state.toggleMobileSidebar,
  );

  const isSidebarOpen = useWorkspaceStore((state) => state.isSidebarOpen);

  const isMobileSidebarOpen = useWorkspaceStore(
    (state) => state.isMobileSidebarOpen,
  );

  return (
    <header className="flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {/* Desktop toggle */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          aria-expanded={isSidebarOpen}
          className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 md:flex"
        >
          <PanelLeft size={21} />
        </button>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={toggleMobileSidebar}
          aria-label="Toggle navigation"
          aria-expanded={isMobileSidebarOpen}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
        >
          <Menu size={22} />
        </button>

        <Link href="/workspace" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <FileText size={20} />
          </div>

          <span className="text-lg font-bold tracking-tight text-slate-900">
            PDF<span className="text-blue-600">Mind</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/workspace"
          className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:flex"
        >
          <Plus size={16} />
          New PDF
        </Link>

        <div className="h-7 w-px bg-slate-200" />

        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-600">
            {user?.full_name?.charAt(0).toUpperCase() || "U"}
          </div>

          <span className="hidden max-w-32 truncate text-sm font-medium text-slate-700 lg:block">
            {user?.full_name || "User"}
          </span>
        </div>
      </div>
    </header>
  );
}
