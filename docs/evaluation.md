# AI Search Evaluation — Precision@5

This document defines how Edlegna's semantic search is evaluated for the final-year project report. The evaluation compares **semantic search** (Sentence-Transformers MiniLM + cosine similarity) against a **keyword baseline** and separately checks the **three-state eligibility engine**.

---

## 1. Setup

1. Seed the demonstration dataset:
   ```powershell
   npm run db:setup
   npm run db:seed
   ```
2. Start the AI service and warm the model:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\ai-service\start.ps1 -Warmup
   ```
3. Start the web app: `npm run dev`.
4. Sign in as the demo student (`demo@edlegna.com` / `Student@12345`) so history and profile context are available.

Run every query twice:

| Run | AI service | What it measures |
| --- | --- | --- |
| Semantic | Running on port 8001 | MiniLM embeddings + cosine ranking |
| Baseline | Stopped | Lexical fallback (the UI shows the fallback notice) |

Clear filters between queries. Keep the same filter set for both runs.

---

## 2. Query set

Use 15–20 realistic queries. The suggested set below covers different levels, destinations, fields, funding needs and edge cases.

| # | Query | Intent covered |
| --- | --- | --- |
| 1 | Fully funded master's in artificial intelligence in Germany | Field + destination + funding |
| 2 | Women in STEM PhD scholarship in the UK | Gender-specific + level |
| 3 | Public health master's in Canada for African students | Field + region + nationality |
| 4 | Scholarships for Ethiopian students in Sweden | Nationality + destination |
| 5 | Data science master's in the Netherlands with a stipend | Field + benefit |
| 6 | Undergraduate business scholarship in Australia | Level + field |
| 7 | Law and public policy opportunities in France | Multi-field |
| 8 | Environmental science PhD in Switzerland | Field + level |
| 9 | Scholarships that do not require IELTS | Negative requirement |
| 10 | Fully funded programmes with a deadline in the next 60 days | Deadline intent |
| 11 | Opportunities for female engineering students | Gender + field |
| 12 | Graduate study in Japan with Japanese language training | Destination + language |
| 13 | Leadership scholarships at Oxford or Cambridge | Named institutions |
| 14 | Cheap master's in Europe for international students | Cost + region |
| 15 | Scholarships open to refugees or displaced students | Equity / special group |
| 16 | Machine learning research funding for African women | Intersectional |
| 17 | MBA scholarship in the United States | Professional degree |
| 18 | Climate change and sustainability fellowships | Thematic |
| 19 | Scholarships for students from developing countries | Eligibility framing |
| 20 | Fully funded PhD without a master's degree | Edge case |

---

## 3. Relevance judgements

For each query, inspect the top five returned results. Judge each result **relevant** or **not relevant** using only the scholarship's own summary, fields, destination, level and funding type on its detail page.

Rules:
- A result is relevant only if a reasonable student issuing that query would consider it a plausible match.
- A scholarship that matches the destination but not the field is **not relevant**.
- A result for the wrong study level is **not relevant**.
- Partial matches that still help the student (e.g. fully funded but a different related field) should be marked **not relevant** to keep judgements strict and reproducible.
- When unsure, ask a second reviewer and record the decision. Do not adjust the judgement to make the score look better.

---

## 4. Metric

For each query with `n` returned results (`n ≤ 5`):

```
Precision@5 = (number of relevant results in the top n) / max(n, 5)
```

- If five or more results are returned, divide by 5.
- If fewer than five are returned, still divide by 5 and note `n`; this penalises systems that return too few results.
- Report the **mean Precision@5** across all queries for each run.
- Also report the number of queries where semantic search beat, tied, or lost to the keyword baseline.

Example recording row (semantic run):

| Query # | Top-5 result IDs | Relevant count | n | Precision@5 |
| --- | --- | --- | --- | --- |
| 1 | `...` | 4 | 5 | 0.80 |
| 2 | `...` | 5 | 5 | 1.00 |
| 3 | `...` | 3 | 4 | 0.60 |

Reported score: `mean(0.80, 1.00, 0.60, …)`.

---

## 5. Record sheet

Copy this table into the report for each run. Keep the raw JSON responses or screenshots as evidence in the appendix.

| Query # | Query | Run (semantic / baseline) | Returned n | Relevant in top 5 | Precision@5 | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| … | | | | | | |
| 20 | | | | | | |

Summary:

| Measure | Semantic | Keyword baseline |
| --- | --- | --- |
| Mean Precision@5 | | |
| Queries with n < 5 | | |
| Median latency (ms) | | |
| AI unavailable / fallback shown | | |

---

## 6. Eligibility test cases

Eligibility is evaluated separately from ranking. Use a fixed set of scholarships and profiles that exercise all three outcomes.

| Case | Profile setup | Expected |
| --- | --- | --- |
| E1 — all satisfied | Masters, Computer Science, GPA 3.72/4.0, Ethiopia, IELTS 7.5 | `eligible` for a matching scholarship |
| E2 — explicit failure | Undergraduate profile against a Masters-only rule | `not_eligible`, failed rule named |
| E3 — missing GPA | GPA left blank | `needs_information`, rule shown as unknown |
| E4 — mismatched English test | TOEFL score against an IELTS requirement | `unknown`, not `not_eligible` |
| E5 — gender-specific | Male profile against a women-only rule | `not_eligible` only when gender is known |
| E6 — non-4.0 GPA scale | GPA 3.5/5.0 normalised before comparison | Compared correctly against a 4.0 rule |
| E7 — `other` rule | Any profile | `unknown`, shown as a manual check |

Record actual versus expected. The key correctness property is:

> **Missing profile information must never produce `not satisfied`.**

Also verify that changing ranking weights does not change eligibility results, and that a high match percentage can appear alongside `not_eligible`.

---

## 7. Performance and degradation

Record for each run:
- First-query latency (includes model load and any missing embeddings).
- Warm-query latency (cached embeddings).
- Whether the fallback notice appeared when the AI service was stopped.
- Any HTTP errors, timeouts, or empty result sets.

Expected behaviour:
- Cold queries are slower; warm queries reuse `scholarship_embeddings`.
- With the AI service offline, search still returns lexical results and clearly labels them as a fallback.
- No page crashes when the AI service is unavailable.

---

## 8. Reporting guidance

Report honestly:
- State the dataset size (110 curated records) and that it is a demonstration catalogue.
- Do not claim production-level accuracy or verified live deadlines.
- Present Precision@5 as a within-project comparison, not a benchmark against commercial systems.
- Include limitations: English-first model, small dataset, subjective relevance judgements, dependency on description quality, and CPU-only latency.
