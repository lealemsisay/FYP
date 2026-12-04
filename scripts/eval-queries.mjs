// Runs the Precision@5 evaluation query set against a running Edlegna instance.
// Usage: npm run eval:search > evaluation-results.json
// The output lists the top five results per query so a reviewer can judge relevance.

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

const QUERIES = [
  "Fully funded master's in artificial intelligence in Germany",
  "Women in STEM PhD scholarship in the UK",
  "Public health master's in Canada for African students",
  "Scholarships for Ethiopian students in Sweden",
  "Data science master's in the Netherlands with a stipend",
  "Undergraduate business scholarship in Australia",
  "Law and public policy opportunities in France",
  "Environmental science PhD in Switzerland",
  "Scholarships that do not require IELTS",
  "Leadership scholarships at Oxford or Cambridge",
  "Graduate study in Japan with Japanese language training",
  "Scholarships open to refugees or displaced students",
];

async function main() {
  const healthResponse = await fetch(`${BASE}/api/ai/health`);
  const health = await healthResponse.json();
  const mode = health.available ? "semantic" : "keyword-fallback";

  const rows = [];
  for (const [index, query] of QUERIES.entries()) {
    const response = await fetch(`${BASE}/api/search?q=${encodeURIComponent(query)}&limit=5`);
    const data = await response.json();
    rows.push({
      index: index + 1,
      query,
      semantic: data.semantic,
      notice: data.notice ?? null,
      tookMs: data.tookMs,
      results: (data.results ?? []).map((result) => ({
        title: result.scholarship.title,
        destination: result.scholarship.studyDestination,
        levels: result.scholarship.studyLevels,
        fields: result.scholarship.fieldsOfStudy,
        funding: result.scholarship.fundingType,
        deadline: result.scholarship.applicationDeadline,
        score: result.score,
      })),
    });
  }

  console.log(JSON.stringify({ mode, generatedAt: new Date().toISOString(), rows }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
