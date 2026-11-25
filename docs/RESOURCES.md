# Verified Resources

**Checked:** 2026-11-25  
**Purpose:** Official sources for Relate, workspace rules, and hackathon assumptions alongside pinned package versions and platform notes verified in this repository.

## Pinned versions and platform notes (verified in repo)

- **Relate Node.js client:** `@relate/relate` pinned to exact `1.2.0` in `packages/graph/package.json` and `package-lock.json`, with platform-specific binaries resolved via `optionalDependencies` (`@relate/relate-win32-x64`, `@relate/relate-linux-x64`, `@relate/relate-linux-arm64`, `@relate/relate-darwin-x64`, `@relate/relate-darwin-arm64`).
- **Native FFI cleanup:** `koffi@^3.3.8` (`packages/graph/package.json`) is used in `packages/graph/src/relate-store.ts` to invoke `relate_disconnect` and `relate_database_close` during `RelateStore.close()`.
- **Runtime & package manager:** `Node.js >= 20.0.0`, `npm >= 10.0.0`, `packageManager: npm@11.19.0` (`package.json`).
- **Windows / cross-platform build alignment:** `@esbuild/linux-x64` was removed from root `devDependencies` in `package.json` so `npm clean-install` succeeds on Windows and macOS as well as Linux; `@rollup/wasm-node@^4.68.8` is retained in `devDependencies` to avoid native Rollup binary mismatches.
- **Relate CLI:** Not installed or pinned in `package.json` in v0.1 (`relate clone` `.rl` export remains planned).

## Relate official resources

| Topic | Resource | What it supports in TraceCase |
|---|---|---|
| Relate project | [Relate GitHub repository](https://github.com/relatedb/relate) | Source repository and Apache-2.0 license |
| Installation and packages | [Install Relate](https://relatedb.ai/docs/get-started/install/) | Node.js package `@relate/relate`; browser package `@relate/relate-wasm`; CLI installation options |
| Node embedding | [Use the Node.js client](https://relatedb.ai/docs/guides/embed/node/) | `Database.open()`, `db.connect()`, persistent store options, transactions, result graph and errors |
| Store layouts | [Choose a store layout](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/) | Directory, single-file `.rl`, and in-memory storage behavior |
| Backup and restore | [Back up and restore a store](https://relatedb.ai/docs/guides/storage/backup-and-restore/) | `relate clone` behavior, active-directory cloning, `.rl` file locking, verification, and restore workflow |
| Storage and durability | [Storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/) | WAL, checkpoints, acknowledged writes, whole-graph-in-memory behavior, and durability modes |
| Store upgrades | [Upgrade a store](https://relatedb.ai/docs/guides/operate/upgrade-a-store/) | Store migration and compatibility planning |
| Browser WASM | [Use Relate from a web page](https://relatedb.ai/docs/guides/embed/browser/) | Browser worker and OPFS behavior; browser WASM cannot open a `.rl` file |
| Security | [Relate Security](https://relatedb.ai/docs/reference/security/) | Serving surface defaults and security notes |
| Engine limitations | [Relate Limitations](https://relatedb.ai/docs/reference/limitations/) | Single-machine, single-writer, no-cluster constraints |
| Cypher differences | [Differences from Neo4j](https://relatedb.ai/docs/reference/cypher/differences-from-neo4j/) | Validate queries against Relate's dialect rather than assuming full Neo4j parity |
| Agent safety | [Keep Relate safe](https://relatedb.ai/docs/guides/agents/keep-relate-safe/) | Read-only/safe operation guidance for agent integration |
| Text-to-Cypher | [Text to Cypher](https://relatedb.ai/docs/guides/agents/text-to-cypher/) | Guidance to consult before considering any text-generated query features |

## Antigravity workspace rules resource

- [Antigravity rules](https://antigravity.google/docs/rules/) — documents root-level `AGENTS.md` (or `GEMINI.md`) for persistent workspace instructions. This repository uses `AGENTS.md` at the root (there is no `GEMINI.md` file).

### Technical facts verified

- `@relate/relate` is the Node.js client and `@relate/relate-wasm` is the browser package.
- The Node client supports `:memory:`, directory stores, and `.rl` single-file stores; browser WASM uses OPFS and cannot open `.rl` files. TraceCase therefore runs Relate in `@tracecase/local-api` using a persistent directory store per case.
- Relate is an embedded local database with one writer per store and no cluster, keeping the open graph in memory.
- Relate's served surfaces default to loopback without TLS and use generated tokens rather than user/role authorization; TraceCase keeps Relate embedded and plans full auth/CSRF controls before multi-user pilot deployment.

The statements above reflect official documentation snapshots and pinned package behavior as of the checked date; recheck linked sources before upgrading `@relate/relate`.

## Hackathon official resources

- [Relate by Neo4j Hackathon on Devpost](https://relate.devpost.com/) — challenge theme, submission checklist, persistent Relate store guidance, and judging rubric.
- [Official contest rules](https://relate.devpost.com/rules) — eligibility, contest period, originality, public repository/topic tag (`relate`), and privacy/IP terms.
- [Neo4j hackathon announcement](https://neo4j.com/blog/graph-database/announcing-the-relate-by-neo4j-hackathon-2026-build-ai-agents-on-an-embedded-graph-database/) — background and schedule.

## Product claims to avoid unless independently verified

- “Only Relate can do this.”
- “No other product combines these features.”
- “100% private,” “100% loopback privacy,” or “data never leaves the device” without verified zero-egress network and deployment validation (note: `apps/web/src/index.css` currently imports Google Fonts when viewed in an online browser).
- “Tamper-proof,” “court-ready,” “forensic chain of custody,” or “legally admissible.”
- A numeric confidence percentage without a defined calibration method and empirical evaluation.
- “Enterprise-ready” or “production-ready” before completing the adoption gates in [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) and [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md).
