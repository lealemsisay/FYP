import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { getScholarshipDetails } from "@/lib/scholarships";
import { ScholarshipForm } from "@/components/scholarship-form";

export const metadata = { title: "Edit scholarship" };
export const dynamic = "force-dynamic";

export default async function EditScholarshipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const details = await getScholarshipDetails(id, true);
  if (!details) notFound();

  return (
    <div className="space-y-6">
      <section>
        <Link
          href="/admin/scholarships"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted transition hover:text-forest"
        >
          <ArrowLeft className="h-3 w-3" /> Back to scholarships
        </Link>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
              Edit scholarship <Pencil className="h-5 w-5 text-forest" />
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">{details.title}</p>
          </div>
          <div className="flex gap-2 text-[11px] font-semibold">
            <Link href={`/scholarships/${details.id}`} className="btn-secondary btn-sm">
              View public page
            </Link>
            <span className={details.status === "active" ? "chip-green" : "chip-danger"}>
              {details.status}
            </span>
          </div>
        </div>
      </section>

      <ScholarshipForm
        initial={{
          id: details.id,
          title: details.title,
          summary: details.summary,
          description: details.description,
          provider: details.provider,
          providerUrl: details.providerUrl ?? "",
          studyDestination: details.studyDestination,
          studyLevels: details.studyLevels,
          fieldsOfStudy: details.fieldsOfStudy,
          fundingType: details.fundingType,
          benefitsSummary: details.benefitsSummary ?? "",
          applicationDeadline: details.applicationDeadline ?? "",
          officialUrl: details.officialUrl,
          sourceUrl: details.sourceUrl ?? "",
          lastVerifiedAt: details.lastVerifiedAt ?? "",
          status: details.status,
          benefits: details.benefits.map((item) => ({
            title: item.title,
            description: item.description ?? "",
          })),
          requirements: details.requirements.map((item) => ({
            requirementType: item.requirementType,
            description: item.description,
            operator: item.operator,
            expectedValue: item.expectedValue ?? "",
            isRequired: item.isRequired,
          })),
          documents: details.documents.map((item) => ({
            title: item.title,
            url: item.url,
            documentType: item.documentType,
          })),
        }}
      />
    </div>
  );
}
