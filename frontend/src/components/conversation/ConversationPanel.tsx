"use client";

import { useState, useRef, useEffect, useMemo, type FormEvent } from "react";

import {
  Bot,
  Send,
  Square,
  Loader2,
  MessageSquare,
  ChevronUp,
} from "lucide-react";

import {
  useConversation,
  useConversationMessages,
} from "@/hooks/useConversations";

import { useStreamMessage } from "@/hooks/useStreamMessage";

import { isValidUUID } from "@/lib/validation";

import MessageBubble from "./MessageBubble";

import type { ChatMessage } from "@/types/conversation";

interface ConversationPanelProps {
  conversationId: string;
}

export default function ConversationPanel({
  conversationId,
}: ConversationPanelProps) {
  const [input, setInput] = useState("");

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const shouldAutoScrollRef = useRef(true);

  // ----------------------------------------
  // Conversation details
  // ----------------------------------------

  const {
    data: conversation,
    isLoading: isConversationLoading,
    isError: isConversationError,
    refetch: refetchConversation,
  } = useConversation(conversationId);

  // ----------------------------------------
  // Persisted message history
  // ----------------------------------------

  const {
    messages,
    isLoading,
    isError,
    hasOlderMessages,
    isLoadingOlderMessages,
    loadOlderMessages,
    refetch: refetchMessages,
  } = useConversationMessages(conversationId);

  // ----------------------------------------
  // Streaming state
  // ----------------------------------------

  const {
    send,
    stop,
    isStreaming,
    pendingUserMessage,
    streamingMessage,
    error: streamError,
  } = useStreamMessage(conversationId);

  // ----------------------------------------
  // Merge persisted and temporary messages
  // ----------------------------------------

  const visibleMessages = useMemo(() => {
    const messageMap = new Map<string, ChatMessage>();

    for (const message of messages) {
      if (message?.id) {
        messageMap.set(message.id, message);
      }
    }

    if (pendingUserMessage && !messageMap.has(pendingUserMessage.id)) {
      messageMap.set(pendingUserMessage.id, pendingUserMessage);
    }

    if (streamingMessage && !messageMap.has(streamingMessage.id)) {
      messageMap.set(streamingMessage.id, streamingMessage);
    }

    return Array.from(messageMap.values()).sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [messages, pendingUserMessage, streamingMessage]);

  // ----------------------------------------
  // Auto scroll
  // ----------------------------------------

  useEffect(() => {
    if (shouldAutoScrollRef.current && !isLoadingOlderMessages) {
      bottomRef.current?.scrollIntoView({
        behavior: "instant",
        block: "end",
      });
    }
  }, [visibleMessages, isLoadingOlderMessages]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    shouldAutoScrollRef.current = distanceFromBottom < 120;
  };

  // ----------------------------------------
  // Send question
  // ----------------------------------------

  const canSendMessage =
    isValidUUID(conversationId) &&
    Boolean(conversation) &&
    !isConversationLoading &&
    !isConversationError &&
    !isStreaming;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = input.trim();

    if (!query || !canSendMessage) {
      return;
    }

    setInput("");

    shouldAutoScrollRef.current = true;

    await send(query);
  };

  // ----------------------------------------
  // Loading older messages
  // ----------------------------------------

  const handleLoadOlderMessages = async () => {
    const container = scrollContainerRef.current;

    if (!container) return;

    shouldAutoScrollRef.current = false;

    const previousHeight = container.scrollHeight;
    const previousTop = container.scrollTop;

    await loadOlderMessages();

    requestAnimationFrame(() => {
      container.scrollTop =
        previousTop + container.scrollHeight - previousHeight;
    });
  };

  // ----------------------------------------
  // Route validation
  // ----------------------------------------

  if (!isValidUUID(conversationId)) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-red-600">Invalid conversation ID.</p>
      </div>
    );
  }

  // ----------------------------------------
  // Loading conversation
  // ----------------------------------------

  if (isConversationLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 size={28} className="animate-spin text-blue-600" />
      </div>
    );
  }

  // ----------------------------------------
  // Conversation error
  // ----------------------------------------

  if (isConversationError || !conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <p className="text-sm text-red-600">Unable to load conversation.</p>

        <button
          type="button"
          onClick={() => void refetchConversation()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-50">
      {/* Chat header */}

      <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-5 py-4">
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Bot size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-slate-900">
            {conversation.title || "PDF Assistant"}
          </h2>

          <p className="truncate text-xs text-slate-500">
            {conversation.document?.original_file_name ||
              "Ask questions about your document"}
          </p>
        </div>

        {isStreaming && (
          <div className="flex items-center gap-2 text-xs text-blue-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-blue-500" />
            Generating
          </div>
        )}
      </header>

      {/* Scrollable message area */}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
          {/* Older messages */}

          {hasOlderMessages && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => void handleLoadOlderMessages()}
                disabled={isLoadingOlderMessages || isStreaming}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 shadow-sm hover:bg-slate-100 disabled:opacity-50"
              >
                {isLoadingOlderMessages ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ChevronUp size={14} />
                )}
                Load older messages
              </button>
            </div>
          )}

          {/* Loading history */}

          {isLoading && visibleMessages.length === 0 && (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-blue-600" />
            </div>
          )}

          {/* History error */}

          {isError && (
            <div className="rounded-xl border border-red-100 bg-white p-4 text-center">
              <p className="text-sm text-red-600">Unable to load messages.</p>

              <button
                type="button"
                onClick={() => void refetchMessages()}
                className="mt-2 text-xs font-medium text-blue-600"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}

          {!isLoading && !isError && visibleMessages.length === 0 && (
            <div className="py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                <MessageSquare size={28} />
              </div>

              <h3 className="mt-4 font-semibold text-slate-800">
                Start a conversation
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Ask questions, summarize your PDF, or explore important
                concepts.
              </p>
            </div>
          )}

          {/* Persisted and streaming messages */}

          {visibleMessages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {/* Streaming error */}

          {streamError && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              {streamError}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}

      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-slate-200 bg-white p-4 sm:px-6"
      >
        <div className="mx-auto flex max-w-4xl items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                if (!isStreaming) {
                  event.currentTarget.form?.requestSubmit();
                }
              }
            }}
            rows={1}
            maxLength={5000}
            placeholder="Ask something about your PDF..."
            className="max-h-36 min-h-10 flex-1 resize-y bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop generation"
              className="mb-0.5 rounded-xl bg-slate-900 p-3 text-white transition hover:bg-slate-700"
            >
              <Square size={17} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || !canSendMessage}
              aria-label="Send message"
              className="mb-0.5 rounded-xl bg-blue-600 p-3 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={17} />
            </button>
          )}
        </div>

        <p className="mt-2 text-center text-[11px] text-slate-400">
          AI-generated answers may contain mistakes. Verify important
          information.
        </p>
      </form>
    </section>
  );
}
