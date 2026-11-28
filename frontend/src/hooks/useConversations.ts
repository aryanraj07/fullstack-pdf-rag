"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuth } from "./useAuth";
import { useDocuments } from "./useDocuments";

import { conversationService } from "@/services/conversation/service";
import { isValidUUID } from "@/lib/validation";
import { conversationKeys } from "@/lib/queryKeys";

import type {
  ChatMessage,
  Conversation,
  PaginatedMessages,
  CreateConversationPayload,
} from "@/types/conversation";

// ----------------------------------------
// Get all conversations
// ----------------------------------------

export function useConversations() {
  const { userId, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: conversationKeys.lists(userId ?? ""),

    queryFn: conversationService.getConversations,

    enabled: isAuthenticated && Boolean(userId),

    staleTime: 30 * 1000,
  });
}

// ----------------------------------------
// Get conversation by ID
// ----------------------------------------

export function useConversation(conversationId?: string | null) {
  const { userId, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: conversationKeys.detail(userId ?? "", conversationId ?? ""),

    queryFn: () => {
      if (!conversationId) {
        throw new Error("Conversation ID is required");
      }

      return conversationService.getConversation(conversationId);
    },

    enabled: isAuthenticated && Boolean(userId) && Boolean(conversationId),

    staleTime: 30 * 1000,
  });
}

// ----------------------------------------
// Get conversation by document ID
// ----------------------------------------

export function useConversationByDocument(documentId?: string | null) {
  const { userId, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: conversationKeys.byDocument(userId ?? "", documentId ?? ""),

    queryFn: () => {
      if (!documentId) {
        throw new Error("Document ID is required");
      }

      return conversationService.getConversationByDocument(documentId);
    },

    enabled: isAuthenticated && Boolean(userId) && Boolean(documentId),

    staleTime: 30 * 1000,
  });
}

// ----------------------------------------
// Workspace data for sidebar
// ----------------------------------------

export function useWorkspaceData() {
  const documentsQuery = useDocuments();

  const conversationsQuery = useConversations();

  return {
    documents: documentsQuery.data ?? [],

    conversations: conversationsQuery.data ?? [],

    isLoading: documentsQuery.isLoading || conversationsQuery.isLoading,

    isFetching: documentsQuery.isFetching || conversationsQuery.isFetching,

    isError: documentsQuery.isError || conversationsQuery.isError,

    refetch: async () => {
      await Promise.all([
        documentsQuery.refetch(),
        conversationsQuery.refetch(),
      ]);
    },
  };
}

// ----------------------------------------
// Create conversation
// ----------------------------------------

export function useCreateConversation() {
  const queryClient = useQueryClient();

  const { userId } = useAuth();

  return useMutation({
    mutationFn: (payload: CreateConversationPayload) => {
      if (!userId) {
        throw new Error("Authentication required");
      }

      return conversationService.createConversation(payload);
    },

    onSuccess: (conversation: Conversation) => {
      if (!userId) return;

      // Cache the newly created conversation.
      queryClient.setQueryData(
        conversationKeys.detail(userId, conversation.id),
        conversation,
      );

      // Update an existing conversation list cache.
      queryClient.setQueryData<Conversation[]>(
        conversationKeys.lists(userId),

        (previous) => {
          if (!previous) return undefined;

          return [
            conversation,
            ...previous.filter((item) => item.id !== conversation.id),
          ];
        },
      );

      // Synchronize the list with the server.
      void queryClient.invalidateQueries({
        queryKey: conversationKeys.lists(userId),
      });

      void queryClient.invalidateQueries({
        queryKey: conversationKeys.byDocument(userId, conversation.document_id),
      });
    },
  });
}

// ----------------------------------------
// Get conversation messages
// ----------------------------------------

export function useConversationMessages(conversationId?: string | null) {
  const { userId, isAuthenticated } = useAuth();

  const PAGE_SIZE = 50;

  const messagesQuery = useInfiniteQuery({
    queryKey: conversationKeys.messages(userId ?? "", conversationId ?? ""),

    initialPageParam: 0,

    queryFn: ({ pageParam, signal }) => {
      if (!isValidUUID(conversationId)) {
        throw new Error("Invalid conversation ID");
      }

      return conversationService.getMessages({
        conversationId,
        limit: PAGE_SIZE,
        offset: pageParam,
        signal,
      });
    },

    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      return lastPage.length === PAGE_SIZE
        ? lastPageParam + lastPage.length
        : undefined;
    },

    enabled: isAuthenticated && Boolean(userId) && isValidUUID(conversationId),

    staleTime: 30_000,
  });

  const allMessages = messagesQuery.data?.pages.flat() ?? [];

  const uniqueMessages = new Map(
    allMessages.map((message) => [message.id, message]),
  );

  const messages = Array.from(uniqueMessages.values()).sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  return {
    messages,

    isLoading: messagesQuery.isLoading,

    isError: messagesQuery.isError,

    hasOlderMessages: messagesQuery.hasNextPage,

    isLoadingOlderMessages: messagesQuery.isFetchingNextPage,

    loadOlderMessages: () => messagesQuery.fetchNextPage(),

    refetch: messagesQuery.refetch,
  };
}

// ----------------------------------------
// Send a question
// ----------------------------------------

interface SendMessageVariables {
  conversationId: string;
  query: string;
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  const { userId } = useAuth();

  return useMutation({
    mutationFn: async ({ conversationId, query }: SendMessageVariables) => {
      if (!userId) {
        throw new Error("Authentication required");
      }

      if (!query.trim()) {
        throw new Error("Question cannot be empty");
      }

      return conversationService.sendMessage(conversationId, {
        query: query.trim(),
      });
    },

    onSettled: (_data, _error, variables) => {
      if (!userId) return;

      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: conversationKeys.messages(userId, variables.conversationId),
        }),

        queryClient.invalidateQueries({
          queryKey: conversationKeys.lists(userId),
        }),

        queryClient.invalidateQueries({
          queryKey: conversationKeys.detail(userId, variables.conversationId),
          exact: true,
        }),
      ]);
    },
  });
}

// ----------------------------------------
// Update conversation title
// ----------------------------------------

interface UpdateConversationVariables {
  conversationId: string;
  title: string;
}

export function useUpdateConversationTitle() {
  const queryClient = useQueryClient();

  const { userId } = useAuth();

  return useMutation({
    mutationFn: ({ conversationId, title }: UpdateConversationVariables) => {
      if (!userId) {
        throw new Error("Authentication required");
      }

      return conversationService.updateTitle(conversationId, title.trim());
    },

    onSuccess: (conversation) => {
      if (!userId) return;

      queryClient.setQueryData(
        conversationKeys.detail(userId, conversation.id),
        conversation,
      );

      void queryClient.invalidateQueries({
        queryKey: conversationKeys.lists(userId),
      });

      void queryClient.invalidateQueries({
        queryKey: conversationKeys.byDocument(userId, conversation.document_id),
      });
    },
  });
}
