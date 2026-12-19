# OrbitEscrow — Zero-Custodian AI Agent Escrow, Multi-Milestone Settlement & x402 Protocol on Stellar Layer 1

> **Built for Stellar Hacks: Full Orbit (DoraHacks)** by **Webin Studio** (`webinstudio-plugins` · `support@webinstudio.co.kr`)

**OrbitEscrow** is a zero-custodian escrow, atomic multi-milestone settlement, on-chain dispute arbitration, and cryptographic deliverable-verification protocol for autonomous AI agents — built natively on **Stellar Layer 1** using **Claimable Balances with Dual Time-Bound Predicates**, **Single-Transaction Multi-Milestone Tranches**, **Atomic Arbiter Split/Clawback (`orbit_arb_*`)**, **SHA-256 `Memo.hash` Task Commitments**, **Atomic `ManageData` Deliverable Receipts (`orbit_rcpt_*`)**, **Stellar `x402` (`HTTP 402 Payment Required`) Agent Gating**, **Layer-1 2-of-2 Multi-Sig**, **SEP-0007 URIs**, and a **6-Tool Streamable HTTP MCP Server (`POST /mcp`)**.

- **Live Deployed Orbital Cockpit**: [`https://orbit-escrow-stellar.thenthenthen.workers.dev`](https://orbit-escrow-stellar.thenthenthen.workers.dev)
- **Live Streamable HTTP MCP Endpoint (6 Tools)**: `https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp`
- **Live x402 HTTP 402 Challenge Gate**: `https://orbit-escrow-stellar.thenthenthen.workers.dev/api/x402/challenge`
- **1080p Full HD Demo Walkthrough Video (`63.8s`, `1920×1080`, `30fps` H.264 MP4)**: [Watch / Download `orbit-escrow-v2-demo.mp4` (v2.0.0 Release)](https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp/releases/download/v2.0.0/orbit-escrow-v2-demo.mp4)

---

## Live Deployed Cockpit Screenshots (`1440×900` Production Captures)

### 1. Live Orbital Cockpit, Real-Time State Machine & Horizon Testnet Telemetry
![OrbitEscrow Live Orbital State Machine & Stellar Testnet Cockpit](./docs/screenshots/01_orbit_escrow_hero.png)

### 2. Three 1-Click Live Stellar Testnet Scenarios & Execution Telemetry Feed
![OrbitEscrow Live Testnet Scenarios — Multi-Milestone, x402 & Arbiter Split](./docs/screenshots/04_orbit_escrow_scenarios.png)

### 3. Live Verified Testnet Proof Ledger (`10 / 10` Horizon-Confirmed Transactions, Ledgers `#6,255,932` – `#6,255,943`)
![OrbitEscrow Live Verified Stellar Testnet Proof Ledger](./docs/screenshots/02_orbit_escrow_proof_tx.png)

### 4. Live Streamable HTTP MCP JSON-RPC 2.0 Console (`POST /mcp`, 6 Tools + 1-Click Claude/Cursor Config)
![OrbitEscrow Live Streamable HTTP MCP JSON-RPC 2.0 Verification](./docs/screenshots/03_orbit_escrow_mcp_architecture.png)

---

## Why OrbitEscrow on Stellar Layer 1?

When an autonomous AI orchestrator hires a specialized external AI worker agent (code security audit, research data synthesis, smart-contract review) over the open web:

- **Upfront payment** exposes the Client Agent to non-delivery or low-quality output.
- **Post-delivery invoicing** exposes the Worker Agent to non-payment.
- **Custodial escrow APIs** re-introduce counterparty risk, KYC friction, and 2–5% settlement fees that destroy `$0.50–$25` AI micro-task economics.

**Stellar Layer 1 solves every layer natively — zero custodial wallet, zero custom reentrancy attack surface, `~5s` deterministic SCP finality, and `0.00001 XLM` base operation fee:**

| Agentic Commerce Requirement | Native Stellar Layer-1 Primitive in OrbitEscrow |
| :--- | :--- |
| **Zero-Custodian Escrow** | `Operation.createClaimableBalance` locks XLM directly in Stellar ledger state |
| **Atomic Multi-Milestone Tranches** | Single Stellar L1 tx bundles N staggered `createClaimableBalance` ops (`10 + 15 XLM`) with deterministic `getClaimableBalanceId(i)` and one shared `Memo.hash` |
| **Trustless Expiry Clawback** | Dual time-bound `Claimant` predicates: Worker claims `absBefore(deadline)`; Client automatically reclaims `not(absBefore(deadline))` with zero Worker signature |
| **On-Chain Dispute Arbitration** | Single atomic Arbiter tx executes `claimClaimableBalance` + proportional `payment` split (e.g. `40%` Worker / `60%` Client refund) + `manageData("orbit_arb_<id>", verdictSha256)` + `Memo.hash` |
| **Immutable Deliverable Receipts** | Atomic settlement pairs `claimClaimableBalance` + `manageData("orbit_rcpt_<id>", deliverableSha256)` + `Memo.hash(deliverableSha256)` |
| **Autonomous `x402` Payment Gate** | Authentic `HTTP 402 Payment Required` (`WWW-Authenticate: x402-stellar` + `X-PAYMENT-REQUIRED`) unlocked via live Horizon verification of `X-STELLAR-ESCROW-TX` |
| **Institutional Agent Safety** | Native `Operation.setOptions` 2-of-2 multi-sig thresholds (Agent key + Human co-signer) |
| **Wallet & Agent Interoperability** | Standards-compliant **SEP-0007** (`web+stellar:pay` / `web+stellar:tx`) + **6-Tool Streamable HTTP MCP (`POST /mcp`)** |

---

## Protocol Flow Architecture

```mermaid
sequenceDiagram
    autonumber
    participant Client as Client AI Agent
    participant Worker as Worker AI Agent
    participant Arbiter as Arbiter AI Agent
    participant API as OrbitEscrow Worker / MCP
    participant Stellar as Stellar Testnet (Horizon L1)

    Client->>API: POST /api/x402/settle (no proof)
    API-->>Client: HTTP 402 Payment Required (X-PAYMENT-REQUIRED + SEP-0007 + Task SHA-256)

    Client->>API: POST /api/escrow/milestones (10 + 15 XLM, Arbiter, Task Spec)
    API->>Stellar: Single Atomic Tx: 2x createClaimableBalance + Memo.hash(Task SHA-256)
    Stellar-->>Client: txHash + deterministic Balance IDs (M1 & M2)

    Client->>API: POST /api/x402/settle (Header: X-STELLAR-ESCROW-TX)
    API->>Stellar: Verify Lock Tx live on Horizon
    Stellar-->>API: Confirmed Successful Tx + Memo.hash Match
    API-->>Client: HTTP 200 OK + SHA-256 Attestation

    alt Happy Milestone Delivery
        Worker->>API: POST /api/escrow/claim (balanceId, deliverablePayload)
        API->>Stellar: Atomic Tx: claimClaimableBalance + manageData(orbit_rcpt_*, sha256) + Memo.hash
        Stellar-->>Worker: XLM settled + Permanent on-chain SHA-256 receipt
    else Dispute Split / Clawback
        Arbiter->>API: POST /api/escrow/arbitrate (workerSharePct: 40, verdictReason)
        API->>Stellar: Atomic Tx: claim + 40% Worker Payment + 60% Client Refund + manageData(orbit_arb_*, verdictSha256)
        Stellar-->>Arbiter: Atomic split & immutable verdict confirmed
    else Deadline Expired (Unfulfilled)
        Client->>API: POST /api/escrow/reclaim (balanceId)
        API->>Stellar: claimClaimableBalance (after absBefore deadline)
        Stellar-->>Client: 100% XLM clawed back — zero Worker signature needed
    end
```

---

## Live Verified Stellar Testnet Proofs (10 Real On-Chain Transactions, `2026-12-15`)

All 10 protocol transactions below were executed live on **Stellar Testnet (`Test SDF Network ; September 2015`)** via `npm run test:live` and recorded in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) (**public keys & tx hashes ONLY — zero secret keys stored**). Every hash returns `HTTP 200` + `successful: true` directly on `horizon-testnet.stellar.org`.

### Live Testnet Agent Accounts
- **Client Agent (Hiring AI)**: [`GBNXAPCXTMIEJP65HS5RUE4L47H3DJLT7XBNSMVBPYF2E7TOKBK22KIW`](https://stellar.expert/explorer/testnet/account/GBNXAPCXTMIEJP65HS5RUE4L47H3DJLT7XBNSMVBPYF2E7TOKBK22KIW)
- **Worker Agent (Fulfillment AI)**: [`GDPTQNRH5PYQWFV4C5S2JLT2ECYLPYRQ3TFO4UU5TVVWHACYZXOB472F`](https://stellar.expert/explorer/testnet/account/GDPTQNRH5PYQWFV4C5S2JLT2ECYLPYRQ3TFO4UU5TVVWHACYZXOB472F)
- **Arbiter Agent (Dispute Resolver)**: [`GD2J3CHKRSPAWISJ655NNJEVRVMGXKL7U5F5QX3NH27E3PRGLRNURADX`](https://stellar.expert/explorer/testnet/account/GD2J3CHKRSPAWISJ655NNJEVRVMGXKL7U5F5QX3NH27E3PRGLRNURADX)

### On-Chain Transaction Ledger Proofs (`#6,255,932` – `#6,255,943`)

| Track | On-Chain Action | Amount | Ledger | Live Stellar Expert Proof |
| :--- | :--- | :---: | :---: | :--- |
| **Flow A · Happy + x402** | Lock Claimable Balance + SHA-256 `Memo.hash` (verified via x402 `402 -> 200`) | `25 XLM` | `#6255932` | [`1648c9c913d2…3e57f9`](https://stellar.expert/explorer/testnet/tx/1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9) |
| **Flow A · Happy + x402** | Atomic Claim + `manageData(orbit_rcpt_7cb3635d17c2)` + `Memo.hash` (`5s` finality, `300 stroops` total lifecycle fee) | `25 XLM` | `#6255933` | [`31a4ce2d0382…11dd8d`](https://stellar.expert/explorer/testnet/tx/31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d) |
| **Flow B · Multi-Milestone** | **Single Atomic L1 Tx** locking 2 staggered Claimable Balance tranches | `10 + 15 XLM` | `#6255934` | [`58ff4f851b7e…2bc6dd`](https://stellar.expert/explorer/testnet/tx/58ff4f851b7e9a22c80824e7792bd932f9218caebb897b2f0401c7b2d32bc6dd) |
| **Flow B · Multi-Milestone** | Milestone 1 Claim + `manageData(orbit_rcpt_d6a2b0dc34bd)` | `10 XLM` | `#6255935` | [`fe0b2adeebe1…b489da`](https://stellar.expert/explorer/testnet/tx/fe0b2adeebe1e70ede4823448ebaf19d00ca27826722942be2080f277cb489da) |
| **Flow B · Multi-Milestone** | Milestone 2 Claim + `manageData(orbit_rcpt_ad4ce7048e21)` | `15 XLM` | `#6255936` | [`4923452dd815…53fca5`](https://stellar.expert/explorer/testnet/tx/4923452dd815e1b76f36c106a52fd8b2d1f306ee85d717a6edb254616353fca5) |
| **Flow C · Arbiter Dispute** | Lock Arbiter-Guarded Claimable Balance (`Client + Worker + Arbiter` claimants) | `12 XLM` | `#6255937` | [`0aebc7e6a4a3…4d6bfb`](https://stellar.expert/explorer/testnet/tx/0aebc7e6a4a3d7699ca83bf11a477e07fd2170069b41fadbfdcd47fada4d6bfb) |
| **Flow C · Arbiter Dispute** | Atomic **40% Worker / 60% Client Split** + `manageData(orbit_arb_c64dc045bae7)` SHA-256 Verdict | `4.8 / 7.2 XLM` | `#6255938` | [`00f1a47d8da7…48fe00`](https://stellar.expert/explorer/testnet/tx/00f1a47d8da77339bc8116b60121f8857814d13e176bcca8ec873abe2648fe00) |
| **Flow D · Expiry Refund** | Lock Short-TTL Escrow (`12s` deadline; premature Client reclaim rejected `HTTP 409`) | `10 XLM` | `#6255939` | [`7925de62355d…dcc123`](https://stellar.expert/explorer/testnet/tx/7925de62355d9d1f737b91ccdbc7d0310a80594b4134f6c849260971eddcc123) |
| **Flow D · Expiry Refund** | Trustless **Client Expiry Reclaim** after deadline — zero Worker signature required | `10 XLM` | `#6255942` | [`dabd85cfa626…8ff9b3`](https://stellar.expert/explorer/testnet/tx/dabd85cfa6263e630d610943603f41fdb043078cc6741987443745e3898ff9b3) |
| **Flow E · L1 Multi-Sig** | Native Layer-1 **2-of-2 Multi-Sig** (`setOptions` Agent + Human Co-Signer `med=2, high=2`) | `Governance` | `#6255943` | [`78c02dcf478d…4e8b65`](https://stellar.expert/explorer/testnet/tx/78c02dcf478d2a17fca6f11ac6c0512f3c9a00fd070ea61e8ea05c1e6d4e8b65) |

---

## 60-Second Judge Walkthrough

1. **Open the Live Cockpit**: Visit [`https://orbit-escrow-stellar.thenthenthen.workers.dev`](https://orbit-escrow-stellar.thenthenthen.workers.dev). Observe the live Horizon Testnet Ledger ticker, `0.00001 XLM` fee telemetry, and animated **Orbital State Machine**.
2. **Run or Replay Any Live Scenario (`01 // Live Testnet Scenarios`)**:
   - Click **`Run Live on Testnet`** on **Autonomous AI Code Audit Milestone Escrow**, **Multi-Agent Research Data Settlement (x402 + SEP-0007)**, or **Dispute Arbitration & Trustless Clawback** to execute real Ed25519-signed Stellar Testnet transactions live — or click **`Replay Verified Proof`** for instant live Horizon-audited telemetry.
3. **Verify All 10 On-Chain Proofs (`02 // Verified Testnet Proof Ledger`)**: Click **`Verify All Live on Horizon`** to live-query `horizon-testnet.stellar.org` for all 10 protocol transactions and click any `Stellar Expert ↗` link.
4. **Inspect & Call MCP Live (`04 // Inspector` & `05 // Streamable HTTP MCP Console`)**: Verify cryptographic `Memo.hash` + `ManageData` receipts, run any of the **6 MCP JSON-RPC 2.0 tools** live, and copy the ready-to-paste **Claude Desktop / Cursor** MCP config in 1 click.

---

## Local Quick Start & CLI

```bash
# Install dependencies (Node.js >= 20, zero API keys or paid RPC required)
npm install

# Fast unit + HTTP + x402 + 6-tool MCP contract verification (<2s)
npm test

# Full LIVE Stellar Testnet E2E (executes all 5 flows & updates LIVE_TESTNET_PROOF.json)
npm run test:live

# Start local Node.js workbench on http://127.0.0.1:8787
npm run dev:node

# Verify Cloudflare Workers bundle compatibility
npm run deploy:dry
```

### Terminal CLI Examples
```bash
node src/cli.js status
node src/cli.js inspect-tx 31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d
node src/cli.js audit 1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9 31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d
node src/cli.js x402 GDPTQNRH5PYQWFV4C5S2JLT2ECYLPYRQ3TFO4UU5TVVWHACYZXOB472F 25 "DeFi Risk Telemetry Dataset"
```

---

## REST API & Streamable HTTP MCP (`POST /mcp`) Reference

### REST Endpoints
| Method & Route | Description |
| :--- | :--- |
| `GET /` | Live Stellar Agent Escrow Cockpit (Orbital State Machine, Scenarios, Proof Ledger, Workbench, Inspector, MCP Console) |
| `GET /api/health` | Service metadata, all REST routes, and 6 MCP tool names |
| `GET /api/network` | Live Stellar Horizon Testnet ledger height, close timestamp, and base fee |
| `GET /api/proof` | Returns the latest verified public-only Testnet proof tracks |
| `POST /api/testnet/faucet` | Generates fresh Ed25519 keypair & funds live via `friendbot.stellar.org` |
| `POST /api/escrow/create` | Locks a time-bound `Claimable Balance` + `Memo.hash` + optional Arbiter claimant |
| `POST /api/escrow/milestones` | Bundles 2–5 staggered `Claimable Balance` milestone tranches in **one atomic Stellar L1 tx** |
| `POST /api/escrow/claim` | Atomic `claimClaimableBalance` + `manageData(orbit_rcpt_*)` + `Memo.hash` |
| `POST /api/escrow/reclaim` | Trustless Client expiry reclaim after ledger close passes deadline |
| `POST /api/escrow/arbitrate` | Atomic Arbiter dispute claim + proportional Worker/Client split + `manageData(orbit_arb_*)` verdict |
| `GET /api/x402/challenge` | Issues authentic `HTTP 402 Payment Required` (`WWW-Authenticate: x402-stellar`, `X-PAYMENT-REQUIRED`, SEP-0007 URI) |
| `POST /api/x402/settle` | Returns `HTTP 402` without proof; verifies `X-STELLAR-ESCROW-TX` live on Horizon to return `HTTP 200` attestation |
| `GET /api/audit` | Full live Horizon cross-tx escrow lifecycle audit (`?createTx=...&settlementTx=...&balanceId=...`) |
| `POST /api/multisig/configure` | Configures native Layer-1 2-of-2 multi-sig thresholds via `Operation.setOptions` |
| `GET /api/inspect` | Live Horizon inspector (`?account=G...`, `?tx=<64-hex>[&deliverable=...]`, or `?balanceId=<72-hex>`) |
| `GET /api/sep7` | Generates SEP-0007 `web+stellar:pay` URI bound to `MEMO_HASH` |

### Streamable HTTP MCP Server (`POST /mcp` & `GET /mcp`)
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
| `stellar_inspect_account` | Live Horizon balance, active Claimable Balances, multi-sig signers/thresholds, `orbit_rcpt_*` & `orbit_arb_*` entries |
| `stellar_inspect_escrow_balance` | Live Claimable Balance status (`UNCLAIMED` vs `CLAIMED_OR_NOT_FOUND`), amount, sponsor, and decoded time predicates |
| `stellar_verify_receipt_tx` | Cryptographically verifies `deliverableText` or `expectedTaskHash` against live on-chain `Memo.hash` and `ManageData` |
| `stellar_build_sep7_escrow_uri` | Builds standards-compliant SEP-0007 `web+stellar:pay` URI with `MEMO_HASH` |
| `stellar_x402_challenge` | Generates a `x402-stellar-v1` HTTP 402 agent escrow challenge payload + `X-PAYMENT-REQUIRED` header + SEP-0007 URI |
| `stellar_audit_escrow_lifecycle` | Cross-verifies Lock + Settlement/Arbitration/Refund txs on Horizon, returning state machine trace, stroops fees & ledger latency |

---

## Security & Custody Guarantees
- **Zero hardcoded private keys or secrets** anywhere in source code, `LIVE_TESTNET_PROOF.json`, or documentation (enforced by automated regex leak assertions in `tests/verify_all.mjs`).
- **Zero server-side key storage**: Ephemeral Testnet session keys exist exclusively in caller/browser memory and are never persisted.
- **Ledger-synced timebounds**: Deadlines and tx `timebounds` synchronize directly against live Horizon ledger close timestamps.
- **Strict native XLM & stroop-accurate `x402` verification**: `POST /api/x402/settle` rejects non-native custom-asset spoofing, sums multi-milestone `create_claimable_balance` tranches in exact integer stroops, and fails closed (`HTTP 402`) on unverified amounts or deliverable hash mismatches.
- **On-chain Arbiter & Multi-Sig safeguards**: `/api/escrow/arbitrate` verifies that `clientPublicKey` and `workerPublicKey` match the disputed balance's on-chain sponsor/claimants before splitting funds; `/api/multisig/configure` restricts thresholds to `[0, 2]` to prevent irreversible 2-key account lockout; outbound Horizon calls enforce origin allow-lists and request timeouts.

---

**Built by Webin Studio** (`webinstudio-plugins` · `support@webinstudio.co.kr`) · MIT License
