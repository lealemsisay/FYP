"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Globe2,
  GraduationCap,
  Languages,
  ListChecks,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

const LEVELS = ["Undergraduate", "Masters", "PhD", "Diploma", "Postdoctoral"];
const FUNDING_TYPES = ["Fully funded", "Partial funding", "Tuition waiver", "Tuition + stipend"];
const STATUSES = ["active", "inactive", "expired"];

export const REQUIREMENT_TYPES = [
  { value: "study_level", label: "Study level", placeholder: "Masters, PhD", operator: "in" },
  { value: "field_of_study", label: "Field of study", placeholder: "Computer Science, Any field", operator: "in" },
  { value: "nationality", label: "Nationality", placeholder: "Ethiopia, International", operator: "in" },
  { value: "country_of_residence", label: "Country of residence", placeholder: "Ethiopia", operator: "in" },
  { value: "minimum_gpa", label: "Minimum GPA (4.0 scale)", placeholder: "3.20", operator: "min" },
  { value: "english_proficiency", label: "English proficiency", placeholder: "IELTS 6.5", operator: "min" },
  { value: "gender", label: "Gender", placeholder: "Female", operator: "equals" },
  { value: "maximum_age", label: "Maximum age", placeholder: "35", operator: "max" },
  { value: "university", label: "University", placeholder: "University name", operator: "in" },
  { value: "other", label: "Other (manual check)", placeholder: "Anything else", operator: "equals" },
];

const OPERATORS = ["equals", "=", "in", "min", "max", "any", "contains", ">=", "<=", ">", "<"];

export interface RequirementRow {
  requirementType: string;
  description: string;
  operator: string;
  expectedValue: string;
  isRequired: boolean;
}

export interface BenefitRow {
  title: string;
  description: string;
}

export interface DocumentRow {
  title: string;
  url: string;
  documentType: string;
}

export interface ScholarshipFormInitial {
  id?: string;
  title?: string;
  summary?: string;
  description?: string;
  provider?: string;
  providerUrl?: string;
  studyDestination?: string;
  studyLevels?: string[];
  fieldsOfStudy?: string[];
  fundingType?: string;
  benefitsSummary?: string;
  applicationDeadline?: string;
  officialUrl?: string;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  status?: string;
  benefits?: BenefitRow[];
  requirements?: RequirementRow[];
  documents?: DocumentRow[];
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <span className="label">
        {label} {required && <span className="text-gold">*</span>}
      </span>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

function TagList({
  values,
  onChange,
  placeholder,
  suggestions,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  suggestions?: string[];
}) {
  const [draft, setDraft] = useState("");
  const remaining = (suggestions ?? []).filter((item) => !values.includes(item)).slice(0, 6);

  function add(value: string) {
    const trimmed = value.trim();
    if (!trimmed || values.includes(trimmed)) return;
    onChange([...values, trimmed]);
    setDraft("");
  }
  return (
    <div>
      <div className="rounded-xl border border-line bg-white p-2.5">
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-full bg-forest-soft px-2.5 py-1 text-[11px] font-semibold text-forest"
            >
              {value}
              <button
                type="button"
                onClick={() => onChange(values.filter((item) => item !== value))}
                className="rounded-full p-0.5 hover:bg-forest/15"
                aria-label={`Remove ${value}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <div className="flex min-w-[140px] flex-1 items-center gap-1">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  add(draft);
                }
              }}
              placeholder={values.length ? "Add another…" : placeholder}
              className="w-full border-0 bg-transparent px-1.5 py-1 text-[12px] outline-none placeholder:text-muted/60"
            />
            <button
              type="button"
              onClick={() => add(draft)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-forest hover:bg-forest-soft"
              aria-label="Add"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      {remaining.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {remaining.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => add(item)}
              className="rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[10px] font-semibold text-muted hover:border-forest/30 hover:text-forest"
            >
              + {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ScholarshipForm({ initial }: { initial: ScholarshipFormInitial }) {
  const router = useRouter();
  const editing = Boolean(initial.id);

  const [title, setTitle] = useState(initial.title ?? "");
  const [provider, setProvider] = useState(initial.provider ?? "");
  const [providerUrl, setProviderUrl] = useState(initial.providerUrl ?? "");
  const [studyDestination, setStudyDestination] = useState(initial.studyDestination ?? "");
  const [studyLevels, setStudyLevels] = useState<string[]>(initial.studyLevels ?? []);
  const [fieldsOfStudy, setFieldsOfStudy] = useState<string[]>(initial.fieldsOfStudy ?? []);
  const [fundingType, setFundingType] = useState(initial.fundingType ?? "Fully funded");
  const [applicationDeadline, setApplicationDeadline] = useState(
    initial.applicationDeadline ?? "",
  );
  const [officialUrl, setOfficialUrl] = useState(initial.officialUrl ?? "");
  const [sourceUrl, setSourceUrl] = useState(initial.sourceUrl ?? "");
  const [lastVerifiedAt, setLastVerifiedAt] = useState(initial.lastVerifiedAt ?? "");
  const [status, setStatus] = useState(initial.status ?? "active");
  const [summary, setSummary] = useState(initial.summary ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [benefitsSummary, setBenefitsSummary] = useState(initial.benefitsSummary ?? "");

  const [benefits, setBenefits] = useState<BenefitRow[]>(
    initial.benefits?.length ? initial.benefits : [{ title: "", description: "" }],
  );
  const [requirements, setRequirements] = useState<RequirementRow[]>(
    initial.requirements?.length
      ? initial.requirements
      : [
          {
            requirementType: "study_level",
            description: "",
            operator: "in",
            expectedValue: "",
            isRequired: true,
          },
        ],
  );
  const [documents, setDocuments] = useState<DocumentRow[]>(
    initial.documents?.length
      ? initial.documents
      : [{ title: "", url: officialUrl || "", documentType: "Official page" }],
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const quality = useMemo(() => {
    const checks = [
      { label: "Title and provider", done: Boolean(title.trim() && provider.trim()) },
      { label: "Destination and study levels", done: Boolean(studyDestination.trim() && studyLevels.length) },
      { label: "At least one field of study", done: fieldsOfStudy.length > 0 },
      { label: "Summary (20+ characters)", done: summary.trim().length >= 20 },
      { label: "Description (50+ characters)", done: description.trim().length >= 50 },
      { label: "Official application link", done: /^https?:\/\//.test(officialUrl) },
      {
        label: "At least one eligibility rule",
        done: requirements.some((item) => item.description.trim().length >= 2),
      },
      {
        label: "Structured benefits",
        done: benefits.some((item) => item.title.trim().length >= 2),
      },
    ];
    const score = Math.round((checks.filter((item) => item.done).length / checks.length) * 100);
    return { checks, score };
  }, [
    title,
    provider,
    studyDestination,
    studyLevels,
    fieldsOfStudy,
    summary,
    description,
    officialUrl,
    requirements,
    benefits,
  ]);

  function toggleLevel(level: string) {
    setStudyLevels((current) =>
      current.includes(level) ? current.filter((item) => item !== level) : [...current, level],
    );
  }

  function updateRequirement(index: number, patch: Partial<RequirementRow>) {
    setRequirements((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  function changeRequirementType(index: number, type: string) {
    const match = REQUIREMENT_TYPES.find((item) => item.value === type);
    updateRequirement(index, { requirementType: type, operator: match?.operator ?? "equals" });
  }

  function updateBenefit(index: number, patch: Partial<BenefitRow>) {
    setBenefits((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  function updateDocument(index: number, patch: Partial<DocumentRow>) {
    setDocuments((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  function validate() {
    if (title.trim().length < 4) return "Please enter a scholarship title (at least 4 characters).";
    if (!provider.trim()) return "Please add the provider.";
    if (!studyDestination.trim()) return "Please add the study destination.";
    if (studyLevels.length === 0) return "Select at least one study level.";
    if (fieldsOfStudy.length === 0) return "Add at least one field of study (or “Any field”).";
    if (summary.trim().length < 20) return "The summary must be at least 20 characters.";
    if (description.trim().length < 50) return "The description must be at least 50 characters.";
    if (!/^https?:\/\//.test(officialUrl.trim())) return "Please add a valid official application URL.";
    if (providerUrl.trim() && !/^https?:\/\//.test(providerUrl.trim()))
      return "The provider URL must start with http:// or https://.";
    if (sourceUrl.trim() && !/^https?:\/\//.test(sourceUrl.trim()))
      return "The source URL must start with http:// or https://.";
    const badDocument = documents.find(
      (item) => item.title.trim() && item.url.trim() && !/^https?:\/\//.test(item.url.trim()),
    );
    if (badDocument) return `The link for “${badDocument.title}” must start with http:// or https://.`;
    return "";
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const validation = validate();
    if (validation) {
      setError(validation);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      description: description.trim(),
      provider: provider.trim(),
      providerUrl: providerUrl.trim(),
      studyDestination: studyDestination.trim(),
      studyLevels,
      fieldsOfStudy,
      fundingType,
      benefitsSummary: benefitsSummary.trim(),
      applicationDeadline,
      officialUrl: officialUrl.trim(),
      sourceUrl: sourceUrl.trim(),
      lastVerifiedAt,
      status,
      benefits: benefits
        .filter((item) => item.title.trim().length >= 2)
        .map((item) => ({ title: item.title.trim(), description: item.description.trim() })),
      requirements: requirements
        .filter((item) => item.description.trim().length >= 2)
        .map((item) => ({
          requirementType: item.requirementType,
          description: item.description.trim(),
          operator: item.operator,
          expectedValue: item.expectedValue.trim(),
          isRequired: item.isRequired,
        })),
      documents: documents
        .filter((item) => item.title.trim() && item.url.trim())
        .map((item) => ({
          title: item.title.trim(),
          url: item.url.trim(),
          documentType: item.documentType.trim() || "Guideline",
        })),
    };

    setSaving(true);
    try {
      const response = await csrfFetch(editing ? `/api/scholarships/${initial.id}` : "/api/scholarships", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save the scholarship.");
      setSaved(true);
      router.push("/admin/scholarships");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the scholarship.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] font-medium text-danger">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <section className="card p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Basic details</h2>
              <p className="text-[12px] text-muted">How the scholarship appears across Edlegna.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Scholarship title" required>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Chevening Scholarships"
                  className="input"
                />
              </Field>
            </div>
            <Field label="Provider" required>
              <input
                value={provider}
                onChange={(event) => setProvider(event.target.value)}
                placeholder="UK Government / FCDO"
                className="input"
              />
            </Field>
            <Field label="Provider website">
              <input
                value={providerUrl}
                onChange={(event) => setProviderUrl(event.target.value)}
                placeholder="https://www.chevening.org"
                className="input"
              />
            </Field>
            <Field label="Study destination" required>
              <input
                value={studyDestination}
                onChange={(event) => setStudyDestination(event.target.value)}
                placeholder="United Kingdom"
                className="input"
              />
            </Field>
            <Field label="Funding type" required>
              <select
                value={fundingType}
                onChange={(event) => setFundingType(event.target.value)}
                className="select"
              >
                {FUNDING_TYPES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <span className="label">Study levels <span className="text-gold">*</span></span>
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((level) => {
                  const selected = studyLevels.includes(level);
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => toggleLevel(level)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                        selected
                          ? "border-forest bg-forest text-white"
                          : "border-line bg-white text-muted hover:border-forest/30 hover:text-forest",
                      )}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <span className="label">Fields of study <span className="text-gold">*</span></span>
              <TagList
                values={fieldsOfStudy}
                onChange={setFieldsOfStudy}
                placeholder="Add fields, or type “Any field”"
                suggestions={[
                  "Any field",
                  "Computer Science",
                  "Engineering",
                  "Public Health",
                  "Development Studies",
                  "Economics",
                  "Environmental Science",
                  "Education",
                ]}
              />
            </div>
            <Field label="Application deadline">
              <input
                type="date"
                value={applicationDeadline}
                onChange={(event) => setApplicationDeadline(event.target.value)}
                className="input"
              />
            </Field>
            <Field label="Official application URL" required>
              <input
                value={officialUrl}
                onChange={(event) => setOfficialUrl(event.target.value)}
                placeholder="https://www.chevening.org/scholarships/"
                className="input"
              />
            </Field>
            <Field label="Source URL" hint="Where the record was verified from, if different.">
              <input
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
                placeholder="https://…"
                className="input"
              />
            </Field>
            <Field label="Last verified on">
              <input
                type="date"
                value={lastVerifiedAt}
                onChange={(event) => setLastVerifiedAt(event.target.value)}
                className="input"
              />
            </Field>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Description</h2>
              <p className="text-[12px] text-muted">
                The description is what the semantic model reads. Write naturally and include key details.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <Field label="Short summary" hint="Appears on cards. At least 20 characters." required>
              <textarea
                rows={3}
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                placeholder="Fully funded UK master's scholarships for emerging leaders from Chevening-eligible countries."
                className="textarea"
              />
            </Field>
            <Field
              label="Full description"
              hint="Cover eligibility, selection priorities, what the scholarship funds and how to apply. At least 50 characters."
              required
            >
              <textarea
                rows={7}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="textarea"
              />
            </Field>
            <Field label="Benefits summary" hint="A short line shown on the details page.">
              <input
                value={benefitsSummary}
                onChange={(event) => setBenefitsSummary(event.target.value)}
                placeholder="Full tuition • Monthly stipend • Return flights"
                className="input"
              />
            </Field>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-charcoal">What is covered</h2>
                <p className="text-[12px] text-muted">Add each benefit as a separate item.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBenefits((current) => [...current, { title: "", description: "" }])}
              className="btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-xl border border-line/70 bg-cream/30 p-3 sm:grid-cols-[1fr_1.3fr_auto]"
              >
                <input
                  value={benefit.title}
                  onChange={(event) => updateBenefit(index, { title: event.target.value })}
                  placeholder="Full tuition fees"
                  className="input py-2.5"
                />
                <input
                  value={benefit.description}
                  onChange={(event) => updateBenefit(index, { description: event.target.value })}
                  placeholder="Optional description"
                  className="input py-2.5"
                />
                <button
                  type="button"
                  onClick={() => setBenefits((current) => current.filter((_, i) => i !== index))}
                  className="flex h-10 w-10 items-center justify-center justify-self-end rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label="Remove benefit"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {benefits.length === 0 && (
              <p className="rounded-xl bg-cream/50 px-4 py-4 text-center text-[12px] text-muted">
                No benefits yet. Add at least one to explain what the scholarship covers.
              </p>
            )}
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
                <ListChecks className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-charcoal">Eligibility criteria</h2>
                <p className="text-[12px] text-muted">
                  These rules drive the three-state eligibility engine. Missing data becomes “unknown”.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setRequirements((current) => [
                  ...current,
                  {
                    requirementType: "study_level",
                    description: "",
                    operator: "in",
                    expectedValue: "",
                    isRequired: true,
                  },
                ])
              }
              className="btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Add rule
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {requirements.map((requirement, index) => {
              const meta = REQUIREMENT_TYPES.find((item) => item.value === requirement.requirementType);
              return (
                <div key={index} className="rounded-xl border border-line/70 bg-cream/30 p-3">
                  <div className="grid gap-2 sm:grid-cols-[170px_1fr_auto]">
                    <select
                      value={requirement.requirementType}
                      onChange={(event) => changeRequirementType(index, event.target.value)}
                      className="select py-2.5"
                    >
                      {REQUIREMENT_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>{item.label}</option>
                      ))}
                    </select>
                    <input
                      value={requirement.description}
                      onChange={(event) => updateRequirement(index, { description: event.target.value })}
                      placeholder={
                        requirement.requirementType === "study_level"
                          ? "Applicants must be applying for master's study."
                          : "Describe the requirement shown to students."
                      }
                      className="input py-2.5"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setRequirements((current) => current.filter((_, i) => i !== index))
                      }
                      className="flex h-10 w-10 items-center justify-center justify-self-end rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
                      aria-label="Remove requirement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_150px_auto] sm:items-center">
                    <input
                      value={requirement.expectedValue}
                      onChange={(event) => updateRequirement(index, { expectedValue: event.target.value })}
                      placeholder={meta?.placeholder ?? "Expected value"}
                      className="input py-2.5"
                    />
                    <select
                      value={requirement.operator}
                      onChange={(event) => updateRequirement(index, { operator: event.target.value })}
                      className="select py-2.5"
                    >
                      {OPERATORS.map((operator) => (
                        <option key={operator} value={operator}>{operator}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-charcoal">
                      <input
                        type="checkbox"
                        checked={requirement.isRequired}
                        onChange={(event) =>
                          updateRequirement(index, { isRequired: event.target.checked })
                        }
                        className="h-4 w-4 rounded border-line accent-forest"
                      />
                      Required
                    </label>
                  </div>
                </div>
              );
            })}
            {requirements.length === 0 && (
              <p className="rounded-xl bg-cream/50 px-4 py-4 text-center text-[12px] text-muted">
                No rules yet. Students will see a manual-check notice instead of an eligibility result.
              </p>
            )}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
            Supported automatic checks: study level, field, nationality, residence, GPA, English test,
            gender, age and university. Other rules are shown as manual checks.
          </p>
        </section>

        <section className="card p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-dark text-charcoal">
                <FileText className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-charcoal">Official links & documents</h2>
                <p className="text-[12px] text-muted">Add the official page, guidelines or application form.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setDocuments((current) => [
                  ...current,
                  { title: "", url: "", documentType: "Guideline" },
                ])
              }
              className="btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {documents.map((document, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-xl border border-line/70 bg-cream/30 p-3 sm:grid-cols-[1fr_1.4fr_140px_auto]"
              >
                <input
                  value={document.title}
                  onChange={(event) => updateDocument(index, { title: event.target.value })}
                  placeholder="Official application page"
                  className="input py-2.5"
                />
                <input
                  value={document.url}
                  onChange={(event) => updateDocument(index, { url: event.target.value })}
                  placeholder="https://…"
                  className="input py-2.5"
                />
                <select
                  value={document.documentType}
                  onChange={(event) => updateDocument(index, { documentType: event.target.value })}
                  className="select py-2.5"
                >
                  <option value="Official page">Official page</option>
                  <option value="Guideline">Guideline</option>
                  <option value="Application form">Application form</option>
                  <option value="Brochure">Brochure</option>
                </select>
                <button
                  type="button"
                  onClick={() => setDocuments((current) => current.filter((_, i) => i !== index))}
                  className="flex h-10 w-10 items-center justify-center justify-self-end rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label="Remove document"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="rounded-xl bg-cream/50 px-4 py-4 text-center text-[12px] text-muted">
                No documents yet. The official application URL still appears on the details page.
              </p>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="card p-5 xl:sticky xl:top-[86px]">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold text-charcoal">Record quality</p>
            <span className="font-display text-xl font-extrabold text-forest">{quality.score}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-deep">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                quality.score >= 80 ? "bg-forest" : quality.score >= 50 ? "bg-gold" : "bg-danger",
              )}
              style={{ width: `${quality.score}%` }}
            />
          </div>

          <div className="mt-4 space-y-1.5">
            {quality.checks.map((check) => (
              <p key={check.label} className="flex items-center gap-2 text-[11px]">
                {check.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-forest" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-line" />
                )}
                <span className={check.done ? "text-muted line-through" : "text-charcoal"}>
                  {check.label}
                </span>
              </p>
            ))}
          </div>

          <div className="mt-4 border-t border-line/70 pt-4">
            <Field label="Status">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="select"
              >
                {STATUSES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </Field>
            <p className="hint">
              Active records are visible to students. Inactive records are hidden but preserved.
            </p>
          </div>

          <button type="submit" disabled={saving} className="btn-primary mt-4 w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : editing ? "Save changes" : "Publish scholarship"}
          </button>
          <Link
            href="/admin/scholarships"
            className="mt-2 flex w-full items-center justify-center gap-1 rounded-full px-4 py-2.5 text-[12px] font-semibold text-muted transition hover:bg-cream hover:text-charcoal"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Cancel
          </Link>

          {saved && (
            <p className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-forest-soft px-3 py-2 text-[11px] font-semibold text-forest">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-cream/60 p-5">
          <p className="flex items-center gap-2 text-[11px] font-bold text-charcoal">
            <Sparkles className="h-3.5 w-3.5 text-gold" /> Writing for semantic search
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Use full sentences in the description. Mention the field, level, destination and funding type.
            The model compares meaning, so natural language works better than keyword lists.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="flex items-center gap-2 text-[11px] font-bold text-charcoal">
            <Building2 className="h-3.5 w-3.5 text-forest" /> Data hygiene
          </p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted">
            <li>• Verify the official URL before publishing.</li>
            <li>• Keep deadlines in the provider&apos;s timezone.</li>
            <li>• Update the “last verified” date after review.</li>
            <li>• Deactivate rather than delete when a programme closes.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-white p-5">
          <p className="flex items-center gap-2 text-[11px] font-bold text-charcoal">
            <Languages className="h-3.5 w-3.5 text-forest" /> Quick reference
          </p>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            Requirement expected values accept comma-separated lists (for example “Masters, PhD” or
            “Ethiopia, International”). GPA values must be on a 4.00 scale.
          </p>
        </div>
      </aside>
    </form>
  );
}
