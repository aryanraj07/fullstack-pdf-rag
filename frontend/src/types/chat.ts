import type { ChatMessage } from "@/types/conversation";

export type ChatStreamEvent =
  | {
      type: "user_message";
      message: ChatMessage;
    }
  | {
      type: "token";
      content: string;
    }
  | {
      type: "done";
      message: ChatMessage;
    }
  | {
      type: "error";
      detail: string;
      message?: ChatMessage | null;
    };

export interface StreamMessageParams {
  conversationId: string;
  query: string;
  signal?: AbortSignal;
  onEvent: (event: ChatStreamEvent) => void;
}
