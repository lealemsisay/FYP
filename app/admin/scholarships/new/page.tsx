import Link from "next/link";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { ScholarshipForm } from "@/components/scholarship-form";

export const metadata = { title: "Add scholarship" };
export const dynamic = "force-dynamic";

export default function NewScholarshipPage() {
  return (
    <div className="space-y-6">
      <section>
        <Link
          href="/admin/scholarships"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted transition hover:text-forest"
        >
          <ArrowLeft className="h-3 w-3" /> Back to scholarships
        </Link>
        <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
          Add a scholarship <PlusCircle className="h-5 w-5 text-forest" />
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Publish a verified opportunity with structured benefits, eligibility rules and official links so
          students can discover and assess it.
        </p>
      </section>

      <ScholarshipForm initial={{}} />
    </div>
  );
}
