# OrbitEscrow — Verifiable AI Agent Task Escrow & Instant Micro-Settlement Protocol on Stellar

> **Built for Stellar Hacks: Full Orbit (DoraHacks)** by **Webin Studio** (`webinstudio-plugins` · `support@webinstudio.co.kr`)

**OrbitEscrow** is a zero-custodian escrow and cryptographic deliverable-verification protocol for autonomous AI agents, powered natively by **Stellar Layer-1 programmable primitives** — **Claimable Balances with Time-Bound Predicates**, **SHA-256 `Memo.hash` task commitments**, atomic **`ManageData` deliverable receipts**, **Layer-1 Multi-Sig thresholds**, **SEP-0007 `web+stellar:` payment URIs**, and a **Streamable HTTP MCP (Model Context Protocol) JSON-RPC 2.0 server**.

- **Live Deployed Edge App**: [`https://orbit-escrow-stellar.thenthenthen.workers.dev`](https://orbit-escrow-stellar.thenthenthen.workers.dev)
- **Live Streamable HTTP MCP Endpoint**: `https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp`
- **1080p Demo Walkthrough Video (68s, H.264 MP4)**: [`docs/orbit_escrow_demo_1080p.mp4`](./docs/orbit_escrow_demo_1080p.mp4)

---

## Live Deployed Screenshots

### 1. Live Edge Workbench, Horizon Telemetry & Verified Testnet Proof Ribbon
![OrbitEscrow Live Workbench & Stellar Testnet Telemetry](./docs/screenshots/01_orbit_escrow_hero.png)

### 2. Live Stellar Horizon Testnet Inspector — Verified Claim + Atomic `ManageData` Receipt (Ledger `#6222024`)
![OrbitEscrow Live Stellar Testnet Ledger #6222024 Proof & SHA-256 Verification](./docs/screenshots/02_orbit_escrow_proof_tx.png)

### 3. Live Streamable HTTP MCP JSON-RPC 2.0 Tester (`POST /mcp`)
![OrbitEscrow Live Streamable HTTP MCP JSON-RPC 2.0 Verification](./docs/screenshots/03_orbit_escrow_mcp_architecture.png)

---

## Why OrbitEscrow on Stellar?

When an autonomous AI orchestrator hires a specialized AI worker agent (e.g., supply-chain security audit, code review, research dossier) over the open web:

- **Upfront payment** exposes the Client Agent to non-delivery or garbage output.
- **Post-delivery invoicing** exposes the Worker Agent to non-payment.
- **Custodial escrow APIs** re-introduce counterparty risk, KYC friction, and 2–5% settlement fees that break sub-dollar AI micro-tasks.

**Stellar Layer 1 solves this natively without custodian risk or smart-contract reentrancy bugs:**

| Requirement | Stellar Layer-1 Native Primitive in OrbitEscrow |
| :--- | :--- |
| **Escrow Custody** | `Operation.createClaimableBalance` locks funds directly in Stellar ledger state — zero custodial wallet |
| **Trustless Expiry Refund** | Dual time-bound `Claimant` predicates: Worker claims `absBefore(deadline)`; Client automatically reclaims `not(absBefore(deadline))` if unfulfilled |
| **Immutable Task Binding** | `Memo.hash(sha256(canonicalTaskSpec))` anchors the exact 32-byte task commitment on-chain at escrow creation |
| **Atomic Delivery Receipt** | Single atomic tx pairs `claimClaimableBalance` + `manageData("orbit_rcpt_<id>", deliverableSha256)` + `Memo.hash(deliverableSha256)` |
| **Agent Treasury Safety** | Native `Operation.setOptions` 2-of-2 multi-sig thresholds (Agent key + Human co-signer) |
| **Wallet Interoperability** | Standards-compliant **SEP-0007** `web+stellar:pay` & `web+stellar:tx` URIs with `MEMO_HASH` |
| **AI Agent Tooling** | **Streamable HTTP MCP (`POST /mcp`)** exposing 4 live Horizon inspection & cryptographic verification tools |
| **Micro-Settlement Economics** | `~5s` deterministic SCP finality and `0.00001 XLM` base operation fee |

---

## Architecture

```mermaid
sequenceDiagram
    autonumber
    participant Client as Client AI Agent
    participant Worker as Worker AI Agent
    participant API as OrbitEscrow Worker / CLI
    participant Stellar as Stellar Testnet (Horizon L1)
    participant MCP as Claude / Cursor (MCP Client)

    Client->>API: POST /api/testnet/faucet (Friendbot)
    API->>Stellar: Fund Client & Worker (10,000 XLM each)

    Client->>API: POST /api/escrow/create (25 XLM, taskSpec, deadline)
    API->>Stellar: createClaimableBalance + Memo.hash(SHA256(taskSpec))
    Note over Stellar: Predicate 1 (Worker): absBefore(deadline)<br/>Predicate 2 (Client): NOT absBefore(deadline)
    Stellar-->>Client: txHash + 72-char ClaimableBalanceId + SEP-0007 URI

    alt Worker Delivers Before Deadline (Happy Path)
        Worker->>API: POST /api/escrow/claim (balanceId, deliverablePayload)
        API->>Stellar: Atomic Tx: claimClaimableBalance + manageData(orbit_rcpt_*, sha256) + Memo.hash
        Stellar-->>Worker: +25 XLM settled + Permanent on-chain SHA-256 receipt
    else Worker Misses Deadline (Trustless Refund Path)
        Client->>API: POST /api/escrow/reclaim (balanceId)
        API->>Stellar: claimClaimableBalance (after deadlineEpoch)
        Stellar-->>Client: 100% XLM reclaimed — zero Worker signature needed
    end

    MCP->>API: POST /mcp (stellar_verify_receipt_tx)
    API->>Stellar: Query Horizon tx + ops + ManageData
    Stellar-->>MCP: Cryptographic Verification: Memo.hash + ManageData MATCHED
```

---

## Live Verified Stellar Testnet Proofs (100% Real On-Chain Transactions)

All transactions below were executed live on **Stellar Testnet (`Test SDF Network ; September 2015`)** via `node tests/verify_all.mjs --live` and recorded in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) (**public keys & tx hashes only — zero secret keys stored**):

### Testnet Agent Accounts
- **Client Agent (Hiring AI)**: [`GBL5UX3V7V5TNZRHOQULGDM6OHFHKHU6ONFOMNXFULKDFOAEIEKB76TU`](https://stellar.expert/explorer/testnet/account/GBL5UX3V7V5TNZRHOQULGDM6OHFHKHU6ONFOMNXFULKDFOAEIEKB76TU)
- **Worker Agent (Fulfillment AI)**: [`GCWUFUD25DUJ7KYJHJWKRSPUMVLO3B7KC7ZSFHG7VVPDFSF5RORVHHH7`](https://stellar.expert/explorer/testnet/account/GCWUFUD25DUJ7KYJHJWKRSPUMVLO3B7KC7ZSFHG7VVPDFSF5RORVHHH7)

### On-Chain Transaction Ledger Proofs

| Flow | Action | Ledger | Live Stellar Expert Proof |
| :--- | :--- | :---: | :--- |
| **Provisioning** | Client Friendbot Funding (10,000 XLM) | — | [`6fe364587fea…220e6`](https://stellar.expert/explorer/testnet/tx/6fe364587feab76dcfd4f0485a5c04811ce33571313118cc2f2dfac14eb220e6) |
| **Provisioning** | Worker Friendbot Funding (10,000 XLM) | — | [`199ae1d8d2f6…97f7e`](https://stellar.expert/explorer/testnet/tx/199ae1d8d2f67c2976132593a955f9029dd231cce280768ea14efeba3c797f7e) |
| **Flow A (Happy Path)** | Lock **25 XLM** Claimable Balance + SHA-256 `Memo.hash` | `#6222023` | [`2ade9b4162f2…0836a`](https://stellar.expert/explorer/testnet/tx/2ade9b4162f2d3202f4dc6d3777ecdb247e81d00378c383c07deebd32c50836a) |
| **Flow A (Happy Path)** | Atomic **Claim 25 XLM** + `manageData(orbit_rcpt_a166d98e8f61)` + `Memo.hash` | `#6222024` | [`89ddf609d09e…af1ef`](https://stellar.expert/explorer/testnet/tx/89ddf609d09e698c77e69b5efb16de538cc9ef62d5fa1e4ad72a789840caf1ef) |
| **Flow B (Expiry Refund)** | Lock **10 XLM** Short-TTL Escrow (12s deadline) | `#6222025` | [`086c61000a7b…d048a`](https://stellar.expert/explorer/testnet/tx/086c61000a7b82223f59f94e487724012a8921eb34281839273de0b0c21d048a) |
| **Flow B (Expiry Refund)** | Trustless **Client Reclaim 10 XLM** after expiry (premature reclaim rejected HTTP 409) | `#6222028` | [`4fc05e5f9b97…b9e6e`](https://stellar.expert/explorer/testnet/tx/4fc05e5f9b97c94e064379cc278500a22b520bb6c434c81f9aff4d7baffb9e6e) |
| **Flow C (Governance)** | Native Layer-1 **2-of-2 Multi-Sig** (`setOptions` Agent + Human Co-Signer) | `#6222029` | [`9b4c983c6cea…ed998`](https://stellar.expert/explorer/testnet/tx/9b4c983c6cea2177ebace0f908e67960e4f68c8c1d89174609512b45b5aed998) |

- **Happy Path Claimable Balance ID**: `000000007d06b3c37777b7f5afec6888fd6ec31618ce7afead10342fdb1ba166d98e8f61`
- **Task Spec SHA-256 (`Memo.hash`)**: `5b16fcc27f8c8194af003cfcdb40133e2f4ae0ce53ccdcafb8286379e7cc7532`
- **Deliverable SHA-256 (`ManageData` + `Memo.hash`)**: `0f341d196524f1afe8a01eb96f894a530b5150d564a4681fb19c2b342f9388f7`
- **Worker Settled Live Balance**: `10024.9999800 XLM` (exact `+25 XLM` net of `0.00002 XLM` L1 fee)

---

## Quick Start & Judge Walkthrough

### Prerequisites
- **Node.js `>= 20`** (`npm install` — zero Rust/Soroban toolchain needed, zero paid API keys, `$0` cost using official Stellar Testnet Friendbot)

### 1. Install & Run Locally
```bash
npm install
npm run dev:node
# Open http://127.0.0.1:8787 in your browser
```
*(Or run via Cloudflare Workers local runtime: `npm run dev`)*

### 2. 1-Click Live Testnet Walkthrough in the Web UI
1. Open the dark institutional workbench at `http://127.0.0.1:8787` (or the deployed Cloudflare Worker URL).
2. Click **`1. Provision Client & Worker Agents (Friendbot)`** — provisions and funds two live Testnet accounts with 10,000 XLM each via `friendbot.stellar.org`.
3. Click **`2. Lock 25 XLM Escrow On-Chain`** — submits a real `createClaimableBalance` transaction with SHA-256 `Memo.hash`, dual time-bound predicates, and a standards-compliant **SEP-0007** URI.
4. Click **`3. Deliver Result & Claim On-Chain`** — atomically claims the balance and anchors the SHA-256 deliverable receipt in `ManageData` (`orbit_rcpt_*`), then click **`Verify Cryptographically via MCP Tool`** to prove the on-chain receipt matches via `POST /mcp`!
5. Scroll to **Live Stellar Horizon Testnet Inspector** or **MCP JSON-RPC 2.0 Tester** to query any Testnet account, balance ID, or transaction directly.

### 3. Run Automated Live Testnet End-to-End Verification
```bash
# Fast offline unit + Worker HTTP + MCP contract tests
npm test

# Full LIVE Stellar Testnet E2E (Happy Path + Expiry Refund + Multi-Sig + Proof export)
npm run test:live

# Verify Cloudflare Workers bundle compatibility
npm run deploy:dry
```

### 4. CLI Usage
```bash
node src/cli.js status
node src/cli.js faucet client-agent
node src/cli.js inspect-tx 89ddf609d09e698c77e69b5efb16de538cc9ef62d5fa1e4ad72a789840caf1ef
node src/cli.js inspect-account GCWUFUD25DUJ7KYJHJWKRSPUMVLO3B7KC7ZSFHG7VVPDFSF5RORVHHH7
node src/cli.js sep7 GCWUFUD25DUJ7KYJHJWKRSPUMVLO3B7KC7ZSFHG7VVPDFSF5RORVHHH7 25 "Audit Task Spec"
```

---

## REST API & Streamable HTTP MCP Reference

### REST Endpoints
| Method & Route | Description |
| :--- | :--- |
| `GET /` | Dark institutional interactive Stellar Testnet workbench |
| `GET /api/health` | Service metadata, endpoints, and MCP capabilities |
| `GET /api/network` | Live Stellar Horizon Testnet ledger height, close timestamp, and base fee |
| `GET /api/proof` | Returns the latest verified public-only Testnet proof preset |
| `POST /api/testnet/faucet` | Generates fresh Ed25519 keypair & funds live via `friendbot.stellar.org` |
| `POST /api/escrow/create` | Submits `createClaimableBalance` + `Memo.hash` + dual time-bound predicates |
| `POST /api/escrow/claim` | Submits atomic `claimClaimableBalance` + `manageData` (`orbit_rcpt_*`) + `Memo.hash` |
| `POST /api/escrow/reclaim` | Trustless Client expiry reclaim after ledger close passes deadline |
| `POST /api/multisig/configure` | Configures native Layer-1 2-of-2 multi-sig via `Operation.setOptions` |
| `GET /api/inspect` | Live Horizon inspector: `?account=G...`, `?tx=<64-hex>[&deliverable=...]`, or `?balanceId=<72-hex>` |
| `GET /api/sep7` | Generates SEP-0007 `web+stellar:pay` URI bound to `MEMO_HASH` |

### Streamable HTTP MCP Endpoint (`POST /mcp` & `GET /mcp`)
Connect Claude Desktop, Cursor, or any MCP-compatible AI agent:
```json
{
  "mcpServers": {
    "orbit-escrow-stellar": {
      "url": "https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp"
    }
  }
}
```

| MCP Tool Name | Description |
| :--- | :--- |
| `stellar_inspect_account` | Live Horizon account XLM balance, active Claimable Balances, multi-sig thresholds, and decoded `orbit_rcpt_*` receipts |
| `stellar_inspect_escrow_balance` | Live Claimable Balance status (`UNCLAIMED` vs `CLAIMED_OR_NOT_FOUND`), sponsor, amount, and decoded expiry predicates |
| `stellar_verify_receipt_tx` | Inspects any Testnet tx hash & cryptographically verifies `deliverableText` against on-chain `Memo.hash` and `ManageData` |
| `stellar_build_sep7_escrow_uri` | Builds standards-compliant SEP-0007 `web+stellar:pay` URI with `MEMO_HASH` |

---

## Project Structure

```text
├── src/
│   ├── stellar_escrow.js      # Core @stellar/stellar-sdk + pure Web Fetch Layer-1 escrow engine
│   ├── mcp.js                 # Streamable HTTP MCP JSON-RPC 2.0 server (4 live Stellar tools)
│   ├── index.js               # Cloudflare Worker fetch() router + REST API + MCP handler
│   ├── ui.js                  # Self-contained Dark Institutional Web UI
│   ├── live_proof_preset.js   # Public-only verified Testnet tx links rendered in the UI
│   ├── server.js              # Zero-dependency local Node.js HTTP server adapter
│   └── cli.js                 # Terminal CLI for direct Stellar Testnet operations
├── docs/
│   ├── screenshots/               # Live 1280x800 PNG captures from deployed Cloudflare Worker
│   └── orbit_escrow_demo_1080p.mp4 # 68s 1080p H.264 walkthrough demo video
├── tests/
│   └── verify_all.mjs         # Unit, Worker HTTP, MCP contract & LIVE Stellar Testnet E2E suite
├── LIVE_TESTNET_PROOF.json    # Real verified Stellar Testnet tx hashes & proofs (zero secrets)
├── DORAHACKS_SUBMISSION.md    # DoraHacks judge submission guide & pitch dossier
├── wrangler.toml              # Cloudflare Workers config (nodejs_compat verified via --dry-run)
├── package.json
└── .env.example
```

## Security & Custody Guarantees
- **Zero hardcoded private keys or secrets** anywhere in source code, `LIVE_TESTNET_PROOF.json`, or documentation.
- **Zero server-side key storage**: Testnet walkthrough keys exist exclusively in caller/browser session memory and are never persisted.
- **Ledger-synced timebounds**: Deadlines and transaction `timebounds` synchronize directly against live Stellar Horizon ledger close timestamps, eliminating local host clock skew.

---

**Built by Webin Studio** (`webinstudio-plugins` · `support@webinstudio.co.kr`) · MIT License
