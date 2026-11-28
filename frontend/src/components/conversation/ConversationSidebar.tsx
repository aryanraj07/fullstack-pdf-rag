"use client";

import { useState } from "react";

import {
  FileText,
  MessageSquare,
  Plus,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import { useParams, useRouter } from "next/navigation";

import {
  useCreateConversation,
  useWorkspaceData,
} from "@/hooks/useConversations";

import { useWorkspaceStore } from "@/store/workspace.store";

export default function ConversationSidebar() {
  const router = useRouter();

  const params = useParams<{
    conversationId?: string;
  }>();
  console.log("params", params);

  const activeConversationId = params.conversationId ?? null;
  console.log("activeConversationId", activeConversationId);

  const closeMobileSidebar = useWorkspaceStore(
    (state) => state.closeMobileSidebar,
  );

  const { documents, conversations, isLoading, isFetching, isError, refetch } =
    useWorkspaceData();

  const createConversation = useCreateConversation();

  const [expandedDocuments, setExpandedDocuments] = useState<
    Record<string, boolean>
  >({});

  // ----------------------------------------
  // Expand or collapse document conversations
  // ----------------------------------------

  const toggleDocument = (documentId: string) => {
    setExpandedDocuments((previous) => ({
      ...previous,
      [documentId]: !(previous[documentId] ?? true),
    }));
  };

  // ----------------------------------------
  // Navigate to upload page
  // ----------------------------------------

  const handleUploadClick = () => {
    closeMobileSidebar();

    router.push("/workspace");
  };

  // ----------------------------------------
  // Open an existing conversation
  // ----------------------------------------

  const handleSelectConversation = (conversationId: string) => {
    closeMobileSidebar();

    router.push(`/workspace/${conversationId}`);
  };

  // ----------------------------------------
  // Create conversation for existing PDF
  // ----------------------------------------

  const handleNewConversation = async (documentId: string) => {
    if (createConversation.isPending) return;

    try {
      const conversation = await createConversation.mutateAsync({
        document_id: documentId,
        title: "New conversation",
      });

      setExpandedDocuments((previous) => ({
        ...previous,
        [documentId]: true,
      }));

      handleSelectConversation(conversation.id);
    } catch {
      // Error is rendered below.
    }
  };

  // ----------------------------------------
  // Get conversations for a document
  // ----------------------------------------

  const documentConversations = (documentId: string) =>
    conversations.filter(
      (conversation) => conversation.document_id === documentId,
    );

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-white">
      {/* Upload button */}
      <div className="shrink-0 p-4">
        <button
          type="button"
          onClick={handleUploadClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Upload PDF
        </button>
      </div>

      {/* Workspace heading */}
      <div className="shrink-0 border-b border-gray-200 px-4 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Workspace</h2>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            title="Refresh workspace"
            aria-label="Refresh workspace"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          </button>
        </div>

        <p className="mt-1 text-xs text-gray-500">
          Your documents and conversations
        </p>
      </div>

      {/* Workspace content */}
      {isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="animate-spin text-blue-600" size={24} />
        </div>
      ) : isError ? (
        <div className="p-4 text-center">
          <p className="text-sm text-red-600">Could not load your workspace.</p>

          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 text-sm font-medium text-blue-600 hover:underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {/* Documents */}
          <section>
            <div className="mb-3 flex items-center justify-between px-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                My documents
              </h3>

              <span className="text-xs text-gray-400">{documents.length}</span>
            </div>

            {documents.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <div className="mb-3 rounded-xl bg-slate-100 p-3 text-slate-400">
                  <FileText size={24} />
                </div>

                <p className="text-sm font-medium text-slate-700">
                  No documents yet
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Upload your first PDF to start a conversation.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((document) => {
                  const isExpanded = expandedDocuments[document.id] ?? true;

                  const relatedConversations = documentConversations(
                    document.id,
                  );

                  const isDocumentReady =
                    document.processing_status === "completed";

                  return (
                    <div key={document.id}>
                      {/* Document row */}
                      <div className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-gray-100">
                        <button
                          type="button"
                          onClick={() => toggleDocument(document.id)}
                          aria-expanded={isExpanded}
                          title={document.original_file_name}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          {isExpanded ? (
                            <ChevronDown
                              size={14}
                              className="shrink-0 text-gray-400"
                            />
                          ) : (
                            <ChevronRight
                              size={14}
                              className="shrink-0 text-gray-400"
                            />
                          )}

                          <FileText
                            size={17}
                            className="shrink-0 text-blue-600"
                          />

                          <span className="truncate text-sm font-medium text-gray-700">
                            {document.original_file_name}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={
                            !isDocumentReady || createConversation.isPending
                          }
                          onClick={() =>
                            void handleNewConversation(document.id)
                          }
                          title="Start a new conversation"
                          aria-label="Start a new conversation"
                          className="rounded-md p-1.5 text-gray-400 hover:bg-white hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {createConversation.isPending &&
                          createConversation.variables?.document_id ===
                            document.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Plus size={16} />
                          )}
                        </button>
                      </div>

                      {/* Document processing status */}
                      {!isDocumentReady && (
                        <p className="ml-10 py-1 text-xs capitalize text-slate-400">
                          {document.processing_status}
                        </p>
                      )}

                      {/* Nested conversations */}
                      {isExpanded && (
                        <div className="ml-5 space-y-1 border-l border-gray-200 pl-3">
                          {relatedConversations.map((conversation) => {
                            const isActive =
                              activeConversationId === conversation.id;

                            return (
                              <button
                                key={conversation.id}
                                type="button"
                                onClick={() =>
                                  handleSelectConversation(conversation.id)
                                }
                                aria-current={isActive ? "page" : undefined}
                                title={conversation.title}
                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition ${
                                  isActive
                                    ? "bg-blue-50 font-medium text-blue-700"
                                    : "text-gray-600 hover:bg-gray-100"
                                }`}
                              >
                                <MessageSquare size={14} className="shrink-0" />

                                <span className="truncate">
                                  {conversation.title}
                                </span>
                              </button>
                            );
                          })}

                          {relatedConversations.length === 0 && (
                            <p className="px-2 py-2 text-xs text-gray-400">
                              No conversations yet.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mutation error */}
      {createConversation.isError && (
        <div className="shrink-0 border-t border-red-100 bg-red-50 px-4 py-3">
          <p className="text-xs text-red-600">
            Could not create conversation. Please try again.
          </p>

          <button
            type="button"
            onClick={() => createConversation.reset()}
            className="mt-1 text-xs font-medium text-red-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
