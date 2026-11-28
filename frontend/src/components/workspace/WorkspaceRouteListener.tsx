"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { useWorkspaceStore } from "@/store/workspace.store";

export default function WorkspaceRouteListener() {
  const pathname = usePathname();

  const closeMobileSidebar = useWorkspaceStore(
    (state) => state.closeMobileSidebar,
  );

  useEffect(() => {
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  return null;
}
