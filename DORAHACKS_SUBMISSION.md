# DoraHacks Submission Dossier: Stellar Hacks Full Orbit (`BUIDL #54548`)

- Project Name: OrbitEscrow (Zero-Custodian AI Agent Escrow, Multi-Milestone Settlement & x402 Protocol on Stellar Layer 1)
- Hackathon: Stellar Hacks: Full Orbit (Stellar Development Foundation on DoraHacks)
- Builder / Organization: Webin Studio (`webinstudio-plugins` · `support@webinstudio.co.kr`)
- Live Interactive Cockpit: https://orbit-escrow-stellar.thenthenthen.workers.dev
- Live Streamable HTTP MCP Endpoint (6 Tools): https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp
- GitHub Repository: https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp
- 1080p Full HD Demo Walkthrough Video (`63.8s`, H.264 MP4, `HTTP 200`): https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp/releases/download/v2.0.0/orbit-escrow-v2-demo.mp4
- Network: Stellar Testnet (`Test SDF Network ; September 2015`)
- Stellar Horizon Testnet API: https://horizon-testnet.stellar.org
- Stellar Friendbot Testnet Faucet: https://friendbot.stellar.org

## 1. Elevator pitch

OrbitEscrow removes counterparty risk from autonomous AI-to-AI commerce using native Stellar Layer-1 primitives: time-bound Claimable Balances, single-transaction atomic Multi-Milestone tranches, atomic on-chain Arbiter dispute splits and clawbacks (`orbit_arb_*`), SHA-256 `Memo.hash` and `ManageData` deliverable receipts (`orbit_rcpt_*`), a Stellar `x402` (`HTTP 402 Payment Required`) agent commerce gate, 2-of-2 Layer-1 multi-sig, SEP-0007 URIs, and a 6-tool Streamable HTTP MCP server. Transactions settle in about 5 seconds at `0.00001 XLM` per operation without a custodial wallet.

## 2. Built directly for Stellar Layer 1

OrbitEscrow implements each escrow step using native Stellar Layer-1 operations instead of custom smart-contract custody:

1. Zero-custodian time-bound escrow (`createClaimableBalance`): escrowed XLM stays in Stellar ledger state with dual `Claimant` predicates. The Worker can claim under `absBefore(deadline)`, and the Client automatically reclaims under `not(absBefore(deadline))` if work is unfulfilled, with no Worker signature needed.
2. Single-transaction atomic multi-milestone tranches (`/api/escrow/milestones`): bundles 2 to 5 staggered `Claimable Balance` tranches (`10 XLM` M1 + `15 XLM` M2) inside one atomic Stellar Layer-1 transaction with deterministic `tx.getClaimableBalanceId(i)` and a shared SHA-256 `Memo.hash` task commitment.
3. Atomic on-chain dispute arbitration and clawback (`/api/escrow/arbitrate`): when an escrow registers an Arbiter claimant, disputes settle in one atomic transaction combining `claimClaimableBalance`, proportional `payment` split (such as `40%` Worker / `60%` Client clawback), `manageData("orbit_arb_<12>", verdictSha256)`, and `Memo.hash(verdictSha256)`.
4. Native Stellar `x402` agent commerce gate (`/api/x402/challenge` and `/api/x402/settle`): unpaid agent requests receive `HTTP 402 Payment Required` with `WWW-Authenticate: x402-stellar`, `X-PAYMENT-REQUIRED`, and a SEP-0007 URI. Retrying with `X-STELLAR-ESCROW-TX` verifies the native XLM escrow or multi-milestone lock live on Horizon and returns `HTTP 200 OK` plus a SHA-256 attestation.
5. 6-tool Streamable HTTP MCP server (`POST /mcp`): Claude Desktop, Cursor, and autonomous agents can call `stellar_inspect_account`, `stellar_inspect_escrow_balance`, `stellar_verify_receipt_tx`, `stellar_build_sep7_escrow_uri`, `stellar_x402_challenge`, and `stellar_audit_escrow_lifecycle`.
6. Institutional safety (`setOptions` 2-of-2 multi-sig): native Layer-1 Agent plus Human co-signer governance thresholds with lockout prevention (`medThreshold`, `highThreshold` validated against total key weight).

## 3. Live on-chain verification proofs (Ledgers `#6,255,932` to `#6,255,943`)

All 10 transactions below were executed live on Stellar Testnet via `npm run test:live`, recorded in [`LIVE_TESTNET_PROOF.json`](./LIVE_TESTNET_PROOF.json) (public keys and transaction hashes only, zero secret seeds), and re-verified `10 / 10` (`HTTP 200`, `successful: true`) on `horizon-testnet.stellar.org` on `2026-12-18`:

1. Flow A: Happy-path 25 XLM escrow + live `x402` (`402 -> 200`) + atomic `ManageData` receipt
   - Lock Escrow Tx (`#6255932`): https://stellar.expert/explorer/testnet/tx/1648c9c913d24d122496dc08a20d2c302374208f69cdcf5d747e17b5043e57f9
   - Atomic Claim + `orbit_rcpt_7cb3635d17c2` Tx (`#6255933`): https://stellar.expert/explorer/testnet/tx/31a4ce2d03820184dc086e9938f0962329bc348de97d2b9cee247230fc11dd8d
   - Lifecycle telemetry: `5s` elapsed (`1` ledger delta), `300 stroops` (`0.00003 XLM`) total fee, `x402` attestation `ab7d955123b7059210eb079e5c3eebd78c6b5ccc88640468a0c919a466071dea`, MCP `stellar_audit_escrow_lifecycle` = `CREATED -> FUNDED -> MILESTONE_VERIFIED -> RELEASED`.
2. Flow B: Single-tx atomic 2-milestone tranches (`10 XLM + 15 XLM = 25 XLM`)
   - Atomic 2-Tranche Lock Tx (`#6255934`): https://stellar.expert/explorer/testnet/tx/58ff4f851b7e9a22c80824e7792bd932f9218caebb897b2f0401c7b2d32bc6dd
   - Milestone 1 Claim (10 XLM, `orbit_rcpt_d6a2b0dc34bd`) (`#6255935`): https://stellar.expert/explorer/testnet/tx/fe0b2adeebe1e70ede4823448ebaf19d00ca27826722942be2080f277cb489da
   - Milestone 2 Claim (15 XLM, `orbit_rcpt_ad4ce7048e21`) (`#6255936`): https://stellar.expert/explorer/testnet/tx/4923452dd815e1b76f36c106a52fd8b2d1f306ee85d717a6edb254616353fca5
3. Flow C: On-chain arbiter dispute resolution (`12 XLM` -> `40%` Worker / `60%` Client clawback)
   - Arbiter-Guarded Lock Tx (`#6255937`): https://stellar.expert/explorer/testnet/tx/0aebc7e6a4a3d7699ca83bf11a477e07fd2170069b41fadbfdcd47fada4d6bfb
   - Atomic 4.8 / 7.2 XLM Split + `orbit_arb_c64dc045bae7` Verdict Tx (`#6255938`): https://stellar.expert/explorer/testnet/tx/00f1a47d8da77339bc8116b60121f8857814d13e176bcca8ec873abe2648fe00
4. Flow D: Trustless expiry refund clawback (`10 XLM`, `12s` TTL)
   - Short-TTL Lock Tx (`#6255939`): https://stellar.expert/explorer/testnet/tx/7925de62355d9d1f737b91ccdbc7d0310a80594b4134f6c849260971eddcc123
   - Premature Client reclaim before expiry blocked (`HTTP 409`, predicate locked).
   - Automatic Client Reclaim Tx (`#6255942`): https://stellar.expert/explorer/testnet/tx/dabd85cfa6263e630d610943603f41fdb043078cc6741987443745e3898ff9b3
5. Flow E: Native Layer-1 2-of-2 multi-sig governance (`setOptions`)
   - Set Multi-Sig Thresholds Tx (`#6255943`): https://stellar.expert/explorer/testnet/tx/78c02dcf478d2a17fca6f11ac6c0512f3c9a00fd070ea61e8ea05c1e6d4e8b65

## 4. 60-second interactive judge walkthrough

1. Open https://orbit-escrow-stellar.thenthenthen.workers.dev to load the live Horizon Testnet ledger ticker and Orbital State Machine.
2. In `01 // Live Testnet Scenarios`, click `Run Live on Testnet` (or `Replay Verified Proof`) on any of the 3 scenarios (Code Audit Milestones, Research Data x402 + SEP-0007, Dispute Arbitration & Clawback) and follow the live state machine and clickable `stellar.expert` transaction hashes.
3. In `02 // Verified Testnet Proof Ledger`, click `Verify All Live on Horizon` to confirm all `10 / 10` on-chain proofs directly against `horizon-testnet.stellar.org`.
4. In `05 // Streamable HTTP MCP Console`, run any of the 6 MCP JSON-RPC 2.0 tools live and copy the Claude Desktop / Cursor MCP config.

## 5. Visual proof gallery (raw GitHub & release assets verified `HTTP 200`)

- 1080p Full HD Judge Walkthrough Video (`63.8s`, `1920x1080`, `30fps` H.264 MP4):
  https://github.com/webinstudio-plugins/stellar-agent-escrow-mcp/releases/download/v2.0.0/orbit-escrow-v2-demo.mp4
- Hero & Orbital State Machine:
  https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/01_orbit_escrow_hero.png
- 3 Live Testnet Scenarios & Telemetry:
  https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/04_orbit_escrow_scenarios.png
- Verified 10-Tx Proof Ledger:
  https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/02_orbit_escrow_proof_tx.png
- 6-Tool Streamable HTTP MCP Console:
  https://raw.githubusercontent.com/webinstudio-plugins/stellar-agent-escrow-mcp/main/docs/screenshots/03_orbit_escrow_mcp_architecture.png
