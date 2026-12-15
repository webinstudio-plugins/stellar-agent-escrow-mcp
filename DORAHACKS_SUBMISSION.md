# DoraHacks Submission Dossier — Stellar Hacks: Full Orbit (`BUIDL #54548`)

- **Project Name**: **OrbitEscrow** — Zero-Custodian AI Agent Escrow, Multi-Milestone Settlement & x402 Protocol on Stellar Layer 1
- **Hackathon**: Stellar Hacks: Full Orbit (Stellar Development Foundation on DoraHacks)
- **Builder / Organization**: Webin Studio (`webinstudio-plugins` · `support@webinstudio.co.kr`)
- **Live Interactive Cockpit**: `https://orbit-escrow-stellar.thenthenthen.workers.dev`
- **Live Streamable HTTP MCP Endpoint (6 Tools)**: `https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp`
- **GitHub Repository**: `https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp`
- **1080p Full HD Demo Walkthrough Video (`63.8s`, H.264 MP4, `HTTP 200`)**: `https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp/releases/download/v2.0.0/orbit-escrow-v2-demo.mp4`
- **Network**: Stellar Testnet (`Test SDF Network ; September 2015`, Horizon `https://horizon-testnet.stellar.org`, Friendbot `https://friendbot.stellar.org`)

---

## 1. Elevator Pitch
**OrbitEscrow** eliminates counterparty risk in autonomous AI-to-AI commerce using **native Stellar Layer-1 primitives** — time-bound **Claimable Balances**, **single-transaction atomic Multi-Milestone tranches**, **atomic on-chain Arbiter dispute splits/clawbacks (`orbit_arb_*`)**, **SHA-256 `Memo.hash` + `ManageData` deliverable receipts (`orbit_rcpt_*`)**, an authentic **Stellar `x402` (`HTTP 402 Payment Required`) agent commerce gate**, **2-of-2 Layer-1 multi-sig**, **SEP-0007 URIs**, and a **6-tool Streamable HTTP MCP server** — settling in `~5 seconds` at `0.00001 XLM` per operation with zero custodian risk.

---

## 2. What Makes OrbitEscrow Distinctly Built for Stellar Layer 1
Instead of recreating basic custody logic in complex smart contracts prone to reentrancy and high gas fees, **OrbitEscrow** exploits capabilities unique to **Stellar Layer 1**:

1. **Zero-Custodian Time-Bound Escrow (`createClaimableBalance`)**: Escrowed XLM lives directly in Stellar ledger state with dual `Claimant` predicates — Worker claims `absBefore(deadline)`; Client automatically reclaims `not(absBefore(deadline))` if unfulfilled, with zero Worker signature required.
2. **Single-Transaction Atomic Multi-Milestone Tranches (`/api/escrow/milestones`)**: Bundles 2–5 staggered `Claimable Balance` milestone tranches (`10 XLM` M1 + `15 XLM` M2) in **one atomic Stellar Layer-1 transaction** with deterministic `tx.getClaimableBalanceId(i)` and shared SHA-256 `Memo.hash` task binding.
3. **Atomic On-Chain Dispute Arbitration & Clawback (`/api/escrow/arbitrate`)**: When an escrow includes an Arbiter claimant, disputes resolve in a **single atomic Stellar transaction**: `claimClaimableBalance` + proportional `payment` split (e.g., `40%` Worker / `60%` Client clawback) + immutable `manageData("orbit_arb_<12>", verdictSha256)` + `Memo.hash(verdictSha256)`.
4. **Native Stellar `x402` Agent Commerce Gate (`/api/x402/challenge` & `/api/x402/settle`)**: Unpaid agent requests receive authentic `HTTP 402 Payment Required` with `WWW-Authenticate: x402-stellar`, `X-PAYMENT-REQUIRED`, and SEP-0007 URI; retrying with `X-STELLAR-ESCROW-TX` verifies the real transaction live on Horizon and returns `HTTP 200 OK` + SHA-256 attestation.
5. **6-Tool Streamable HTTP MCP Server (`POST /mcp`)**: Claude Desktop, Cursor, and autonomous agents directly call `stellar_inspect_account`, `stellar_inspect_escrow_balance`, `stellar_verify_receipt_tx`, `stellar_build_sep7_escrow_uri`, `stellar_x402_challenge`, and `stellar_audit_escrow_lifecycle`.
6. **Institutional Safety (`setOptions` 2-of-2 Multi-Sig)**: Native Layer-1 Agent + Human Co-Signer governance thresholds.

---

## 3. Live On-Chain Verification Proofs (`2026-12-15`, Ledgers `#6,255,932` – `#6,255,943`)
All 10 transactions below were executed live on Stellar Testnet via `npm run test:live` and recorded in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) (public keys & tx hashes only — zero secret seeds). Every hash is live-verified on `horizon-testnet.stellar.org` (`HTTP 200`, `successful: true`):

1. **Flow A — Happy-Path 25 XLM Escrow + Live `x402` (`402 -> 200`) + Atomic `ManageData` Receipt**:
   - **Lock Escrow Tx** (`#6255932`): https://stellar.expert/explorer/testnet/tx/1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9
   - **Atomic Claim + `orbit_rcpt_7cb3635d17c2` Tx** (`#6255933`): https://stellar.expert/explorer/testnet/tx/31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d
   - **Lifecycle Telemetry**: `5s` elapsed (`1` ledger delta), `300 stroops` (`0.00003 XLM`) total fee, `x402` attestation `ab7d955123b7059210eb079e5c3eebd78c6b5ccc88640468a0c919a466071dea`, MCP `stellar_audit_escrow_lifecycle` = `CREATED -> FUNDED -> MILESTONE_VERIFIED -> RELEASED`.
2. **Flow B — Single-Tx Atomic 2-Milestone Tranches (`10 XLM + 15 XLM = 25 XLM`)**:
   - **Atomic 2-Tranche Lock Tx** (`#6255934`): https://stellar.expert/explorer/testnet/tx/58ff4f851b7e9a22c80824e7792bd932f9218caebb897b2f0401c7b2d32bc6dd
   - **Milestone 1 Claim (10 XLM, `orbit_rcpt_d6a2b0dc34bd`)** (`#6255935`): https://stellar.expert/explorer/testnet/tx/fe0b2adeebe1e70ede4823448ebaf19d00ca27826722942be2080f277cb489da
   - **Milestone 2 Claim (15 XLM, `orbit_rcpt_ad4ce7048e21`)** (`#6255936`): https://stellar.expert/explorer/testnet/tx/4923452dd815e1b76f36c106a52fd8b2d1f306ee85d717a6edb254616353fca5
3. **Flow C — On-Chain Arbiter Dispute Resolution (`12 XLM` -> `40%` Worker / `60%` Client Clawback)**:
   - **Arbiter-Guarded Lock Tx** (`#6255937`): https://stellar.expert/explorer/testnet/tx/0aebc7e6a4a3d7699ca83bf11a477e07fd2170069b41fadbfdcd47fada4d6bfb
   - **Atomic 4.8 / 7.2 XLM Split + `orbit_arb_c64dc045bae7` Verdict Tx** (`#6255938`): https://stellar.expert/explorer/testnet/tx/00f1a47d8da77339bc8116b60121f8857814d13e176bcca8ec873abe2648fe00
4. **Flow D — Trustless Expiry Refund Clawback (`10 XLM`, `12s` TTL)**:
   - **Short-TTL Lock Tx** (`#6255939`): https://stellar.expert/explorer/testnet/tx/7925de62355d9d1f737b91ccdbc7d0310a80594b4134f6c849260971eddcc123
   - Premature Client reclaim before expiry blocked (`HTTP 409` — predicate locked).
   - **Automatic Client Reclaim Tx** (`#6255942`): https://stellar.expert/explorer/testnet/tx/dabd85cfa6263e630d610943603f41fdb043078cc6741987443745e3898ff9b3
5. **Flow E — Native Layer-1 2-of-2 Multi-Sig Governance (`setOptions`)**:
   - **Set Multi-Sig Thresholds Tx** (`#6255943`): https://stellar.expert/explorer/testnet/tx/78c02dcf478d2a17fca6f11ac6c0512f3c9a00fd070ea61e8ea05c1e6d4e8b65

---

## 4. 60-Second Interactive Judge Walkthrough
1. Open [`https://orbit-escrow-stellar.thenthenthen.workers.dev`](https://orbit-escrow-stellar.thenthenthen.workers.dev) — live Horizon Testnet Ledger ticker & Orbital State Machine boot immediately.
2. In **`01 // Live Testnet Scenarios`**, click **`Run Live on Testnet`** (or **`Replay Verified Proof`**) on any of the 3 scenarios (Code Audit Milestones, Research Data x402 + SEP-0007, Dispute Arbitration & Clawback) and watch the live Orbital State Machine and Execution Telemetry update in real time with clickable `stellar.expert` hashes.
3. In **`02 // Verified Testnet Proof Ledger`**, click **`Verify All Live on Horizon`** to confirm all `10 / 10` on-chain proofs directly against `horizon-testnet.stellar.org`.
4. In **`05 // Streamable HTTP MCP Console`**, run any of the **6 MCP JSON-RPC 2.0 tools** live and copy the 1-click Claude Desktop / Cursor MCP config.

---

## 5. Visual Proof Gallery (Raw GitHub & Release Assets Verified `HTTP 200`)
- **1080p Full HD Judge Walkthrough Video (`63.8s`, `1920×1080`, `30fps` H.264 MP4)**: `https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp/releases/download/v2.0.0/orbit-escrow-v2-demo.mp4`
- Hero & Orbital State Machine: `https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/01_orbit_escrow_hero.png`
- 3 Live Testnet Scenarios & Telemetry: `https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/04_orbit_escrow_scenarios.png`
- Verified 10-Tx Proof Ledger: `https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/02_orbit_escrow_proof_tx.png`
- 6-Tool Streamable HTTP MCP Console: `https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/03_orbit_escrow_mcp_architecture.png`
