# Edlegna — እድለኛ

**AI-Assisted Scholarship Discovery & Recommendation System**
_A chance to find. A place to belong._

Edlegna is a full-stack final-year project that helps students discover scholarships through natural-language semantic search, receive personalised recommendations, and check their eligibility requirement by requirement. A separate administrator workspace keeps the scholarship catalogue accurate.

The interface follows the Edlegna brand system: Forest Green `#0B6D4F`, Teal `#14B8A6`, Gold/Terracotta `#D44F37`, Cream `#F8F6EF`, and Charcoal `#1F2937`, with Manrope for headings and DM Sans for body text.

---

## 1. What the system does

### Student experience
- Register and sign in with secure, HTTP-only JWT sessions, real Google OAuth, and optional Google Authenticator 2FA.
- Maintain an optional academic and personal profile (university, field, level, GPA, nationality, destinations, interests, English test, bio).
- Search in plain language, e.g. _"fully funded AI master's in Germany for an Ethiopian student"_.
- Filter by study level, destination, field of study, funding type, and deadline window.
- Receive recommendations ranked by semantic relevance (74%) and profile preferences (26%).
- View a three-state eligibility check for each scholarship: **satisfied**, **not satisfied**, or **unknown**.
- Read full scholarship details, benefits, requirements, documents, and official application links.
- Bookmark opportunities and revisit past searches.
- See deadline reminders for saved scholarships.

### Administrator experience
- Secure admin-only workspace and navigation.
- Dashboard with scholarship, student, bookmark, and search activity.
- Create, edit, and soft-deactivate scholarship records (deactivation preserves bookmarks and history).
- Manage structured benefits, eligibility rules, and official links/documents.
- Monitor the local semantic AI service status.
- View registered student accounts and their stated academic context.

---

## 2. Architecture

```
Browser (React 19 / Next.js 16 App Router)
        │
        ├── Server Components + Route Handlers (TypeScript)
        │      ├── PostgreSQL (pg, raw SQL, no ORM)
        │      └── Python FastAPI AI service (local only)
        │              └── sentence-transformers/all-MiniLM-L6-v2
        │
        └── Styling: Tailwind CSS v4, Manrope + DM Sans, lucide-react
```

- **Next.js** owns authentication, profile management, scholarship CRUD, search orchestration, eligibility, bookmarks, and history.
- **PostgreSQL** stores all application data and cached scholarship embeddings (`scholarship_embeddings`, JSONB).
- **FastAPI** is a stateless local service exposing `/health`, `/warmup`, `/embed`, and `/similarity`.
- The Next.js app embeds scholarship content once, caches vectors by content hash, and only re-embeds when text changes.
- If the AI service is offline, search degrades to a transparent keyword fallback with an on-screen notice. The rest of the application keeps working.

---

## 3. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, custom Edlegna design tokens |
| Icons / fonts | lucide-react, Manrope, DM Sans |
| Backend | Next.js Route Handlers, Zod validation |
| Database | PostgreSQL 18, `pg` (raw SQL) |
| Auth | `jose` JWT in an HTTP-only cookie, `bcryptjs` password hashing, Google OAuth 2.0 + PKCE, optional TOTP (Google Authenticator) |
| AI service | Python 3.13+ (tested on 3.15), FastAPI, Uvicorn |
| Semantic model | `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions, CPU) |
| AI dependencies | `sentence-transformers==6.3.0`, `torch`, `numpy` |

No paid AI APIs are used. The model runs locally after its first download.

---

## 4. Quick start (Windows / PowerShell)

### Prerequisites
- Node.js 20+ (tested with Node 24)
- PostgreSQL running locally
- Python 3.11+ (tested with 3.15)
- Internet access for the first model download and npm/pip installs

### 4.1 Install and configure

```powershell
cd C:\Users\HP\OneDrive\Desktop\FYP
npm install
```

Create `.env.local` (already present in this workspace):

```env
DATABASE_URL=postgresql://postgres@localhost:5432/edlegna
AUTH_SECRET=replace-with-a-long-random-secret
AI_SERVICE_URL=http://127.0.0.1:8001
AI_MODEL_NAME=sentence-transformers/all-MiniLM-L6-v2
AI_TIMEOUT_MS=30000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Google OAuth 2.0 (real sign-in / account linking; no simulated button)
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
```

**Google OAuth setup:** create a Google Cloud OAuth 2.0 Web application credential, add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/google/callback` as an authorized redirect URI, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The app requests `openid email profile`, verifies Google's signed ID token/JWKS, accepts `@gmail.com`, Dilla University, other university, and any other verified Google email, and does **not** apply a `hd`/domain restriction. Google users are not required to create a separate password. With PKCE state validation, `oauth_accounts` records link Google `sub` to one Edlegna user; verified-email matches link existing accounts without creating duplicates. Google access/refresh tokens are not stored; logout clears the app session.

**Optional Google Authenticator 2FA:** open `/security`, enable Google Authenticator, scan the QR code (or copy the manual key), verify a 6-digit TOTP code, and disable it later with a current code. TOTP secrets are encrypted at rest with `AUTH_SECRET`; Google Authenticator is additional 2FA, not a replacement for Google OAuth. A short-lived pending-2FA cookie requires `/api/auth/2fa/verify` before the real session is issued.

### 4.2 Create and seed the database

```powershell
npm run db:setup
npm run db:seed
```

`db:setup` applies `db/schema.sql` (this drops and recreates Edlegna tables). `db:seed` loads the curated demonstration dataset (110 records) and the two demo accounts.

### 4.3 Start the AI service

Create the virtual environment and install dependencies once:

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..
```

Then start it from the project root:

```powershell
npm run ai:dev
```

Alternatively, the Windows helper script creates the environment if needed and can preload the model:

```powershell
powershell -ExecutionPolicy Bypass -File .\ai-service\start.ps1 -Warmup
```

The first request downloads the model (about 90 MB) and may take a minute. Optionally pre-load it:

```powershell
powershell -ExecutionPolicy Bypass -File .\ai-service\start.ps1 -Warmup
```

Verify:

```powershell
Invoke-RestMethod http://127.0.0.1:8001/health
```

### 4.4 Start the web application

```powershell
# from the project root
npm run dev
```

Open <http://localhost:3000>.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `demo@edlegna.com` | `Student@12345` |
| Administrator | `admin@edlegna.com` | `Admin@12345` |

The sign-in page has one-click demo credential fillers.

### Optional Windows OCR setup

Phase 10C image and scanned-PDF OCR requires the Tesseract OCR binary. On Windows, install it with:

```powershell
winget install -e --id UB-Mannheim.TesseractOCR
```

Restart PowerShell, then verify the executable:

```powershell
tesseract --version
```

If `tesseract` is not on `PATH`, set the exact executable path in `.env.local`:

```env
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

Verify Python integration after setting the variable:

```powershell
.\ai-service\.venv\Scripts\python.exe -c "import pytesseract; print(pytesseract.get_tesseract_version())"
```

OCR is enabled only when this binary check succeeds. If Tesseract is missing, extraction continues with text/PDF/DOCX support and reports an OCR-unavailable warning.

---

## 5. Project structure

```
app/
  (student)/            dashboard, search, recommendations, profile, bookmarks, history
  admin/                dashboard, scholarships list, create/edit form, students
  api/                  auth, profile, search, recommendations, scholarships, eligibility,
                        bookmarks, history, admin stats, AI health
  scholarships/[id]/    public scholarship detail page
  login/, register/     authentication pages
  page.tsx              public landing page
components/             shell layouts, cards, forms, filters, eligibility panel, etc.
lib/
  db.ts                 PostgreSQL pool and query helper
  auth.ts               JWT session, role guards, password hashing
  validation.ts         Zod schemas for all write operations
  eligibility.ts        three-state rule engine
  ai.ts                 AI service client, health cache, cosine fallback
  search.ts             filter SQL, semantic ranking, recommendations, history
  scholarships.ts       scholarship/profile/history data access
  types.ts              shared TypeScript models
  utils.ts              formatting and small helpers
db/
  schema.sql            database schema and indexes
  seed-data.mjs         curated demonstration dataset
scripts/
  setup-db.mjs          creates the database and applies schema.sql
  seed.mjs              seeds records, rules, benefits, documents and demo users
  slug.mjs              slug helper
  run-ai.mjs            starts the AI service with the project virtual environment
  smoke-test.mjs        end-to-end page and API smoke test
ai-service/
  main.py               FastAPI semantic service
  requirements.txt      pinned Python dependencies
  start.ps1             Windows helper script
docs/
  evaluation.md         Precision@5 evaluation protocol and record sheet
```

---

## 6. How semantic search and ranking work

### Indexing
1. Each scholarship's title, summary, description, provider, destination, levels, fields, and funding type are joined into one embedding text.
2. A SHA-256 content hash is computed. If the hash and model name match the cached row, no embedding call is made.
3. Missing or changed records are embedded through the FastAPI service and stored in `scholarship_embeddings`.
4. The student's query (or a profile-derived query for recommendations) is embedded in the same batch.

### Ranking
- Semantic similarity is cosine similarity from the MiniLM vectors.
- Semantic scores are min–max normalised to a 0–1 guidance score.
- Profile preference signals add a smaller boost for study level, field, preferred destination, and stated interests.
- Recommendations use **74% semantic relevance + 26% profile preference**.
- Search results are ranked with the same blend when a query exists; otherwise preference ordering is used.
- If the AI service is unavailable, lexical overlap provides a deterministic fallback and the UI clearly labels it as such.

### Why eligibility is separate
The match percentage is a **discovery aid**, not an admission decision. Eligibility is computed independently by a deterministic rule engine and displayed separately. A high match score never implies eligibility, and an ineligible scholarship is still shown (with a clear label) so students can make informed decisions.

---

## 7. Eligibility engine

Each requirement is evaluated as:

| Result | Meaning |
| --- | --- |
| **Satisfied** | The profile value satisfies the rule. |
| **Not satisfied** | The profile value contradicts the rule. |
| **Unknown** | The profile lacks the information needed, or the requirement needs manual verification. |

**Missing profile information never becomes "not satisfied".** This is a core requirement of the project.

Supported structured rule types:

| Type | Examples |
| --- | --- |
| `study_level` | Masters, PhD, Undergraduate, Diploma, Postdoctoral |
| `field_of_study` | Computer Science, Engineering, "Any field" |
| `nationality` | Ethiopia, International |
| `country_of_residence` | Ethiopia, International |
| `minimum_gpa` | 3.20 on a 4.00 scale (normalised from the student's GPA scale) |
| `english_proficiency` | IELTS 6.5, TOEFL 80 (mismatched test types stay "unknown") |
| `gender` | Female, Male, etc. |
| `maximum_age` | Maximum age at evaluation time |
| `university` | Named university or list |
| `other` | Always shown as a manual check |

Overall summary:
- **eligible** — every required check is satisfied.
- **not_eligible** — at least one required check is not satisfied.
- **needs_information** — no failed checks, but at least one required check is unknown.

The UI includes the disclaimer: _"Eligibility results are guidance only. Always confirm the final criteria with the scholarship provider."_

---

## 8. Functional requirements traceability

| ID | Requirement | Implementation |
| --- | --- | --- |
| FR-01 | Student registration | `/register`, `POST /api/auth/register`, Zod validation, bcrypt hashing, real Google OAuth + `/security` Google linking |
| FR-02 | User login | `/login`, `POST /api/auth/login`, JWT session cookie, role-aware redirects, real Google OAuth + optional Google Authenticator 2FA |
| FR-03 | Profile management | `/profile`, `GET/PUT /api/profile`, optional fields, completeness meter |
| FR-04 | Scholarship registration | `/admin/scholarships/new`, `POST /api/scholarships` |
| FR-05 | Scholarship updating | `/admin/scholarships/[id]/edit`, `PATCH /api/scholarships/[id]` |
| FR-06 | Scholarship removal | Soft deactivation via `DELETE /api/scholarships/[id]` (`status='inactive'`) |
| FR-07 | Scholarship search | `/search`, natural-language query bar, `GET /api/search` |
| FR-08 | Search filtering | Level, destination, field, funding, deadline filters in `lib/search.ts` |
| FR-09 | Semantic search | FastAPI `/embed` + `/similarity`, cached MiniLM embeddings, cosine ranking |
| FR-10 | Personalised recommendation | `recommendForUser` in `lib/search.ts`, profile-derived query, 74/26 blend |
| FR-11 | Eligibility checking | `evaluateEligibility` in `lib/eligibility.ts`, admin-managed rules |
| FR-12 | Eligibility results | Three-state badges, per-requirement checklist, overall summary |
| FR-13 | Scholarship details | Public `/scholarships/[id]` with benefits, rules, documents, deadlines, official links |
| FR-14 | Bookmarking | `POST/DELETE /api/bookmarks`, `/bookmarks`, bookmark buttons and saved count |
| FR-15 | Search history | `/history`, `GET/DELETE /api/history`, history saved for signed-in searches |

Non-functional coverage includes server-side validation, role-based authorization, responsive layouts, accessible labels, graceful AI degradation, and clear data disclaimers.

---

## 9. API overview

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a student account |
| POST | `/api/auth/login` | Public | Authenticate and set session cookie |
| POST | `/api/auth/logout` | Signed in | Clear session |
| GET | `/api/auth/session` | Public | Current session and profile |
| GET / PUT | `/api/profile` | Student | Read / update profile |
| GET | `/api/search` | Public / student | Filters, semantic search, history |
| GET | `/api/recommendations` | Student | Personalised ranking |
| GET | `/api/eligibility/[id]` | Student | Evaluate one scholarship |
| GET / POST | `/api/scholarships` | Public / admin | List / create scholarships |
| GET / PATCH / DELETE | `/api/scholarships/[id]` | Public / admin | Details / update / deactivate |
| GET / POST / DELETE | `/api/bookmarks` | Student | List / add / remove bookmarks |
| GET / DELETE | `/api/history` | Student | List / delete one or all searches |
| GET | `/api/admin/stats` | Admin | Dashboard statistics |
| GET | `/api/ai/health` | Admin (and internal) | Semantic service health |

---

## 10. AI evaluation: Precision@5

The full protocol and recording sheet are in [`docs/evaluation.md`](docs/evaluation.md). Summary:

1. Select 15–20 realistic student queries covering different levels, destinations, fields, and funding needs.
2. For each query, manually judge the top five results as relevant or not relevant using the scholarship's official description. Use a second reviewer for disputed cases.
3. Compute:

   ```
   Precision@5 = (number of relevant results in the top 5) / 5
   ```

   Average across all queries for the reported score. If fewer than five results are returned, divide by the number returned and record the query's result count.
4. Repeat with the AI service offline to obtain the keyword baseline.
5. Record query latency, cases where the AI service was unavailable, and any invalid-input behaviour.

The evaluation must compare:
- **Semantic search** (MiniLM embeddings + cosine similarity).
- **Keyword baseline** (lexical fallback).
- **Eligibility test cases**: satisfied, not satisfied, and missing-information/unknown.

Report strengths and limitations honestly. Do not claim verified real-world scholarship accuracy beyond the curated dataset.

### Suggested evaluation queries

- Fully funded master's in artificial intelligence in Germany
- Women in STEM PhD scholarship in the UK
- Public health master's in Canada for African students
- Scholarships for Ethiopian students in Sweden
- Data science master's in the Netherlands with a stipend
- Undergraduate business scholarship in Australia
- Law and public policy opportunities in France
- Environmental science PhD in Switzerland
- Scholarships that do not require IELTS
- Fully funded programmes with a deadline in the next 60 days
- Opportunities for female engineering students
- Graduate study in Japan with Japanese language training
- Leadership scholarships at Oxford or Cambridge
- Cheap master's in Europe for international students
- Scholarships open to refugees or displaced students

---

## 11. Dataset notes and verification

- The demo dataset contains **110 curated records** describing real, named scholarship programmes with links to their official pages.
- Deadlines, award amounts, and eligibility summaries are **illustrative snapshots for the FYP demonstration**. They are not a live feed and may change.
- Every record includes `last_verified_at` and a source/official URL. Review and update these before presenting a record as current.
- To add records, edit `db/seed-data.mjs` and rerun `npm run db:seed`, or use the admin form.
- To reach the full 100–200 target with verified production data, expand the curated list and document the access date, source, and licensing/reuse terms for each record.
- The seed script derives structured eligibility rules from the dataset fields. Admin-created records can use the richer rule editor.

**Dataset disclaimer:** Edlegna is an academic prototype. Scholarship data must be verified with the official provider before use. The system never submits applications and does not make admission decisions.

---

## 12. Security and privacy

- Passwords are hashed with bcrypt (cost 12 for registered users, 10 for seeded demo users); Google-only users have no separate password.
- Sessions are signed JWTs (`HS256`) stored in HTTP-only, SameSite=Lax cookies; production adds `Secure`. Logout clears session and pending-2FA cookies.
- Google OAuth uses real authorization-code exchange, PKCE, signed ID-token verification, `openid email profile`, no domain restriction, no Google token storage, `oauth_accounts`, verified-email account linking, and no duplicate users.
- Optional Google Authenticator 2FA uses SHA-1 TOTP (6 digits, 30s), encrypted secrets, QR + manual key, enable/disable in `/security`, and pending-2FA before session issuance.
- Role checks run in server layouts and every privileged API route.
- All write payloads are validated with Zod.
- SQL uses parameterised queries throughout.
- Students can only read and modify their own profile, bookmarks, and history.
- Admin-only routes reject student sessions.
- Profile fields are optional and collected only to support eligibility and ranking.
- No paid third-party AI APIs or external analytics are used.

For production, replace `AUTH_SECRET`, enable HTTPS, use a dedicated database role with a strong password, add rate limiting, and review data-retention requirements.

---

## 13. Known limitations

- The semantic model is English-first; Amharic semantic search is not guaranteed (explicitly out of scope).
- Recommendations depend on profile completeness and description quality.
- Eligibility is rule-based and cannot cover every nuanced provider condition; `other` rules are manual-check only.
- Deadlines use the provider's stated date, not a timezone-aware cutoff.
- The AI service runs on CPU; first-request latency includes model loading and embedding generation.
- The dataset is curated for demonstration, not a verified production catalogue.
- Automated end-to-end smoke tests are included (`npm run smoke`, 36 checks); the manual Precision@5 protocol is documented in `docs/evaluation.md`, and `npm run eval:search` exports the top-5 lists for all 12 evaluation queries.

---

## 14. Troubleshooting

**`ECONNREFUSED` or "semantic service is offline"**
- Start the Python service: `npm run ai:dev` or `ai-service\start.ps1`.
- Check `Invoke-RestMethod http://127.0.0.1:8001/health`.
- Confirm `AI_SERVICE_URL` in `.env.local`.

**Model download is slow or fails**
- The first run downloads `sentence-transformers/all-MiniLM-L6-v2` (about 90 MB) to the Hugging Face cache (`%USERPROFILE%\.cache\huggingface`).
- Check internet access and disk space; retry the request. The model is cached locally afterwards.
- If the Xet download transport stalls on Windows, set `HF_HUB_DISABLE_XET=1` before starting the service.

**Database connection fails**
- Confirm PostgreSQL is running on port 5432.
- Verify `DATABASE_URL` and that the `edlegna` database exists.
- On Windows, `psql` may not be on `PATH`; use `C:\Program Files\PostgreSQL\18\bin\psql.exe`.

**No recommendations appear**
- Complete a few profile fields and sign in as a student.
- If the AI service is offline, keyword fallback still returns results but the notice remains visible.

**Search is slow on the first query**
- Normal: the model may be loading and scholarship embeddings may be generated. Later queries reuse cached vectors.

---

## 15. Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run typecheck` | TypeScript check without emitting |
| `npm run db:setup` | Create database and apply schema |
| `npm run db:seed` | Seed demo accounts and 110 scholarship records |
| `npm run ai:dev` | Start the FastAPI AI service with the project virtual environment |
| `npm run smoke` | Run the API and page smoke test against a running dev server |
| `npm run eval:search` | Export top-5 results for the 12 Precision@5 evaluation queries |

---

## 16. Academic context

This project was built for an FYP focused on combining pretrained semantic models with rule-based eligibility checking to improve scholarship discovery for university students. The evaluation covers search relevance (Precision@5), eligibility correctness across satisfied/not-satisfied/unknown cases, response time, and graceful degradation when the AI service is unavailable.

_Because every opportunity matters._
