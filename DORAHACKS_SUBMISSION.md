# DoraHacks Submission Dossier — Stellar Hacks: Full Orbit

- **Project Name**: **OrbitEscrow** — Verifiable AI Agent Task Escrow & Instant Micro-Settlement Protocol on Stellar
- **Hackathon**: Stellar Hacks: Full Orbit (Stellar Development Foundation on DoraHacks)
- **Builder / Organization**: Webin Studio (`webinstudio-plugins` · `support@webinstudio.co.kr`)
- **Target Deployment**: Cloudflare Workers (`orbit-escrow-stellar`) + Local Node.js / CLI
- **Network**: Stellar Testnet (`Test SDF Network ; September 2015`, Horizon `https://horizon-testnet.stellar.org`, Friendbot `https://friendbot.stellar.org`)

---

## 1. Elevator Pitch (Short Description)
**OrbitEscrow** eliminates counterparty risk in autonomous AI-to-AI commerce using **native Stellar Layer-1 primitives** — time-bound **Claimable Balances**, **SHA-256 `Memo.hash` task commitments**, atomic **`ManageData` deliverable receipts**, **2-of-2 Layer-1 multi-sig**, **SEP-0007** URIs, and a **Streamable HTTP MCP server** so Claude/Cursor/agents can verify on-chain settlements natively at `0.00001 XLM` per operation with `~5s` finality.

---

## 2. Problem & Solution
### The Problem
Autonomous AI agents increasingly delegate async work (security audits, codebase reviews, data verification, research dossiers) to specialized external agents and APIs. Today's payment rails break for agent-to-agent commerce:
- Paying upfront risks non-delivery.
- Paying after delivery risks non-payment.
- Traditional escrow platforms require centralized custody, KYC onboarding, and percentage fees that make `$0.50–$25` micro-tasks uneconomical.

### Why Stellar Layer 1 Is the Ideal Architecture
Instead of wrapping complex custom custody contracts around simple settlement logic, **OrbitEscrow** composes Stellar's battle-tested Layer-1 primitives directly via `@stellar/stellar-sdk` and Horizon:
1. **Zero-Custodian Escrow (`createClaimableBalance`)**: Escrowed XLM is held directly by the Stellar ledger — neither Webin Studio nor any intermediary holds private keys.
2. **Trustless Dual Time-Bound Predicates**:
   - **Worker Agent** holds `Claimant.predicateBeforeAbsoluteTime(deadlineEpoch)` — can claim upon delivery before the deadline.
   - **Client Agent** holds `Claimant.predicateNot(Claimant.predicateBeforeAbsoluteTime(deadlineEpoch))` — automatically reclaims 100% of funds on-chain if the Worker fails to deliver before expiry, with zero Worker signature required.
3. **Immutable Task & Deliverable Provenance**:
   - At escrow creation, `Memo.hash(sha256(canonicalTaskSpec))` binds the exact task specification to the Stellar ledger.
   - At settlement, a single atomic transaction executes `claimClaimableBalance` + `manageData("orbit_rcpt_<12>", deliverableSha256)` + `Memo.hash(deliverableSha256)`, leaving a permanent cryptographic receipt on the Worker's Stellar account.
4. **Institutional Agent Safety (`setOptions` Multi-Sig)**: Supports native Layer-1 2-of-2 Agent + Human co-signer thresholds.
5. **AI-Native Verification (`POST /mcp` Streamable HTTP MCP)**: Exposes 4 live Horizon verification tools (`stellar_inspect_account`, `stellar_inspect_escrow_balance`, `stellar_verify_receipt_tx`, `stellar_build_sep7_escrow_uri`) so any MCP-enabled AI agent can audit Stellar escrows in real time.

---

## 3. Live On-Chain Verification Proofs (Stellar Testnet)
Every claim below is backed by real, live-confirmed Stellar Testnet transactions (see [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json)):

1. **Happy-Path 25 XLM AI Escrow Settlement**:
   - **Lock Escrow Tx** (Ledger `#6222023`): https://stellar.expert/explorer/testnet/tx/2ade9b4162f2d3202f4dc6d3777ecdb247e81d00378c383c07deebd32c50836a
   - **Claimable Balance ID**: `000000007d06b3c37777b7f5afec6888fd6ec31618ce7afead10342fdb1ba166d98e8f61`
   - **Task SHA-256 (`Memo.hash`)**: `5b16fcc27f8c8194af003cfcdb40133e2f4ae0ce53ccdcafb8286379e7cc7532`
   - **Atomic Claim + `ManageData` Receipt Tx** (Ledger `#6222024`): https://stellar.expert/explorer/testnet/tx/89ddf609d09e698c77e69b5efb16de538cc9ef62d5fa1e4ad72a789840caf1ef
   - **Deliverable SHA-256 (`orbit_rcpt_a166d98e8f61` & `Memo.hash`)**: `0f341d196524f1afe8a01eb96f894a530b5150d564a4681fb19c2b342f9388f7`
   - **Worker Settled Balance**: `10024.9999800 XLM` (verified on Horizon & MCP `stellar_verify_receipt_tx` = `verified: true`)
2. **Trustless Expiry Refund Safety (10 XLM, 12-Second Deadline)**:
   - **Lock Short-TTL Escrow Tx** (Ledger `#6222025`): https://stellar.expert/explorer/testnet/tx/086c61000a7b82223f59f94e487724012a8921eb34281839273de0b0c21d048a
   - Premature Client reclaim before expiry rejected (`HTTP 409` — predicate locked).
   - **Automatic Client Reclaim Tx** (Ledger `#6222028`): https://stellar.expert/explorer/testnet/tx/4fc05e5f9b97c94e064379cc278500a22b520bb6c434c81f9aff4d7baffb9e6e
3. **Native Layer-1 2-of-2 Multi-Signature Governance**:
   - **Set Multi-Sig Thresholds Tx** (Ledger `#6222029`): https://stellar.expert/explorer/testnet/tx/9b4c983c6cea2177ebace0f908e67960e4f68c8c1d89174609512b45b5aed998

---

## 4. 60-Second Judge Walkthrough
1. **Open the Live Web UI** (`/`). Notice the live Horizon Testnet ledger ticker in the top right and the **Verified On-Chain Proof** ribbon.
2. **Click `1. Provision Client & Worker Agents (Friendbot)`** — provisions two fresh Ed25519 Stellar accounts live via `friendbot.stellar.org` with 10,000 XLM each.
3. **Click `2. Lock 25 XLM Escrow On-Chain`** — creates a live `Claimable Balance` with SHA-256 task spec `Memo.hash`, dual time-bound predicates, clickable `stellar.expert` Tx proof, and copyable **SEP-0007** URI.
4. **Click `3. Deliver Result & Claim On-Chain`** — atomically claims 25 XLM and writes the permanent SHA-256 `orbit_rcpt_*` receipt to Stellar ledger state, then click **`Verify Cryptographically via MCP Tool`** to prove `Memo.hash` + `ManageData` match live via `POST /mcp`!
5. **Test MCP & Ledger Inspector**: Use the built-in **Live Horizon Ledger Inspector** and **MCP JSON-RPC 2.0 Tester** directly in the UI — or run `npm run test:live` locally to reproduce all 3 live on-chain flows end-to-end.

---

## 5. Tech Stack & Deployment Verification
- **Stellar Primitives**: `@stellar/stellar-sdk` (Ed25519 `Keypair`, `TransactionBuilder`, `Operation.createClaimableBalance`, `Operation.claimClaimableBalance`, `Operation.manageData`, `Operation.setOptions`, `Claimant` predicates, `Memo.hash`)
- **Runtime**: Cloudflare Workers (`nodejs_compat`, verified cleanly via `npx wrangler deploy --dry-run` -> `324.96 KiB` gzipped) + pure Web `fetch` & Web Crypto `SHA-256` (zero Axios / Node-HTTP polyfills) + local Node.js HTTP server & CLI
- **Agent Protocol**: Streamable HTTP MCP (JSON-RPC 2.0, `protocolVersion: 2025-03-26`)
- **Wallet Standard**: SEP-0007 (`web+stellar:pay` and `web+stellar:tx`)
