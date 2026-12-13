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
  buildSep7EscrowUri,
  canonicalizePayload,
  getHorizonLedgerInfo,
  sha256Hex,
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
  assert.equal(health.json.mcp.tools.length, 4);
  logPass("GET /api/health returns service metadata and 4 MCP tools");

  // GET /mcp discovery
  const mcpDisc = await callWorker("/mcp");
  assert.equal(mcpDisc.status, 200);
  assert.equal(mcpDisc.json.transport, "streamable-http");
  assert.equal(mcpDisc.json.tools.length, 4);
  logPass("GET /mcp returns Streamable HTTP MCP discovery payload");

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
  ]);
  logPass("POST /mcp initialize and tools/list expose all 4 required Stellar MCP tools");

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

  // Input validation guardrails
  const badAcc = await callWorker("/api/inspect?account=NOT_A_KEY");
  assert.equal(badAcc.status, 400);
  const badTx = await callWorker("/api/inspect?tx=1234");
  assert.equal(badTx.status, 400);
  const badBal = await callWorker("/api/inspect?balanceId=abc");
  assert.equal(badBal.status, 400);
  logPass("API input validation rejects malformed Stellar keys, tx hashes, and balance IDs with HTTP 400");
}

async function runLiveTestnetE2E() {
  console.log("\n=== 2. LIVE Stellar Testnet End-to-End Verification ===");

  // 0. Live network status
  const netRes = await callWorker("/api/network");
  assert.equal(netRes.status, 200);
  assert.ok(netRes.json.sequence > 0);
  logPass(`Connected live to Horizon Testnet — Ledger #${netRes.json.sequence} (closed ${netRes.json.closedAt})`);

  // 1. Provision Client & Worker Agents via official Stellar Friendbot
  console.log("  [LIVE] Provisioning Client Agent & Worker Agent via official Stellar Friendbot...");
  const [clientRes, workerRes] = await Promise.all([
    callWorker("/api/testnet/faucet", { method: "POST", body: { role: "client-agent" } }),
    callWorker("/api/testnet/faucet", { method: "POST", body: { role: "worker-agent" } }),
  ]);
  assert.equal(clientRes.status, 201, `Client faucet failed: ${clientRes.text}`);
  assert.equal(workerRes.status, 201, `Worker faucet failed: ${workerRes.text}`);
  const client = clientRes.json;
  const workerAgent = workerRes.json;
  assert.ok(client.publicKey.startsWith("G") && client.fundingTxHash.length === 64);
  assert.ok(workerAgent.publicKey.startsWith("G") && workerAgent.fundingTxHash.length === 64);
  logPass(`Client funded on Testnet: ${client.publicKey} (tx ${client.fundingTxHash.slice(0, 12)}…)`);
  logPass(`Worker funded on Testnet: ${workerAgent.publicKey} (tx ${workerAgent.fundingTxHash.slice(0, 12)}…)`);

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

  // 7. Flow B — Live Trustless Expiry Refund Safety Proof (10 XLM, 12s deadline)
  console.log("\n  [LIVE] Running Flow B: Trustless Expiry Refund Safety Proof (10 XLM, 12s deadline)...");
  const refundSpec = {
    taskId: "orbit-timeout-refund-proof-02",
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

  // 8. Flow C — Native Layer-1 Multi-Signature Threshold Proof (2-of-2 Agent + Human Co-Signer)
  console.log("\n  [LIVE] Running Flow C: Native Layer-1 2-of-2 Multi-Sig Threshold Proof...");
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

  // 9. Build Public-Only Proof Artifact (ZERO SECRET KEYS!)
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
      humanCosignerPublicKey: humanCosignerPub,
    },
    happyPath: {
      description: "25 XLM Task Escrow locked with SHA-256 Memo.hash + time-bound predicates, then atomically claimed by Worker with ManageData SHA-256 receipt",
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
      mcpCryptographicVerification: v,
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

  const proofPath = path.join(ROOT_DIR, "LIVE_TESTNET_PROOF.json");
  await fs.writeFile(proofPath, `${proofJson}\n`, "utf8");
  logPass(`Wrote public-only verified proof to ${proofPath} (0 secrets verified)`);

  // Update src/live_proof_preset.js so Web UI embeds the real live verified Testnet proof links!
  const presetModule = `/**
 * Verified Live Stellar Testnet Proof Preset (Public Keys, Balance IDs & Tx Hashes ONLY — Zero Secrets).
 * Auto-updated by \`tests/verify_all.mjs --live\`.
 */
export const LIVE_PROOF_PRESET = ${JSON.stringify(
    {
      network: "testnet",
      generatedAt: proofDocument.generatedAt,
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
      },
      expiryRefundPath: {
        amountXlm: proofDocument.expiryRefundPath.amountXlm,
        claimableBalanceId: proofDocument.expiryRefundPath.claimableBalanceId,
        createTxHash: proofDocument.expiryRefundPath.createTxHash,
        createStellarExpertUrl: proofDocument.expiryRefundPath.createStellarExpertUrl,
        reclaimTxHash: proofDocument.expiryRefundPath.reclaimTxHash,
        reclaimLedger: proofDocument.expiryRefundPath.reclaimLedger,
        reclaimStellarExpertUrl: proofDocument.expiryRefundPath.reclaimStellarExpertUrl,
      },
      multisigGovernancePath: {
        accountPublicKey: proofDocument.multisigGovernancePath.accountPublicKey,
        txHash: proofDocument.multisigGovernancePath.txHash,
        stellarExpertUrl: proofDocument.multisigGovernancePath.stellarExpertUrl,
      },
    },
    null,
    2
  )};
`;
  await fs.writeFile(path.join(ROOT_DIR, "src", "live_proof_preset.js"), presetModule, "utf8");
  logPass("Updated src/live_proof_preset.js with live verified Testnet transaction links");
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
