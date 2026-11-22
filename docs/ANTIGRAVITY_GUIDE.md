# Antigravity Build Guide

Use this file together with the product and engineering documents in this folder. The documents describe the intended product; they do not mean the software is already implemented.

The workspace root includes an `AGENTS.md` with always-on project constraints. Antigravity's official documentation lists root-level `AGENTS.md` as a supported workspace rule location. Open the copied TraceCase folder itself as the workspace so those instructions apply. [Antigravity rules](https://antigravity.google/docs/rules/)

## Source-of-truth order

1. `PRODUCT_REQUIREMENTS.md` defines product behavior and acceptance criteria.
2. `SECURITY_PRIVACY.md` defines mandatory privacy and security constraints.
3. `ARCHITECTURE.md` defines component boundaries and deployment assumptions.
4. `DATA_MODEL.md` defines graph entities, provenance, and query patterns.
5. `IMPLEMENTATION_PLAN.md` defines delivery order and completion gates.
6. `QUALITY_ASSURANCE.md` defines verification and evidence-answer evaluation.
7. `OPERATIONS.md` defines store lifecycle, backups, upgrades, and release operations.
8. `RESOURCES.md` links the official Relate and Antigravity documentation used to verify technical assumptions.

If implementation reveals a conflict or an unsupported Relate behavior, stop and update the relevant decision/document before encoding an assumption in code.

## Initial instruction for the coding agent

Paste this after opening the TraceCase folder in Antigravity:

```text
Implement TraceCase from the project documentation in this repository. Begin by inspecting the repository, checking whether a Relate version is already pinned, and verifying the currently published official docs linked in docs/RESOURCES.md. Do not assume the documentation describes existing code. Implement one complete, local-first customer-churn investigation workflow using synthetic data and Relate's Node.js client.

Mandatory constraints:
- Use a persistent Relate directory store for each active case through the Node.js client. Use the documented Relate clone workflow for portable .rl graph exports; do not use browser WASM as if it can open .rl files.
- Keep Relate inside a local Node service bound to loopback by default.
- Use only synthetic data in fixtures and screenshots.
- Use allowlisted, parameterized Cypher templates. Never execute user-supplied or LLM-generated Cypher.
- Do not send source data to external services by default. No hosted LLM is required for the first working flow.
- Every factual answer must cite source record IDs and show the graph path returned from Relate. If evidence is missing or contradictory, say so.
- Do not claim a numeric confidence score, legal admissibility, tamper-proof chain of custody, enterprise readiness, or guaranteed privacy.
- Keep case data, source files, exports, logs, and secrets out of version control.
- Do not add features outside the current milestone before the vertical slice works.

Start with Milestone 0 and the Relate integration spike in docs/IMPLEMENTATION_PLAN.md. Before choosing APIs, verify them against the pinned Relate version. Then implement the smallest end-to-end slice, update setup instructions with commands that were actually verified, and report changed files, checks run, limitations, and the next milestone. Follow docs/QUALITY_ASSURANCE.md for checks and docs/OPERATIONS.md for persistence and backup behavior. Do not mark unrun checks as passing.
```

## How to work milestone by milestone

At the beginning of each session, ask the coding agent to:

1. Read this guide and the current milestone's documents.
2. Inspect the code and current git diff before editing.
3. State a short implementation plan grounded in the acceptance criteria.
4. Implement only the agreed milestone while preserving user changes.
5. Run checks only when requested or explicitly required by the active task; report exactly what was and was not run.
6. Update docs for real behavior, including limitations and known gaps.

## Review prompts

Before accepting an import implementation:

```text
Review the import path against FR-3 and SECURITY_PRIVACY.md. Check size limits, path handling, parser errors, duplicate behavior, exact-byte SHA-256, preview/confirmation, partial-write recovery, and whether any source text enters logs or network requests. Point to concrete code and missing requirements. Do not change unrelated files.
```

Before accepting an answer/query implementation:

```text
Review the question-to-answer path against FR-5, FR-6, and DATA_MODEL.md. Verify every factual claim is linked to source record IDs returned by Relate, user text is parameter-bound rather than interpolated into Cypher, unsupported questions are declined, and no-evidence/conflicting-evidence cases are handled. Do not claim calibrated confidence. Report evidence from code and gaps.
```

Before a company pilot:

```text
Compare the implemented deployment and controls against the production-readiness gate in PRODUCT_REQUIREMENTS.md, ARCHITECTURE.md, and SECURITY_PRIVACY.md. Identify blockers with code/config evidence. Do not label the product enterprise-ready unless every applicable requirement has been implemented, verified, and reviewed by the organization.
```

## Documentation maintenance

- Update requirements only when product behavior changes intentionally.
- Record architecture changes as a short decision entry in `ARCHITECTURE.md` with decision, reason, and trade-off.
- Keep resource versions and “last checked” dates current.
- Never copy example credentials, real records, or unverified command output into docs.
- Add real setup commands only after a clean environment has successfully followed them.
