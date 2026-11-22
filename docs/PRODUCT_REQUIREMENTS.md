# Product Requirements: TraceCase

**Document status:** Implementation baseline  
**Product name:** TraceCase (working title)  
**Version:** 0.1  
**Last reviewed:** 2026-11-20

## 1. Product intent

TraceCase helps a customer-success, support, or product operator review the documented factors associated with a churn event across disconnected records. It builds a graph from approved source material and answers supported questions with a concise explanation, linked evidence, and an inspectable relationship path.

### Product outcome

An operator can move from “Why did this account leave?” to a reviewable explanation that identifies relevant complaints, support interactions, product issues, and account events—without trusting an unsupported model response.

### Non-goals

- General-purpose investigation of people, criminal conduct, employment, or legal matters.
- Automated decisions, outreach, refunds, account closure, or other external actions.
- A forensic evidence acquisition or legal chain-of-custody system.
- Unrestricted natural-language-to-Cypher execution.
- A multi-tenant hosted SaaS in the first release.
- A guarantee that all inputs remain private in every deployment; privacy depends on configuration and operations.

## 2. Users and jobs to be done

### Primary user: customer-success or support lead

Needs to identify documented product and service factors associated with a churn event, prepare an internal review, and show the records that support the explanation.

### Secondary user: product manager or engineering lead

Needs to connect customer-reported problems to issues, owners, releases, and resolution events to find recurring causes.

### Administrator: local workspace owner

Needs to control which files are imported, where the store is kept, what is sent to optional services, and when a case is deleted or exported.

## 3. Core user journey

1. The user opens TraceCase and selects **Load synthetic demo case** or creates a new case.
2. The user imports supported files or structured exports. TraceCase previews the records and reports detected fields before committing them.
3. The user confirms the import. TraceCase records source metadata, calculates a SHA-256 digest for each original file, normalizes supported entities, and writes graph data to the case store.
4. The user asks a supported question, such as “What documented issues were linked to this account before churn?”
5. TraceCase maps the request to an approved query intent and runs a parameterized Cypher query against Relate.
6. TraceCase shows a concise answer, evidence records, the graph path, dates, and any gaps or conflicting evidence. Each claim links to the specific record(s) that support it.
7. The user reviews and may accept, edit, or reject the finding. Review actions are recorded in the local case audit log.
8. The user exports a report containing the question, generated summary, query/evidence references, source metadata, limitations, and review status.

## 4. Functional requirements

### FR-1: Case lifecycle

- Create, name, open, close, and delete a case.
- Each case uses a distinct persistent store and has a stable case identifier.
- The UI must clearly identify the active case and warn before destructive deletion.
- The first release may support one active writer per case store. It must detect and explain a locked store rather than silently corrupting or overwriting it.

### FR-2: Synthetic demo

- Provide a deterministic, fictional customer-churn dataset and a reset action.
- The demo must work without user credentials, API keys, real customer data, or external network calls.
- The demo must include at least one complete evidence path and one example with missing or conflicting evidence so the product demonstrates uncertainty honestly.

### FR-3: Import and source records

- Initial formats: CSV and JSON exports with documented schemas. Additional formats (email, chat exports, issue trackers) are later adapters, not assumed capabilities.
- Provide a preview, field mapping, validation errors, duplicate detection, and an explicit confirmation before graph writes.
- Preserve the original source file separately from normalized graph data unless the user selects a documented retention policy.
- Store source ID, source type, filename, import timestamp, digest algorithm, digest, and the case-local reference to the original.
- Never treat an ingestion timestamp as a trusted third-party timestamp.

### FR-4: Graph model and traceability

- Model Customers, SourceRecords, Complaints, SupportInteractions, ProductIssues, Releases, ChurnEvents, and Findings.
- Every imported record must retain a path back to its source record and source file.
- Every generated finding must reference one or more evidence records and one or more graph paths.
- Deduplication must use source-scoped external identifiers where available. Name and email matching may suggest a match but must not silently merge identities.

### FR-5: Question handling

- The first release supports these investigation intents: documented issues linked to an account before its churn event; unresolved complaint and support timeline for an account; and repeated linked issues across accounts in the same case.
- Questions outside supported intents receive a clear “not supported yet” response or a request to choose a supported question.
- Query parameters are bound as values. User text is never concatenated into Cypher.
- The answer generator may paraphrase evidence, but it must not add factual claims absent from the retrieved evidence. It must distinguish an explicitly stated churn reason from a temporal association or an operator-reviewed link; only an explicit source can support wording that says a customer stated a reason.
- When evidence is absent, stale, or contradictory, the answer must state that limitation.

### FR-6: Evidence review

- Selecting a citation opens the exact source record and shows its source file reference.
- The graph view displays only entities and relationships returned for the investigation or explicitly chosen for exploration.
- Findings have statuses: `proposed`, `accepted`, `edited`, `rejected`.
- A human must review a finding before it is exported as an approved conclusion.
- Do not display a numeric confidence score unless a defined and empirically evaluated calibration method is implemented. Prefer “evidence found,” “evidence incomplete,” and “conflicting evidence.”

### FR-7: Export

- Export a case report as a printable PDF or HTML in a later phase; JSON export of graph/evidence metadata is the initial machine-readable target.
- Reports must include creation time and local timezone, case identifier, question, finding status, citations, hash algorithm/digests when available, and a limitations statement.
- Reports must not imply legal admissibility, independent timestamping, or tamper-proof custody.
- Redaction must be previewed and user-confirmed before export.

### FR-8: Privacy controls

- Default mode performs ingestion, querying, and answer assembly locally.
- Optional external AI providers, if added, are disabled by default and require explicit configuration and an in-product disclosure of exactly which text is sent.
- Support deletion of a case and its locally managed source files according to a documented retention flow.
- Do not include real customer records in public demos, sample repositories, logs, telemetry, or test fixtures.

## 5. Quality requirements

### Reliability

- A successful import must be durable according to the selected Relate store configuration.
- Failed imports must return actionable errors and must not leave a partially accepted import without showing its status.
- The app must recover gracefully from a missing, locked, unreadable, or incompatible store.

### Security

- Bind the local service to loopback by default.
- Validate file size, format, encoding, field count, and parser limits before processing.
- Keep secrets out of source control, logs, exported reports, and browser storage.
- Use least privilege for file access; never accept arbitrary filesystem paths from an unauthenticated web client.

### Accessibility and usability

- Core flows must be keyboard accessible, have visible focus, and use semantic labels.
- Do not rely on color alone to distinguish node types or evidence status.
- Provide empty, loading, success, validation, and failure states.

### Performance targets (initial hypotheses)

- Load the synthetic case and render its evidence path in under 5 seconds on a typical current laptop.
- Provide progress and cancellation for larger imports; establish and document supported input-size limits before production use.
- Benchmark graph size and query latency before publishing any scale claim.

## 6. First-release acceptance criteria

The first release is ready for personal use when all of the following are true:

- A fresh install can create a persistent case and load the synthetic dataset without credentials.
- Restarting the application preserves the case graph and source metadata.
- The primary churn question returns at least one evidence-backed explanation and visibly opens its cited records.
- A query with no supporting evidence returns a clear no-evidence result, not an invented answer.
- The graph shown in the UI is derived from Relate query results, not a disconnected decorative fixture.
- A second import of the same source can be detected and handled idempotently or with an explicit duplicate warning.
- Malformed input is rejected with a useful error and does not crash the application.
- User text is not interpolated into Cypher.
- The default application makes no external LLM or analytics request.
- Case deletion has a confirmation, and the documented local data location is accurate.
- Setup, run, demo reset, backup, and restore steps are written and have been followed on a clean environment.

## 7. Later company-adoption gates

Do not describe the application as enterprise-ready until the deployment has a reviewed identity and access model, tenant isolation design, encryption and key-management plan, backup/restore evidence, audit retention policy, vulnerability response process, dependency/SBOM review, operational monitoring, data-processing disclosures, and organization-specific legal/privacy review. Relate's own limitations and serving-surface security model must be considered in that deployment design.
