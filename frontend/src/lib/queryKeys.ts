export const authKeys = {
  all: ["auth"] as const,

  me: () => [...authKeys.all, "me"] as const,
};

export const documentKeys = {
  all: ["documents"] as const,

  user: (userId: string) => [...documentKeys.all, userId] as const,

  lists: (userId: string) => [...documentKeys.user(userId), "list"] as const,

  detail: (userId: string, documentId: string) =>
    [...documentKeys.user(userId), "detail", documentId] as const,
};

export const conversationKeys = {
  all: ["conversations"] as const,

  user: (userId: string) => [...conversationKeys.all, userId] as const,

  lists: (userId: string) =>
    [...conversationKeys.user(userId), "list"] as const,

  detail: (userId: string, conversationId: string) =>
    [...conversationKeys.user(userId), "detail", conversationId] as const,

  byDocument: (userId: string, documentId: string) =>
    [...conversationKeys.user(userId), "document", documentId] as const,

  messages: (userId: string, conversationId: string) =>
    [...conversationKeys.detail(userId, conversationId), "messages"] as const,
};
