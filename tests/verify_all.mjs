#!/usr/bin/env node
/**
 * OrbitEscrow — Full Verification & Live Stellar Testnet End-to-End Proof Suite
 * Usage:
 *   node tests/verify_all.mjs          # Unit + Worker HTTP + MCP contract tests
 *   node tests/verify_all.mjs --live   # Full live Stellar Testnet E2E + writes LIVE_TESTNET_PROOF.json
 */

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Keypair } from "@stellar/stellar-sdk";

import worker from "../src/index.js";
import {
  auditEscrowLifecycle,
  buildSep7EscrowUri,
  canonicalizePayload,
  describePredicate,
  evaluatePredicateNow,
  formatXlmAmount,
  getHorizonLedgerInfo,
  horizonFetch,
  sha256Hex,
  verifyX402Settlement,
} from "../src/stellar_escrow.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const RUN_LIVE = process.argv.includes("--live") || process.env.RUN_LIVE === "1";

const ENV = {
  STELLAR_NETWORK: "testnet",
  STELLAR_HORIZON_URL: "https://horizon-testnet.stellar.org",
  STELLAR_FRIENDBOT_URL: "https://friendbot.stellar.org",
  STELLAR_EXPERT_BASE_URL: "https://stellar.expert/explorer/testnet",
  PUBLIC_BASE_URL: "https://orbit-escrow-stellar.thenthenthen.workers.dev",
};

async function callWorker(route, options = {}) {
  const url = `https://orbit-escrow-stellar.thenthenthen.workers.dev${route}`;
  const req = new Request(url, {
    method: options.method || "GET",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const res = await worker.fetch(req, ENV);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

function logPass(msg) {
  console.log(`  [PASS] ${msg}`);
}

async function waitForLedgerPast(targetEpoch, maxWaitMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    const info = await getHorizonLedgerInfo(ENV);
    if (info.ledgerEpoch >= targetEpoch) {
      return info;
    }
    const remaining = targetEpoch - info.ledgerEpoch;
    console.log(`  [WAIT] Stellar Testnet ledger #${info.sequence} (epoch ${info.ledgerEpoch}) < deadline ${targetEpoch} (${remaining}s left)...`);
    await new Promise((r) => setTimeout(r, 3500));
  }
  throw new Error(`Timed out waiting for Stellar Testnet ledger epoch >= ${targetEpoch}`);
}

async function runUnitAndContractTests() {
  console.log("\n=== 1. Unit, Worker HTTP & MCP JSON-RPC Contract Tests ===");

  // Canonicalization & SHA-256 NIST vector
  assert.equal(
    canonicalizePayload({ z: 1, a: { d: 4, b: 2 } }),
    canonicalizePayload({ a: { b: 2, d: 4 }, z: 1 })
  );
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  logPass("Canonical JSON determinism and SHA-256 NIST test vector verified");

  // SEP-0007 builder
  const samplePub = Keypair.random().publicKey();
  const sampleHash = await sha256Hex("orbit-task-test");
  const sep7 = buildSep7EscrowUri({
    destination: samplePub,
    amountXlm: "25",
    taskHashSha256: sampleHash,
    message: "OrbitEscrow Test",
  });
  assert.ok(sep7.uri.startsWith("web+stellar:pay?"));
  assert.ok(sep7.uri.includes("memo_type=MEMO_HASH"));
  assert.ok(sep7.uri.includes("amount=25.0000000"));
  assert.equal(sep7.memoHashHex, sampleHash);
  logPass("SEP-0007 web+stellar:pay URI with MEMO_HASH verified");

  // GET / UI
  const uiRes = await callWorker("/");
  assert.equal(uiRes.status, 200);
  assert.ok(uiRes.headers.get("content-type")?.includes("text/html"));
  assert.ok(uiRes.text.includes("OrbitEscrow"));
  assert.ok(uiRes.text.includes("Webin Studio"));
  assert.ok(uiRes.text.includes("1. Provision Client &amp; Worker Agents (Friendbot)") || uiRes.text.includes("1. Provision Client & Worker Agents (Friendbot)"));
  logPass("GET / renders Dark Institutional Web UI with Webin Studio branding");

  // GET /api/health
  const health = await callWorker("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);
  assert.equal(health.json.vendor, "Webin Studio");
  assert.equal(health.json.mcp.tools.length, 6);
  assert.ok(health.json.endpoints.escrowMilestones);
  assert.ok(health.json.endpoints.escrowArbitrate);
  assert.ok(health.json.endpoints.x402Settle);
  assert.ok(health.json.endpoints.audit);
  logPass("GET /api/health returns service metadata, v2 endpoints, and 6 MCP tools");

  // GET /mcp discovery
  const mcpDisc = await callWorker("/mcp");
  assert.equal(mcpDisc.status, 200);
  assert.equal(mcpDisc.json.transport, "streamable-http");
  assert.equal(mcpDisc.json.tools.length, 6);
  logPass("GET /mcp returns Streamable HTTP MCP discovery payload (6 tools)");

  // POST /mcp initialize & tools/list
  const initRes = await callWorker("/mcp", {
    method: "POST",
    body: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } },
  });
  assert.equal(initRes.status, 200);
  assert.equal(initRes.json.result.protocolVersion, "2025-03-26");
  assert.equal(initRes.json.result.serverInfo.name, "orbit-escrow-stellar");

  const listRes = await callWorker("/mcp", {
    method: "POST",
    body: { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  });
  assert.equal(listRes.status, 200);
  const toolNames = listRes.json.result.tools.map((t) => t.name);
  assert.deepEqual(toolNames, [
    "stellar_inspect_account",
    "stellar_inspect_escrow_balance",
    "stellar_verify_receipt_tx",
    "stellar_build_sep7_escrow_uri",
    "stellar_x402_challenge",
    "stellar_audit_escrow_lifecycle",
  ]);
  logPass("POST /mcp initialize and tools/list expose all 6 required Stellar MCP tools");

  // POST /mcp tools/call -> stellar_build_sep7_escrow_uri
  const sep7Rpc = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "stellar_build_sep7_escrow_uri",
        arguments: {
          destination: samplePub,
          amountXlm: "12.5",
          taskSpecText: "Audit task #42",
        },
      },
    },
  });
  assert.equal(sep7Rpc.status, 200);
  assert.equal(sep7Rpc.json.result.isError, false);
  assert.ok(sep7Rpc.json.result.structuredContent.uri.startsWith("web+stellar:pay?"));
  logPass("POST /mcp tools/call stellar_build_sep7_escrow_uri succeeds");

  // POST /mcp tools/call -> stellar_x402_challenge
  const x402Rpc = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "stellar_x402_challenge",
        arguments: {
          destination: samplePub,
          amountXlm: "25",
          taskSpecText: "Research dataset x402 quote",
        },
      },
    },
  });
  assert.equal(x402Rpc.status, 200);
  assert.equal(x402Rpc.json.result.isError, false);
  assert.equal(x402Rpc.json.result.structuredContent.challenge.protocol, "x402-stellar-v1");
  assert.ok(x402Rpc.json.result.structuredContent.headers["X-PAYMENT-REQUIRED"]);
  logPass("POST /mcp tools/call stellar_x402_challenge returns valid x402-stellar-v1 payload");

  // Real HTTP 402 Payment Required handshake without proof header
  const x402Gate = await callWorker("/api/x402/settle", {
    method: "POST",
    body: {
      destination: samplePub,
      amountXlm: "25",
      taskSpec: "Autonomous DeFi Liquidity Research Pack",
    },
  });
  assert.equal(x402Gate.status, 402);
  assert.equal(x402Gate.json.paymentRequired, true);
  assert.ok(x402Gate.headers.get("www-authenticate")?.includes("x402-stellar"));
  assert.ok(x402Gate.headers.get("x-payment-required"));
  logPass("POST /api/x402/settle enforces genuine HTTP 402 Payment Required with X-PAYMENT-REQUIRED header");

  // Input validation guardrails
  const badAcc = await callWorker("/api/inspect?account=NOT_A_KEY");
  assert.equal(badAcc.status, 400);
  const badTx = await callWorker("/api/inspect?tx=1234");
  assert.equal(badTx.status, 400);
  const badBal = await callWorker("/api/inspect?balanceId=abc");
  assert.equal(badBal.status, 400);
  const badMilestones = await callWorker("/api/escrow/milestones", {
    method: "POST",
    body: {
      clientSecret: Keypair.random().secret(),
      workerPublicKey: samplePub,
      milestones: [{ label: "Only 1", amountXlm: "10" }],
      taskSpec: "Invalid single milestone",
    },
  });
  assert.equal(badMilestones.status, 400);
  const badArb = await callWorker("/api/escrow/arbitrate", {
    method: "POST",
    body: {
      arbiterSecret: Keypair.random().secret(),
      claimableBalanceId: "0".repeat(72),
      clientPublicKey: samplePub,
      workerPublicKey: Keypair.random().publicKey(),
      workerSharePct: 150,
      verdictReason: "Out of bounds share",
    },
  });
  assert.equal(badArb.status, 400);
  logPass("API input validation rejects malformed keys, tx hashes, balance IDs, milestones (<2), and arbitration pct (>100)");

  // 10-Pass Security, Escrow State Machine, x402 & MCP Hardening Tests
  assert.throws(() => formatXlmAmount("0.00000001"), /at least 0.0000001/);
  assert.throws(() => formatXlmAmount(false), /finite number/);
  assert.throws(() => formatXlmAmount(""), /finite number/);
  assert.equal(formatXlmAmount("0.0000001"), "0.0000001");

  // Predicate epoch-only handling
  assert.equal(evaluatePredicateNow({ abs_before_epoch: "1800000000" }, 1700000000), true);
  assert.equal(evaluatePredicateNow({ not: { abs_before_epoch: "1800000000" } }, 1800000000), true);
  assert.ok(describePredicate({ abs_before_epoch: "1800000000" }).includes("epoch 1800000000"));
  assert.ok(describePredicate({ not: { abs_before_epoch: "1800000000" } }).includes("On or after"));

  // Multisig account-lockout guard (medThreshold > 2 rejected cleanly with 400)
  const lockoutAttempt = await callWorker("/api/multisig/configure", {
    method: "POST",
    body: {
      accountSecret: Keypair.random().secret(),
      cosignerPublicKey: Keypair.random().publicKey(),
      medThreshold: 5,
      highThreshold: 2,
    },
  });
  assert.equal(lockoutAttempt.status, 400);
  assert.ok(lockoutAttempt.json.error.includes("prevent account lockout"));

  // Arbiter distinct client/worker guard & strict workerSharePct coercion
  const samePartyArb = await callWorker("/api/escrow/arbitrate", {
    method: "POST",
    body: {
      arbiterSecret: Keypair.random().secret(),
      claimableBalanceId: "0".repeat(72),
      clientPublicKey: samplePub,
      workerPublicKey: samplePub,
      workerSharePct: 50,
      verdictReason: "Same client and worker must fail",
    },
  });
  assert.equal(samePartyArb.status, 400);
  const boolPctArb = await callWorker("/api/escrow/arbitrate", {
    method: "POST",
    body: {
      arbiterSecret: Keypair.random().secret(),
      claimableBalanceId: "0".repeat(72),
      clientPublicKey: samplePub,
      workerPublicKey: Keypair.random().publicKey(),
      workerSharePct: true,
      verdictReason: "Boolean share must fail",
    },
  });
  assert.equal(boolPctArb.status, 400);

  // SSRF guard in horizonFetch
  await assert.rejects(
    () => horizonFetch("https://evil.example/accounts/123", ENV),
    /outside configured Horizon origin/
  );

  // HEAD 200, 405 Method Not Allowed, 400 non-object JSON, 413 Payload Too Large, CORS MCP-Protocol-Version
  for (const p of ["/", "/api/health", "/api/proof", "/mcp"]) {
    const headRes = await callWorker(p, { method: "HEAD" });
    assert.equal(headRes.status, 200, `Expected HEAD 200 on ${p}`);
    assert.equal(headRes.text, "");
  }
  const wrongMethod = await callWorker("/api/escrow/create", { method: "GET" });
  assert.equal(wrongMethod.status, 405);
  assert.ok(wrongMethod.headers.get("allow")?.includes("POST"));

  const nullBodyRes = await worker.fetch(
    new Request("https://orbit-escrow-stellar.thenthenthen.workers.dev/api/escrow/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "null",
    }),
    ENV
  );
  assert.equal(nullBodyRes.status, 400);

  const oversizedRes = await worker.fetch(
    new Request("https://orbit-escrow-stellar.thenthenthen.workers.dev/api/escrow/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "x".repeat(270000),
    }),
    ENV
  );
  assert.equal(oversizedRes.status, 413);

  const optRes = await callWorker("/mcp", { method: "OPTIONS" });
  assert.equal(optRes.status, 204);
  assert.ok(optRes.headers.get("access-control-allow-headers")?.includes("MCP-Protocol-Version"));

  // MCP Streamable HTTP hardening: -32700 parse error, -32600 empty batch, batch OK, -32601 HTTP 200, notifications/* 202
  const mcpParseErr = await worker.fetch(
    new Request("https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp", {
      method: "POST",
      body: "{bad-json",
    }),
    ENV
  );
  assert.equal(mcpParseErr.status, 400);
  assert.equal((await mcpParseErr.json()).error.code, -32700);

  const mcpEmptyBatch = await worker.fetch(
    new Request("https://orbit-escrow-stellar.thenthenthen.workers.dev/mcp", {
      method: "POST",
      body: "[]",
    }),
    ENV
  );
  assert.equal(mcpEmptyBatch.status, 400);
  assert.equal((await mcpEmptyBatch.json()).error.code, -32600);

  const mcpBatch = await callWorker("/mcp", {
    method: "POST",
    body: [
      { jsonrpc: "2.0", id: "p1", method: "ping" },
      { jsonrpc: "2.0", id: "p2", method: "tools/call", params: { name: "nonexistent_tool", arguments: {} } },
    ],
  });
  assert.equal(mcpBatch.status, 200);
  assert.equal(mcpBatch.json.length, 2);
  assert.equal(mcpBatch.json[0].result.ok, true);
  assert.equal(mcpBatch.json[1].error.code, -32601);

  const mcpNotif = await callWorker("/mcp", {
    method: "POST",
    body: { jsonrpc: "2.0", method: "notifications/cancelled" },
  });
  assert.equal(mcpNotif.status, 202);

  // Mocked Horizon tests for x402 security invariants & auditEscrowLifecycle edge cases
  const origFetch = globalThis.fetch;
  try {
    const workerPub = Keypair.random().publicKey();
    const fakeTxHash = "a".repeat(64);
    const multiTxHash = "b".repeat(64);
    const failedTxHash = "c".repeat(64);
    const claimOnlyTxHash = "d".repeat(64);
    const expectedHash = await sha256Hex("deliverable-x");
    const expectedB64 = Buffer.from(expectedHash, "hex").toString("base64");

    globalThis.fetch = async (url) => {
      const s = String(url);
      if (s.endsWith(`/transactions/${fakeTxHash}`)) {
        return new Response(JSON.stringify({ hash: fakeTxHash, ledger: 100, successful: true, fee_charged: "100", operation_count: 1, memo_type: "none" }));
      }
      if (s.includes(`/transactions/${fakeTxHash}/operations`)) {
        return new Response(
          JSON.stringify({
            _embedded: {
              records: [
                {
                  id: "1",
                  type: "payment",
                  source_account: samplePub,
                  from: samplePub,
                  to: workerPub,
                  asset_type: "credit_alphanum4",
                  asset_code: "SCAM",
                  asset_issuer: samplePub,
                  amount: "25.0000000",
                },
              ],
            },
          })
        );
      }
      if (s.endsWith(`/transactions/${multiTxHash}`)) {
        return new Response(
          JSON.stringify({
            hash: multiTxHash,
            ledger: 101,
            created_at: "2026-12-18T00:00:00Z",
            successful: true,
            fee_charged: "200",
            operation_count: 2,
            memo_type: "hash",
            memo: expectedB64,
          })
        );
      }
      if (s.includes(`/transactions/${multiTxHash}/operations`)) {
        return new Response(
          JSON.stringify({
            _embedded: {
              records: [
                { id: "1", type: "create_claimable_balance", asset: "native", amount: "10.0000000", claimants: [{ destination: workerPub, predicate: { unconditional: true } }] },
                { id: "2", type: "create_claimable_balance", asset: "native", amount: "15.0000000", claimants: [{ destination: workerPub, predicate: { unconditional: true } }] },
              ],
            },
          })
        );
      }
      if (s.endsWith(`/transactions/${claimOnlyTxHash}`)) {
        return new Response(JSON.stringify({ hash: claimOnlyTxHash, ledger: 102, successful: true, fee_charged: "100", operation_count: 1, memo_type: "hash", memo: expectedB64 }));
      }
      if (s.includes(`/transactions/${claimOnlyTxHash}/operations`)) {
        return new Response(
          JSON.stringify({
            _embedded: {
              records: [{ id: "1", type: "claim_claimable_balance", balance_id: "0".repeat(72), claimant: workerPub }],
            },
          })
        );
      }
      if (s.endsWith(`/transactions/${failedTxHash}`)) {
        return new Response(JSON.stringify({ hash: failedTxHash, ledger: 103, created_at: "2026-12-18T00:00:10Z", successful: false, fee_charged: "100", operation_count: 1, memo_type: "none" }));
      }
      if (s.includes(`/transactions/${failedTxHash}/operations`)) {
        return new Response(JSON.stringify({ _embedded: { records: [] } }));
      }
      throw new Error(`Unexpected mocked fetch: ${s}`);
    };

    // 1) Non-native SCAM asset rejected by x402
    await assert.rejects(
      () => verifyX402Settlement({ txHash: fakeTxHash, minAmountXlm: "25", expectedDestination: workerPub, config: ENV }),
      /native XLM/
    );
    // 2) Multi-milestone 10 + 15 = 25 XLM unlocks 25 XLM x402 quote!
    const multiOk = await verifyX402Settlement({
      txHash: multiTxHash,
      minAmountXlm: "25",
      expectedDestination: workerPub,
      expectedTaskHash: expectedHash,
      config: ENV,
    });
    assert.equal(multiOk.unlocked, true);
    assert.equal(multiOk.amountVerifiedXlm, "25.0000000");

    // 3) Claim-only tx fails closed when minAmountXlm is required, and deliverable mismatch fails closed!
    await assert.rejects(
      () => verifyX402Settlement({ txHash: claimOnlyTxHash, minAmountXlm: "25", expectedDestination: workerPub, config: ENV }),
      /Cannot verify minAmountXlm/
    );
    await assert.rejects(
      () => verifyX402Settlement({ txHash: claimOnlyTxHash, deliverablePayload: "wrong-deliverable", config: ENV }),
      /did not match supplied deliverablePayload/
    );

    // 4) auditEscrowLifecycle reports SETTLEMENT_TX_FAILED and taskCommitmentVerified
    const failedAudit = await auditEscrowLifecycle({
      createTxHash: multiTxHash,
      settlementTxHash: failedTxHash,
      expectedTaskHash: expectedHash,
      config: ENV,
    });
    assert.equal(failedAudit.lifecycleState, "SETTLEMENT_TX_FAILED");
    assert.equal(failedAudit.cryptographicChecks.taskCommitmentVerified, true);
    assert.equal(failedAudit.totalEscrowedXlm, "25.0000000");
    assert.equal(failedAudit.timing.chronologyValid, true);
  } finally {
    globalThis.fetch = origFetch;
  }
  logPass("10-Pass hardening verified: stroop floor, multisig lockout guard, x402 asset/multi-tranche/deliverable proofs, lifecycle failed-state, HEAD/405/413, and MCP batch/error spec");
}

async function runLiveTestnetE2E() {
  console.log("\n=== 2. LIVE Stellar Testnet End-to-End Verification ===");

  // 0. Live network status
  const netRes = await callWorker("/api/network");
  assert.equal(netRes.status, 200);
  assert.ok(netRes.json.sequence > 0);
  logPass(`Connected live to Horizon Testnet — Ledger #${netRes.json.sequence} (closed ${netRes.json.closedAt})`);

  // 1. Provision Client, Worker & Arbiter Agents via official Stellar Friendbot
  console.log("  [LIVE] Provisioning Client, Worker & Arbiter Agents via official Stellar Friendbot...");
  const [clientRes, workerRes, arbiterRes] = await Promise.all([
    callWorker("/api/testnet/faucet", { method: "POST", body: { role: "client-agent" } }),
    callWorker("/api/testnet/faucet", { method: "POST", body: { role: "worker-agent" } }),
    callWorker("/api/testnet/faucet", { method: "POST", body: { role: "arbiter-agent" } }),
  ]);
  assert.equal(clientRes.status, 201, `Client faucet failed: ${clientRes.text}`);
  assert.equal(workerRes.status, 201, `Worker faucet failed: ${workerRes.text}`);
  assert.equal(arbiterRes.status, 201, `Arbiter faucet failed: ${arbiterRes.text}`);
  const client = clientRes.json;
  const workerAgent = workerRes.json;
  const arbiterAgent = arbiterRes.json;
  assert.ok(client.publicKey.startsWith("G") && client.fundingTxHash.length === 64);
  assert.ok(workerAgent.publicKey.startsWith("G") && workerAgent.fundingTxHash.length === 64);
  assert.ok(arbiterAgent.publicKey.startsWith("G") && arbiterAgent.fundingTxHash.length === 64);
  logPass(`Client funded on Testnet:  ${client.publicKey} (tx ${client.fundingTxHash.slice(0, 12)}…)`);
  logPass(`Worker funded on Testnet:  ${workerAgent.publicKey} (tx ${workerAgent.fundingTxHash.slice(0, 12)}…)`);
  logPass(`Arbiter funded on Testnet: ${arbiterAgent.publicKey} (tx ${arbiterAgent.fundingTxHash.slice(0, 12)}…)`);

  // 2. Flow A — Happy Path: Create 25 XLM Claimable Balance Escrow
  const taskSpec = {
    taskId: "orbit-full-orbit-2026-audit-01",
    title: "Autonomous AI Supply-Chain & Smart-Contract Security Audit",
    clientAgent: "Webin-Orchestrator-v1",
    workerAgent: "SecAudit-Worker-v2",
    deliverableFormat: "application/json",
    acceptanceCriteria: "Deliver verified CVE findings matrix and remediation summary before deadline",
  };

  console.log("  [LIVE] Creating 25 XLM Time-Bound Claimable Balance Escrow on Stellar Testnet...");
  const createRes = await callWorker("/api/escrow/create", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      workerPublicKey: workerAgent.publicKey,
      amountXlm: "25",
      deadlineSeconds: 3600,
      taskSpec,
    },
  });
  assert.equal(createRes.status, 201, `Escrow create failed: ${createRes.text}`);
  const escrow = createRes.json;
  assert.equal(escrow.status, "ESCROW_LOCKED_ON_CHAIN");
  assert.equal(escrow.amountXlm, "25.0000000");
  assert.equal(escrow.claimableBalanceId.length, 72);
  logPass(`Escrow locked on Ledger #${escrow.ledger}: tx ${escrow.txHash}`);
  logPass(`Claimable Balance ID: ${escrow.claimableBalanceId}`);

  // 3. Inspect live unclaimed Claimable Balance via Horizon
  const balCheck = await callWorker(`/api/inspect?balanceId=${escrow.claimableBalanceId}`);
  assert.equal(balCheck.status, 200);
  assert.equal(balCheck.json.status, "UNCLAIMED");
  assert.equal(balCheck.json.amountXlm, "25.0000000");
  assert.equal(balCheck.json.claimants.length, 2);
  const workerPred = balCheck.json.claimants.find((c) => c.destination === workerAgent.publicKey);
  const clientPred = balCheck.json.claimants.find((c) => c.destination === client.publicKey);
  assert.equal(workerPred.claimableNow, true, "Worker should be able to claim before deadline");
  assert.equal(clientPred.claimableNow, false, "Client refund must remain locked before deadline");
  logPass("Live Horizon Claimable Balance verified: UNCLAIMED, Worker=claimable, ClientRefund=time-locked");

  // 4. Worker submits deliverable & atomically claims balance + anchors ManageData SHA-256 receipt
  const deliverablePayload = {
    taskId: "orbit-full-orbit-2026-audit-01",
    status: "PASS_WITH_RECOMMENDATIONS",
    packagesAudited: 42,
    criticalFindings: 0,
    highFindings: 0,
    recommendation: "Enforce lockfile SHA-256 pinning and Layer-1 2-of-2 multi-sig thresholds for treasury agents.",
    completedBy: "SecAudit-Worker-v2",
  };
  const canonicalDeliverable = canonicalizePayload(deliverablePayload);

  console.log("  [LIVE] Claiming 25 XLM Balance & anchoring SHA-256 receipt via ManageData + Memo.hash...");
  const claimRes = await callWorker("/api/escrow/claim", {
    method: "POST",
    body: {
      workerSecret: workerAgent.secretKey,
      claimableBalanceId: escrow.claimableBalanceId,
      deliverablePayload,
      expectedTaskHash: escrow.taskHashSha256,
    },
  });
  assert.equal(claimRes.status, 200, `Escrow claim failed: ${claimRes.text}`);
  const claim = claimRes.json;
  assert.equal(claim.status, "SETTLED_AND_ANCHORED_ON_CHAIN");
  assert.equal(claim.claimedAmountXlm, "25.0000000");
  assert.ok(Number(claim.workerNewBalanceXlm) > 10024.9, `Expected worker balance > 10024.9, got ${claim.workerNewBalanceXlm}`);
  logPass(`Escrow settled on Ledger #${claim.ledger}: tx ${claim.claimTxHash}`);
  logPass(`Worker new live balance: ${claim.workerNewBalanceXlm} XLM | Receipt key: ${claim.receiptDataKey}`);

  // 5. Independent verification directly against horizon-testnet.stellar.org
  const [directCreateRes, directClaimRes] = await Promise.all([
    fetch(`https://horizon-testnet.stellar.org/transactions/${escrow.txHash}`),
    fetch(`https://horizon-testnet.stellar.org/transactions/${claim.claimTxHash}`),
  ]);
  assert.equal(directCreateRes.status, 200);
  assert.equal(directClaimRes.status, 200);
  const directCreate = await directCreateRes.json();
  const directClaim = await directClaimRes.json();
  assert.equal(directCreate.successful, true);
  assert.equal(directClaim.successful, true);
  logPass("Both Lock Tx and Claim Tx independently verified directly on horizon-testnet.stellar.org");

  // 6. Verify via Streamable HTTP MCP tools (stellar_verify_receipt_tx, stellar_inspect_account, stellar_inspect_escrow_balance)
  const mcpVerify = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 10,
      method: "tools/call",
      params: {
        name: "stellar_verify_receipt_tx",
        arguments: {
          txHash: claim.claimTxHash,
          deliverableText: canonicalDeliverable,
        },
      },
    },
  });
  assert.equal(mcpVerify.status, 200);
  assert.equal(mcpVerify.json.result.isError, false);
  const v = mcpVerify.json.result.structuredContent.verification;
  assert.equal(v.verified, true);
  assert.equal(v.matchedMemoHash, true);
  assert.equal(v.matchedManageDataReceipt, true);
  logPass("MCP stellar_verify_receipt_tx cryptographically matched BOTH Memo.hash AND ManageData receipt");

  const mcpAccount = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: {
        name: "stellar_inspect_account",
        arguments: { account: workerAgent.publicKey },
      },
    },
  });
  assert.equal(mcpAccount.status, 200);
  const workerInspect = mcpAccount.json.result.structuredContent;
  assert.ok(
    workerInspect.orbitReceipts.some(
      (r) => r.key === claim.receiptDataKey && r.deliverableSha256 === claim.deliverableSha256
    ),
    "Worker account ledger must contain anchored orbit_rcpt_* data entry"
  );
  logPass("MCP stellar_inspect_account confirmed permanent ManageData receipt on Worker account");

  const mcpPostBal = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 12,
      method: "tools/call",
      params: {
        name: "stellar_inspect_escrow_balance",
        arguments: { balanceId: escrow.claimableBalanceId },
      },
    },
  });
  assert.equal(mcpPostBal.status, 200);
  assert.equal(mcpPostBal.json.result.structuredContent.status, "CLAIMED_OR_NOT_FOUND");
  logPass("MCP stellar_inspect_escrow_balance confirmed Balance ID consumed on-chain (no double-claim)");

  // 6b. Live x402 HTTP 402 -> HTTP 200 Verification + MCP Lifecycle Audit
  const x402Unpaid = await callWorker("/api/x402/settle", {
    method: "POST",
    body: {
      destination: workerAgent.publicKey,
      amountXlm: "25",
      taskSpec,
    },
  });
  assert.equal(x402Unpaid.status, 402);
  const x402Paid = await callWorker("/api/x402/settle", {
    method: "POST",
    headers: { "X-STELLAR-ESCROW-TX": escrow.txHash },
    body: {
      minAmountXlm: "25",
      expectedDestination: workerAgent.publicKey,
      expectedTaskHash: escrow.taskHashSha256,
    },
  });
  assert.equal(x402Paid.status, 200, `x402 live verification failed: ${x402Paid.text}`);
  assert.equal(x402Paid.json.unlocked, true);
  assert.equal(x402Paid.json.settlementMode, "ESCROW_LOCKED");
  logPass(`Live Stellar x402 handshake verified: HTTP 402 -> HTTP 200 (attestation ${x402Paid.json.attestationSha256.slice(0, 14)}…)`);

  const mcpAudit = await callWorker("/mcp", {
    method: "POST",
    body: {
      jsonrpc: "2.0",
      id: 13,
      method: "tools/call",
      params: {
        name: "stellar_audit_escrow_lifecycle",
        arguments: {
          createTxHash: escrow.txHash,
          settlementTxHash: claim.claimTxHash,
          claimableBalanceId: escrow.claimableBalanceId,
          deliverableText: canonicalDeliverable,
          expectedTaskHash: escrow.taskHashSha256,
        },
      },
    },
  });
  assert.equal(mcpAudit.status, 200);
  assert.equal(mcpAudit.json.result.isError, false);
  const lifecycleAudit = mcpAudit.json.result.structuredContent;
  assert.equal(lifecycleAudit.lifecycleState, "RELEASED_WITH_RECEIPT");
  assert.deepEqual(lifecycleAudit.stateMachinePath, ["CREATED", "FUNDED", "MILESTONE_VERIFIED", "RELEASED"]);
  logPass(`MCP stellar_audit_escrow_lifecycle confirmed full state path: ${lifecycleAudit.stateMachinePath.join(" -> ")}`);

  // 7. Flow B — Atomic Multi-Milestone Escrow (Single L1 Tx -> 2 Tranches -> Sequential Milestone Release)
  console.log("\n  [LIVE] Running Flow B: Atomic 2-Milestone Tranche Escrow (10 XLM + 15 XLM in 1 Stellar Tx)...");
  const milestoneSpec = {
    taskId: "orbit-milestone-audit-2026-02",
    title: "Autonomous AI Code Audit — 2-Milestone Tranche Escrow",
    clientAgent: "Webin-Orchestrator-v2",
    workerAgent: "SecAudit-Worker-v2",
    tranches: ["M1: Threat Model & Static AST Scan (10 XLM)", "M2: Exploit PoC & Patch Verification (15 XLM)"],
  };
  const milestoneLockRes = await callWorker("/api/escrow/milestones", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      workerPublicKey: workerAgent.publicKey,
      arbiterPublicKey: arbiterAgent.publicKey,
      taskSpec: milestoneSpec,
      milestones: [
        { label: "M1: Static AST & Dependency Audit", amountXlm: "10", deadlineSeconds: 1800 },
        { label: "M2: Patch & Final Verification", amountXlm: "15", deadlineSeconds: 3600 },
      ],
    },
  });
  assert.equal(milestoneLockRes.status, 201, `Milestone escrow create failed: ${milestoneLockRes.text}`);
  const milestoneEscrow = milestoneLockRes.json;
  assert.equal(milestoneEscrow.status, "MULTI_MILESTONE_LOCKED_ON_CHAIN");
  assert.equal(milestoneEscrow.milestones.length, 2);
  assert.equal(milestoneEscrow.totalAmountXlm, "25.0000000");
  logPass(`Atomic 2-Milestone Tx locked on Ledger #${milestoneEscrow.ledger}: tx ${milestoneEscrow.txHash}`);

  const m1Deliverable = {
    taskId: "orbit-milestone-audit-2026-02",
    milestone: "M1",
    astFindings: 0,
    sbomVerified: true,
    completedBy: "SecAudit-Worker-v2",
  };
  const m1ClaimRes = await callWorker("/api/escrow/claim", {
    method: "POST",
    body: {
      workerSecret: workerAgent.secretKey,
      claimableBalanceId: milestoneEscrow.milestones[0].claimableBalanceId,
      deliverablePayload: m1Deliverable,
      expectedTaskHash: milestoneEscrow.taskHashSha256,
    },
  });
  assert.equal(m1ClaimRes.status, 200, `Milestone 1 claim failed: ${m1ClaimRes.text}`);
  const m1Claim = m1ClaimRes.json;
  logPass(`Milestone 1 (10 XLM) settled on Ledger #${m1Claim.ledger}: tx ${m1Claim.claimTxHash}`);

  const m2Deliverable = {
    taskId: "orbit-milestone-audit-2026-02",
    milestone: "M2",
    patchesVerified: 4,
    zeroCriticalCvss: true,
    completedBy: "SecAudit-Worker-v2",
  };
  const m2ClaimRes = await callWorker("/api/escrow/claim", {
    method: "POST",
    body: {
      workerSecret: workerAgent.secretKey,
      claimableBalanceId: milestoneEscrow.milestones[1].claimableBalanceId,
      deliverablePayload: m2Deliverable,
      expectedTaskHash: milestoneEscrow.taskHashSha256,
    },
  });
  assert.equal(m2ClaimRes.status, 200, `Milestone 2 claim failed: ${m2ClaimRes.text}`);
  const m2Claim = m2ClaimRes.json;
  logPass(`Milestone 2 (15 XLM) settled on Ledger #${m2Claim.ledger}: tx ${m2Claim.claimTxHash}`);

  // 8. Flow C — On-Chain Arbiter Dispute Resolution & Atomic 40/60 Split/Clawback
  console.log("\n  [LIVE] Running Flow C: On-Chain Arbiter Dispute Resolution (12 XLM -> 40% Worker / 60% Client Refund)...");
  const disputeSpec = {
    taskId: "orbit-dispute-arb-2026-03",
    title: "Multi-Agent Research Dossier — Arbiter-Guarded Dispute Resolution",
    sla: "Partial delivery dispute resolved atomically by on-chain Arbiter with SHA-256 verdict receipt",
  };
  const disputeLockRes = await callWorker("/api/escrow/create", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      workerPublicKey: workerAgent.publicKey,
      arbiterPublicKey: arbiterAgent.publicKey,
      amountXlm: "12",
      deadlineSeconds: 1800,
      taskSpec: disputeSpec,
    },
  });
  assert.equal(disputeLockRes.status, 201, `Dispute escrow lock failed: ${disputeLockRes.text}`);
  const disputeEscrow = disputeLockRes.json;
  logPass(`Arbiter-Guarded Escrow (12 XLM) locked on Ledger #${disputeEscrow.ledger}: tx ${disputeEscrow.txHash}`);

  const arbRes = await callWorker("/api/escrow/arbitrate", {
    method: "POST",
    body: {
      arbiterSecret: arbiterAgent.secretKey,
      claimableBalanceId: disputeEscrow.claimableBalanceId,
      clientPublicKey: client.publicKey,
      workerPublicKey: workerAgent.publicKey,
      workerSharePct: 40,
      verdictReason: "Worker delivered 40% of benchmark dataset prior to timeout; 60% atomically clawed back to Client.",
    },
  });
  assert.equal(arbRes.status, 200, `Arbiter dispute resolution failed: ${arbRes.text}`);
  const arbitration = arbRes.json;
  assert.equal(arbitration.status, "DISPUTE_ARBITRATED_ON_CHAIN");
  assert.equal(arbitration.workerPayoutXlm, "4.8000000");
  assert.equal(arbitration.clientRefundXlm, "7.2000000");
  const arbAudit = await callWorker(
    `/api/audit?createTx=${disputeEscrow.txHash}&settlementTx=${arbitration.arbitrationTxHash}&balanceId=${disputeEscrow.claimableBalanceId}`
  );
  assert.equal(arbAudit.status, 200);
  assert.equal(arbAudit.json.lifecycleState, "DISPUTED_AND_ARBITRATED");
  logPass(
    `On-chain Arbitration Verdict settled on Ledger #${arbitration.ledger}: ${arbitration.workerPayoutXlm} XLM Worker / ${arbitration.clientRefundXlm} XLM Client (key ${arbitration.verdictDataKey})`
  );

  // 9. Flow D — Live Trustless Expiry Refund Safety Proof (10 XLM, 12s deadline)
  console.log("\n  [LIVE] Running Flow D: Trustless Expiry Refund Safety Proof (10 XLM, 12s deadline)...");
  const refundSpec = {
    taskId: "orbit-timeout-refund-proof-04",
    title: "Unfulfilled Task — Trustless Client Expiry Refund Verification",
    sla: "If Worker fails to deliver within 12s, Client reclaims 10 XLM without Worker signature",
  };
  const shortEscrowRes = await callWorker("/api/escrow/create", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      workerPublicKey: workerAgent.publicKey,
      amountXlm: "10",
      deadlineSeconds: 12,
      taskSpec: refundSpec,
    },
  });
  assert.equal(shortEscrowRes.status, 201, `Short escrow create failed: ${shortEscrowRes.text}`);
  const shortEscrow = shortEscrowRes.json;
  logPass(`Short-TTL Escrow (10 XLM) locked on Ledger #${shortEscrow.ledger}: tx ${shortEscrow.txHash}`);

  // Confirm Client CANNOT prematurely claw back before deadline
  const earlyReclaim = await callWorker("/api/escrow/reclaim", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      claimableBalanceId: shortEscrow.claimableBalanceId,
    },
  });
  assert.equal(earlyReclaim.status, 409, `Expected 409 before expiry, got ${earlyReclaim.status}: ${earlyReclaim.text}`);
  logPass("Premature Client reclaim blocked before expiry (HTTP 409 — time-bound predicate enforced)");

  // Wait for live Stellar Testnet ledger close time >= deadlineEpoch
  await waitForLedgerPast(shortEscrow.deadlineEpoch + 1, 50000);

  const reclaimRes = await callWorker("/api/escrow/reclaim", {
    method: "POST",
    body: {
      clientSecret: client.secretKey,
      claimableBalanceId: shortEscrow.claimableBalanceId,
    },
  });
  assert.equal(reclaimRes.status, 200, `Expiry reclaim failed: ${reclaimRes.text}`);
  const reclaim = reclaimRes.json;
  assert.equal(reclaim.status, "EXPIRED_ESCROW_RECLAIMED");
  assert.equal(reclaim.reclaimedAmountXlm, "10.0000000");

  const directReclaimRes = await fetch(`https://horizon-testnet.stellar.org/transactions/${reclaim.reclaimTxHash}`);
  assert.equal(directReclaimRes.status, 200);
  assert.equal((await directReclaimRes.json()).successful, true);
  logPass(`Trustless Expiry Refund settled on Ledger #${reclaim.ledger}: tx ${reclaim.reclaimTxHash}`);

  // 10. Flow E — Native Layer-1 Multi-Signature Threshold Proof (2-of-2 Agent + Human Co-Signer)
  console.log("\n  [LIVE] Running Flow E: Native Layer-1 2-of-2 Multi-Sig Threshold Proof...");
  const humanCosignerPub = Keypair.random().publicKey();
  const multisigRes = await callWorker("/api/multisig/configure", {
    method: "POST",
    body: {
      accountSecret: client.secretKey,
      cosignerPublicKey: humanCosignerPub,
      medThreshold: 2,
      highThreshold: 2,
    },
  });
  assert.equal(multisigRes.status, 200, `Multisig configure failed: ${multisigRes.text}`);
  const multisig = multisigRes.json;
  const clientInspectRes = await callWorker(`/api/inspect?account=${client.publicKey}`);
  assert.equal(clientInspectRes.status, 200);
  assert.equal(clientInspectRes.json.multisigEnabled, true);
  assert.equal(clientInspectRes.json.thresholds.med_threshold, 2);
  logPass(`2-of-2 Multi-Sig confirmed on Ledger #${multisig.ledger}: tx ${multisig.txHash}`);

  // 11. Build Public-Only Proof Artifact (ZERO SECRET KEYS!)
  const proofDocument = {
    project: "OrbitEscrow — Verifiable AI Agent Task Escrow & Instant Micro-Settlement Protocol",
    hackathon: "Stellar Hacks: Full Orbit (DoraHacks)",
    vendor: "Webin Studio (webinstudio-plugins / support@webinstudio.co.kr)",
    network: "Stellar Testnet (Test SDF Network ; September 2015)",
    horizonUrl: ENV.STELLAR_HORIZON_URL,
    explorerBaseUrl: ENV.STELLAR_EXPERT_BASE_URL,
    generatedAt: new Date().toISOString(),
    securityGuarantee: "Public keys (G...), Claimable Balance IDs, SHA-256 digests, and Testnet transaction hashes ONLY. Zero secret seeds stored.",
    accounts: {
      clientAgentPublicKey: client.publicKey,
      clientFriendbotTxHash: client.fundingTxHash,
      clientStellarExpertUrl: client.stellarExpertAccountUrl,
      workerAgentPublicKey: workerAgent.publicKey,
      workerFriendbotTxHash: workerAgent.fundingTxHash,
      workerStellarExpertUrl: workerAgent.stellarExpertAccountUrl,
      arbiterAgentPublicKey: arbiterAgent.publicKey,
      arbiterFriendbotTxHash: arbiterAgent.fundingTxHash,
      arbiterStellarExpertUrl: arbiterAgent.stellarExpertAccountUrl,
      humanCosignerPublicKey: humanCosignerPub,
    },
    happyPath: {
      description: "25 XLM Task Escrow locked with SHA-256 Memo.hash + time-bound predicates, verified via Stellar x402 HTTP 402->200 handshake, then atomically claimed by Worker with ManageData SHA-256 receipt",
      clientPublicKey: client.publicKey,
      workerPublicKey: workerAgent.publicKey,
      amountXlm: escrow.amountXlm,
      claimableBalanceId: escrow.claimableBalanceId,
      taskHashSha256: escrow.taskHashSha256,
      canonicalTaskSpec: escrow.canonicalTaskSpec,
      deadlineIso: escrow.deadlineIso,
      createTxHash: escrow.txHash,
      createLedger: escrow.ledger,
      createStellarExpertUrl: escrow.stellarExpertTxUrl,
      sep7PayUri: escrow.sep7PayUri,
      deliverableSha256: claim.deliverableSha256,
      canonicalDeliverable,
      receiptDataKey: claim.receiptDataKey,
      claimTxHash: claim.claimTxHash,
      claimLedger: claim.ledger,
      claimStellarExpertUrl: claim.stellarExpertTxUrl,
      workerSettledBalanceXlm: claim.workerNewBalanceXlm,
      x402AttestationSha256: x402Paid.json.attestationSha256,
      mcpCryptographicVerification: v,
      mcpLifecycleAudit: lifecycleAudit,
    },
    milestonePath: {
      description: "Single atomic Stellar L1 transaction locking 2 staggered Claimable Balance tranches (10 XLM + 15 XLM = 25 XLM), released sequentially with ManageData SHA-256 receipts",
      totalAmountXlm: milestoneEscrow.totalAmountXlm,
      taskHashSha256: milestoneEscrow.taskHashSha256,
      createTxHash: milestoneEscrow.txHash,
      createLedger: milestoneEscrow.ledger,
      createStellarExpertUrl: milestoneEscrow.stellarExpertTxUrl,
      tranches: [
        {
          label: milestoneEscrow.milestones[0].label,
          amountXlm: milestoneEscrow.milestones[0].amountXlm,
          claimableBalanceId: milestoneEscrow.milestones[0].claimableBalanceId,
          claimTxHash: m1Claim.claimTxHash,
          claimLedger: m1Claim.ledger,
          receiptDataKey: m1Claim.receiptDataKey,
          deliverableSha256: m1Claim.deliverableSha256,
          claimStellarExpertUrl: m1Claim.stellarExpertTxUrl,
        },
        {
          label: milestoneEscrow.milestones[1].label,
          amountXlm: milestoneEscrow.milestones[1].amountXlm,
          claimableBalanceId: milestoneEscrow.milestones[1].claimableBalanceId,
          claimTxHash: m2Claim.claimTxHash,
          claimLedger: m2Claim.ledger,
          receiptDataKey: m2Claim.receiptDataKey,
          deliverableSha256: m2Claim.deliverableSha256,
          claimStellarExpertUrl: m2Claim.stellarExpertTxUrl,
        },
      ],
    },
    arbitrationPath: {
      description: "12 XLM Arbiter-guarded escrow resolved atomically on-chain via claim + 40% Worker payout (4.8 XLM) + 60% Client clawback (7.2 XLM) + ManageData orbit_arb_* SHA-256 verdict",
      amountXlm: disputeEscrow.amountXlm,
      claimableBalanceId: disputeEscrow.claimableBalanceId,
      arbiterPublicKey: arbiterAgent.publicKey,
      createTxHash: disputeEscrow.txHash,
      createLedger: disputeEscrow.ledger,
      createStellarExpertUrl: disputeEscrow.stellarExpertTxUrl,
      arbitrationTxHash: arbitration.arbitrationTxHash,
      arbitrationLedger: arbitration.ledger,
      arbitrationStellarExpertUrl: arbitration.stellarExpertTxUrl,
      ruling: arbitration.ruling,
      workerSharePct: arbitration.workerSharePct,
      workerPayoutXlm: arbitration.workerPayoutXlm,
      clientRefundXlm: arbitration.clientRefundXlm,
      verdictDataKey: arbitration.verdictDataKey,
      verdictSha256: arbitration.verdictSha256,
    },
    expiryRefundPath: {
      description: "10 XLM Escrow with 12-second TTL; premature Client reclaim rejected (409), then automatically reclaimed by Client on-chain after ledger expiry without Worker signature",
      amountXlm: shortEscrow.amountXlm,
      claimableBalanceId: shortEscrow.claimableBalanceId,
      taskHashSha256: shortEscrow.taskHashSha256,
      deadlineIso: shortEscrow.deadlineIso,
      createTxHash: shortEscrow.txHash,
      createLedger: shortEscrow.ledger,
      createStellarExpertUrl: shortEscrow.stellarExpertTxUrl,
      reclaimTxHash: reclaim.reclaimTxHash,
      reclaimLedger: reclaim.ledger,
      reclaimStellarExpertUrl: reclaim.stellarExpertTxUrl,
      clientPostRefundBalanceXlm: reclaim.clientNewBalanceXlm,
    },
    multisigGovernancePath: {
      description: "Native Layer-1 2-of-2 Agent + Human Co-Signer threshold configured via setOptions",
      accountPublicKey: client.publicKey,
      cosignerPublicKey: humanCosignerPub,
      thresholds: multisig.thresholds,
      txHash: multisig.txHash,
      ledger: multisig.ledger,
      stellarExpertUrl: multisig.stellarExpertTxUrl,
    },
  };

  const proofJson = JSON.stringify(proofDocument, null, 2);

  // Strict Secret Leak Assertion — refuse to write if any Stellar secret seed (S...) ever appears!
  assert.equal(/S[A-Z2-7]{55}/.test(proofJson), false, "CRITICAL: Secret seed pattern detected in proof output!");
  assert.equal(proofJson.includes(client.secretKey), false, "CRITICAL: Client secret detected in proof output!");
  assert.equal(proofJson.includes(workerAgent.secretKey), false, "CRITICAL: Worker secret detected in proof output!");
  assert.equal(proofJson.includes(arbiterAgent.secretKey), false, "CRITICAL: Arbiter secret detected in proof output!");

  const proofPath = path.join(ROOT_DIR, "LIVE_TESTNET_PROOF.json");
  await fs.writeFile(proofPath, `${proofJson}\n`, "utf8");
  logPass(`Wrote public-only verified proof to ${proofPath} (0 secrets verified)`);

  // Update src/live_proof_preset.js so Web UI embeds all 5 real live verified Testnet proof tracks!
  const presetModule = `/**
 * Verified Live Stellar Testnet Proof Preset (Public Keys, Balance IDs & Tx Hashes ONLY — Zero Secrets).
 * Auto-updated by \`tests/verify_all.mjs --live\`.
 */
export const LIVE_PROOF_PRESET = ${JSON.stringify(
    {
      network: "testnet",
      generatedAt: proofDocument.generatedAt,
      accounts: {
        clientAgentPublicKey: proofDocument.accounts.clientAgentPublicKey,
        workerAgentPublicKey: proofDocument.accounts.workerAgentPublicKey,
        arbiterAgentPublicKey: proofDocument.accounts.arbiterAgentPublicKey,
      },
      happyPath: {
        clientPublicKey: proofDocument.happyPath.clientPublicKey,
        workerPublicKey: proofDocument.happyPath.workerPublicKey,
        amountXlm: proofDocument.happyPath.amountXlm,
        claimableBalanceId: proofDocument.happyPath.claimableBalanceId,
        taskHashSha256: proofDocument.happyPath.taskHashSha256,
        createTxHash: proofDocument.happyPath.createTxHash,
        createLedger: proofDocument.happyPath.createLedger,
        createStellarExpertUrl: proofDocument.happyPath.createStellarExpertUrl,
        deliverableSha256: proofDocument.happyPath.deliverableSha256,
        canonicalDeliverable: proofDocument.happyPath.canonicalDeliverable,
        receiptDataKey: proofDocument.happyPath.receiptDataKey,
        claimTxHash: proofDocument.happyPath.claimTxHash,
        claimLedger: proofDocument.happyPath.claimLedger,
        claimStellarExpertUrl: proofDocument.happyPath.claimStellarExpertUrl,
        x402AttestationSha256: proofDocument.happyPath.x402AttestationSha256,
      },
      milestonePath: {
        totalAmountXlm: proofDocument.milestonePath.totalAmountXlm,
        createTxHash: proofDocument.milestonePath.createTxHash,
        createLedger: proofDocument.milestonePath.createLedger,
        createStellarExpertUrl: proofDocument.milestonePath.createStellarExpertUrl,
        tranches: proofDocument.milestonePath.tranches,
      },
      arbitrationPath: {
        amountXlm: proofDocument.arbitrationPath.amountXlm,
        claimableBalanceId: proofDocument.arbitrationPath.claimableBalanceId,
        arbiterPublicKey: proofDocument.arbitrationPath.arbiterPublicKey,
        createTxHash: proofDocument.arbitrationPath.createTxHash,
        createLedger: proofDocument.arbitrationPath.createLedger,
        createStellarExpertUrl: proofDocument.arbitrationPath.createStellarExpertUrl,
        arbitrationTxHash: proofDocument.arbitrationPath.arbitrationTxHash,
        arbitrationLedger: proofDocument.arbitrationPath.arbitrationLedger,
        arbitrationStellarExpertUrl: proofDocument.arbitrationPath.arbitrationStellarExpertUrl,
        ruling: proofDocument.arbitrationPath.ruling,
        workerPayoutXlm: proofDocument.arbitrationPath.workerPayoutXlm,
        clientRefundXlm: proofDocument.arbitrationPath.clientRefundXlm,
        verdictDataKey: proofDocument.arbitrationPath.verdictDataKey,
        verdictSha256: proofDocument.arbitrationPath.verdictSha256,
      },
      expiryRefundPath: {
        amountXlm: proofDocument.expiryRefundPath.amountXlm,
        claimableBalanceId: proofDocument.expiryRefundPath.claimableBalanceId,
        createTxHash: proofDocument.expiryRefundPath.createTxHash,
        createLedger: proofDocument.expiryRefundPath.createLedger,
        createStellarExpertUrl: proofDocument.expiryRefundPath.createStellarExpertUrl,
        reclaimTxHash: proofDocument.expiryRefundPath.reclaimTxHash,
        reclaimLedger: proofDocument.expiryRefundPath.reclaimLedger,
        reclaimStellarExpertUrl: proofDocument.expiryRefundPath.reclaimStellarExpertUrl,
      },
      multisigGovernancePath: {
        accountPublicKey: proofDocument.multisigGovernancePath.accountPublicKey,
        txHash: proofDocument.multisigGovernancePath.txHash,
        ledger: proofDocument.multisigGovernancePath.ledger,
        stellarExpertUrl: proofDocument.multisigGovernancePath.stellarExpertUrl,
      },
    },
    null,
    2
  )};
`;
  await fs.writeFile(path.join(ROOT_DIR, "src", "live_proof_preset.js"), presetModule, "utf8");
  logPass("Updated src/live_proof_preset.js with all 5 live verified Testnet transaction tracks");
}

async function main() {
  console.log("OrbitEscrow Verification Suite (Webin Studio)");
  await runUnitAndContractTests();
  if (RUN_LIVE) {
    await runLiveTestnetE2E();
  } else {
    console.log("\n(Tip: run with --live to execute full real Stellar Testnet transactions via Friendbot + Horizon)");
  }
  console.log("\nALL CHECKS PASSED!\n");
}

main().catch((err) => {
  console.error("\n[FAIL]", err);
  process.exit(1);
});
