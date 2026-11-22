# TraceCase Workspace Rules

These instructions apply to the whole TraceCase workspace. Read them before changing files. The detailed source of truth is in `docs/`.

## Product and scope

- Treat this repository as a product blueprint until application code exists. Never describe a planned feature as implemented.
- Build a local-first, evidence-linked customer-churn investigation product. Keep the first end-to-end workflow narrow and complete.
- Follow `docs/PRODUCT_REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, and `docs/SECURITY_PRIVACY.md`. If they conflict, pause the affected work, identify the conflict, and propose a document update before encoding an assumption.
- Work in the milestone order in `docs/IMPLEMENTATION_PLAN.md`. Do not expand scope before the current milestone meets its acceptance criteria.

## Required technical constraints

- Verify APIs against the exact Relate release pinned by the project. Do not guess from Neo4j Server behavior or assume full Cypher compatibility.
- Use Relate's Node.js client in the local service with a persistent directory store for each active case. Use Relate's documented clone/export workflow for portable `.rl` graph files. Do not assume browser WebAssembly can open `.rl` files.
- Keep the Relate store inside the local service. Bind local HTTP to loopback by default; do not expose raw Relate query, Bolt, or MCP surfaces to an untrusted network.
- Use reviewed, allowlisted, parameterized Cypher templates. Never concatenate user input into Cypher and never execute model-generated Cypher in the first release.
- Make every factual answer trace to Relate-returned evidence records and graph paths. Show missing or contradictory evidence explicitly.
- Keep external model calls, telemetry, and other outbound data transfers disabled by default. Never send source data externally without an explicit, documented user choice.

## Data and claim boundaries

- Use synthetic data in demos, fixtures, screenshots, docs, and public repositories. Never commit real customer data, secrets, credentials, reports, local stores, or source files.
- Treat imported content as untrusted input. Validate and limit file processing; render source text safely.
- Describe SHA-256 as an integrity comparison against previously hashed bytes. Do not call it proof of authenticity, a trusted timestamp, tamper-proof custody, or legal admissibility.
- Do not invent confidence percentages or imply that temporal correlation proves causation.
- Do not claim “100% private,” “enterprise-ready,” “production-ready,” or “fully secure” unless that exact claim has been independently demonstrated against a documented acceptance standard.
- Do not add user profiling, automated adverse decisions, or autonomous external actions.

## Engineering and collaboration

- Inspect the current repository and user changes before editing. Preserve unrelated work.
- Prefer small, reviewable changes with clear failure handling. Keep setup instructions synchronized with commands verified on a clean environment.
- Add a dependency only when it serves a documented requirement. Pin dependencies with the package manager's lockfile and review license/security implications.
- Keep docs accurate: mark proposed decisions, implemented behavior, and known gaps separately.
- Before migrations, deletion, external network integrations, deployments, or changes that can destroy user data, explain the impact and obtain user approval.
- Report what changed, what was verified, what was not verified, and remaining risks. Never report a check as passing if it was not run.

## Read first

1. `README.md`
2. `docs/ANTIGRAVITY_GUIDE.md`
3. `docs/IMPLEMENTATION_PLAN.md`
4. The product, architecture, data-model, and security documents relevant to the current milestone
5. `docs/QUALITY_ASSURANCE.md` and `docs/OPERATIONS.md` before adding tests, backup, restore, migration, or release behavior
6. `docs/RESOURCES.md` for official references and version-sensitive assumptions
