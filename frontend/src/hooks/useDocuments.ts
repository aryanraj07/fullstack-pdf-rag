"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "./useAuth";
import { documentKeys } from "@/lib/queryKeys";
import { documentService } from "@/services/documents/service";

// Get all documents belonging to the authenticated user.
export function useDocuments() {
  const { userId, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: documentKeys.lists(userId ?? ""),

    queryFn: documentService.getDocuments,

    enabled: isAuthenticated && Boolean(userId),

    staleTime: 60 * 1000,
  });
}

// Get an individual document using its dedicated endpoint.
export function useDocument(documentId?: string | null) {
  const { userId, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: documentKeys.detail(userId ?? "", documentId ?? ""),

    queryFn: () => {
      if (!documentId) {
        throw new Error("Document ID is required");
      }

      return documentService.getDocument(documentId);
    },

    enabled: isAuthenticated && Boolean(userId) && Boolean(documentId),

    staleTime: 60 * 1000,
  });
}
