"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "./useAuth";

import { documentKeys } from "@/lib/queryKeys";

import { documentService } from "@/services/documents/service";

import type {
  DocumentUploadPayload,
  DocumentUploadResponse,
} from "@/types/document";

export function useDocumentUpload() {
  const queryClient = useQueryClient();

  const { userId } = useAuth();

  return useMutation<DocumentUploadResponse, Error, DocumentUploadPayload>({
    mutationFn: (payload) => {
      if (!userId) {
        throw new Error("Authentication required");
      }

      return documentService.upload(payload);
    },

    onSuccess: () => {
      if (!userId) return;

      void queryClient.invalidateQueries({
        queryKey: documentKeys.user(userId),
      });
    },
  });
}
