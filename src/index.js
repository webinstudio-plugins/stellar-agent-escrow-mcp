/**
 * OrbitEscrow — Cloudflare Worker Entry Point
 * Verifiable AI Agent Task Escrow & Instant Micro-Settlement Protocol on Stellar Layer 1
 * Brand: Webin Studio (webinstudio-plugins / support@webinstudio.co.kr)
 */

import { LIVE_PROOF_PRESET } from "./live_proof_preset.js";
import { MCP_SERVER_INFO, MCP_TOOLS, handleMcpJsonRpc } from "./mcp.js";
import {
  EscrowError,
  arbitrateDisputedEscrow,
  auditEscrowLifecycle,
  buildSep7EscrowUri,
  buildX402Challenge,
  claimTaskEscrow,
  configureMultisigThresholds,
  createMilestoneEscrow,
  createTaskEscrow,
  getHorizonLedgerInfo,
  inspectAccount,
  inspectAndVerifyTransaction,
  inspectClaimableBalance,
  provisionAgentAccount,
  reclaimExpiredEscrow,
  resolveConfig,
  sha256Hex,
  verifyX402Settlement,
} from "./stellar_escrow.js";
import { renderDashboardHtml } from "./ui.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, X-STELLAR-ESCROW-TX, X-PAYMENT-PROOF",
  "Access-Control-Expose-Headers": "WWW-Authenticate, X-PAYMENT-REQUIRED, X-STELLAR-TASK-SHA256",
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

async function readJsonBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new EscrowError("Malformed JSON request body", 400);
  }
}

export default {
  async fetch(request, env = {}) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const config = resolveConfig(env);
    const baseUrl = url.origin || env.PUBLIC_BASE_URL || "https://orbit-escrow-stellar.thenthenthen.workers.dev";

    try {
      // 1. Dark Institutional Interactive Web UI
      if (request.method === "GET" && path === "/") {
        return htmlResponse(renderDashboardHtml({ baseUrl, config, liveProof: LIVE_PROOF_PRESET }));
      }

      // 2. Service Health & Metadata
      if (request.method === "GET" && path === "/api/health") {
        return jsonResponse({
          ok: true,
          service: "OrbitEscrow",
          tagline: "Verifiable AI Agent Task Escrow & Instant Micro-Settlement Protocol on Stellar Layer 1",
          vendor: "Webin Studio",
          githubOrg: "webinstudio-plugins",
          contact: "support@webinstudio.co.kr",
          network: config.network,
          horizonUrl: config.horizonUrl,
          explorerBaseUrl: config.explorerBaseUrl,
          endpoints: {
            ui: `${baseUrl}/`,
            network: `${baseUrl}/api/network`,
            faucet: `${baseUrl}/api/testnet/faucet`,
            escrowCreate: `${baseUrl}/api/escrow/create`,
            escrowMilestones: `${baseUrl}/api/escrow/milestones`,
            escrowClaim: `${baseUrl}/api/escrow/claim`,
            escrowReclaim: `${baseUrl}/api/escrow/reclaim`,
            escrowArbitrate: `${baseUrl}/api/escrow/arbitrate`,
            multisigConfigure: `${baseUrl}/api/multisig/configure`,
            x402Challenge: `${baseUrl}/api/x402/challenge`,
            x402Settle: `${baseUrl}/api/x402/settle`,
            audit: `${baseUrl}/api/audit`,
            inspect: `${baseUrl}/api/inspect`,
            sep7: `${baseUrl}/api/sep7`,
            mcp: `${baseUrl}/mcp`,
            proof: `${baseUrl}/api/proof`,
          },
          mcp: {
            transport: "streamable-http",
            protocolVersion: MCP_SERVER_INFO.protocolVersion,
            tools: MCP_TOOLS.map((t) => t.name),
          },
        });
      }

      // 3. Live Stellar Horizon Testnet Network Status
      if (request.method === "GET" && path === "/api/network") {
        const info = await getHorizonLedgerInfo(config);
        return jsonResponse({ ok: true, ...info });
      }

      // 4. Verified Live Testnet Proof Preset (Public keys & tx hashes only — zero secrets)
      if (request.method === "GET" && path === "/api/proof") {
        return jsonResponse({ ok: true, proof: LIVE_PROOF_PRESET });
      }

      // 5. Auto-Provision Live Stellar Testnet Agent Account via Friendbot
      if (request.method === "POST" && path === "/api/testnet/faucet") {
        const body = await readJsonBody(request);
        const result = await provisionAgentAccount({
          role: body.role || "agent",
          config,
        });
        return jsonResponse({ ok: true, ...result }, 201);
      }

      // 6. Create Time-Bound AI Task Escrow (Native Claimable Balance + SHA-256 Memo.hash)
      if (request.method === "POST" && path === "/api/escrow/create") {
        const body = await readJsonBody(request);
        const result = await createTaskEscrow({
          clientSecret: body.clientSecret,
          workerPublicKey: body.workerPublicKey,
          amountXlm: body.amountXlm ?? "25",
          taskSpec: body.taskSpec,
          deadlineSeconds: body.deadlineSeconds ?? 3600,
          arbiterPublicKey: body.arbiterPublicKey || null,
          config,
        });
        return jsonResponse({ ok: true, ...result }, 201);
      }

      // 6b. Create Atomic Multi-Milestone Escrow (Single L1 Tx with N staggered Claimable Balances)
      if (request.method === "POST" && path === "/api/escrow/milestones") {
        const body = await readJsonBody(request);
        const result = await createMilestoneEscrow({
          clientSecret: body.clientSecret,
          workerPublicKey: body.workerPublicKey,
          milestones: body.milestones,
          taskSpec: body.taskSpec,
          arbiterPublicKey: body.arbiterPublicKey || null,
          config,
        });
        return jsonResponse({ ok: true, ...result }, 201);
      }

      // 7. Verify Deliverable & Claim On-Chain (Atomic Claim + ManageData SHA-256 Receipt + Memo.hash)
      if (request.method === "POST" && path === "/api/escrow/claim") {
        const body = await readJsonBody(request);
        const result = await claimTaskEscrow({
          workerSecret: body.workerSecret,
          claimableBalanceId: body.claimableBalanceId,
          deliverablePayload: body.deliverablePayload,
          expectedTaskHash: body.expectedTaskHash || null,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 8. Trustless Expiry Reclaim (Client Reclaims Expired Unfinished Task Escrow)
      if (request.method === "POST" && path === "/api/escrow/reclaim") {
        const body = await readJsonBody(request);
        const result = await reclaimExpiredEscrow({
          clientSecret: body.clientSecret,
          claimableBalanceId: body.claimableBalanceId,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 8b. On-Chain Arbiter Dispute Resolution & Atomic Clawback/Split
      if (request.method === "POST" && path === "/api/escrow/arbitrate") {
        const body = await readJsonBody(request);
        const result = await arbitrateDisputedEscrow({
          arbiterSecret: body.arbiterSecret,
          claimableBalanceId: body.claimableBalanceId,
          clientPublicKey: body.clientPublicKey,
          workerPublicKey: body.workerPublicKey,
          workerSharePct: body.workerSharePct ?? 0,
          verdictReason: body.verdictReason,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 8c. Stellar x402 HTTP 402 Challenge & Live Horizon Settlement Gate
      if (request.method === "GET" && path === "/api/x402/challenge") {
        const destination =
          url.searchParams.get("destination") || LIVE_PROOF_PRESET?.happyPath?.workerPublicKey;
        const amountXlm = url.searchParams.get("amount") || "25";
        const taskSpec =
          url.searchParams.get("taskSpec") ||
          "OrbitEscrow x402 Research Dataset: Autonomous DeFi Risk & Liquidity Telemetry";
        const deadlineSeconds = Number(url.searchParams.get("deadlineSeconds") || 3600);
        const { challenge, headers } = await buildX402Challenge({
          destination,
          amountXlm,
          resource: "/api/x402/settle",
          taskSpec,
          deadlineSeconds,
          baseUrl,
          config,
        });
        return jsonResponse({ ok: false, paymentRequired: true, x402: challenge }, 402, headers);
      }

      if (request.method === "POST" && path === "/api/x402/settle") {
        const body = await readJsonBody(request);
        const headerTx =
          request.headers.get("X-STELLAR-ESCROW-TX") ||
          request.headers.get("X-PAYMENT-PROOF") ||
          body.txHash ||
          "";
        if (!headerTx.trim()) {
          const destination =
            body.destination || LIVE_PROOF_PRESET?.happyPath?.workerPublicKey;
          const { challenge, headers } = await buildX402Challenge({
            destination,
            amountXlm: body.amountXlm ?? "25",
            resource: body.resource || "/api/x402/settle",
            taskSpec:
              body.taskSpec ||
              "OrbitEscrow x402 Research Dataset: Autonomous DeFi Risk & Liquidity Telemetry",
            deadlineSeconds: body.deadlineSeconds ?? 3600,
            baseUrl,
            config,
          });
          return jsonResponse(
            {
              ok: false,
              paymentRequired: true,
              error: "HTTP 402 Payment Required — supply X-STELLAR-ESCROW-TX with a confirmed Stellar Testnet escrow txHash.",
              x402: challenge,
            },
            402,
            headers
          );
        }

        const verified = await verifyX402Settlement({
          txHash: headerTx.trim(),
          minAmountXlm: body.minAmountXlm ?? null,
          expectedTaskHash: body.expectedTaskHash || null,
          expectedDestination: body.expectedDestination || null,
          deliverablePayload: body.deliverablePayload ?? null,
          config,
        });
        return jsonResponse({ ok: true, ...verified }, 200);
      }

      // 8d. Full Live Horizon Escrow Lifecycle Audit
      if (request.method === "GET" && path === "/api/audit") {
        const result = await auditEscrowLifecycle({
          createTxHash: url.searchParams.get("createTx") || null,
          settlementTxHash: url.searchParams.get("settlementTx") || null,
          claimableBalanceId: url.searchParams.get("balanceId") || null,
          deliverablePayload: url.searchParams.get("deliverable") || null,
          expectedTaskHash: url.searchParams.get("expectedTaskHash") || null,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 9. Native Layer-1 Multi-Signature Thresholds (2-of-2 Agent + Human Co-Signer)
      if (request.method === "POST" && path === "/api/multisig/configure") {
        const body = await readJsonBody(request);
        const result = await configureMultisigThresholds({
          accountSecret: body.accountSecret,
          cosignerPublicKey: body.cosignerPublicKey,
          medThreshold: body.medThreshold ?? 2,
          highThreshold: body.highThreshold ?? 2,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 10. Live Horizon Inspector (?account= | ?tx= | ?balanceId=)
      if (request.method === "GET" && path === "/api/inspect") {
        const account = url.searchParams.get("account");
        const tx = url.searchParams.get("tx");
        const balanceId = url.searchParams.get("balanceId");

        if (account) {
          const data = await inspectAccount(account, config);
          return jsonResponse({ ok: true, ...data });
        }
        if (balanceId) {
          const data = await inspectClaimableBalance(balanceId, config);
          return jsonResponse({ ok: true, ...data });
        }
        if (tx) {
          const deliverablePayload = url.searchParams.get("deliverable");
          const expectedTaskHash = url.searchParams.get("expectedTaskHash");
          const data = await inspectAndVerifyTransaction(tx, {
            deliverablePayload,
            expectedTaskHash,
            config,
          });
          return jsonResponse({ ok: true, ...data });
        }
        throw new EscrowError("Provide one query parameter: ?account=G..., ?tx=<64-hex>, or ?balanceId=<72-hex>", 400);
      }

      // 11. SEP-0007 URI Builder
      if (request.method === "GET" && path === "/api/sep7") {
        const destination = url.searchParams.get("destination");
        const amountXlm = url.searchParams.get("amount");
        let taskHashSha256 = url.searchParams.get("taskHash");
        const taskSpec = url.searchParams.get("taskSpec");
        const message = url.searchParams.get("msg") || "OrbitEscrow AI Agent Task Settlement";

        if (!taskHashSha256 && taskSpec) {
          taskHashSha256 = await sha256Hex(taskSpec);
        }
        const result = buildSep7EscrowUri({
          destination,
          amountXlm,
          taskHashSha256,
          message,
          config,
        });
        return jsonResponse({ ok: true, ...result });
      }

      // 12. Streamable HTTP MCP Discovery (GET /mcp)
      if (request.method === "GET" && path === "/mcp") {
        return jsonResponse({
          ok: true,
          transport: "streamable-http",
          endpoint: `${baseUrl}/mcp`,
          serverInfo: MCP_SERVER_INFO,
          tools: MCP_TOOLS,
          clientConfigExample: {
            mcpServers: {
              "orbit-escrow-stellar": {
                url: `${baseUrl}/mcp`,
              },
            },
          },
        });
      }

      // 13. Streamable HTTP MCP JSON-RPC 2.0 Endpoint (POST /mcp)
      if (request.method === "POST" && path === "/mcp") {
        const payload = await readJsonBody(request);
        const result = await handleMcpJsonRpc(payload, config);
        if (result.body === null) {
          return new Response(null, { status: result.status, headers: CORS_HEADERS });
        }
        return jsonResponse(result.body, result.status);
      }

      return jsonResponse(
        {
          ok: false,
          error: `Route not found: ${request.method} ${path}`,
          hint: "Visit / for the interactive OrbitEscrow UI, /api/health for REST routes, or POST /mcp for MCP JSON-RPC.",
        },
        404
      );
    } catch (err) {
      if (err instanceof EscrowError) {
        return jsonResponse(
          {
            ok: false,
            error: err.message,
            details: err.details || undefined,
          },
          err.status
        );
      }
      return jsonResponse(
        {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        },
        500
      );
    }
  },
};
