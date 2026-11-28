"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { usePdfContext } from "@/context/PdfContext";
import type { Conversation } from "@/types/conversation";

interface ConversationContextType {
  activeConversationId: string | null;
  selectConversation: (conversation: Conversation) => void;
  clearActiveConversation: () => void;
}

const ConversationContext = createContext<ConversationContextType | null>(null);

export function ConversationProvider({ children }: { children: ReactNode }) {
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);

  const { setReady, resetDocument } = usePdfContext();

  const selectConversation = (conversation: Conversation) => {
    setActiveConversationId(conversation.id);

    setReady({
      documentId: conversation.document.id,
      fileName: conversation.document.original_file_name,
      fileSize: conversation.document.file_size,
    });
  };

  const clearActiveConversation = () => {
    setActiveConversationId(null);
    resetDocument();
  };

  return (
    <ConversationContext.Provider
      value={{
        activeConversationId,
        selectConversation,
        clearActiveConversation,
      }}
    >
      {children}
    </ConversationContext.Provider>
  );
}

export function useConversationWorkspace() {
  const context = useContext(ConversationContext);

  if (!context) {
    throw new Error(
      "useConversationWorkspace must be used inside ConversationProvider",
    );
  }

  return context;
}
