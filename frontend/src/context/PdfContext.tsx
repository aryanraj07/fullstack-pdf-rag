"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type UploadStatus = "idle" | "uploading" | "ready" | "error";

type PdfContextType = {
  status: UploadStatus;
  documentId: string | null;
  fileName: string | null;
  fileSize: number | null;
  error: string | null;
  setUploading: () => void;
  setReady: (data: {
    documentId: string;
    fileName: string;
    fileSize: number;
  }) => void;
  setError: (message: string) => void;
  resetDocument: () => void;
};

const PdfContext = createContext<PdfContextType | null>(null);

export function PdfProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [error, setErrorMessage] = useState<string | null>(null);

  const setUploading = () => {
    setStatus("uploading");
    setErrorMessage(null);
  };

  const setReady = (data: {
    documentId: string;
    fileName: string;
    fileSize: number;
  }) => {
    setDocumentId(data.documentId);
    setFileName(data.fileName);
    setFileSize(data.fileSize);
    setErrorMessage(null);
    setStatus("ready");
  };

  const setError = (message: string) => {
    setErrorMessage(message);
    setStatus("error");
  };

  const resetDocument = () => {
    setStatus("idle");
    setDocumentId(null);
    setFileName(null);
    setFileSize(null);
    setErrorMessage(null);
  };

  return (
    <PdfContext.Provider
      value={{
        status,
        documentId,
        fileName,
        fileSize,
        error,
        setUploading,
        setReady,
        setError,
        resetDocument,
      }}
    >
      {children}
    </PdfContext.Provider>
  );
}

export function usePdfContext() {
  const context = useContext(PdfContext);

  if (!context) {
    throw new Error("usePdfContext must be used inside PdfProvider");
  }

  return context;
}
