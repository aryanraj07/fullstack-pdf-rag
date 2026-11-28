"use client";

import { FileText, CheckCircle2, File, HardDrive } from "lucide-react";
import { usePdfContext } from "@/context/PdfContext";

function formatFileSize(bytes: number | null) {
  if (!bytes) return "Unknown";
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentSidebar() {
  const { fileName, fileSize, documentId } = usePdfContext();

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white p-4 md:w-72 md:border-b-0 md:border-r">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        Current document
      </p>

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <FileText size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="break-words text-sm font-semibold text-slate-800">
            {fileName}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {formatFileSize(fileSize)}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 size={17} />
          Document indexed
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <File size={17} />
          PDF document
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <HardDrive size={17} />
          {formatFileSize(fileSize)}
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-xs font-medium text-slate-400">Document ID</p>
        <p className="mt-1 break-all font-mono text-xs text-slate-500">
          {documentId}
        </p>
      </div>

      <div className="mt-auto hidden pt-8 md:block">
        <p className="text-xs leading-5 text-slate-400">
          AI-generated answers are based on the content of your uploaded
          document. Always verify important information against the original
          PDF.
        </p>
      </div>
    </aside>
  );
}
