// End-to-end API smoke test for a running Edlegna instance.
// Usage: npm run smoke   (requires `npm run dev` on http://localhost:3000)

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const STUDENT = { email: "demo@edlegna.com", password: "Student@12345" };
const ADMIN = { email: "admin@edlegna.com", password: "Admin@12345" };

let passed = 0;

function cookieFrom(response) {
  const values = response.headers.getSetCookie?.() ?? [];
  return values.map((value) => value.split(";")[0]).join("; ");
}

function csrfHeader(cookie) {
  // Mirror the browser client (lib/csrf-client.ts): echo the edlegna_csrf cookie
  // in the x-csrf-token header for state-changing requests.
  const token = (cookie ?? "")
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("edlegna_csrf="))
    ?.split("=")
    .slice(1)
    .join("=");
  return token ? { "x-csrf-token": decodeURIComponent(token) } : {};
}

async function request(path, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(method !== "GET" ? csrfHeader(cookie) : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { response, data, cookie: cookieFrom(response) };
}

function check(label, condition, detail = "") {
  if (!condition) throw new Error(`${label}${detail ? ` — ${detail}` : ""}`);
  passed += 1;
  console.log(`  ok  ${label}`);
}

async function login(credentials) {
  const { response, data, cookie } = await request("/api/auth/login", {
    method: "POST",
    body: credentials,
  });
  check(`login ${credentials.email}`, response.status === 200, `status ${response.status}: ${JSON.stringify(data)}`);
  check(`session cookie set for ${credentials.email}`, Boolean(cookie));
  return cookie;
}

async function main() {
  console.log(`Edlegna smoke test against ${BASE}\n`);

  console.log("Public pages");
  for (const path of ["/", "/login", "/register"]) {
    const { response } = await request(path);
    check(`GET ${path}`, response.status === 200, `status ${response.status}`);
  }

  const ai = await request("/api/ai/health");
  console.log(`  info AI health: ${ai.response.status} ${JSON.stringify(ai.data)}`);

  console.log("\nStudent flows");
  const studentCookie = await login(STUDENT);

  const session = await request("/api/auth/session", { cookie: studentCookie });
  check("session returns student", session.data?.session?.role === "student");

  for (const path of ["/dashboard", "/search", "/recommendations", "/profile", "/bookmarks", "/history"]) {
    const { response } = await request(path, { cookie: studentCookie });
    check(`GET ${path}`, response.status === 200, `status ${response.status}`);
  }

  const list = await request("/api/scholarships", { cookie: studentCookie });
  const scholarship = list.data?.scholarships?.[0];
  check("scholarship list has records", Boolean(scholarship));

  const before = await request("/api/bookmarks", { cookie: studentCookie });
  check("bookmarks load", before.response.status === 200);

  const add = await request("/api/bookmarks", {
    method: "POST",
    cookie: studentCookie,
    body: { scholarshipId: scholarship.id },
  });
  check("bookmark added", add.response.status === 200 && add.data?.bookmarked === true);

  const afterAdd = await request("/api/bookmarks", { cookie: studentCookie });
  check(
    "bookmark appears in list",
    afterAdd.data?.bookmarks?.some((item) => item.scholarship?.id === scholarship.id),
  );

  const remove = await request("/api/bookmarks", {
    method: "DELETE",
    cookie: studentCookie,
    body: { scholarshipId: scholarship.id },
  });
  check("bookmark removed", remove.response.status === 200 && remove.data?.bookmarked === false);

  const profileRead = await request("/api/profile", { cookie: studentCookie });
  const profile = profileRead.data?.profile;
  check("profile loads", profileRead.response.status === 200 && Boolean(profile));

  const gpaTest = await request("/api/profile", {
    method: "PUT",
    cookie: studentCookie,
    body: { ...profile, gpa: 4.4, gpaScale: 5 },
  });
  check(
    "GPA on a 5.0 scale saves",
    gpaTest.response.status === 200 && gpaTest.data?.profile?.gpaScale === 5,
    JSON.stringify(gpaTest.data),
  );

  const gpaRestore = await request("/api/profile", {
    method: "PUT",
    cookie: studentCookie,
    body: { ...profile, gpa: 3.72, gpaScale: 4 },
  });
  check(
    "original GPA restored",
    gpaRestore.response.status === 200 &&
      gpaRestore.data?.profile?.gpa === 3.72 &&
      gpaRestore.data?.profile?.gpaScale === 4,
  );

  const eligibility = await request(`/api/eligibility/${scholarship.id}`, { cookie: studentCookie });
  check(
    "eligibility returns a three-state summary",
    eligibility.response.status === 200 &&
      ["eligible", "not_eligible", "needs_information"].includes(eligibility.data?.eligibility?.overall),
    JSON.stringify(eligibility.data),
  );

  const historyClear = await request("/api/history", { method: "DELETE", cookie: studentCookie });
  check("history cleared", historyClear.response.status === 200);
  const historyEmpty = await request("/api/history", { cookie: studentCookie });
  check("history is empty", historyEmpty.data?.history?.length === 0);

  const search = await request("/api/search?q=artificial%20intelligence%20masters&level=Masters", {
    cookie: studentCookie,
  });
  check("search returns results", search.response.status === 200 && search.data?.results?.length > 0);
  console.log(`  info search semantic=${search.data?.semantic} took=${search.data?.tookMs}ms notice=${search.data?.notice ?? "none"}`);

  console.log("\nAdmin flows");
  const adminCookie = await login(ADMIN);

  for (const path of ["/admin", "/admin/scholarships", "/admin/scholarships/new", "/admin/students"]) {
    const { response } = await request(path, { cookie: adminCookie });
    check(`GET ${path}`, response.status === 200, `status ${response.status}`);
  }

  const payload = {
    title: `Smoke Test Scholarship ${Date.now()}`,
    summary: "A temporary scholarship record created by the automated smoke test.",
    description:
      "This record is created and deactivated by scripts/smoke-test.mjs to confirm that administrator create, edit and deactivate workflows operate correctly.",
    provider: "Edlegna Test Provider",
    providerUrl: "https://example.org",
    studyDestination: "Germany",
    studyLevels: ["Masters"],
    fieldsOfStudy: ["Computer Science"],
    fundingType: "Fully funded",
    benefitsSummary: "Tuition and stipend",
    applicationDeadline: "2027-06-30",
    officialUrl: "https://example.org/apply",
    sourceUrl: "https://example.org",
    lastVerifiedAt: "2026-12-01",
    status: "active",
    benefits: [{ title: "Full tuition", description: "" }],
    requirements: [
      {
        requirementType: "study_level",
        description: "Applicants must be studying at master's level.",
        operator: "in",
        expectedValue: "Masters",
        isRequired: true,
      },
    ],
    documents: [{ title: "Official guidance", url: "https://example.org/guide", documentType: "Guideline" }],
  };

  const created = await request("/api/scholarships", {
    method: "POST",
    cookie: adminCookie,
    body: payload,
  });
  check("scholarship created", created.response.status === 201, JSON.stringify(created.data));
  const createdId = created.data?.id;

  const edited = await request(`/api/scholarships/${createdId}`, {
    method: "PATCH",
    cookie: adminCookie,
    body: { ...payload, title: `${payload.title} (edited)`, fundingType: "Partial funding" },
  });
  check("scholarship edited", edited.response.status === 200, JSON.stringify(edited.data));

  const details = await request(`/api/scholarships/${createdId}`, { cookie: adminCookie });
  check(
    "edit persisted",
    details.data?.scholarship?.title?.endsWith("(edited)") &&
      details.data?.scholarship?.fundingType === "Partial funding",
  );

  const deactivated = await request(`/api/scholarships/${createdId}`, {
    method: "DELETE",
    cookie: adminCookie,
  });
  check("scholarship deactivated", deactivated.response.status === 200);

  const inactive = await request(`/api/scholarships/${createdId}`, { cookie: adminCookie });
  check("deactivated record is inactive", inactive.data?.scholarship?.status === "inactive");

  const stats = await request("/api/admin/stats", { cookie: adminCookie });
  check("admin stats load", stats.response.status === 200);

  console.log(`\nAll ${passed} checks passed.`);
}

main().catch((error) => {
  console.error(`\nSmoke test failed: ${error.message}`);
  process.exitCode = 1;
});
