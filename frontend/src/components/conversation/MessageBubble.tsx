import { Bot, User, Loader2, FileText } from "lucide-react";

import MessageContent from "./MessageContent";

import type { ChatMessage } from "@/types/conversation";

interface MessageBubbleProps {
  message: ChatMessage;
}
export interface MessageSource {
  source: string;
  page_number: number | string;
  document_id?: string;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  const isStreaming = message.status === "streaming";

  return (
    <div
      className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <div
        className={`shrink-0 rounded-full p-2 ${
          isUser
            ? "bg-blue-600 text-white"
            : "border border-slate-100 bg-white text-blue-600 shadow-sm"
        }`}
      >
        {isUser ? <User size={17} /> : <Bot size={17} />}
      </div>

      <div
        className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 sm:max-w-[80%] ${
          isUser
            ? "rounded-tr-sm bg-blue-600 text-white"
            : "rounded-tl-sm border border-slate-100 bg-white text-slate-800 shadow-sm"
        }`}
      >
        {isStreaming && !message.content ? (
          <span className="inline-flex items-center gap-2 text-slate-500">
            <Loader2 size={15} className="animate-spin" />
            Thinking...
          </span>
        ) : (
          <MessageContent content={message.content} isUser={isUser} />
        )}

        {isStreaming && message.content && (
          <span className="mt-1 inline-block h-4 w-1 animate-pulse rounded-full bg-blue-600" />
        )}

        {message.status === "failed" && (
          <p className="mt-2 text-xs text-red-500">
            This message could not be completed.
          </p>
        )}

        {!isUser && !isStreaming && message.sources?.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-medium text-slate-500">Sources</p>

            <div className="flex flex-wrap gap-2">
              {message.sources.map((source, index) => {
                const pageNumber = source.page_number;

                if (
                  typeof pageNumber !== "number" &&
                  typeof pageNumber !== "string"
                ) {
                  return null;
                }

                return (
                  <span
                    key={`${pageNumber}-${index}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs text-blue-700"
                  >
                    <FileText size={12} />
                    Page {pageNumber}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {!isStreaming && (
          <p
            className={`mt-2 text-[10px] ${
              isUser ? "text-blue-100" : "text-slate-400"
            }`}
          >
            {new Date(message.created_at).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );
}
