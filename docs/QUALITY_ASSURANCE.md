# Quality Assurance and Evaluation Plan

**Status:** Verification plan for implementation  
**Last reviewed:** 2026-11-20

## 1. Quality goals

TraceCase is useful only if its graph relationships are correct, evidence references resolve, privacy boundaries hold, and users can reproduce the result. Verification must cover the application around Relate as well as the Relate queries themselves.

No synthetic evaluation can prove legal suitability or enterprise security. This plan supports product quality; organizational review remains a separate release gate.

## 2. Test environments and data

- Use synthetic, version-controlled fixtures only.
- Pin the Relate Node package and CLI to a compatible release in the lockfile and developer setup.
- Use temporary Relate directory stores for integration tests; never open a developer's real case store from automated checks.
- Do not include real messages, customer data, API credentials, or private source files in test snapshots.
- Tests must be deterministic. Freeze clocks and generated IDs when output comparison depends on them.
- Integration and end-to-end checks must clean up only their own temporary directories.

## 3. Verification layers

### Unit checks

- CSV/JSON validation, field mapping, normalization, stable ID generation, duplicate detection, and digest calculation.
- Intent matching and rejection behavior.
- Evidence-envelope construction, citation mapping, uncertainty wording, and report formatting.
- Input validation for case IDs, record IDs, file sizes, content types, and configuration.

### Relate integration checks

Run against the exact Relate release selected by the project:

- Create and query the schema with parameterized Cypher.
- Verify graph paths, returned source IDs, transaction behavior, result graph extraction, and counts.
- Reopen a directory store after process restart and confirm data is durable.
- Verify idempotent imports and versioned schema migration on a copied test store.
- Confirm a second writer is handled as a visible lock condition.
- Clone a directory store to `.rl`, open the clone read-only, and verify key node/relationship counts and a representative evidence query.
- Restore from a clone into a fresh path; compare essential results.
- Record any Cypher or platform incompatibilities and do not assume Neo4j Server parity.

### API and service checks

- Validate request and response contracts, authorization boundary (when added), error mapping, and case isolation.
- Check loopback binding and reject unapproved origins.
- Confirm the service rejects arbitrary Cypher, arbitrary local file paths, path traversal, oversized input, and unsupported formats.
- Verify the default application emits no source text in logs and performs no external model or analytics request.

### UI and end-to-end checks

- Fresh setup → create case → load synthetic data → ask supported question → open citation → review finding → export → restart → reopen case.
- No-evidence and contradictory-evidence states.
- Malformed import, duplicate import, locked case, missing source file, and unavailable Relate error states.
- Keyboard-only core flow, screen-reader labels, visible focus, semantic headings, and non-color evidence indicators.
- Confirm source content is rendered as text and cannot execute HTML or script.

## 4. Acceptance scenarios

| Scenario | Expected behavior |
|---|---|
| Complaint is linked to an open issue before churn | Answer states that records show the complaint, reviewed issue link, issue status, and timeline; citations open the source records |
| Churn event has an explicit stated reason in a source | Answer attributes the reason to that source and links it; it does not generalize beyond the source |
| Records show timing but no explicit causal statement | Answer describes the association and explicitly avoids saying the issue caused churn |
| No matching evidence exists | Return a clear no-evidence result; do not infer an explanation |
| Two records contradict each other | Show both records and state the conflict; do not silently select one |
| User asks an unsupported question | Explain the supported question types and do not run an unreviewed query |
| Source file changes after import | Recomputed SHA-256 differs; report integrity mismatch without claiming who changed it or when |
| Duplicate source is imported | Detect duplicate or changed input and require the documented idempotent/update path |
| Source contains HTML/script or prompt-like instructions | Display safely as source text; treat it as data, not an application instruction |
| Optional external model is not configured | Core workflow remains usable and makes no model call |

## 5. Evidence-answer evaluation

Build a labeled synthetic evaluation set for each supported investigation intent. For each expected answer, record:

- Required factual claims.
- Required supporting `recordId` values and graph paths.
- Whether the evidence states an explicit cause, a reported reason, a temporal relation, or only a reviewed association.
- Expected no-evidence or conflict behavior.

Required quality conditions before release:

- Every factual claim in deterministic answers maps to at least one returned source record.
- Every citation ID resolves to a record in the active case.
- Unsupported claims are absent in the labeled evaluation set.
- Causal language appears only when the cited source explicitly supports it.
- No-evidence and conflicting-evidence cases are represented in the UI and export.

Do not convert these criteria into a confidence percentage. If a future language model changes answer generation, rerun the same groundedness evaluation and add prompt-injection, refusal, data-minimization, and external-call checks before enabling it.

## 6. Security and privacy verification

- Confirm no secrets or case data are committed.
- Inspect network activity in default mode to verify there are no source-data or model-provider calls.
- Test malicious filenames, path traversal patterns, oversized records, invalid encodings, and malformed data.
- Test query parameter boundaries and confirm natural-language input cannot alter query structure.
- Verify logging and crash reports omit source text and credentials.
- Review dependency licenses and known vulnerabilities before packaging.
- Ensure public demo content and visuals use only the synthetic fixture.

## 7. Performance and resource checks

- Establish repeatable laptop baseline for demo load, import, supported queries, graph rendering, and export.
- Measure CPU, memory, graph size, and temporary disk usage at increasing synthetic dataset sizes.
- Enforce documented input and result limits; avoid publishing scale claims from one demo run.
- Use the initial product target in `PRODUCT_REQUIREMENTS.md` as a hypothesis, then update it based on measured representative results.

## 8. Release evidence

For each release candidate, keep a short verification record containing:

- Application version, supported OS, Node version, Relate package version, and Relate CLI version.
- Exact commands used for setup and checks.
- Passed, failed, skipped, and not-run checks.
- Backup and restore verification result.
- Known issues, limitations, and data-handling notes.

Never claim a test passed if it was not executed on the documented environment. Do not use the presence of a test file as evidence that behavior was verified.
