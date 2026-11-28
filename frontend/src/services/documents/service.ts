import { axiosInstance } from "@/lib/axios";

import type {
  DocumentUploadPayload,
  DocumentUploadResponse,
} from "@/types/document";

import type { DocumentSummary } from "@/types/conversation";

export const documentService = {
  upload: async ({
    file,
  }: DocumentUploadPayload): Promise<DocumentUploadResponse> => {
    const formData = new FormData();

    formData.append("file", file);

    const response = await axiosInstance.post<DocumentUploadResponse>(
      "/documents/upload",
      formData,
    );

    return response.data;
  },

  getDocuments: async (): Promise<DocumentSummary[]> => {
    const response = await axiosInstance.get<DocumentSummary[]>("/documents");

    return response.data;
  },

  getDocument: async (documentId: string): Promise<DocumentSummary> => {
    const response = await axiosInstance.get<DocumentSummary>(
      `/documents/${documentId}`,
    );

    return response.data;
  },
};
