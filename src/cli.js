#!/usr/bin/env node
/**
 * OrbitEscrow CLI — Direct Stellar Testnet Layer-1 Escrow Operations
 * Usage:
 *   node src/cli.js status
 *   node src/cli.js faucet [role]
 *   node src/cli.js inspect-account <G...>
 *   node src/cli.js inspect-balance <72-hex-balance-id>
 *   node src/cli.js inspect-tx <64-hex-tx-hash> [deliverableText]
 *   node src/cli.js sep7 <G...> <amountXlm> <taskSpecText>
 */

import {
  auditEscrowLifecycle,
  buildSep7EscrowUri,
  buildX402Challenge,
  claimTaskEscrow,
  createTaskEscrow,
  getHorizonLedgerInfo,
  inspectAccount,
  inspectAndVerifyTransaction,
  inspectClaimableBalance,
  provisionAgentAccount,
  reclaimExpiredEscrow,
  sha256Hex,
} from "./stellar_escrow.js";

async function main() {
  const [cmd, ...args] = process.argv.slice(2);

  if (!cmd || cmd === "help" || cmd === "--help") {
    console.log(`OrbitEscrow CLI (Webin Studio — Stellar Testnet Layer 1)

Commands:
  status                                          Fetch latest Stellar Testnet ledger height & fee
  faucet [role]                                   Create & fund a live Testnet keypair via Friendbot
  escrow-create <clientS> <workerG> <xlm> <spec> [ttlSec]
                                                  Lock XLM Claimable Balance with SHA-256 Memo & expiry predicate
  escrow-claim <workerS> <balanceId> <deliverable>
                                                  Claim balance + anchor SHA-256 receipt via ManageData
  escrow-reclaim <clientS> <balanceId>            Reclaim expired escrow back to Client Agent
  inspect-account <G...>                          Inspect live Horizon account, balances & orbit_rcpt_* entries
  inspect-balance <balanceId>                     Inspect Claimable Balance & decoded time-bound predicates
  inspect-tx <txHash> [deliverableText]           Inspect transaction & verify SHA-256 deliverable integrity
  audit <createTx> <settlementTx> [balanceId]     Full live Horizon lifecycle audit across lock + settlement txs
  x402 <workerG> <xlm> [taskSpecText]             Generate Stellar x402 HTTP 402 payment challenge payload
  sep7 <workerG> <xlm> <taskSpecText>             Generate SEP-0007 web+stellar:pay URI with MEMO_HASH
`);
    return;
  }

  let out;
  switch (cmd) {
    case "status":
      out = await getHorizonLedgerInfo();
      break;
    case "faucet":
      out = await provisionAgentAccount({ role: args[0] || "cli-agent" });
      break;
    case "escrow-create":
      out = await createTaskEscrow({
        clientSecret: args[0],
        workerPublicKey: args[1],
        amountXlm: args[2],
        taskSpec: args[3],
        deadlineSeconds: args[4] ? Number(args[4]) : 3600,
      });
      break;
    case "escrow-claim":
      out = await claimTaskEscrow({
        workerSecret: args[0],
        claimableBalanceId: args[1],
        deliverablePayload: args[2],
      });
      break;
    case "escrow-reclaim":
      out = await reclaimExpiredEscrow({
        clientSecret: args[0],
        claimableBalanceId: args[1],
      });
      break;
    case "inspect-account":
      out = await inspectAccount(args[0]);
      break;
    case "inspect-balance":
      out = await inspectClaimableBalance(args[0]);
      break;
    case "inspect-tx":
      out = await inspectAndVerifyTransaction(args[0], {
        deliverablePayload: args[1] ?? null,
      });
      break;
    case "audit":
      out = await auditEscrowLifecycle({
        createTxHash: args[0] || null,
        settlementTxHash: args[1] || null,
        claimableBalanceId: args[2] || null,
      });
      break;
    case "x402":
      out = await buildX402Challenge({
        destination: args[0],
        amountXlm: args[1] || "25",
        taskSpec: args[2] || "OrbitEscrow CLI Agent Task",
      });
      break;
    case "sep7": {
      const taskHashSha256 = args[2] ? await sha256Hex(args[2]) : null;
      out = buildSep7EscrowUri({
        destination: args[0],
        amountXlm: args[1],
        taskHashSha256,
      });
      break;
    }
    default:
      throw new Error(`Unknown command: ${cmd}. Run with --help for usage.`);
  }

  console.log(JSON.stringify(out, null, 2));
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message, details: err.details || undefined }, null, 2));
  process.exit(1);
});
