# AGENTS.md — OrbitEscrow (Stellar Hacks: Full Orbit)

Quickstart guide for judges and AI agents cloning, running, and verifying **OrbitEscrow** on **Stellar Testnet**.

## 1. Prerequisites
- Node.js `>= 20.0.0` (tested on Node 20/22)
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
- **Unit + MCP Contract + Offline Crypto Tests (zero network, <2s):**
  ```bash
  npm test
  ```
- **End-to-End Live Stellar Testnet Verification (provisions fresh Friendbot keypairs, locks 25 XLM Claimable Balance, atomically claims with `ManageData` + `Memo.hash` receipt, proves trustless expiry refund, configures 2-of-2 L1 Multi-Sig, and verifies via `POST /mcp`):**
  ```bash
  npm run test:live
  ```
- **Cloudflare Workers Bundle Dry-Run:**
  ```bash
  npm run deploy:dry
  ```

## 5. Streamable HTTP MCP Endpoint (`POST /mcp`)
Live endpoint: `https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp`

Exposed read-only verification tools:
1. `stellar_inspect_account` — inspects balances, thresholds, signers, and `orbit_rcpt_*` ManageData keys on Horizon.
2. `stellar_inspect_escrow_balance` — inspects a 72-char Claimable Balance ID, asset, amount, and time-bound claimant predicates.
3. `stellar_verify_receipt_tx` — verifies a settlement transaction hash on Horizon and checks SHA-256 `Memo.hash` + `ManageData` receipt integrity.
4. `stellar_build_sep7_escrow_uri` — builds standards-compliant SEP-0007 `web+stellar:pay` / `web+stellar:tx` URIs with `MEMO_HASH`.

## 6. Verified Live Stellar Testnet Proofs
All 5 on-chain proofs (Happy-Path Lock, Atomic Claim + ManageData Receipt, Short-TTL Expiry Lock, Trustless Client Reclaim, and 2-of-2 Layer-1 Multi-Sig) are documented in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) and [`DORAHACKS_SUBMISSION.md`](./DORAHACKS_SUBMISSION.md).

## 7. Scope & Honesty Note
- **What runs live today:** All Stellar Layer-1 escrow flows (Friendbot funding, Claimable Balances, time-bound dual predicates, atomic Claim + `ManageData` + `Memo.hash` settlement, expiry reclaim, 2-of-2 multi-sig, SEP-0007 URIs, live Cloudflare Workers web workbench, and all 4 Streamable HTTP MCP tools) run live against Stellar Testnet (`https://horizon-testnet.stellar.org`).
- **Not mocked:** Zero fake transaction hashes or mocked balances — every proof links directly to `stellar.expert/explorer/testnet`.
- **Current boundary:** Configured strictly for Stellar Testnet for judge safety; switching to Mainnet requires explicit funded mainnet keys and `STELLAR_NETWORK=public`.
