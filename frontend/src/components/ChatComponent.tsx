// "use client";

// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";
// import { useEffect, useRef, useState } from "react";
// import {
//   Bot,
//   User,
//   Send,
//   Sparkles,
//   StopCircle,
//   FileText,
//   RefreshCw,
// } from "lucide-react";

// type Message = {
//   id: string;
//   role: "user" | "assistant";
//   content: string;
//   status: "streaming" | "completed" | "failed";
// };

// const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// const suggestions = [
//   "Summarize this document",
//   "What are the important concepts?",
//   "Generate important questions",
// ];

// export default function ChatComponent() {
//   const [query, setQuery] = useState("");
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   const messagesEndRef = useRef<HTMLDivElement>(null);
//   const textareaRef = useRef<HTMLTextAreaElement>(null);
//   const abortControllerRef = useRef<AbortController | null>(null);

//   function updateMessage(
//     messageId: string,
//     updater: (message: Message) => Message,
//   ) {
//     setMessages((previous) =>
//       previous.map((message) =>
//         message.id === messageId ? updater(message) : message,
//       ),
//     );
//   }

//   async function handleAsk(value?: string) {
//     const currentQuery = (value ?? query).trim();

//     if (!currentQuery || loading || !documentId) return;

//     setError("");
//     setQuery("");
//     setLoading(true);

//     const userMessage: Message = {
//       id: crypto.randomUUID(),
//       role: "user",
//       content: currentQuery,
//       status: "completed",
//     };

//     const assistantMessage: Message = {
//       id: crypto.randomUUID(),
//       role: "assistant",
//       content: "",
//       status: "streaming",
//     };

//     setMessages((previous) => [...previous, userMessage, assistantMessage]);

//     const controller = new AbortController();
//     abortControllerRef.current = controller;

//     try {
//       const response = await fetch(`${API_URL}/chat/stream`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           document_id: documentId,
//           query: currentQuery,
//         }),
//         signal: controller.signal,
//       });

//       if (!response.ok) {
//         throw new Error("Failed to generate response.");
//       }

//       if (!response.body) {
//         throw new Error("Streaming is not supported.");
//       }

//       const reader = response.body.getReader();
//       const decoder = new TextDecoder();

//       let buffer = "";
//       let streamFailed = false;

//       function processEvent(event: string) {
//         const data = event
//           .split(/\r?\n/)
//           .filter((line) => line.startsWith("data:"))
//           .map((line) => line.slice(5).trimStart())
//           .join("\n");

//         if (!data) return;

//         let payload;

//         try {
//           payload = JSON.parse(data);
//         } catch {
//           console.error("Invalid SSE payload:", data);
//           return;
//         }

//         if (payload.type === "token") {
//           updateMessage(assistantMessage.id, (message) => ({
//             ...message,
//             content: message.content + (payload.content ?? ""),
//           }));
//         }

//         if (payload.type === "done") {
//           updateMessage(assistantMessage.id, (message) => ({
//             ...message,
//             status: "completed",
//           }));
//         }

//         if (payload.type === "error") {
//           streamFailed = true;
//           throw new Error(payload.message || "Generation failed.");
//         }
//       }

//       while (true) {
//         const { value, done } = await reader.read();

//         if (done) break;

//         buffer += decoder.decode(value, { stream: true });

//         let boundary: number;

//         while ((boundary = buffer.search(/\r?\n\r?\n/)) !== -1) {
//           const separator = buffer.match(/\r?\n\r?\n/)?.[0] ?? "\n\n";
//           const event = buffer.slice(0, boundary);

//           buffer = buffer.slice(boundary + separator.length);

//           processEvent(event);
//         }
//       }

//       buffer += decoder.decode();

//       if (buffer.trim()) {
//         processEvent(buffer);
//       }

//       if (!streamFailed) {
//         updateMessage(assistantMessage.id, (message) => ({
//           ...message,
//           status: "completed",
//         }));
//       }
//     } catch (err) {
//       if (err instanceof Error && err.name === "AbortError") {
//         updateMessage(assistantMessage.id, (message) => ({
//           ...message,
//           status: "completed",
//         }));
//         return;
//       }

//       const errorMessage =
//         err instanceof Error ? err.message : "Something went wrong.";

//       console.error("Chat streaming error:", errorMessage);

//       setError(errorMessage);

//       updateMessage(assistantMessage.id, (message) => ({
//         ...message,
//         content: message.content || "Unable to generate a response.",
//         status: "failed",
//       }));
//     } finally {
//       abortControllerRef.current = null;
//       setLoading(false);
//       textareaRef.current?.focus();
//     }
//   }

//   function stopGeneration() {
//     abortControllerRef.current?.abort();
//   }

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({
//       behavior: "smooth",
//       block: "end",
//     });
//   }, [messages]);

//   useEffect(() => {
//     const textarea = textareaRef.current;

//     if (!textarea) return;

//     textarea.style.height = "auto";
//     textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
//   }, [query]);

//   useEffect(() => {
//     return () => abortControllerRef.current?.abort();
//   }, []);

//   return (
//     <div className="flex h-full min-h-0 flex-col bg-slate-50">
//       {/* Chat header */}
//       <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
//         <div className="flex min-w-0 items-center gap-3">
//           <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
//             <Sparkles size={20} />
//           </div>

//           <div className="min-w-0">
//             <h2 className="font-semibold text-slate-900">AI Assistant</h2>

//             <p className="max-w-[180px] truncate text-xs text-slate-500 sm:max-w-sm">
//               {fileName || "Ask questions about your document"}
//             </p>
//           </div>
//         </div>

//         <div className="flex shrink-0 items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
//           <span className="h-2 w-2 rounded-full bg-emerald-500" />
//           Connected
//         </div>
//       </header>

//       {/* Messages */}
//       <main className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-7">
//         <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
//           {messages.length === 0 && (
//             <div className="flex min-h-[350px] flex-1 flex-col items-center justify-center py-8 text-center">
//               <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
//                 <FileText size={30} />
//               </div>

//               <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
//                 Your document is ready!
//               </h3>

//               <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
//                 Ask anything about your PDF. I can summarize sections, explain
//                 concepts, and help you find important information.
//               </p>

//               <div className="mt-8 w-full max-w-2xl">
//                 <p className="mb-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
//                   Try asking
//                 </p>

//                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
//                   {suggestions.map((suggestion) => (
//                     <button
//                       key={suggestion}
//                       onClick={() => handleAsk(suggestion)}
//                       disabled={loading}
//                       className="group rounded-xl border border-slate-200 bg-white p-4 text-left text-sm text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
//                     >
//                       <Sparkles size={16} className="mb-3 text-blue-500" />

//                       <span className="font-medium">{suggestion}</span>
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             </div>
//           )}

//           {messages.map((message) => (
//             <div
//               key={message.id}
//               className={`flex gap-3 sm:gap-4 ${
//                 message.role === "user" ? "justify-end" : "justify-start"
//               }`}
//             >
//               {message.role === "assistant" && (
//                 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
//                   <Bot size={20} />
//                 </div>
//               )}

//               <div
//                 className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[85%] ${
//                   message.role === "user"
//                     ? "rounded-br-md bg-blue-600 text-white"
//                     : "rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm"
//                 }`}
//               >
//                 {message.role === "assistant" ? (
//                   <div className="prose prose-sm max-w-none break-words prose-headings:font-semibold prose-a:text-blue-600 prose-pre:overflow-x-auto prose-pre:rounded-lg prose-code:break-words">
//                     {message.content ? (
//                       <ReactMarkdown remarkPlugins={[remarkGfm]}>
//                         {message.content}
//                       </ReactMarkdown>
//                     ) : (
//                       <span className="inline-flex items-center gap-2 text-sm text-slate-400">
//                         <Sparkles size={15} className="animate-pulse" />
//                         Thinking...
//                       </span>
//                     )}
//                   </div>
//                 ) : (
//                   <p className="whitespace-pre-wrap break-words text-sm leading-6">
//                     {message.content}
//                   </p>
//                 )}

//                 {message.status === "streaming" && (
//                   <span className="ml-1 inline-block animate-pulse text-blue-500">
//                     ▍
//                   </span>
//                 )}

//                 {message.status === "failed" && (
//                   <p className="mt-3 text-xs font-medium text-red-600">
//                     Response interrupted or failed.
//                   </p>
//                 )}
//               </div>

//               {message.role === "user" && (
//                 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
//                   <User size={19} />
//                 </div>
//               )}
//             </div>
//           ))}

//           <div ref={messagesEndRef} />
//         </div>
//       </main>

//       {/* Error message */}
//       {error && (
//         <div className="mx-auto mb-2 flex w-full max-w-4xl items-center gap-2 px-4 text-sm text-red-600">
//           <RefreshCw size={15} />
//           {error}
//         </div>
//       )}

//       {/* Input */}
//       <footer className="shrink-0 border-t border-slate-200 bg-white px-3 py-4 sm:px-6">
//         <div className="mx-auto max-w-4xl">
//           <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
//             <textarea
//               ref={textareaRef}
//               value={query}
//               onChange={(e) => setQuery(e.target.value)}
//               onKeyDown={(e) => {
//                 if (e.key === "Enter" && !e.shiftKey) {
//                   e.preventDefault();
//                   handleAsk();
//                 }
//               }}
//               placeholder="Ask anything about your PDF..."
//               rows={1}
//               disabled={loading}
//               className="max-h-[140px] min-h-10 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
//             />

//             {loading ? (
//               <button
//                 onClick={stopGeneration}
//                 className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-red-50 px-3 text-sm font-medium text-red-600 transition hover:bg-red-100"
//                 title="Stop generating"
//               >
//                 <StopCircle size={18} />
//                 <span className="hidden sm:inline">Stop</span>
//               </button>
//             ) : (
//               <button
//                 onClick={() => handleAsk()}
//                 disabled={!query.trim() || !documentId}
//                 className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
//               >
//                 <Send size={17} />
//                 <span className="hidden sm:inline">Send</span>
//               </button>
//             )}
//           </div>

//           <p className="mt-3 text-center text-[11px] text-slate-400">
//             AI can make mistakes. Verify important information against your
//             original document.
//           </p>
//         </div>
//       </footer>
//     </div>
//   );
// }
