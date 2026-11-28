"use client";

import { useState, useRef, useEffect } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/useAuth";

import { conversationKeys } from "@/lib/queryKeys";

import { streamMessage } from "@/services/chat/stream";

import { isValidUUID } from "@/lib/validation";

import type { ChatMessage } from "@/types/conversation";

export function useStreamMessage(conversationId: string) {
  const queryClient = useQueryClient();

  const { userId, isAuthenticated } = useAuth();

  const controllerRef = useRef<AbortController | null>(null);

  const mountedRef = useRef(true);

  const [isStreaming, setIsStreaming] = useState(false);

  const [pendingUserMessage, setPendingUserMessage] =
    useState<ChatMessage | null>(null);

  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(
    null,
  );

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const send = async (rawQuery: string) => {
    const query = rawQuery.trim();

    if (
      !query ||
      !isAuthenticated ||
      !userId ||
      !isValidUUID(conversationId) ||
      controllerRef.current
    ) {
      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    const now = new Date().toISOString();

    const temporaryUser: ChatMessage = {
      id: crypto.randomUUID(),
      conversation_id: conversationId,
      role: "user",
      content: query,
      sources: [],
      status: "completed",
      created_at: now,
    };

    const temporaryAssistant: ChatMessage = {
      id: crypto.randomUUID(),
      conversation_id: conversationId,
      role: "assistant",
      content: "",
      sources: [],
      status: "streaming",
      created_at: now,
    };

    setError(null);

    setIsStreaming(true);

    setPendingUserMessage(temporaryUser);

    setStreamingMessage(temporaryAssistant);

    let userSaved = false;
    let assistantSaved = false;

    try {
      await streamMessage({
        conversationId,
        query,
        signal: controller.signal,

        onEvent: (event) => {
          if (!mountedRef.current) return;

          switch (event.type) {
            case "user_message": {
              userSaved = true;

              setPendingUserMessage(event.message);

              break;
            }

            case "token": {
              setStreamingMessage((previous) => {
                if (!previous) return previous;

                return {
                  ...previous,
                  content: previous.content + event.content,
                };
              });

              break;
            }

            case "done": {
              assistantSaved = true;

              setStreamingMessage(event.message);

              break;
            }

            case "error": {
              if (event.message) {
                assistantSaved = true;

                setStreamingMessage(event.message);
              }

              setError(event.detail);

              break;
            }
          }
        },
      });
    } catch (err) {
      if (mountedRef.current) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Unable to generate response",
          );
        }

        if (!assistantSaved) {
          setStreamingMessage((previous) =>
            previous
              ? {
                  ...previous,
                  status: "failed",
                  content:
                    previous.content ||
                    (controller.signal.aborted
                      ? "Generation stopped."
                      : "Generation interrupted."),
                }
              : null,
          );
        }

        if (!userSaved) {
          setPendingUserMessage((previous) =>
            previous
              ? {
                  ...previous,
                  status: "failed",
                }
              : null,
          );
        }
      }
    } finally {
      try {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: conversationKeys.messages(userId, conversationId),
          }),

          queryClient.invalidateQueries({
            queryKey: conversationKeys.detail(userId, conversationId),
            exact: true,
          }),

          queryClient.invalidateQueries({
            queryKey: conversationKeys.lists(userId),
          }),
        ]);
      } finally {
        if (mountedRef.current) {
          setIsStreaming(false);
        }

        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      }
    }
  };

  const stop = () => {
    controllerRef.current?.abort();
  };

  return {
    send,
    stop,
    isStreaming,
    pendingUserMessage,
    streamingMessage,
    error,
  };
}
