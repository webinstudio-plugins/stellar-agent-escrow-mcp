/**
 * OrbitEscrow Streamable HTTP MCP Server (JSON-RPC 2.0)
 * Exposes 4 live Stellar Testnet verification & settlement tools for AI agents
 * (Claude Desktop, Cursor, autonomous agent frameworks).
 */

import {
  EscrowError,
  buildSep7EscrowUri,
  inspectAccount,
  inspectAndVerifyTransaction,
  inspectClaimableBalance,
  sha256Hex,
} from "./stellar_escrow.js";

export const MCP_SERVER_INFO = Object.freeze({
  name: "orbit-escrow-stellar",
  version: "1.0.0",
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

  if (method === "notifications/initialized") {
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
    const toolArgs = params?.arguments || {};
    if (typeof toolName !== "string" || !toolName) {
      return {
        status: 400,
        body: jsonRpcError(id, -32602, "Invalid params: tools/call requires params.name"),
      };
    }

    const exists = MCP_TOOLS.some((t) => t.name === toolName);
    if (!exists) {
      return {
        status: 404,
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
    status: 404,
    body: jsonRpcError(id, -32601, `Method not found: ${method}`),
  };
}
