import type { ChatStreamEvent, StreamMessageParams } from "@/types/chat";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function streamMessage({
  conversationId,
  query,
  signal,
  onEvent,
}: StreamMessageParams): Promise<void> {
  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured");
  }

  const response = await fetch(
    `${API_BASE_URL.replace(/\/$/, "")}/conversations/${conversationId}/messages/stream`,
    {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },

      body: JSON.stringify({
        query,
      }),

      signal,

      cache: "no-store",
    },
  );

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      typeof error?.detail === "string"
        ? error.detail
        : `Request failed: ${response.status}`,
    );
  }

  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new Error("Expected a streaming response");
  }

  if (!response.body) {
    throw new Error("Response stream is unavailable");
  }

  const reader = response.body.getReader();

  const decoder = new TextDecoder("utf-8");

  let buffer = "";
  let completed = false;

  const processBuffer = () => {
    while (!completed) {
      // Support LF and CRLF SSE event separators.
      const separator = /\r?\n\r?\n/.exec(buffer);

      if (!separator) {
        break;
      }

      const rawEvent = buffer.slice(0, separator.index);

      buffer = buffer.slice(separator.index + separator[0].length);

      const data = rawEvent
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).replace(/^ /, ""))
        .join("\n");

      if (!data) {
        continue;
      }

      const event = JSON.parse(data) as ChatStreamEvent;

      onEvent(event);

      if (event.type === "error") {
        throw new Error(event.detail);
      }

      if (event.type === "done") {
        completed = true;
      }
    }
  };

  try {
    while (!completed) {
      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();

        processBuffer();

        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      processBuffer();
    }

    if (!completed) {
      throw new Error("Connection closed before generation completed");
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // The stream may already be closed or aborted.
    } finally {
      reader.releaseLock();
    }
  }
}
