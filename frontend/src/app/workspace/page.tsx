import PdfIngestion from "@/components/PdfInjestion";

export default function WorkspacePage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-50">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <PdfIngestion />
      </div>
    </div>
  );
}
