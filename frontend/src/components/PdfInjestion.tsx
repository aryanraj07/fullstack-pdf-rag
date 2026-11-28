"use client";

import { useRef, useState } from "react";

import {
  FileText,
  UploadCloud,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import axios from "axios";
import { useRouter } from "next/navigation";

import { useDocumentUpload } from "@/hooks/useDocuemntUpload";
import { useCreateConversation } from "@/hooks/useConversations";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function isValidUUID(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default function PdfIngestion() {
  const router = useRouter();

  const inputRef = useRef<HTMLInputElement>(null);

  const operationRef = useRef(false);

  const [dragging, setDragging] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [uploadedDocumentId, setUploadedDocumentId] = useState<string | null>(
    null,
  );

  const [isRedirecting, setIsRedirecting] = useState(false);

  const uploadMutation = useDocumentUpload();

  const createConversation = useCreateConversation();

  const loading =
    uploadMutation.isPending || createConversation.isPending || isRedirecting;

  const status = loading ? "uploading" : error ? "error" : "idle";

  // ----------------------------------------
  // Create conversation and navigate
  // ----------------------------------------

  const startConversation = async (documentId: string) => {
    if (!isValidUUID(documentId)) {
      throw new Error("Invalid document ID.");
    }

    const conversation = await createConversation.mutateAsync({
      document_id: documentId,
      title: "New conversation",
    });

    if (!isValidUUID(conversation?.id)) {
      throw new Error("Server did not return a valid conversation ID.");
    }

    console.log("Created conversation:", conversation.id);

    setIsRedirecting(true);

    router.push(`/workspace/${conversation.id}`);
  };

  // ----------------------------------------
  // Upload and process PDF
  // ----------------------------------------

  const uploadFile = async (file?: File) => {
    if (!file || loading || operationRef.current) return;

    operationRef.current = true;

    setError(null);
    setUploadedDocumentId(null);

    try {
      // Validate PDF type
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        throw new Error("Please select a valid PDF document.");
      }

      // Validate empty file
      if (file.size === 0) {
        throw new Error("The selected PDF is empty.");
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        throw new Error("File size must not exceed 20 MB.");
      }

      // Upload PDF
      const result = await uploadMutation.mutateAsync({
        file,
      });

      if (!isValidUUID(result?.document_id)) {
        throw new Error("Server did not return a valid document ID.");
      }

      if (result.status !== "completed") {
        throw new Error("Your document is not ready for chatting.");
      }

      console.log("Uploaded document:", result.document_id);

      // Preserve ID for retrying conversation creation
      setUploadedDocumentId(result.document_id);

      // Create conversation
      await startConversation(result.document_id);
    } catch (err) {
      setIsRedirecting(false);

      setError(getErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      operationRef.current = false;

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  // ----------------------------------------
  // Retry conversation without reuploading
  // ----------------------------------------

  const retryConversation = async () => {
    if (!uploadedDocumentId || loading || operationRef.current) {
      return;
    }

    operationRef.current = true;

    setError(null);

    try {
      await startConversation(uploadedDocumentId);
    } catch (err) {
      setIsRedirecting(false);

      setError(
        getErrorMessage(err, "Could not create conversation. Please retry."),
      );
    } finally {
      operationRef.current = false;
    }
  };

  // ----------------------------------------
  // File input handler
  // ----------------------------------------

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    void uploadFile(event.target.files?.[0]);
  };

  // Keep your existing return and JSX below.

  return (
    <div className="mx-auto w-full max-w-xl">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleFileChange}
        disabled={loading}
      />

      <div className="mb-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <FileText size={32} />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Chat with your PDFs
        </h1>

        <p className="mt-3 text-sm text-slate-500 sm:text-base">
          Upload a document and let AI help you understand its content, find
          answers, and summarize information.
        </p>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!loading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);

          if (!loading) {
            uploadFile(event.dataTransfer.files?.[0]);
          }
        }}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-12 ${
          dragging
            ? "border-blue-500 bg-blue-50"
            : "border-slate-300 bg-white hover:border-blue-400"
        } ${loading ? "cursor-not-allowed opacity-80" : ""}`}
      >
        {loading ? (
          <div className="flex flex-col items-center">
            <LoaderCircle
              className="mb-4 animate-spin text-blue-600"
              size={40}
            />

            <h3 className="font-semibold text-slate-900">
              Processing your document...
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Extracting content and preparing it for AI search.
            </p>
          </div>
        ) : (
          <>
            <UploadCloud size={42} className="mx-auto mb-4 text-blue-600" />

            <h3 className="text-lg font-semibold text-slate-900">
              Drop your PDF here
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              or choose a document from your device
            </p>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <UploadCloud size={18} />
              Choose PDF
            </button>

            <p className="mt-4 text-xs text-slate-400">
              PDF only · Maximum file size 20 MB
            </p>
          </>
        )}
      </div>

      {status === "error" && error && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />

          <div className="flex-1">
            <p className="text-sm font-semibold text-red-800">
              {uploadedDocumentId
                ? "Could not start conversation"
                : "Upload failed"}
            </p>

            <p className="mt-1 text-sm text-red-700">{error}</p>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                if (uploadedDocumentId) {
                  void retryConversation();
                } else {
                  inputRef.current?.click();
                }
              }}
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700 disabled:opacity-50"
            >
              <RefreshCw size={14} />

              {uploadedDocumentId
                ? "Retry creating conversation"
                : "Try uploading again"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["File-based answers", "Get answers from your PDF"],
          ["Smart summaries", "Understand long documents"],
          ["Source references", "Find where answers came from"],
        ].map(([title, description]) => (
          <div key={title} className="rounded-xl bg-white p-4 text-center">
            <CheckCircle2 className="mx-auto mb-2 text-emerald-500" size={20} />

            <h4 className="text-sm font-semibold text-slate-800">{title}</h4>

            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
