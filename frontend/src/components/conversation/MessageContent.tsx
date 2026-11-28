import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MessageContentProps {
  content: string;
  isUser?: boolean;
}

export default function MessageContent({
  content,
  isUser = false,
}: MessageContentProps) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words">{content}</p>;
  }

  return (
    <div className="min-w-0 space-y-3 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-4 text-xl font-bold">{children}</h1>
          ),

          h2: ({ children }) => (
            <h2 className="mt-4 text-lg font-semibold">{children}</h2>
          ),

          h3: ({ children }) => (
            <h3 className="mt-3 font-semibold">{children}</h3>
          ),

          p: ({ children }) => <p className="leading-7">{children}</p>,

          ul: ({ children }) => (
            <ul className="list-disc space-y-1 pl-5">{children}</ul>
          ),

          ol: ({ children }) => (
            <ol className="list-decimal space-y-1 pl-5">{children}</ol>
          ),

          strong: ({ children }) => (
            <strong className="font-semibold">{children}</strong>
          ),

          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-300 pl-4 text-slate-600">
              {children}
            </blockquote>
          ),

          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-white">
              {children}
            </pre>
          ),

          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                {children}
              </table>
            </div>
          ),

          th: ({ children }) => (
            <th className="border border-slate-200 bg-slate-100 p-2 text-left">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="border border-slate-200 p-2">{children}</td>
          ),

          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
