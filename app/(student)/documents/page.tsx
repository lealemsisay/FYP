import { FileText } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getStudentDocuments } from "@/lib/documents";
import { DocumentsManager } from "@/components/documents-manager";

export const metadata = { title: "Documents" };
export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const session = await requireStudent("/documents");
  const documents = await getStudentDocuments(session.userId);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Your library</p>
        <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
          Documents <FileText className="h-5 w-5 text-teal" />
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Keep your transcripts, certificates and CV in one private place. Only you can see or download
          these files.
        </p>
      </section>

      <DocumentsManager initialDocuments={documents} />
    </div>
  );
}
