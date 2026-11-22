# Security and Privacy: TraceCase

**Status:** Baseline requirements; not a completed security assessment  
**Last reviewed:** 2026-11-20

## 1. Security posture statement

TraceCase is designed to process a user's selected data locally by default. That design does **not** alone guarantee privacy or security. Actual protection depends on the application implementation, operating system, file permissions, disk encryption, network configuration, optional integrations, dependencies, and organizational deployment.

This document is a security baseline for implementation. It is not a certification, legal opinion, or claim that the application is production-ready.

## 2. Data classification and minimization

### Data categories

- **Source files:** user-provided CSV/JSON and later supported exports. May contain personal or confidential business information.
- **Normalized records:** selected text, dates, identifiers, and fields extracted from sources.
- **Graph data:** entity attributes and relationships that can reveal sensitive business context.
- **Audit events:** imports, query intents, review decisions, exports, and deletion actions. Do not place full source text in routine logs.
- **Optional model content:** no model-provider transfer in the default release. Future providers must receive only user-approved, minimized context.

### Minimization requirements

- Import only required columns and record types.
- Keep original source files separate from the graph and support deletion according to the case retention policy.
- Avoid collecting personal data unrelated to the churn investigation.
- Redact credentials, tokens, and unnecessary personal contact information from source previews and logs.
- Public demo fixtures and screenshots must be wholly synthetic.

## 3. Trust boundaries

1. **UI to local service:** browser content can be attacked by malicious websites or compromised extensions. Bind the service to loopback, validate request origin, use a session/CSRF defense, and reject arbitrary filesystem paths.
2. **Local service to Relate:** the service is a trusted database client. It must restrict queries to an allowlisted catalog and must not expose unrestricted Cypher to untrusted UI input.
3. **Import boundary:** user files are untrusted. Enforce file-size limits, parser limits, content-type checks, encoding handling, path traversal protections, and safe error output.
4. **Optional external service boundary:** any cloud model, telemetry, crash reporting, or update service can receive data or metadata. Keep outbound calls disabled by default and disclose each transfer.
5. **Local disk boundary:** local files are accessible to the OS account, malware, backups, and anyone with device access unless additional controls are applied. Recommend full-disk encryption and least-privilege OS accounts.

## 4. Required controls for v1

### Application service

- Bind to `127.0.0.1` only by default.
- Do not expose Relate Bolt, HTTP Query API, or MCP directly to the LAN or internet.
- Validate browser origin and use a secure local session strategy; do not rely on CORS as the sole defense.
- Protect state-changing requests against CSRF and local cross-origin abuse.
- Do not accept arbitrary local file paths from the UI. Use server-issued file tokens tied to a preview/import flow.
- Keep development diagnostics off in packaged builds.

### Querying and agent behavior

- Use named query intents and parameterized query templates.
- Do not execute generated Cypher in v1.
- Put strict bounds on returned rows, traversal depth, text length, and processing time.
- Treat imported text as untrusted data, not instructions. If a future LLM is introduced, separate system instructions from source text and require evidence IDs for factual output.
- The model, if enabled later, must not write to the graph, send messages, or perform other side effects autonomously.

### File and graph integrity

- Calculate SHA-256 from the exact original file bytes on import.
- Store algorithm, digest, size, and import time with the source manifest.
- Recalculate the digest when verifying that a retained file still matches the imported bytes.
- Make clear that a digest does not prove source authenticity, trusted time, or legal admissibility.
- Do not represent application audit JSONL as tamper-proof. An administrator with filesystem access can alter local files unless an external trusted logging system is introduced.

### Secrets and outbound traffic

- No API key is required for the default demo or default workflow.
- Never commit provider keys, credentials, sample customer records, or real exported reports.
- External AI provider settings must be opt-in, visible, and resettable. Disclose what fields are sent, provider retention/training settings where known, and how to disable the integration.
- Do not add analytics or telemetry that captures source content. Any telemetry must be documented, minimized, and disabled by default until reviewed.

## 5. Relate-specific deployment facts

The current Relate documentation describes an embedded, single-machine engine: a store has one writer at a time and Relate does not provide a cluster. The serving surfaces default to loopback; the security reference says there is no TLS on those surfaces and describes a generated token rather than user/role authorization. Therefore:

- Keep Relate inside the local service for v1.
- Do not expose its raw database protocol endpoints to an untrusted network.
- Add application-level authentication and authorization before any team or hosted deployment.
- Do not claim that Relate itself supplies tenant isolation, encryption at rest, user roles, or compliance certification.
- Re-check the current security and limitations docs whenever the pinned Relate version changes.

References: [Relate Security](https://relatedb.ai/docs/reference/security/) · [Relate Limitations](https://relatedb.ai/docs/reference/limitations/)

## 6. Threat model

| Threat | Example | Mitigation / requirement |
|---|---|---|
| Malicious import | Oversized or malformed JSON crashes parser | Size limits, streaming where appropriate, schema validation, parser isolation and safe errors |
| Prompt injection in source | Imported email tells an LLM to reveal secrets | No LLM by default; treat source as data; strip/quote source content and require citation checks in any later LLM adapter |
| Local web attack | Malicious page sends requests to the local service | Loopback binding, strict origin checks, CSRF/session defense, request tokens, no arbitrary file access |
| Cypher injection | Question text modifies a query | Intent templates and bound parameters; no raw query execution |
| Evidence mismatch | Graph link is inferred but displayed as fact | Link provenance, review status, explicit inferred label, citation requirement |
| Local device loss | Laptop stolen or shared | OS full-disk encryption, account controls, clear data location and deletion; evaluate app-managed encryption separately |
| Cloud disclosure | Optional model receives private records | Disabled by default, exact-data preview, least-context transfer, explicit consent and documented provider terms |
| Store corruption or incompatible upgrade | New version cannot open case | Version pinning, backup before migration, restore procedure and tested compatibility matrix |
| False causal claim | Timeline is described as causation | Wording policy: temporal/linked evidence only unless source explicitly asserts causation; human review |

## 7. Privacy UX requirements

- Show a clear “Local processing” indicator only when verified network behavior supports the claim.
- Show outbound integration status and a per-request data disclosure before any external transfer.
- Provide a case data-location panel and a deletion workflow.
- Explain whether original files, extracted text, hashes, and exported reports are retained.
- Provide a preview of redacted exports; never silently redact or silently expose sensitive fields.

## 8. Production-readiness gate

Before a company pilot with real customer data, complete at minimum:

- Threat model review and secure code review.
- Dependency inventory, vulnerability scanning, license review, and an SBOM strategy.
- Authentication, authorization, and tenant/workspace isolation design.
- Encryption-at-rest and backup key-management decisions.
- Backup/restore and disaster-recovery exercises.
- Audit-event protection and retention policy.
- Data processing, residency, deletion, and incident response procedures.
- Performance and resource limits measured on representative data.
- Review of current Relate release limitations, supported platforms, and security guidance.
- Organization-specific privacy, legal, and security approval.
