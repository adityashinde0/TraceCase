# Verified Resources

**Checked:** 2026-11-20  
**Purpose:** Official sources for the Relate and hackathon assumptions used in this blueprint. Product behavior and APIs can change; verify against the exact Relate version pinned by the implementation.

## Relate official resources

| Topic | Resource | What it supports in this blueprint |
|---|---|---|
| Relate project | [Relate GitHub repository](https://github.com/relatedb/relate) | Source repository and project identity |
| Installation and packages | [Install Relate](https://relatedb.ai/docs/get-started/install/) | Node.js package name `@relate/relate`; browser package `@relate/relate-wasm`; CLI installation options |
| Node embedding | [Use the Node.js client](https://relatedb.ai/docs/guides/embed/node/) | `Database.open()`, `db.connect()`, persistent store options, transactions, result graph and errors |
| Store layouts | [Choose a store layout](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/) | Directory, single-file `.rl`, and in-memory storage behavior |
| Backup and restore | [Back up and restore a store](https://relatedb.ai/docs/guides/storage/backup-and-restore/) | `relate clone` behavior, active-directory cloning, `.rl` file locking, verification, and restore workflow |
| Storage and durability | [Storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/) | WAL, checkpoints, acknowledged writes, whole-graph-in-memory behavior, and durability modes |
| Store upgrades | [Upgrade a store](https://relatedb.ai/docs/guides/operate/upgrade-a-store/) | Store migration and compatibility planning |
| Browser WASM | [Use Relate from a web page](https://relatedb.ai/docs/guides/embed/browser/) | Browser worker and OPFS behavior; the browser build cannot open a `.rl` file |
| Security | [Relate Security](https://relatedb.ai/docs/reference/security/) | Relate release verification and security notes on serving surfaces |
| Engine limitations | [Relate Limitations](https://relatedb.ai/docs/reference/limitations/) | Single-machine/single-writer/no-cluster constraints and other current engine limits |
| Cypher differences | [Differences from Neo4j](https://relatedb.ai/docs/reference/cypher/differences-from-neo4j/) | Need to validate queries against Relate's supported dialect rather than assume full parity |
| Agent safety | [Keep Relate safe](https://relatedb.ai/docs/guides/agents/keep-relate-safe/) | Read-only/safe operation guidance for future agent integration |
| Text-to-Cypher | [Text to Cypher](https://relatedb.ai/docs/guides/agents/text-to-cypher/) | Official agent guidance to consult before considering text-generated queries |

## Antigravity official resource

- [Antigravity rules](https://antigravity.google/docs/rules/) — confirms that a workspace-root `AGENTS.md` or `GEMINI.md` can hold persistent project instructions. This package provides `AGENTS.md` at the root so the implementation constraints are discoverable when this folder is opened as the workspace.

### Technical facts verified

- The current official docs list `@relate/relate` for Node.js and `@relate/relate-wasm` for browser use.
- The Node client documentation describes opening a single-file store with a path ending in `.rl` and opening directory or in-memory stores as alternatives.
- The official backup guide documents cloning a directory store while a process writes to it; a single-file `.rl` store must not be open during clone/copy. TraceCase therefore uses a directory store for active work and treats `.rl` as a portable graph export.
- The browser guide says persistent browser storage uses OPFS and that the WASM build cannot open a `.rl` file. TraceCase therefore proposes the Node client for its local persistent case-file workflow.
- Relate is an embedded local database. Current docs describe one writer per store and no cluster. This needs to shape the product's deployment claims and scalability review.
- The current architecture documentation says the graph is held in memory while the store is open. Capacity planning must measure graph memory and startup time on representative workloads; do not assume a graph larger than available memory can be queried from disk on demand.
- Current security docs describe served surfaces as loopback by default and state that these surfaces have no TLS; they also describe generated-token authentication rather than a built-in user/role system. TraceCase must supply application-level controls and should not expose these surfaces directly to untrusted networks.
- Relate uses a Cypher dialect; validate every shipped query against the pinned engine version.

The statements above are snapshots of official documentation at the checked date, not durable guarantees. Recheck the linked sources during implementation and release.

## Hackathon official resources

- [Relate by Neo4j Hackathon on Devpost](https://relate.devpost.com/) — challenge theme, current submission checklist, persistent Relate store guidance, and judging rubric.
- [Official contest rules](https://relate.devpost.com/rules) — eligibility, contest period, originality, public repository/topic tag, submission requirements, privacy/IP terms, and other rules.
- [Neo4j hackathon announcement](https://neo4j.com/blog/graph-database/announcing-the-relate-by-neo4j-hackathon-2026-build-ai-agents-on-an-embedded-graph-database/) — background and schedule.

### Contest-specific notes

This project is intended to be useful beyond a hackathon. Contest-specific packaging is optional. If participating, recheck the current official page and rules before submitting. As checked on 2026-11-20, the official rules require a new project started during the contest period and a public repository tagged with the GitHub topic `relate`. The Devpost page asks for a reproducible README, a persistent inspectable Relate store, working Relate integration, and a short demo. Use synthetic data for public demos and never include confidential or production data.

## Product claims to avoid unless independently verified

- “Only Relate can do this.”
- “No other product combines these features.”
- “100% private” or “data never leaves the device” without network and deployment verification.
- “Tamper-proof,” “court-ready,” “forensic chain of custody,” or “legally admissible.”
- A numeric confidence figure without a defined calibration method and evaluation.
- “Enterprise-ready” before completing the adoption gates in the product and security documents.
