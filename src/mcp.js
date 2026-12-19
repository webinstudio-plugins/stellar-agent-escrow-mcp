/**
 * OrbitEscrow Streamable HTTP MCP Server (JSON-RPC 2.0)
 * Exposes 6 live Stellar Testnet verification, x402 challenge & lifecycle audit tools
 * for AI agents (Claude Desktop, Cursor, autonomous agent frameworks).
 */

import {
  EscrowError,
  auditEscrowLifecycle,
  buildSep7EscrowUri,
  buildX402Challenge,
  inspectAccount,
  inspectAndVerifyTransaction,
  inspectClaimableBalance,
  sha256Hex,
} from "./stellar_escrow.js";

export const MCP_SERVER_INFO = Object.freeze({
  name: "orbit-escrow-stellar",
  version: "2.0.0",
  vendor: "Webin Studio (webinstudio-plugins)",
  contact: "support@webinstudio.co.kr",
  protocolVersion: "2025-03-26",
});

export const MCP_TOOLS = [
  {
    name: "stellar_inspect_account",
    description:
      "Inspect a live Stellar Testnet account via Horizon: XLM balance, active Claimable Balances with decoded time-bound predicates, multi-sig signers/thresholds, anchored orbit_rcpt_* SHA-256 deliverable receipts, and recent transactions.",
    inputSchema: {
      type: "object",
      properties: {
        account: {
          type: "string",
          description: "Stellar Ed25519 public key (G... 56 characters)",
        },
      },
      required: ["account"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: "stellar_inspect_escrow_balance",
    description:
      "Inspect a live Stellar Claimable Balance escrow on Horizon Testnet by its 72-character hex Balance ID, returning sponsor, XLM amount, claimants, decoded expiry predicates, and live claimability status.",
    inputSchema: {
      type: "object",
      properties: {
        balanceId: {
          type: "string",
          description: "72-character hexadecimal Stellar Claimable Balance ID (00000000...)",
        },
      },
      required: ["balanceId"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: "stellar_verify_receipt_tx",
    description:
      "Inspect and cryptographically verify a Stellar Testnet escrow creation or settlement transaction hash on-chain. Extracts Memo.hash, create/claim Claimable Balance operations, and ManageData orbit_rcpt_* receipts; optionally hashes deliverableText (or checks expectedTaskHash) to confirm exact on-chain integrity.",
    inputSchema: {
      type: "object",
      properties: {
        txHash: {
          type: "string",
          description: "64-character hexadecimal Stellar Testnet transaction hash",
        },
        deliverableText: {
          type: "string",
          description:
            "Optional raw deliverable payload text or canonical JSON string to SHA-256 hash and verify against the on-chain Memo.hash and ManageData receipt.",
        },
        expectedTaskHash: {
          type: "string",
          description:
            "Optional 64-character hex SHA-256 task specification hash to verify against an escrow creation transaction's Memo.hash.",
        },
      },
      required: ["txHash"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: "stellar_build_sep7_escrow_uri",
    description:
      "Build a standards-compliant SEP-0007 web+stellar:pay URI bound to a SHA-256 task specification digest (MEMO_HASH) for Stellar wallets (Freighter, Lobstr, etc.). Provide either taskHashSha256 or taskSpecText.",
    inputSchema: {
      type: "object",
      properties: {
        destination: {
          type: "string",
          description: "Recipient Worker Agent Stellar Ed25519 public key (G...)",
        },
        amountXlm: {
          type: "string",
          description: "Settlement amount in XLM (e.g., '25' or '25.0000000')",
        },
        taskHashSha256: {
          type: "string",
          description: "Optional pre-computed 64-char hex SHA-256 task hash",
        },
        taskSpecText: {
          type: "string",
          description: "Optional task specification string; automatically hashed with SHA-256 if taskHashSha256 is omitted",
        },
        message: {
          type: "string",
          description: "Human-readable SEP-0007 payment message",
        },
      },
      required: ["destination"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "stellar_x402_challenge",
    description:
      "Generate a standards-compliant Stellar HTTP 402 (x402-stellar-v1) autonomous agent escrow quote challenge with canonical SHA-256 task commitment, SEP-0007 URI, and X-PAYMENT-REQUIRED header payload.",
    inputSchema: {
      type: "object",
      properties: {
        destination: {
          type: "string",
          description: "Recipient Worker Agent Stellar Ed25519 public key (G...)",
        },
        amountXlm: {
          type: "string",
          description: "Escrow settlement quote in XLM (e.g., '25')",
        },
        taskSpecText: {
          type: "string",
          description: "Canonical task or research data specification string to anchor via SHA-256",
        },
        deadlineSeconds: {
          type: "number",
          description: "Optional escrow deadline window in seconds (default 3600)",
        },
      },
      required: ["destination", "amountXlm"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "stellar_audit_escrow_lifecycle",
    description:
      "Perform a full live Stellar Horizon cross-transaction escrow lifecycle audit across lock transaction, settlement/refund/arbitration transaction, and Claimable Balance state — returning verified state-machine transitions, exact stroops fees, ledger latency, and cryptographic receipt matches.",
    inputSchema: {
      type: "object",
      properties: {
        createTxHash: {
          type: "string",
          description: "Optional 64-character hex hash of the Claimable Balance creation transaction",
        },
        settlementTxHash: {
          type: "string",
          description: "Optional 64-character hex hash of the claim, expiry refund, or arbiter dispute transaction",
        },
        claimableBalanceId: {
          type: "string",
          description: "Optional 72-character hex Claimable Balance ID to inspect live ledger state",
        },
        deliverableText: {
          type: "string",
          description: "Optional deliverable payload string to SHA-256 verify against settlement Memo.hash and ManageData",
        },
        expectedTaskHash: {
          type: "string",
          description: "Optional 64-character hex SHA-256 task commitment hash to verify against the create transaction",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
];

function jsonRpcOk(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error: err };
}

async function executeTool(name, args = {}, config = {}) {
  switch (name) {
    case "stellar_inspect_account": {
      return inspectAccount(args.account, config);
    }
    case "stellar_inspect_escrow_balance": {
      return inspectClaimableBalance(args.balanceId, config);
    }
    case "stellar_verify_receipt_tx": {
      return inspectAndVerifyTransaction(args.txHash, {
        deliverablePayload: args.deliverableText ?? null,
        expectedTaskHash: args.expectedTaskHash ?? null,
        config,
      });
    }
    case "stellar_build_sep7_escrow_uri": {
      let hash = args.taskHashSha256 || null;
      if (!hash && args.taskSpecText) {
        hash = await sha256Hex(String(args.taskSpecText));
      }
      return buildSep7EscrowUri({
        destination: args.destination,
        amountXlm: args.amountXlm,
        taskHashSha256: hash,
        message: args.message || "OrbitEscrow AI Agent Task Settlement",
        config,
      });
    }
    case "stellar_x402_challenge": {
      return buildX402Challenge({
        destination: args.destination,
        amountXlm: args.amountXlm,
        taskSpec: args.taskSpecText || "OrbitEscrow Autonomous Agent Research Deliverable",
        deadlineSeconds: args.deadlineSeconds ?? 3600,
        config,
      });
    }
    case "stellar_audit_escrow_lifecycle": {
      return auditEscrowLifecycle({
        createTxHash: args.createTxHash || null,
        settlementTxHash: args.settlementTxHash || null,
        claimableBalanceId: args.claimableBalanceId || null,
        deliverablePayload: args.deliverableText ?? null,
        expectedTaskHash: args.expectedTaskHash || null,
        config,
      });
    }
    default:
      throw new EscrowError(`Unknown MCP tool: ${name}`, 404);
  }
}

export async function handleMcpJsonRpc(payload, config = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      status: 400,
      body: jsonRpcError(null, -32600, "Invalid Request: expected a JSON-RPC 2.0 object"),
    };
  }

  const { jsonrpc, id, method, params } = payload;
  if (jsonrpc !== "2.0" || typeof method !== "string") {
    return {
      status: 400,
      body: jsonRpcError(id, -32600, "Invalid Request: missing jsonrpc '2.0' or method"),
    };
  }

  if (method.startsWith("notifications/") && id === undefined) {
    return { status: 202, body: null };
  }

  if (method === "ping") {
    return { status: 200, body: jsonRpcOk(id, { ok: true, server: MCP_SERVER_INFO.name }) };
  }

  if (method === "initialize") {
    const requestedVersion = params?.protocolVersion;
    const protocolVersion =
      requestedVersion === "2024-11-05" || requestedVersion === "2025-03-26"
        ? requestedVersion
        : MCP_SERVER_INFO.protocolVersion;

    return {
      status: 200,
      body: jsonRpcOk(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: MCP_SERVER_INFO.name,
          version: MCP_SERVER_INFO.version,
        },
      }),
    };
  }

  if (method === "tools/list") {
    return {
      status: 200,
      body: jsonRpcOk(id, { tools: MCP_TOOLS }),
    };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const toolArgs = params?.arguments === undefined ? {} : params.arguments;
    if (typeof toolName !== "string" || !toolName.trim()) {
      return {
        status: 200,
        body: jsonRpcError(id, -32602, "Invalid params: tools/call requires params.name"),
      };
    }
    if (toolArgs === null || typeof toolArgs !== "object" || Array.isArray(toolArgs)) {
      return {
        status: 200,
        body: jsonRpcError(id, -32602, "Invalid params: tools/call params.arguments must be a JSON object"),
      };
    }

    const exists = MCP_TOOLS.some((t) => t.name === toolName);
    if (!exists) {
      return {
        status: 200,
        body: jsonRpcError(id, -32601, `Tool not found: ${toolName}`),
      };
    }

    try {
      const data = await executeTool(toolName, toolArgs, config);
      return {
        status: 200,
        body: jsonRpcOk(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
          structuredContent: data,
          isError: false,
        }),
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        status: 200,
        body: jsonRpcOk(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  error: message,
                  details: err instanceof EscrowError ? err.details : undefined,
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        }),
      };
    }
  }

  return {
    status: 200,
    body: jsonRpcError(id, -32601, `Method not found: ${method}`),
  };
}
