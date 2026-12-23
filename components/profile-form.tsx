"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Globe2,
  GraduationCap,
  Languages,
  Loader2,
  Plus,
  Save,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import type { StudentProfile } from "@/lib/types";
import { clamp } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

const LEVELS = ["Undergraduate", "Masters", "PhD", "Diploma", "Postdoctoral"];
const ENGLISH_TESTS = ["IELTS", "TOEFL", "Duolingo", "PTE", "Other"];
const GENDERS = ["Female", "Male", "Prefer not to say", "Other"];

const DESTINATION_SUGGESTIONS = [
  "United Kingdom",
  "United States",
  "Germany",
  "Canada",
  "Australia",
  "Netherlands",
  "Sweden",
  "Switzerland",
  "Japan",
  "China",
  "South Korea",
  "European Union",
  "Africa",
  "Multiple destinations",
];

const INTEREST_SUGGESTIONS = [
  "Artificial Intelligence",
  "Data Science",
  "Engineering",
  "Public Health",
  "Development Studies",
  "Public Policy",
  "Environmental Science",
  "Women in STEM",
  "Economics",
  "Education",
  "Law",
  "Business",
];

function TagInput({
  label,
  hint,
  values,
  suggestions,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  values: string[];
  suggestions: string[];
  placeholder: string;
  onChange: (values: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const remaining = suggestions.filter((item) => !values.includes(item)).slice(0, 8);

  function add(value: string) {
    const trimmed = value.trim();
    if (!trimmed || values.includes(trimmed)) return;
    onChange([...values, trimmed]);
    setDraft("");
  }

  function remove(value: string) {
    onChange(values.filter((item) => item !== value));
  }

  return (
    <div>
      <span className="label">{label}</span>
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
                onClick={() => remove(value)}
                className="rounded-full p-0.5 transition hover:bg-forest/15"
                aria-label={`Remove ${value}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <div className="flex min-w-[150px] flex-1 items-center gap-1">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  add(draft);
                }
                if (event.key === "Backspace" && !draft && values.length) {
                  remove(values[values.length - 1]);
                }
              }}
              placeholder={values.length ? "Add another…" : placeholder}
              className="w-full border-0 bg-transparent px-1.5 py-1 text-[12px] text-charcoal outline-none placeholder:text-muted/60"
            />
            <button
              type="button"
              onClick={() => add(draft)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-forest transition hover:bg-forest-soft"
              aria-label="Add entry"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      {remaining.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {remaining.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => add(suggestion)}
              className="rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[10px] font-semibold text-muted transition hover:border-forest/30 hover:text-forest"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      )}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function ProfileForm({
  profile,
  fullName,
  email,
}: {
  profile: StudentProfile | null;
  fullName: string;
  email: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [university, setUniversity] = useState(profile?.university ?? "");
  const [department, setDepartment] = useState(profile?.department ?? "");
  const [fieldOfStudy, setFieldOfStudy] = useState(profile?.fieldOfStudy ?? "");
  const [academicLevel, setAcademicLevel] = useState(profile?.academicLevel ?? "");
  const [gpa, setGpa] = useState(profile?.gpa?.toString() ?? "");
  const [gpaScale, setGpaScale] = useState(profile?.gpaScale?.toString() ?? "4");
  const [nationality, setNationality] = useState(profile?.nationality ?? "");
  const [countryOfResidence, setCountryOfResidence] = useState(profile?.countryOfResidence ?? "");
  const [preferredDestinations, setPreferredDestinations] = useState(
    profile?.preferredDestinations ?? [],
  );
  const [scholarshipInterests, setScholarshipInterests] = useState(
    profile?.scholarshipInterests ?? [],
  );
  const [englishTest, setEnglishTest] = useState(profile?.englishTest ?? "");
  const [englishScore, setEnglishScore] = useState(profile?.englishScore?.toString() ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth ?? "");
  const [gender, setGender] = useState(profile?.gender ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear?.toString() ?? "");
  const [consentNotifications, setConsentNotifications] = useState(profile?.consentNotifications ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const completeness = useMemo(() => {
    const checks = [
      Boolean(university),
      Boolean(department),
      Boolean(fieldOfStudy),
      Boolean(academicLevel),
      gpa !== "",
      Boolean(nationality),
      Boolean(countryOfResidence),
      preferredDestinations.length > 0,
      scholarshipInterests.length > 0,
      Boolean(englishTest) && englishScore !== "",
    ];
    return clamp(Math.round((checks.filter(Boolean).length / checks.length) * 100), 0, 100);
  }, [
    university,
    department,
    fieldOfStudy,
    academicLevel,
    gpa,
    nationality,
    countryOfResidence,
    preferredDestinations,
    scholarshipInterests,
    englishTest,
    englishScore,
  ]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaved(false);

    const gpaValue = gpa === "" ? null : Number(gpa);
    const scaleValue = Number(gpaScale) || 4;
    if (gpaValue !== null && (Number.isNaN(gpaValue) || gpaValue < 0 || gpaValue > scaleValue)) {
      setError(`Your GPA must be between 0 and ${scaleValue}.`);
      return;
    }
    const scoreValue = englishScore === "" ? null : Number(englishScore);
    if (scoreValue !== null && Number.isNaN(scoreValue)) {
      setError("Please enter a valid English test score.");
      return;
    }

    setSaving(true);
    try {
      const response = await csrfFetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name.trim(),
          university,
          department,
          fieldOfStudy,
          academicLevel,
          gpa: gpaValue,
          gpaScale: scaleValue,
          nationality,
          countryOfResidence,
          preferredDestinations,
          scholarshipInterests,
          englishTest,
          englishScore: scoreValue,
          dateOfBirth,
          gender,
          phone,
          bio,
          graduationYear: graduationYear === "" ? null : Number(graduationYear),
          consentNotifications,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login?next=/profile");
          return;
        }
        throw new Error(data.error ?? "Could not save your profile.");
      }
      setSaved(true);
      router.refresh();
      window.setTimeout(() => setSaved(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      <div className="space-y-6">
        <section id="academic" className="card scroll-mt-24 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Academic background</h2>
              <p className="text-[12px] text-muted">
                The core details used for study level, field and GPA checks.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="university" className="label">University</label>
              <input
                id="university"
                value={university}
                onChange={(event) => setUniversity(event.target.value)}
                placeholder="Addis Ababa University"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="department" className="label">Department</label>
              <input
                id="department"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                placeholder="Software Engineering"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="fieldOfStudy" className="label">Field of study</label>
              <input
                id="fieldOfStudy"
                value={fieldOfStudy}
                onChange={(event) => setFieldOfStudy(event.target.value)}
                placeholder="Computer Science"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="academicLevel" className="label">Academic level</label>
              <select
                id="academicLevel"
                value={academicLevel}
                onChange={(event) => setAcademicLevel(event.target.value)}
                className="select"
              >
                <option value="">Select level</option>
                {LEVELS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="graduationYear" className="label">Graduation year</label>
              <input
                id="graduationYear"
                type="number"
                min="1950"
                max="2100"
                value={graduationYear}
                onChange={(event) => setGraduationYear(event.target.value)}
                placeholder="2026"
                className="input"
              />
            </div>
            <div className="grid grid-cols-[1fr_110px] gap-3 sm:col-span-2 sm:max-w-xs">
              <div>
                <label htmlFor="gpa" className="label">GPA</label>
                <input
                  id="gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max={gpaScale}
                  value={gpa}
                  onChange={(event) => setGpa(event.target.value)}
                  placeholder="3.72"
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="gpaScale" className="label">Scale</label>
                <select
                  id="gpaScale"
                  value={gpaScale}
                  onChange={(event) => setGpaScale(event.target.value)}
                  className="select"
                >
                  <option value="4">4.00</option>
                  <option value="5">5.00</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section id="personal" className="card scroll-mt-24 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
              <Globe2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Personal details</h2>
              <p className="text-[12px] text-muted">
                Used only for nationality, residence, age and gender requirements.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nationality" className="label">Nationality</label>
              <input
                id="nationality"
                value={nationality}
                onChange={(event) => setNationality(event.target.value)}
                placeholder="Ethiopia"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="countryOfResidence" className="label">Country of residence</label>
              <input
                id="countryOfResidence"
                value={countryOfResidence}
                onChange={(event) => setCountryOfResidence(event.target.value)}
                placeholder="Ethiopia"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="dateOfBirth" className="label">Date of birth</label>
              <input
                id="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="gender" className="label">Gender</label>
              <select
                id="gender"
                value={gender}
                onChange={(event) => setGender(event.target.value)}
                className="select"
              >
                <option value="">Select</option>
                {GENDERS.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section id="preferences" className="card scroll-mt-24 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">Preferences & interests</h2>
              <p className="text-[12px] text-muted">
                These personalise recommendations but never affect eligibility.
              </p>
            </div>
          </div>
          <div className="mt-5 space-y-5">
            <TagInput
              label="Preferred study destinations"
              values={preferredDestinations}
              suggestions={DESTINATION_SUGGESTIONS}
              placeholder="Add a country or region"
              hint="Press Enter to add. These give a small preference boost in recommendations."
              onChange={setPreferredDestinations}
            />
            <TagInput
              label="Scholarship interests"
              values={scholarshipInterests}
              suggestions={INTEREST_SUGGESTIONS}
              placeholder="Add a subject or cause"
              hint="Examples: Artificial Intelligence, Women in STEM, Public Health."
              onChange={setScholarshipInterests}
            />
          </div>
        </section>

        <section id="english" className="card scroll-mt-24 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
              <Languages className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">English proficiency</h2>
              <p className="text-[12px] text-muted">
                Add a test if you have one. If you do not, English requirements stay “unknown”, never
                “not satisfied”.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="englishTest" className="label">Test</label>
              <select
                id="englishTest"
                value={englishTest}
                onChange={(event) => setEnglishTest(event.target.value)}
                className="select"
              >
                <option value="">No test yet</option>
                {ENGLISH_TESTS.map((test) => (
                  <option key={test} value={test}>{test}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="englishScore" className="label">Overall score</label>
              <input
                id="englishScore"
                type="number"
                step="0.5"
                min="0"
                max="120"
                value={englishScore}
                onChange={(event) => setEnglishScore(event.target.value)}
                placeholder="7.5"
                className="input"
                disabled={!englishTest}
              />
            </div>
          </div>
        </section>

        <section id="contact" className="card scroll-mt-24 p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-dark text-charcoal">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-charcoal">About you</h2>
              <p className="text-[12px] text-muted">
                A short bio helps the semantic model understand your goals.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" value={email} disabled className="input" />
            </div>
            <div>
              <label htmlFor="phone" className="label">Phone (optional)</label>
              <input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+251 911 234 567"
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="bio" className="label">Bio</label>
              <textarea
                id="bio"
                rows={4}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell Edlegna about your academic goals and the kind of opportunity you are looking for."
                className="textarea"
              />
              <p className="hint">{bio.length}/1000 characters</p>
            </div>
            <label className="sm:col-span-2 flex items-center gap-2 text-[12px] font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={consentNotifications}
                onChange={(event) => setConsentNotifications(event.target.checked)}
                className="h-4 w-4 accent-[var(--color-forest)]"
              />
              Receive deadline and recommendation notifications
            </label>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] font-medium text-danger">
            {error}
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="card p-5 xl:sticky xl:top-[86px]">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold text-charcoal">Profile strength</p>
            <span className="font-display text-xl font-extrabold text-forest">{completeness}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-deep">
            <div
              className="h-full rounded-full bg-gradient-to-r from-forest to-teal transition-all"
              style={{ width: `${completeness}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {completeness === 100
              ? "Your profile is complete. Eligibility checks will resolve every requirement they can."
              : "Missing details appear as “unknown” in eligibility checks — not as a rejection."}
          </p>

          <button type="submit" disabled={saving} className="btn-primary mt-4 w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : "Save profile"}
          </button>

          {saved && (
            <p className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-forest-soft px-3 py-2 text-[11px] font-semibold text-forest">
              <CheckCircle2 className="h-3.5 w-3.5" /> Profile saved successfully.
            </p>
          )}

          <div className="mt-4 space-y-2 border-t border-line/70 pt-4 text-[11px] text-muted">
            <p className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-forest" /> Used for eligibility and ranking
            </p>
            <p className="flex items-center gap-2">
              <Languages className="h-3.5 w-3.5 text-forest" /> Stored locally in PostgreSQL
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-forest" /> Never sold or shared
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}
