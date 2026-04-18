# ATS Resume Analysis

Production-ready ATS resume analysis app built with Next.js App Router, TypeScript, Tailwind CSS, and OpenAI Responses API.

Users can paste/upload a resume, paste a job description, run AI analysis, and receive a structured ATS + recruiter-style report with scores, keyword gaps, section-level feedback, and rewrite suggestions.

## Features

- Landing page with trust messaging, CTA, responsive navbar/footer, and modern SaaS look
- Resume analysis page with:
  - Resume upload (`.pdf`, `.docx`, `.txt`) + paste-text option
  - Job description textarea
  - Optional target role + experience level
  - Analyze and clear actions
- Analysis dashboard:
  - Overall ATS score + JD match score visualization
  - Keyword and skills match/missing sections
  - ATS parsing/formatting issues
  - Strengths, weaknesses, section-by-section feedback
  - Prioritized recommendations (high/medium/low)
  - Suggested summary and bullet rewrites
- UX polish:
  - Loading, errors, retry flow
  - Empty states
  - Toast notifications
  - Character counters
  - Sticky input panel on larger screens
  - Copy and download report (`.txt` and `.pdf`)
- Secure API integration:
  - OpenAI call runs only on the server
  - `OPENAI_API_KEY` is never exposed client-side
  - Schema-validated structured JSON output with Zod
  - Graceful fallback errors on timeout/validation failures
  - Rate-limit stub for future production hardening
- File manager integration:
  - Uploaded resume files are pushed to your file manager API before analysis
  - Supports single and multipart upload flows (`initiate` → storage `PUT` → `complete`)
  - Uses API key (`X-Api-Key`) from server env
- MongoDB persistence:
  - Each successful analysis is saved in `analysis_records`
  - Includes analysis payload + file upload metadata

## Tech Stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Tailwind CSS v4
- OpenAI Node SDK
- Zod for schema validation
- jsPDF for client-side PDF export

## Project Structure

```text
src/
  app/
    page.tsx
    checker/page.tsx
    api/analyze/route.ts
  components/
    checker/checker-client.tsx
    layout/navbar.tsx
    layout/footer.tsx
    report/report-dashboard.tsx
    report/score-ring.tsx
    ui/toast.tsx
  lib/
    file-parser.ts
    openai.ts
    prompt-builder.ts
    rate-limit.ts
    utils.ts
    validators.ts
  types/
    analysis.ts
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env.local
```

3. Add your key:

```env
OPENAI_API_KEY=your_api_key_here
```

4. Start dev server:

```bash
npm run dev
```

5. Open `http://localhost:3000`

## Environment Variables

- `OPENAI_API_KEY` (required): server-side key for OpenAI API
- `MONGODB_URI` (required): remote MongoDB connection string
- `MONGODB_DB_NAME` (optional): database name (default `resume_checker`)
- `FILE_MANAGER_BASE_URL` or `FILE_MANAGEMENT_API_URL` (optional): file manager API base (defaults to `http://localhost:3001/api`)
- `FILE_MANAGER_API_KEY` or `FILE_MANAGEMENT_API_KEY` (required for uploads): per-user API key sent as `X-Api-Key`
- `FILE_MANAGER_RESOURCE_TYPE` (optional): defaults to `resume`
- `FILE_MANAGER_RESOURCE_ID` (required for file uploads): **24 hex char** Mongo ObjectId scope id from your file manager domain

### Generate a fresh ObjectId for `FILE_MANAGER_RESOURCE_ID`

```bash
npm run generate:resource-id
```

Note: this generates an ID that is **valid Mongo ObjectId format**, but your file service may still require that ID to correspond to a real `resourceType` record in your product data model.

## OpenAI Integration Notes

- The app uses the **Responses API** (`client.responses.create`) in `src/app/api/analyze/route.ts`.
- Prompt construction is modular in `src/lib/prompt-builder.ts` and includes:
  - developer instruction
  - user payload (resume + JD + role + experience level)
  - strict behavior rules (no hallucination, evidence-based scoring, JSON-only output)
- The response is requested with strict `json_schema` format and validated with Zod (`src/lib/validators.ts`) before returning to the frontend.

## File Manager Upload Notes

- When `resumeFile` is provided, the API route uploads the file to your file manager first.
- The integration lives in `src/lib/file-manager.ts` and follows your documented flow:
  - `POST /files/upload/initiate`
  - direct storage `PUT` (single or multipart part uploads)
  - `POST /files/upload/complete`
- Resume text parsing for AI still happens in this app (`src/lib/file-parser.ts`).

## Resume Parsing Pipeline

`src/lib/file-parser.ts` provides:

- `extractTextFromFile()`
- `normalizeResumeText()`
- `validateInputSize()`

Current implementation:

- `.txt`: fully implemented
- `.pdf` / `.docx`: scaffolded placeholders that return clear, user-facing errors

## Limitations

- PDF and DOCX extraction are scaffolded but not yet fully parsed.
- Current rate limiter is an in-memory stub; production should use Redis or similar centralized storage.
- Generated suggestions depend on the supplied resume/JD quality and model behavior.
- `FILE_MANAGER_RESOURCE_ID` must be configured (or sent in form-data) for uploaded-file sync.

## Future Improvements

- Add production-grade PDF/DOCX parsers
- Persist analysis history for signed-in users
- Add richer charting and trend comparisons across resume versions
- Add multilingual analysis support
- Add stronger abuse protection and user quotas
