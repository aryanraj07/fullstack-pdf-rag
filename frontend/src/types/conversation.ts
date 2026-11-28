export type MessageRole = "user" | "assistant";

export type MessageStatus = "streaming" | "completed" | "failed";

export interface DocumentSummary {
  id: string;
  original_file_name: string;
  file_size: number;
  total_pages: number | null;
  total_chunks: number | null;
  processing_status: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  document_id: string;
  title: string;
  created_at: string;
  updated_at: string;

  // Include this nested object in the conversation-list API.
  document: DocumentSummary;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  sources: MessageSource[];
  status: MessageStatus;
  created_at: string;
}

export interface MessageSource {
  page?: number;
  content?: string;
  document_id?: string;
  [key: string]: unknown;
}

export interface PaginatedMessages {
  items: ChatMessage[];
  next_cursor: string | null;
}

export interface CreateConversationPayload {
  document_id: string;
  title?: string;
}

export interface SendMessagePayload {
  query: string;
}

export interface SendMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
