import { axiosInstance } from "@/lib/axios";

import type {
  Conversation,
  PaginatedMessages,
  CreateConversationPayload,
  SendMessagePayload,
  SendMessageResponse,
} from "@/types/conversation";

export const conversationService = {
  // GET all conversations.
  getConversations: async (): Promise<Conversation[]> => {
    const response = await axiosInstance.get<Conversation[]>("/conversations");

    return response.data;
  },

  // GET a conversation by its ID.
  getConversation: async (conversationId: string): Promise<Conversation> => {
    const response = await axiosInstance.get<Conversation>(
      `/conversations/${conversationId}`,
    );

    return response.data;
  },

  // GET a conversation associated with a document.
  getConversationByDocument: async (
    documentId: string,
  ): Promise<Conversation> => {
    const response = await axiosInstance.get<Conversation>(
      `/conversations/document/${documentId}`,
    );

    return response.data;
  },

  // POST create a conversation.
  createConversation: async (
    payload: CreateConversationPayload,
  ): Promise<Conversation> => {
    const response = await axiosInstance.post<Conversation>(
      "/conversations",
      payload,
    );

    return response.data;
  },

  // GET paginated conversation messages.
  getMessages: async ({
    conversationId,
    cursor,
  }: {
    conversationId: string;
    cursor: string | null;
  }): Promise<PaginatedMessages> => {
    const response = await axiosInstance.get<PaginatedMessages>(
      `/conversations/${conversationId}/messages`,
      {
        params: {
          limit: 50,
          before: cursor ?? undefined,
        },
      },
    );

    return response.data;
  },

  // POST a question and receive an AI-generated answer.
  sendMessage: async (
    conversationId: string,
    payload: SendMessagePayload,
  ): Promise<SendMessageResponse> => {
    const response = await axiosInstance.post<SendMessageResponse>(
      `/conversations/${conversationId}/messages`,
      payload,
    );

    return response.data;
  },

  // PATCH conversation title.
  updateTitle: async (
    conversationId: string,
    title: string,
  ): Promise<Conversation> => {
    const response = await axiosInstance.patch<Conversation>(
      `/conversations/${conversationId}`,
      { title },
    );

    return response.data;
  },
};
