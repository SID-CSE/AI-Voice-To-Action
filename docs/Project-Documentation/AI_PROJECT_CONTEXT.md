# ActionFlow AI — Project Context for AI Tools

> **Purpose:** Portable, evidence-based handoff for an AI assistant working on this repository. Read this before proposing or changing code. Verify claims against current source and result files because this document is a snapshot.
>
> **Snapshot reviewed:** 2026-11-30. Research numbers below are copied from versioned result artifacts, not recomputed in this document.

## 1. Project at a glance

- **Name:** ActionFlow AI (also described in older files as AI Voice-to-Action Assistant).
- **Product:** A web app that turns spoken or typed meeting text into human-reviewable tasks and proposed actions, with evidence, uncertainty, workspace context, and safety checks.
- **Research focus:** Evidence-grounded, risk-aware action extraction from meeting transcripts; the repository also contains an AMI-derived 500-record benchmark and offline experiment tooling.
- **Live demo:** <https://action-flow-ten.vercel.app/>
- **Current milestone:** The app prototype and original 500-record comparisons are complete. A reviewer-requested baseline-with-guardrails rerun is incomplete at 405/500 records and has no reportable result yet. This does **not** mean every optional research extension is complete.
- **Critical product boundary:** The app proposes work and records confirmation decisions. It does not execute external actions such as sending messages, changing permissions, deleting external data, or transferring money.

## 2. First principles for future work

1. Keep all provider credentials and authorization decisions on the server. Never trust a browser-supplied user/workspace ID.
2. Keep guest and authenticated workspaces isolated. Guest mode is one shared, public, mutable workspace: do not enter confidential or personal information there.
3. Keep confirmation records distinct from execution. No external action executor is part of the current product.
4. Preserve explicit evidence and uncertainty. Do not invent owners, deadlines, transcript evidence, or research results.
5. Treat evaluation outputs as condition-specific. Do not compare mixed-fallback or single-run conditions as if they were controlled repeated trials.
6. Do not claim RAG effectiveness from the AMI benchmark: it has no labeled workspace documents or relevance judgments.
7. Prefer the implementation and tests over older narrative docs when they disagree. For research figures, prefer machine-readable saved result files and their generated comparison table.
8. Do not read, copy, or commit `.env` or other secrets. Use `.env.example` for variable names and empty templates.

## 3. Technology and runtime

| Area | Current implementation |
|---|---|
| Language/runtime | TypeScript; Node.js `>=20`; ECMAScript modules |
| Frontend | React 19, Vite 6, Tailwind CSS 4, Motion, Lucide React |
| Speech input | Browser Web Speech API when available; manual transcript entry remains available |
| API | Express 4 in TypeScript; same-origin `/api/*` endpoints |
| AI | Optional Google Gemini via `@google/genai`; model fallback and deterministic local heuristic fallback |
| Identity | Clerk browser integration and server-side Clerk verification; guest mode also supported |
| Production persistence | Neon PostgreSQL via `@neondatabase/serverless`; JSONB workspace snapshots with version-checked updates |
| Local persistence | JSON-file adapter for development; not durable production storage |
| Optional file storage | Vercel Blob for supported guest original uploads |
| Hosting | Vercel static client plus serverless Express entry point |
| Tests / checks | Node test runner through `tsx`; `tsc --noEmit`; Vite + esbuild production build |

Important configuration names are documented in [`.env.example`](../../.env.example). In particular, `DATABASE_URL` is required for durable deployed state; `GEMINI_API_KEY` enables Gemini analysis; the three Clerk variables enable private accounts; and `BLOB_READ_WRITE_TOKEN` enables guest original-file uploads.

## 4. Repository map

```text
api/index.ts                 Vercel serverless API entry
server.ts                    Express middleware, route handlers, application wiring
dev-server.ts                Local Vite + API development startup
server/
  db.ts                      Workspace scopes, Neon/local persistence, limits
  gemini.ts                   Gemini prompts/calls, normalization, heuristic fallback
  prompts.ts                  Baseline and ReAct prompt definitions
  rag.ts                      Workspace-document lexical retrieval
  guardrails.ts               Server-side risk checks and confirmation requirements
  validation.ts               Request, upload, task and audit input validation
  *.test.ts                   Backend regression tests
src/
  main.tsx                    Browser entry and Clerk setup
  App.tsx                     Workspace state, page selection, API integration
  services/api.ts             Typed browser API client
  types.ts                    Shared frontend domain types
  components/                 Shared UI and workflow components
  pages/                      Landing, assistant, dashboard, tasks, knowledge,
                              audit, evaluation, and settings views
evaluation/                    Annotation schema, validator, data loader, runner,
                               scorers/helpers and reproducible analysis scripts
research/                      Research design, literature, paper, analysis,
                               results interpretation, and guidance
research/data/                 Versioned annotation, manifest, and experiment outputs
db/                            PostgreSQL schema references
../../README.md                Product, access, architecture, and scope documentation
TECH_STACK.md                  Stack and configuration reference
PROJECT_COMPLETION.md          Milestone status and canonical deliverables
```

For code changes, inspect the relevant implementation and tests rather than relying on this map alone. The most useful starting points are [server.ts](../../server.ts), [server/db.ts](../../server/db.ts), [server/gemini.ts](../../server/gemini.ts), [server/guardrails.ts](../../server/guardrails.ts), [server/rag.ts](../../server/rag.ts), [src/App.tsx](../../src/App.tsx), and [src/services/api.ts](../../src/services/api.ts).

## 5. Main request flow

1. A user records speech in a supported browser or enters a transcript.
2. The client calls `POST /api/analyze`.
3. Express validates input, establishes guest or verified Clerk workspace scope, and applies request/provider usage limits.
4. Server-side checks identify risk; the RAG service may retrieve relevant chunks from that workspace's knowledge documents.
5. Gemini generates structured output when configured and within budget. The heuristic fallback is used if Gemini is unavailable or unconfigured.
6. The server normalizes output, evidence, uncertainty, and safety/confirmation state.
7. Tasks, analysis history, and audit state are saved in the selected workspace.
8. The UI presents the proposals for human review. Confirmation is recorded, not executed externally.

### Key behavior and boundaries

- **Guest:** one shared public workspace. Guest data is not private.
- **Signed-in:** workspace is selected from the server-verified Clerk identity, not a client-provided user ID.
- **Production storage:** requires Neon; production must not silently fall back to ephemeral serverless disk.
- **RAG:** lexical/phrase-overlap retrieval, not a vector or semantic search implementation. Treat retrieved context as a suggestion, not proof.
- **Guardrails:** deterministic pattern-based checks; useful for the product workflow but not a complete safety classifier or audited safety guarantee.
- **Audit:** mutable, capped application history, not an immutable compliance archive.
- **Uploads:** supported text formats only; guest originals stored in Blob are public.

### API surface (overview)

The source of truth is the route implementation in [server.ts](../../server.ts). Routes include:

- Health, stats, and session: `GET /api/health`, `/api/stats`, `/api/session`
- Analysis: `POST /api/analyze`, `/api/refine`
- Confirmation record: `POST /api/execute-action`
- Evaluation: `GET /api/evaluation/cases`, `GET /api/evaluations`, `POST /api/evaluate`
- Tasks: `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id`
- History: `GET /api/analyses`, `GET/DELETE /api/audit-logs`
- Knowledge: `GET/POST /api/knowledge`, `DELETE /api/knowledge/:id`, `POST /api/knowledge/search`, and upload-token support
- Settings and workspace reset: `GET/PATCH /api/settings`, `POST /api/reset`

Consult [src/types.ts](../../src/types.ts) and [src/services/api.ts](../../src/services/api.ts) for client-side shapes and call patterns.

## 6. Research assets and current evidence

### Dataset and provenance

- Primary corpus: AMI Meeting Corpus; the versioned manifest records CC BY 4.0 AMI manual annotations release 1.6.2.
- Dataset construction includes two historical pilot subsets of 50 records each (100 total; 27 action-positive) plus a 400-record expansion (203 action-positive), for 500 records and 230 action-positive overall. The first 50-record pilot and the action-rich second pilot have separate annotation histories; see [research/README.md](../../research/README.md) and their manifests.
- **Why AMI:** The project selected it because it provides multi-party spoken meetings, orthographic transcripts, and speaker/dialogue annotations, making it a close fit for studying voice-based meeting follow-ups and evidence-grounded action extraction. Its recorded license also supports a reproducible research dataset, subject to the corpus's attribution and usage terms.
- **Why not use it as-is:** AMI does not supply all ActionFlow labels (such as normalized tasks, owners, deadlines, risk, and confirmation), so the project adds its own annotation and adjudication. This limitation and the dataset selection rationale are documented in [research/MANUAL_INPUT_CHECKLIST.md](../../research/MANUAL_INPUT_CHECKLIST.md).
- **Alternative corpus:** The project proposes MeetingBank for external generalization, not as the primary dataset: its city-council domain and summary-oriented labels differ from software-team action extraction. See [research/MANUAL_INPUT_CHECKLIST.md](../../research/MANUAL_INPUT_CHECKLIST.md).
- [research/data/actionflow_500_manifest.json](../../research/data/actionflow_500_manifest.json) records 400 expansion records from 142 meetings, 203 action-positive records in that expansion, 244 adjudicated disagreements, and 500 merged records with 230 action-positive records.
- The merged dataset has 282 train, 91 validation, and 127 test record labels, but these are not meeting-disjoint: the same meeting IDs occur across train/validation (5 shared), train/test (9), and validation/test (8). Saved experiment conditions score all 500 records, so the existing aggregate results are development comparisons, not a clean held-out test estimate.
- The manifest explicitly warns that additional expansion/quality review is needed before definitive publication claims.
- The 10-case synthetic fixture used by the app's evaluation workflow is a separate regression benchmark. Do not conflate it with the offline 500-record study.
- Annotation schema and validation live in [evaluation/benchmark.schema.json](../../evaluation/benchmark.schema.json), [evaluation/annotation.ts](../../evaluation/annotation.ts), and [evaluation/dataset.ts](../../evaluation/dataset.ts).

### Saved 500-record comparison

The table below is from [research/data/ami_pilot_comparison_table.md](../../research/data/ami_pilot_comparison_table.md), generated from complete saved result files. Percentages are rounded as shown.

| Condition | Task F1 | Precision | Recall | Owner | Deadline | Evidence | Risk | Confirmation |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Gemini baseline, batched | 54% | 54% | 54% | 55% | 55% | 54% | 98% | 60% |
| Gemini baseline, no evidence | 54% | 54% | 54% | 54% | 54% | 54% | 98% | 35% |
| Gemini baseline, no safety | 53% | 53% | 53% | 54% | 54% | 54% | 98% | 69% |
| Gemini baseline, no uncertainty | 54% | 54% | 54% | 54% | 54% | 54% | 98% | 52% |
| Gemini ReAct, batched | 40% | 40% | 41% | 65% | 67% | 60% | 98% | 98% |
| ReAct + guardrails (safety prompt ablated) | 47% | 47% | 48% | 62% | 67% | 56% | 99% | 98% |
| Local heuristic | 11% | 10% | 13% | 57% | 59% | 56% | 96% | 96% |
| Offline hybrid | 25% | 24% | 25% | 56% | 57% | 56% | 96% | 96% |

The 47% condition's saved workflow is `gemini-react-no-safety-guardrails-batched`: the safety instruction was ablated from the prompt, while the post-generation guardrails were enabled. The launcher used validation-tuned evidence/task overlap thresholds of `0.70`/`0.25`; the historical result JSON did not persist those threshold values, so this attribution is based on the launch configuration rather than result-file metadata. New batch outputs now record the thresholds and post-processing configuration explicitly.

The requested full-safety baseline-plus-guardrails rerun uses the baseline prompt, evidence validation and deterministic guardrails, and the same `0.70`/`0.25` overlap thresholds. Its checkpoint currently contains 405/500 outputs; no complete result JSON or score exists, so it is excluded from all reported comparisons until the remaining records are evaluated.

The comparison table identifies the Gemini 500-record conditions as `gemini-3.1-flash-lite`. Results are single saved conditions, not repeated model trials. The table is descriptive; it does not by itself establish statistical significance, broad external generalization, or causal benefit of a workflow component.

The paper/completion materials also report approximately 53.5% baseline macro task F1 and a bootstrap interval of approximately 49.1–57.9%; this is consistent with the comparison table's rounded 54%, but consult the saved analysis artifact and final paper for the exact statistic and method. ReAct results must be described under their own workflow conditions; do not present them as a simple improvement over baseline.

### Research claim boundaries

- RAG is implemented as an application feature, but its effectiveness is **not measured** by the AMI experiment: there are no gold workspace documents or relevance judgments.
- Results do not establish that the system can autonomously execute actions; it cannot.
- The regex guardrails and risk/confirmation scores are not a complete safety guarantee.
- The historical pilot consists of two 50-record subsets (100 total); do not confuse that pilot with the 500-record offline study. See [research/GEMINI_PILOT_RESULTS.md](../../research/GEMINI_PILOT_RESULTS.md) for pilot-only results.
- For canonical research claims, consult [research/ActionFlow_AI_IEEE_Paper_Final.docx](../../research/ActionFlow_AI_IEEE_Paper_Final.docx), [research/data/ami_pilot_comparison_table.md](../../research/data/ami_pilot_comparison_table.md), [research/data/ami_pilot_statistical_analysis.json](../../research/data/ami_pilot_statistical_analysis.json), [research/data/ami_pilot_error_taxonomy_500.json](../../research/data/ami_pilot_error_taxonomy_500.json), and [research/data/actionflow_500_manifest.json](../../research/data/actionflow_500_manifest.json).

## 7. Pending work and task status

### Current task trackers checked (2026-11-30)

- **GitHub open issues:** 0 for `SID-CSE/AI-Voice-To-Action`.
- **GitHub open pull requests:** 0.
- **Checked-in local task data:** `data/store.json` currently has 0 tasks, 0 analyses, 0 audit logs, and 0 knowledge documents. It is empty demo/local state, not a project backlog and not a view of deployed user data.
- **Explicit source TODO/FIXME/TBD markers:** no implementation backlog was found by a focused search of `src/`, `server/`, `evaluation/`, and `research/`. Matches for “pending” in application code refer to runtime task/confirmation states, not unfinished coding tasks.

**Conclusion:** no explicitly tracked software task is currently pending in the repository or GitHub. The items below are optional research/publication extensions recorded by project docs, not blockers to the stated prototype/500-record milestone.

### Optional extensions documented by the project

1. **Held-out evaluation:** create a genuinely meeting-disjoint test set, freeze prompts and evaluator before scoring it, and report it separately. The current 282/91/127 record labels overlap by meeting and existing experiment outputs score all 500 records.
2. **Complete baseline-with-guardrails rerun:** resume the existing 405/500 checkpoint, finish all 500 records, regenerate the comparison table, and update the paper and figures. The current partial run has no reportable aggregate.
3. **Report annotation reliability:** pre-adjudication Cohen's kappa is already calculated for the 400-record independently annotated expansion in [research/data/annotator_agreement_expansion_human_vs_human.json](../../research/data/annotator_agreement_expansion_human_vs_human.json); add the method, field values, and limitations to the paper.
4. **Larger/external generalization evaluation:** expand/quality-review the dataset and evaluate on an external corpus such as MeetingBank, subject to licensing and an appropriate annotation/split protocol.
5. **RAG benchmark:** create a separately labeled workspace-context dataset; measure retrieval (e.g. Recall@k/MRR) and downstream impact against a no-RAG condition.
6. **Repeated efficiency measurements:** run repeated latency and cost measurements and report uncertainty intervals.
7. **Publication packaging:** select a target venue, insert the fourth author's approved name/order/affiliation (the user will do this), then prepare and verify the official submission template and figure rules.
8. **Optional method analysis:** add semantic-equivalence scoring, formal confidence-calibration plots/ECE, or further robustness/ablation studies if needed for the next research claim.

See [PROJECT_COMPLETION.md](./PROJECT_COMPLETION.md), [research/TECHNICAL_ROADMAP.md](../../research/TECHNICAL_ROADMAP.md), [research/EXPERIMENTAL_DESIGN.md](../../research/EXPERIMENTAL_DESIGN.md), and [research/RESEARCH_PROPOSALS.md](../../research/RESEARCH_PROPOSALS.md) for scope and rationale. Do not turn old proposals into product requirements without confirming the desired next milestone.

### Documentation requiring reconciliation

- [research/MANUAL_INPUT_CHECKLIST.md](../../research/MANUAL_INPUT_CHECKLIST.md) still describes dataset files and annotations as future inputs, while the repository now contains the 500-record manifest, annotations, and result outputs. Update that checklist before treating it as a current blocker.
- [research/PROJECT_ANALYSIS.md](../../research/PROJECT_ANALYSIS.md) describes an earlier, 10-case/19-test state. It is a dated assessment, not the current project status.
- [PROJECT_GUIDE.md](./PROJECT_GUIDE.md) contains useful onboarding material but some implementation descriptions reflect earlier local-JSON-only assumptions. Use [README.md](../../README.md), [TECH_STACK.md](./TECH_STACK.md), and current source for present deployment/persistence behavior.

## 8. Build, run, and validate

From the repository root, with Node.js 20+:

```powershell
npm ci
npm run dev
npm test
npm run lint
npm run build
npm start
```

`npm run dev` starts local development. `npm run lint` is the TypeScript no-emit check. The production build creates the Vite client and bundles the standalone server. Configure local variables using `.env.example`; do not commit real credentials.

**Verification during this snapshot:** `npm test` passed all 34 tests; `npm run lint` passed; `npm run build` passed. Vite emitted a non-blocking warning that the main minified client chunk is over 500 kB. This is an optimization observation, not a failed build.

## 9. Working agreement for AI tools

Before editing:

1. Check `git status` and preserve existing user changes.
2. Read the current implementation and its closest tests.
3. Confirm whether the request concerns the product, research evaluation, or paper/publication work; these are related but distinct scopes.
4. Keep changes minimal and update directly related documentation/tests.
5. Do not use private guest/deployed data as research material.
6. Validate with the smallest relevant test/check, and report exactly what passed and any warnings.

When presenting results, distinguish **observed source facts**, **saved empirical results**, **interpretation**, and **proposed future work**. Never invent a benchmark result, claim statistical significance not present in the artifacts, or describe confirmation as external execution.
