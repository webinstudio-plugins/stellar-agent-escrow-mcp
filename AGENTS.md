# AGENTS.md — OrbitEscrow (Stellar Hacks: Full Orbit)

Quickstart guide for judges and autonomous AI agents cloning, running, and verifying **OrbitEscrow** on **Stellar Testnet**.

## 1. Prerequisites
- Node.js `>= 20.0.0` (tested on Node 20/22/24)
- Zero API keys or secrets required for local or live Stellar Testnet runs (all environment variables are public Stellar Testnet defaults; see `.env.example`).

## 2. Environment Variables (Optional — Safe Public Defaults Included)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8787` | Local Node HTTP workbench port (`npm run dev:node`) |
| `STELLAR_NETWORK` | `testnet` | Target Stellar network (`testnet`) |
| `STELLAR_HORIZON_URL` | `https://horizon-testnet.stellar.org` | Horizon RPC endpoint |
| `STELLAR_FRIENDBOT_URL` | `https://friendbot.stellar.org` | Friendbot Testnet faucet |
| `STELLAR_EXPERT_BASE_URL` | `https://stellar.expert/explorer/testnet` | Explorer link base |

## 3. One-Command Demo Start
```bash
npm install && npm run dev:node
```
Then open `http://localhost:8787` (or use the live Cloudflare Workers deployment at `https://orbit-escrow-stellar.thenthenthen.workers.dev`).

## 4. Verification Commands
- **Unit + HTTP + x402 + 6-Tool MCP Contract Tests (zero network, <2s):**
  ```bash
  npm test
  ```
- **End-to-End Live Stellar Testnet Verification (executes all 5 live on-chain flows: Happy Path + x402, Single-Tx 2-Milestone Tranches, On-Chain Arbiter 40/60 Split Verdict, Short-TTL Expiry Refund, and 2-of-2 L1 Multi-Sig):**
  ```bash
  npm run test:live
  ```
- **Cloudflare Workers Bundle Dry-Run:**
  ```bash
  npm run deploy:dry
  ```

## 5. Streamable HTTP MCP Endpoint (`POST /mcp`)
Live endpoint: `https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp`

Exposed verification & protocol tools (6 tools):
1. `stellar_inspect_account` — inspects balances, thresholds, signers, `orbit_rcpt_*` receipts, and `orbit_arb_*` arbitration verdicts on Horizon.
2. `stellar_inspect_escrow_balance` — inspects a 72-char Claimable Balance ID, asset, amount, and time-bound claimant predicates.
3. `stellar_verify_receipt_tx` — verifies a settlement/arbitration tx hash on Horizon and checks SHA-256 `Memo.hash` + `ManageData` integrity.
4. `stellar_build_sep7_escrow_uri` — builds standards-compliant SEP-0007 `web+stellar:pay` URIs with `MEMO_HASH`.
5. `stellar_x402_challenge` — generates a `x402-stellar-v1` HTTP 402 agent payment challenge with `X-PAYMENT-REQUIRED` header and SEP-0007 URI.
6. `stellar_audit_escrow_lifecycle` — cross-verifies Lock + Settlement/Arbitration/Refund txs on Horizon, returning state machine path, stroops fees, and ledger latency.

## 6. Verified Live Stellar Testnet Proofs
All 10 on-chain proofs across all 5 protocol tracks (Ledgers `#6,255,932` – `#6,255,943`) are documented in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) and [`DORAHACKS_SUBMISSION.md`](./DORAHACKS_SUBMISSION.md).

## 7. Scope & Honesty Note
- **What runs live today:** All Stellar Layer-1 escrow flows (Friendbot provisioning, single & atomic multi-milestone Claimable Balances, time-bound dual predicates, atomic Claim + `ManageData` receipts, atomic Arbiter dispute splits/clawbacks, expiry reclaim, 2-of-2 multi-sig, live `x402` HTTP 402->200 verification, SEP-0007 URIs, live Cloudflare Workers Orbital Cockpit, and all 6 Streamable HTTP MCP tools) execute live against Stellar Testnet (`https://horizon-testnet.stellar.org`).
- **Not mocked:** Zero fake transaction hashes or mocked balances — every proof links directly to `stellar.expert/explorer/testnet` and passes live Horizon checks.
- **Current boundary:** Configured strictly for Stellar Testnet for judge safety; switching to Mainnet requires explicit funded mainnet keys and `STELLAR_NETWORK=public`.
